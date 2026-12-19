"""Vertical short-form clip renderer (1080x1920, burned-in word-by-word captions).

Usage:  python3 -I engine.py <spec.py> <outdir>

The spec file defines CLIPS = {name: dict(...)}; see example_spec.py and PLAYBOOK.md.
"""
import json, math, subprocess, sys, os, re, difflib
import numpy as np
from PIL import ImageFont

OUT = "."
FONT = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
TITLE_C = 262      # title block centre (kept below the platform's top UI)
FG_TOP = 430       # video panel starts here
CAP_Y = 1290       # default caption centre line (override per clip with cap_y)
CAP_MAXW = 840     # caption max width in px
CAP_FS = 80

def map_t(t, segs):
    off = 0.0
    for s, e in segs:
        if s - 1e-6 <= t <= e + 1e-6:
            return off + (t - s)
        off += e - s
    return None

def total(segs):
    return sum(e - s for s, e in segs)

def keys_out(keys, segs):
    def xat(t):
        for (t0, x0), (t1, x1) in zip(keys, keys[1:]):
            if t0 <= t <= t1:
                u = (t - t0) / (t1 - t0) if t1 > t0 else 0
                return x0 + (x1 - x0) * (1 - math.cos(math.pi * u)) / 2
        return keys[0][1] if t < keys[0][0] else keys[-1][1]
    pts, off = [], 0.0
    for s, e in segs:
        inner = [k for k, _ in keys if s < k < e]
        for t in [s] + inner + [e]:
            pts.append((off + t - s, xat(t)))
        off += e - s
    out = []
    for p in pts:
        if out and abs(out[-1][0] - p[0]) < 1e-6:
            out.append((p[0] + 0.001, p[1]))
        else:
            out.append(p)
    return out

def crop_expr(pts, W, Y, H, c):
    maxx = c.get("frame_w", 2560) - W
    chat = c.get("chat_box")          # [x0, y1]: overlay lives at x>=x0 and y<y1 (in frame pixels)
    if chat and Y < chat[1]:
        maxx = min(maxx, chat[0] - W)  # never let the stream chat/viewer overlay into the crop
    def cl(x):
        return max(0, min(maxx, x - W / 2))
    expr = f"{cl(pts[-1][1]):.1f}"
    for (t0, x0), (t1, x1) in reversed(list(zip(pts, pts[1:]))):
        a, b = cl(x0), cl(x1)
        if t1 - t0 < 0.01:
            continue
        seg = f"{a:.1f}" if abs(a - b) < 0.5 else f"({a:.1f}+({b - a:.1f})*(1-cos(PI*(t-{t0:.3f})/{t1 - t0:.3f}))/2)"
        # switch 10 ms early: t1 printed to 3 decimals can land just after a frame at a cut,
        # which then showed the previous seg's crop for one frame
        expr = f"if(lt(t\\,{t1 - 0.01:.3f})\\,{seg}\\,{expr})"
    return expr

def ass_time(t):
    t = max(0, t)
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"

YEL, WHITE = "&H001AE1FF&", "&H00FFFFFF&"

def build_words(c):
    d = json.load(open(c["transcript"]))
    fix = c.get("fix", {})
    words = []
    for i, w in enumerate(d["words"]):
        orig = w["w"].strip()
        key = round(w["s"], 2)
        dt = 0.0
        txt = orig
        k2 = (key, orig.lower().strip(".,!?"))
        if k2 in fix:
            v = fix[k2]
        elif key in fix:
            v = fix[key]
        else:
            v = orig
        if v is None:
            continue
        if isinstance(v, tuple):
            txt, dt = v
        else:
            txt = v
        s = map_t(w["s"], c["segs"])
        e = map_t(min(w["e"], w["s"] + 1.0), c["segs"])
        if s is None:
            continue
        if e is None or e <= s:
            e = s + 0.3
        words.append([s + dt, e + dt, txt.upper(), i])
    for (s, e, txt) in c.get("extra", []):
        so, eo = map_t(s, c["segs"]), map_t(e, c["segs"])
        if so is not None:
            words.append([so, eo if eo else so + 0.4, txt, -1])
    words.sort(key=lambda w: (round(w[0], 2), w[3]))   # stable: same start keeps transcript order
    return [w[:3] for w in words]


_model = None
def asr_words(c):
    global _model
    from faster_whisper import WhisperModel
    if _model is None:
        _model = WhisperModel("medium.en", device="cpu", compute_type="int8")
    segs = c["segs"]; n = len(segs)
    fc = f"[0:a]asplit={n}" + "".join(f"[a{i}]" for i in range(n)) + ";" + ";".join(
        f"[a{i}]atrim={s}:{e},asetpts=PTS-STARTPTS[b{i}]" for i, (s, e) in enumerate(segs)) + ";" + "".join(f"[b{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1,aresample=16000,pan=mono|c0=0.5*c0+0.5*c1[o]"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", c["src"], "-filter_complex", fc, "-map", "[o]", "-f", "s16le", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    out = []
    for sg in _model.transcribe(a, word_timestamps=True, beam_size=5, condition_on_previous_text=False)[0]:
        for w in sg.words:
            out.append((w.start, w.end, w.word))
    return out

def norm(t):
    return re.sub(r"[^a-z0-9]", "", t.lower().replace("’", "'"))

def align(c, words):
    asr = asr_words(c)
    A = [norm(w[2]) for w in words]; B = [norm(x[2]) for x in asr]
    sm = difflib.SequenceMatcher(a=A, b=B, autojunk=False)
    hit = 0
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            i, j = blk.a + k, blk.b + k
            if not A[i]:
                continue
            words[i][0], words[i][1] = asr[j][0], max(asr[j][1], asr[j][0] + 0.12); hit += 1
    for i in range(1, len(words)):
        if words[i][0] < words[i-1][0] + 0.04:
            words[i][0] = words[i-1][0] + 0.04
            words[i][1] = max(words[i][1], words[i][0] + 0.12)
    for txt, old, new in c.get("out_fix", []):
        cands = [w for w in words if w[2].replace("~","").replace("|","") == txt]
        if not cands:
            print("  out_fix: no word", txt); continue
        w = min(cands, key=lambda w: abs(w[0] - old))
        d = w[1] - w[0]; w[0] = new; w[1] = new + max(d, 0.15)
    words.sort(key=lambda w: w[0])
    for i in range(1, len(words)):
        if words[i][0] < words[i-1][0] + 0.04:
            words[i][0] = words[i-1][0] + 0.04
            words[i][1] = max(words[i][1], words[i][0] + 0.12)
    print(f"  aligned {hit}/{len(words)} words; asr heard: " + " ".join(x[2].strip() for x in asr), flush=True)
    return words

_font_cache = {}
def text_w(txt, fs):
    f = _font_cache.setdefault(fs, ImageFont.truetype(FONT, fs))
    return f.getlength(txt) + 2 * 7

def chunk(words, gap=0.7):
    out, cur = [], []
    for w in words:
        special = w[2].startswith("*")
        line = " ".join(x[2] for x in cur + [w])
        if cur and (len(cur) >= 4 or w[0] - cur[-1][1] > gap or special
                    or text_w(line, CAP_FS) > CAP_MAXW or (cur[-1][2][-1:] in ".?!,—" and not cur[-1][2].endswith("~")) or cur[-1][2].endswith("|")):
            out.append(cur); cur = []
        cur.append(w)
        if special:
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    # merge flash chunks (single word shown < 0.45 s) into a neighbour when it fits
    i = 0
    while i < len(out):
        ch = out[i]
        if len(ch) == 1 and not ch[0][2].startswith("*") and not ch[0][2].endswith("|") and i + 1 < len(out) and out[i+1][0][0] - ch[0][0] < 0.45:
            cand = ch + out[i+1]
            if len(cand) <= 4 and text_w(" ".join(x[2] for x in cand).replace("~","").replace("|",""), CAP_FS) <= CAP_MAXW:
                out[i:i+2] = [cand]; continue
        i += 1
    for ch in out:
        for w in ch:
            w[2] = w[2].replace("~", "").replace("|", "")
    return out

def make_ass(name, c, dur, fgY, fgH, total_dur):
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Black,{CAP_FS},&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,7,4,5,40,40,0,1
Style: Title,Inter Black,60,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,3,16,0,5,30,30,0,1
Style: Credit,Inter SemiBold,30,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,2,2,5,30,30,0,1
Style: End,Inter Black,96,&H00FFFFFF,&H00FFFFFF,&H001E1EE6,&H00000000,1,0,0,0,100,100,0,0,3,26,0,5,30,30,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    lines, lh = c["title"], 78
    y0 = TITLE_C - (len(lines) - 1) * lh / 2
    for i, ln in enumerate(lines):
        col = "\\1c&H00000000&\\3c&H001AE1FF&" if i in c["hl"] else "\\1c&H00000000&\\3c&H00FFFFFF&"
        pop = f"\\fscx85\\fscy85\\t({i*60},{i*60+180},\\fscx100\\fscy100)"
        ev.append(f"Dialogue: 2,{ass_time(0)},{ass_time(total_dur)},Title,,0,0,0,,{{\\pos(540,{y0 + i * lh:.0f}){col}{pop}}}{ln}")
    ev.append(f"Dialogue: 1,{ass_time(0)},{ass_time(total_dur)},Credit,,0,0,0,,{{\\pos(540,{fgY + fgH + 40})\\alpha&H40&}}{c['credit']}")
    chs = chunk(align(c, build_words(c)))
    for ci, ch in enumerate(chs):
        cs = ch[0][0]
        nxt = chs[ci + 1][0][0] if ci + 1 < len(chs) else dur
        ce = min(max(ch[-1][1] + 0.25, ch[-1][0] + 0.4), nxt - 0.01, dur)
        line = " ".join(x[2] for x in ch)
        fs = CAP_FS
        while text_w(line, fs) > CAP_MAXW and fs > 56:
            fs -= 2
        for j, w in enumerate(ch):
            st = cs if j == 0 else max(w[0], cs)
            en = ch[j + 1][0] if j + 1 < len(ch) else ce
            if en - st < 0.05:
                continue
            parts = [f"{{\\1c{YEL}}}{x[2]}{{\\1c{WHITE}}}" if k == j else x[2] for k, x in enumerate(ch)]
            pop = "\\fscx112\\fscy112\\t(0,90,\\fscx100\\fscy100)" if j == 0 else ""
            ev.append(f"Dialogue: 3,{ass_time(st)},{ass_time(en)},Cap,,0,0,0,,{{\\pos(540,{c.get('cap_y', CAP_Y)})\\fs{fs}{pop}}}" + " ".join(parts))
    if c.get("endcard"):
        txt, d = c["endcard"]
        ev.append(f"Dialogue: 4,{ass_time(dur)},{ass_time(total_dur)},End,,0,0,0,,{{\\pos(540,{fgY + fgH/2:.0f})\\fscx140\\fscy140\\t(0,120,\\fscx100\\fscy100)}}{txt}")
    open(f"{OUT}/{name}.ass", "w").write(hdr + "\n".join(ev) + "\n")

def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)[-1])
    return I

def render(name, c):
    segs = c["segs"]; W, H, Y = c["W"], c["H"], c["Y"]
    dur = total(segs)
    end_d = c["endcard"][1] if c.get("endcard") else c.get("tail", 0)
    total_dur = dur + end_d
    fgH = round(1080 * H / W / 2) * 2
    fgY = FG_TOP
    make_ass(name, c, dur, fgY, fgH, total_dur)
    xexpr = crop_expr(keys_out(c["keys"], segs), W, Y, H, c)
    pre = f"scale={c.get('frame_w',2560)}:{c.get('frame_h',1440)}:flags=lanczos," if c.get("upscale") else ""
    n = len(segs)
    f = [f"[0:v]{pre}setsar=1,split={n}" + "".join(f"[v{i}]" for i in range(n)),
         f"[0:a]asplit={n}" + "".join(f"[a{i}]" for i in range(n))]
    for i, (s, e) in enumerate(segs):
        f.append(f"[v{i}]trim={s}:{e},setpts=PTS-STARTPTS[vs{i}]")
        f.append(f"[a{i}]atrim={s}:{e},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={e-s-0.03:.3f}:d=0.03[as{i}]")
    f.append("".join(f"[vs{i}][as{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[cv0][ca0]")
    if end_d:
        f.append(f"[cv0]tpad=stop_mode=clone:stop_duration={end_d}[cv]")
        f.append(f"[ca0]afade=t=out:st={dur-0.25:.3f}:d=0.25,apad=pad_dur={end_d}[ca]")
    else:
        f.append("[cv0]null[cv]"); f.append("[ca0]anull[ca]")
    f.append("[cv]fps=30,split=2[bgsrc][fgsrc]")
    f.append("[bgsrc]scale=854:480,crop=270:480,boxblur=14:3,scale=1080:1920,eq=brightness=-0.22:saturation=1.2[bg]")
    endfx = f",eq=saturation=0.15:brightness=-0.12:enable='gte(t,{dur:.3f})'" if c.get("endcard") else ""
    f.append(f"[fgsrc]crop={W}:{H}:'{xexpr}':{Y},scale=1080:{fgH}:flags=lanczos{endfx}[fg]")
    f.append(f"[bg][fg]overlay=0:{fgY},subtitles={OUT}/{name}.ass:fontsdir=/usr/share/fonts[outv]")
    f.append("[ca]highpass=f=70,acompressor=threshold=-24dB:ratio=2.5:attack=15:release=250:makeup=3,aresample=48000[outa]")
    open(f"{OUT}/{name}.filter.txt", "w").write(";\n".join(f))
    tmp = f"{OUT}/{name}.tmp.mp4"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", c["src"], "-filter_complex_script", f"{OUT}/{name}.filter.txt",
           "-map", "[outv]", "-map", "[outa]", "-t", f"{total_dur:.3f}", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high",
           "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", tmp.replace(".mp4", ".mov")]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(name, r.stderr[-2000:]); return
    mov = tmp.replace(".mp4", ".mov")
    I = lufs(mov)
    gain = -14.0 - I
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mov, "-c:v", "copy", "-af", f"volume={gain:.2f}dB,alimiter=limit=0.78:level=false",
                        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{OUT}/{name}.mp4"], capture_output=True, text=True)
    os.remove(mov)
    print(name, f"{total_dur:.1f}s", "pre", I, "post", lufs(f"{OUT}/{name}.mp4"), r.stderr[-500:], flush=True)

if __name__ == "__main__":
    import runpy
    spec = runpy.run_path(sys.argv[1])
    OUT = sys.argv[2]
    os.makedirs(OUT, exist_ok=True)
    for name, c in spec["CLIPS"].items():
        render(name, c)

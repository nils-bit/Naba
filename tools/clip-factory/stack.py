"""Our own stacked Short layout (default since 2026-12-17).

  0- 900  stream panel: tight crop on the streamer, punch-in zoom alternating on every cut,
          a white hook card near the top
  ~900    dark rounded credit pill on the seam: "● <Streamer>  on Twitch"
  900-1920 gameplay/background reel (muted), karaoke captions (3 words, spoken word yellow)

Usage:  python3 -I stack.py <spec.py> <outdir>

Spec keys on top of engine.py's (src, transcript, frame_w/h, chat_box, W, Y, segs, keys,
fix, extra, out_fix, tail, upscale):
  hook="He ate ALL of this before bed 😭"     sentence case, emoji OK
  streamer="ohnePixel"                        credit pill text
  bg="/path/reel.mp4", bg_start=12.0          background reel (any size; cropped to 1080x1020)
  optional: H (else W*900/1080), punch=1.08 (zoom on every other cut, 1.0 = off),
            punch_c=(x, y) source point the zoom keeps fixed (default crop centre),
            cap_y (default 1130), hook_y (default 150)
"""
import os, re, subprocess, sys, runpy
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import engine as E  # noqa: E402

TOP_H = 900
BG_Y = TOP_H
BG_H = 1920 - TOP_H
CAP_FS = 92
CAP_MAXW = 940
YEL, WHITE = "&H0019E6FF&", "&H00FFFFFF&"
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
BOLD = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
BLACK = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
EMOJI_RE = re.compile(r"([\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u2190-\u21FF])[\uFE0F\u200D]*")


def _runs(text):
    runs, pos = [], 0
    for m in EMOJI_RE.finditer(text):
        if m.start() > pos:
            runs.append(("t", text[pos:m.start()]))
        runs.append(("e", m.group(1)))
        pos = m.end()
    if pos < len(text):
        runs.append(("t", text[pos:]))
    return runs


def _emoji(ch, h):
    im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((0, 0), ch, font=ImageFont.truetype(EMOJI_FONT, 109), embedded_color=True)
    im = im.crop(im.getbbox() or (0, 0, 1, 1))
    return im.resize((max(1, int(im.width * h / im.height)), h), Image.LANCZOS)


def hook_card(text, path, size=50, maxw=900):
    """White rounded card with black text (+ colour emoji), drop shadow. Returns (w, h)."""
    font = ImageFont.truetype(BOLD, size)
    eh = int(size * 1.1)
    parts, tw = [], 0
    for kind, s in _runs(text):
        if kind == "t":
            w = int(font.getlength(s)); parts.append((kind, s, w))
        else:
            im = _emoji(s, eh); w = im.width + 6; parts.append((kind, im, w))
        tw += w
    padx, pady = 34, 22
    if tw + 2 * padx > maxw and size > 34:
        return hook_card(text, path, size - 2, maxw)
    cw, ch = tw + 2 * padx, eh + 2 * pady
    W, H = cw + 40, ch + 40
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((20, 26, 20 + cw, 26 + ch), 26, fill=(0, 0, 0, 150))
    out = shadow.filter(ImageFilter.GaussianBlur(8))
    card = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    d.rounded_rectangle((20, 20, 20 + cw, 20 + ch), 26, fill=(255, 255, 255, 255))
    x = 20 + padx
    ty = 20 + pady + (eh - size) // 2 - int(size * 0.14)
    for kind, obj, w in parts:
        if kind == "t":
            d.text((x, ty), obj, font=font, fill=(10, 10, 10, 255))
        else:
            card.alpha_composite(obj, (x + 3, 20 + pady))
        x += w
    out = Image.alpha_composite(out, card)
    out.save(path)
    return W, H


def credit_pill(streamer, path):
    f1, f2 = ImageFont.truetype(BLACK, 34), ImageFont.truetype(BOLD, 30)
    a, b = streamer, "  on Twitch"
    w1, w2 = int(f1.getlength(a)), int(f2.getlength(b))
    dot, padx, h = 18, 26, 64
    cw = padx + dot + 14 + w1 + w2 + padx
    im = Image.new("RGBA", (cw, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, cw - 1, h - 1), h // 2, fill=(14, 14, 18, 225), outline=(255, 255, 255, 60), width=2)
    cy = h // 2
    d.ellipse((padx, cy - dot // 2, padx + dot, cy + dot // 2), fill=(145, 70, 255, 255))
    x = padx + dot + 14
    d.text((x, cy), a, font=f1, fill=(255, 255, 255, 255), anchor="lm")
    d.text((x + w1, cy + 1), b, font=f2, fill=(190, 190, 200, 255), anchor="lm")
    im.save(path)
    return cw, h


def chunk3(words, gap=0.55, min_dur=0.30):
    out, cur = [], []
    for w in words:
        line = " ".join(x[2] for x in cur + [w]).replace("~", "").replace("|", "")
        if cur and (len(cur) >= 3 or w[0] - cur[-1][1] > gap or w[2].startswith("*")
                    or E.text_w(line, CAP_FS) > CAP_MAXW
                    or (cur[-1][2][-1:] in ".?!,—" and not cur[-1][2].endswith("~")) or cur[-1][2].endswith("|")):
            out.append(cur); cur = []
        cur.append(w)
    if cur:
        out.append(cur)
    # never leave a caption shorter than min_dur: merge it into the next one when it fits
    i = 0
    while i < len(out) - 1:
        span = out[i + 1][0][0] - out[i][0][0]
        cand = out[i] + out[i + 1]
        if span < min_dur and len(cand) <= 4 and E.text_w(" ".join(x[2] for x in cand), 76) <= CAP_MAXW:
            out[i:i + 2] = [cand]; continue
        i += 1
    # a very short last caption (clip ends right after it) joins the one before
    if len(out) > 1 and words and words[-1][1] - out[-1][0][0] < min_dur + 0.1:
        cand = out[-2] + out[-1]
        if len(cand) <= 4 and E.text_w(" ".join(x[2] for x in cand), 76) <= CAP_MAXW:
            out[-2:] = [cand]
    for ch in out:
        for w in ch:
            w[2] = w[2].replace("~", "").replace("|", "")
    return out


def make_ass(name, c, dur, out):
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Black,{CAP_FS},&H00FFFFFF,&H00FFFFFF,&H00000000,&H78000000,1,0,0,0,100,100,3,0,1,7,4,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    chs = chunk3(E.align(c, E.build_words(c)))
    cy = c.get("cap_y", 1130)
    for ci, ch in enumerate(chs):
        cs = ch[0][0]
        nxt = chs[ci + 1][0][0] if ci + 1 < len(chs) else dur
        ce = min(max(ch[-1][1] + 0.25, cs + 0.45), nxt - 0.01, dur)
        line = " ".join(x[2] for x in ch)
        fs = CAP_FS
        while E.text_w(line, fs) > CAP_MAXW and fs > 60:
            fs -= 2
        for j, w in enumerate(ch):
            st = cs if j == 0 else max(w[0], cs)
            en = ch[j + 1][0] if j + 1 < len(ch) else ce
            if en - st < 0.04:
                continue
            parts = [f"{{\\1c{YEL}}}{x[2]}{{\\1c{WHITE}}}" if k == j else x[2] for k, x in enumerate(ch)]
            pop = "\\fscx110\\fscy110\\t(0,90,\\fscx100\\fscy100)" if j == 0 else ""
            ev.append(f"Dialogue: 3,{E.ass_time(st)},{E.ass_time(en)},Cap,,0,0,0,,{{\\pos(540,{cy})\\fs{fs}{pop}}}" + "\\h".join(parts))
    open(f"{out}/{name}.ass", "w").write(hdr + "\n".join(ev) + "\n")


def render(name, c, out):
    segs, W, Y = c["segs"], c["W"], c["Y"]
    H = c.get("H") or round(W * TOP_H / 1080 / 2) * 2
    fw, fh = c.get("frame_w", 2560), c.get("frame_h", 1440)
    dur = E.total(segs)
    total_dur = dur + c.get("tail", 0)
    make_ass(name, c, dur, out)
    hw, hh = hook_card(c["hook"], f"{out}/{name}.hook.png")
    pw, ph = credit_pill(c["streamer"], f"{out}/{name}.pill.png")
    xexpr = E.crop_expr(E.keys_out(c["keys"], segs), W, Y, H, c)
    z = c.get("punch", 1.08)
    px, py = c.get("punch_c", (None, None))
    pre = f"scale={fw}:{fh}:flags=lanczos," if c.get("upscale") else ""
    n = len(segs)
    f = [f"[0:v]{pre}setsar=1,split={n}" + "".join(f"[v{i}]" for i in range(n)),
         f"[0:a]asplit={n}" + "".join(f"[a{i}]" for i in range(n))]
    for i, (s, e) in enumerate(segs):
        zoom = ""
        if i % 2 == 1 and z > 1.0:
            cx = px if px is not None else (fw / 2)
            cyy = py if py is not None else (Y + H / 2)
            zoom = (f",crop={fw / z:.0f}:{fh / z:.0f}:{cx * (1 - 1 / z):.0f}:{cyy * (1 - 1 / z):.0f}"
                    f",scale={fw}:{fh}:flags=lanczos,setsar=1")
        f.append(f"[v{i}]trim={s}:{e},setpts=PTS-STARTPTS{zoom}[vs{i}]")
        f.append(f"[a{i}]atrim={s}:{e},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={e - s - 0.03:.3f}:d=0.03[as{i}]")
    f.append("".join(f"[vs{i}][as{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[cv0][ca0]")
    if c.get("tail"):
        f.append(f"[cv0]tpad=stop_mode=clone:stop_duration={c['tail']}[cv]")
        f.append(f"[ca0]apad=pad_dur={c['tail']}[ca]")
    else:
        f.append("[cv0]null[cv]"); f.append("[ca0]anull[ca]")
    f.append(f"[cv]fps=30,crop={W}:{H}:'{xexpr}':{Y},scale=1080:{TOP_H}:flags=lanczos,unsharp=5:5:0.6,setsar=1[top]")
    f.append(f"[1:v]fps=30,scale=1080:{BG_H}:force_original_aspect_ratio=increase,crop=1080:{BG_H},setsar=1[bot]")
    f.append(f"color=c=black:s=1080x1920:r=30:d={total_dur:.3f}[base]")
    f.append("[base][top]overlay=0:0:shortest=1[t1]")
    f.append(f"[t1][bot]overlay=0:{BG_Y}:shortest=1[t2]")
    f.append(f"[t2][2:v]overlay={(1080 - hw) // 2}:{c.get('hook_y', 150) - 20}[t3]")
    f.append(f"[t3][3:v]overlay={(1080 - pw) // 2}:{TOP_H - ph // 2}[t4]")
    f.append(f"[t4]subtitles={out}/{name}.ass:fontsdir=/usr/share/fonts[outv]")
    f.append("[ca]highpass=f=70,acompressor=threshold=-24dB:ratio=2.5:attack=15:release=250:makeup=3,aresample=48000[outa]")
    open(f"{out}/{name}.filter.txt", "w").write(";\n".join(f))
    mov = f"{out}/{name}.tmp.mov"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", c["src"],
           "-stream_loop", "-1", "-ss", f"{c.get('bg_start', 0):.2f}", "-i", c["bg"],
           "-loop", "1", "-i", f"{out}/{name}.hook.png", "-loop", "1", "-i", f"{out}/{name}.pill.png",
           "-filter_complex_script", f"{out}/{name}.filter.txt", "-map", "[outv]", "-map", "[outa]",
           "-t", f"{total_dur:.3f}", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high",
           "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", mov]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(name, r.stderr[-2000:]); return
    I = E.lufs(mov)
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mov, "-c:v", "copy",
                        "-af", f"volume={-14.0 - I:.2f}dB,alimiter=limit=0.78:level=false",
                        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", f"{out}/{name}.mp4"],
                       capture_output=True, text=True)
    os.remove(mov)
    print(name, f"{total_dur:.1f}s", "pre", I, "post", E.lufs(f"{out}/{name}.mp4"), r.stderr[-500:], flush=True)


if __name__ == "__main__":
    spec = runpy.run_path(sys.argv[1])
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    for name, c in spec["CLIPS"].items():
        render(name, c, out)

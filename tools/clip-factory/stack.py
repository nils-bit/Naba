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
  lead=[("NO,", 3.56, 3.39)]                   optional: show that caption from 3.39 (a cut), all white,
                                              and light its first word at 3.56 when it is spoken
  min_hl=0.08                                 optional: shortest word highlight (default 0.12 s); lower it for fast talkers
  cap_fs=76, cap_maxw=900                     optional: caption font size and max line width
  other=[(t0, t1)]                            optional: output time ranges spoken by someone off camera
                                              (italic captions with a gold highlight)
  pill_y=924                                  optional: pill top in output px (default: on the seam;
                                              move it below when the mouth sits low in the panel)
  bg="/path/reel.mp4", bg_start=12.0          background reel (any size; cropped to 1080x1020)
  optional: H (else W*900/1080), punch=1.08 (zoom on every other cut, 1.0 = off),
            punch_segs=[...] (seg indices to zoom instead of every other one, e.g. to keep
            a very short seg from flashing the zoom in and out),
            punch_c=(x, y) source point the zoom keeps fixed (default crop centre),
            punch_z={seg: zoom}, punch_cs={seg: (x, y)} per-seg zoom and fixed point (e.g. to
            tighten one wide seg where the streamer leans back),
            cap_y (default 1130), hook_y (default 150), cap_maxw (caption line width, default 940)
  blur_boxes=[(0, 0, 780, 330, 60)]           optional: blur source boxes (frame px) that no crop can avoid; 5th value feathers inner edges
  hook_until=8.2                              optional: fade the hook card out at this output time
                                              (when the streamer stands up into the card's place)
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
GREEN = "&H0047F23A&"  # default spoken-word colour: reads on yellow coins and train windows
MIN_HL = 0.12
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


def _line_parts(text, font, eh):
    parts, tw = [], 0
    for kind, s in _runs(text):
        if kind == "t":
            w = int(font.getlength(s)); parts.append((kind, s, w))
        else:
            im = _emoji(s, eh); w = im.width + 6; parts.append((kind, im, w))
        tw += w
    return parts, tw


def hook_card(text, path, size=60, maxw=960):
    """White rounded card with black text (+ colour emoji), drop shadow; wraps to two
    balanced lines before it shrinks the font. Returns (w, h)."""
    font = ImageFont.truetype(BOLD, size)
    eh = int(size * 1.1)
    padx, pady, gap = 36, 22, int(size * 0.18)
    lines = [text]
    if _line_parts(text, font, eh)[1] + 2 * padx > maxw:
        words = text.split(" ")
        best = None
        for k in range(1, len(words)):
            l1, l2 = " ".join(words[:k]), " ".join(words[k:])
            wmax = max(_line_parts(l1, font, eh)[1], _line_parts(l2, font, eh)[1])
            if best is None or wmax < best[0]:
                best = (wmax, [l1, l2])
        lines = best[1]
    laid = [_line_parts(l, font, eh) for l in lines]
    tw = max(w for _, w in laid)
    if tw + 2 * padx > maxw and size > 34:
        return hook_card(text, path, size - 2, maxw)
    cw, ch = tw + 2 * padx, len(laid) * eh + (len(laid) - 1) * gap + 2 * pady
    W, H = cw + 40, ch + 40
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((20, 26, 20 + cw, 26 + ch), 28, fill=(0, 0, 0, 150))
    out = shadow.filter(ImageFilter.GaussianBlur(8))
    card = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    d.rounded_rectangle((20, 20, 20 + cw, 20 + ch), 28, fill=(255, 255, 255, 255))
    for li, (parts, lw) in enumerate(laid):
        x = 20 + padx + (tw - lw) // 2
        top = 20 + pady + li * (eh + gap)
        ty = top + (eh - size) // 2 - int(size * 0.14)
        for kind, obj, w in parts:
            if kind == "t":
                d.text((x, ty), obj, font=font, fill=(10, 10, 10, 255))
            else:
                card.alpha_composite(obj, (x + 3, top))
            x += w
    out = Image.alpha_composite(out, card)
    out.save(path)
    return W, H


def credit_pill(streamer, path):
    f1, f2 = ImageFont.truetype(BLACK, 39), ImageFont.truetype(BOLD, 34)
    a, b = streamer, "  on Twitch"
    w1, w2 = int(f1.getlength(a)), int(f2.getlength(b))
    dot, padx, h = 20, 30, 74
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
        if cur and ((len(cur) >= 3 and not (len(cur) == 3 and cur[-1][2].endswith("~"))) or w[0] - cur[-1][1] > gap or w[2].startswith("*")
                    or (E.text_w(line, CAP_FS) > CAP_MAXW and not cur[-1][2].endswith("~"))  # ~ glue wins; make_ass shrinks the font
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
        if (span < min_dur and len(cand) <= 4 and E.text_w(" ".join(x[2] for x in cand), CAP_FS) <= CAP_MAXW
                and out[i][-1][2].rstrip("~|")[-1:] not in ".?!"):  # never join two sentences
            out[i:i + 2] = [cand]; continue
        i += 1
    # a very short last caption (clip ends right after it) joins the one before
    # (never across a sentence end: a closing one-word tag like "LITERALLY." stays on its own)
    if len(out) > 1 and words and words[-1][1] - out[-1][0][0] < min_dur + 0.1 and out[-2][-1][2].rstrip("~|")[-1:] not in ".?!":
        cand = out[-2] + out[-1]
        if len(cand) <= 4 and E.text_w(" ".join(x[2] for x in cand), CAP_FS) <= CAP_MAXW:
            out[-2:] = [cand]
    for ch in out:
        for w in ch:
            w[2] = w[2].replace("~", "").replace("|", "")
    return out


def make_ass(name, c, dur, out):
    global CAP_MAXW, CAP_FS
    CAP_MAXW = c.get("cap_maxw", CAP_MAXW)  # keep lines clear of the Shorts buttons on the right
    CAP_FS = c.get("cap_fs", CAP_FS)  # one size for every line: a smaller cap_fs keeps 3-word lines from shrinking
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter Black,{CAP_FS},&H00FFFFFF,&H00FFFFFF,&H00000000,&H78000000,1,0,0,0,100,100,1,0,1,7,4,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    chs = chunk3(E.align(c, E.build_words(c)))
    cy = c.get("cap_y", 1130)
    # lead: (word, its output time, show time) shows a caption from show time (e.g. on a cut)
    # with every word white, and lights the first word only when it is spoken
    def show_t(ch):
        for txt, t, sh in c.get("lead", []):
            if ch[0][2].replace("~", "").replace("|", "") == txt and abs(ch[0][0] - t) < 0.2:
                return min(sh, ch[0][0])
        return ch[0][0]
    for ci, ch in enumerate(chs):
        cs = ch[0][0]
        sh = show_t(ch)
        nxt = show_t(chs[ci + 1]) if ci + 1 < len(chs) else dur
        ce = min(max(ch[-1][1] + 0.25, cs + 0.45), nxt, dur)
        # hold: (first word, its output time, until) keeps a row up over a drawn-out sound
        for txt, t, until in c.get("hold", []):
            if ch[0][2].replace("~", "").replace("|", "") == txt and abs(cs - t) < 0.2:
                ce = min(max(ce, until), nxt, dur)
        if nxt - ce < 0.25:  # bridge short blank gaps so captions never flicker off and on
            ce = min(nxt, dur)  # end == next start: a 10 ms gap showed one blank frame at 30 fps
        line = " ".join(x[2] for x in ch)
        fs = CAP_FS
        while E.text_w(line, fs) > CAP_MAXW and fs > 60:
            fs -= 2
        # highlight spans: word starts, each at least MIN_HL long (borrowing from the next word)
        hs = [cs] + [max(w[0], cs) for w in ch[1:]] + [ce]
        mh = min(c.get("min_hl", MIN_HL), (ce - cs) / len(ch))  # a fast line still lights every word
        for j in range(1, len(ch)):
            hs[j] = min(max(hs[j], hs[j - 1] + mh), ce - mh * (len(ch) - j))
        hl = c.get("hl_color", GREEN)
        # other=[(t0, t1)] output times spoken by someone else (off camera): italic, gold highlight
        it = ""
        if any(t0 - 0.05 <= cs < t1 for t0, t1 in c.get("other", [])):
            hl, it = "&H0000D7FF&", "\\i1"
        glow = "\\h".join(x[2] for x in ch)
        ev.append(f"Dialogue: 2,{E.ass_time(sh)},{E.ass_time(ce)},Cap,,0,0,0,,{{\\pos(540,{cy})\\fs{fs}{it}\\1a&HFF&\\3c&H000000&\\3a&H40&\\bord18\\blur12\\shad0}}" + glow)
        if cs - sh > 0.005:  # any lead, even 0.04 s: a skipped fill line left one frame of bare glow
            ev.append(f"Dialogue: 3,{E.ass_time(sh)},{E.ass_time(cs)},Cap,,0,0,0,,{{\\pos(540,{cy})\\fs{fs}{it}"
                      "\\fscx110\\fscy110\\t(0,90,\\fscx100\\fscy100)}" + "\\h".join(x[2] for x in ch))
        for j, w in enumerate(ch):
            st, en = hs[j], hs[j + 1]
            if en - st < 0.04:
                continue
            parts = [f"{{\\1c{hl}}}{x[2]}{{\\1c{WHITE}}}" if k == j else x[2] for k, x in enumerate(ch)]
            pop = "\\fscx110\\fscy110\\t(0,90,\\fscx100\\fscy100)" if j == 0 and cs - sh <= 0.005 else ""
            ev.append(f"Dialogue: 3,{E.ass_time(st)},{E.ass_time(en)},Cap,,0,0,0,,{{\\pos(540,{cy})\\fs{fs}{it}{pop}}}" + "\\h".join(parts))
    open(f"{out}/{name}.ass", "w").write(hdr + "\n".join(ev) + "\n")


def render(name, c, out):
    # snap every cut to the 30 fps output grid and take source frames at a fixed step: with
    # cuts on the 60 fps grid every other frame sits on a rounding tie in fps=30, which picks
    # frames 2-3-1 apart and makes the face judder
    rate = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                           "stream=r_frame_rate", "-of", "csv=p=0", c["src"]], capture_output=True, text=True).stdout.strip()
    num, den = (rate.split("/") + ["1"])[:2]
    src_fps = float(num) / float(den)
    step = round(src_fps / 30) if abs(src_fps / 30 - round(src_fps / 30)) < 0.01 and src_fps >= 30 else 0
    c["segs"] = [(round(s * 30) / 30, round(e * 30) / 30) for s, e in c["segs"]]
    segs, W, Y = c["segs"], c["W"], c["Y"]
    H = c.get("H") or round(W * TOP_H / 1080 / 2) * 2
    fw, fh = c.get("frame_w", 2560), c.get("frame_h", 1440)
    dur = E.total(segs)
    total_dur = dur + c.get("tail", 0)
    make_ass(name, c, dur, out)
    hw, hh = hook_card(c["hook"], f"{out}/{name}.hook.png", c.get("hook_size", 60))
    pw, ph = credit_pill(c["streamer"], f"{out}/{name}.pill.png")
    xexpr = E.crop_expr(E.keys_out(c["keys"], segs), W, Y, H, c)
    z = c.get("punch", 1.08)
    px, py = c.get("punch_c", (None, None))
    pre = f"scale={fw}:{fh}:flags=lanczos," if c.get("upscale") else ""
    n = len(segs)
    # blur_boxes: [(x, y, w, h)] in frame_w x frame_h space, blurred before any crop or zoom
    # (a stream chat that the crop cannot avoid while the streamer stands next to it)
    bb = c.get("blur_boxes", [])
    blur = ""
    for j, box in enumerate(bb):
        bx, by, bw, bh = box[:4]
        fe = box[4] if len(box) > 4 else 0  # feather (px) on the edges that do not touch the frame border
        alpha = ""
        if fe:
            ex = f"min(1,(W-1-X)/{fe})" if bx + bw < c.get("frame_w", 1920) else "1"
            ey = f"min(1,(H-1-Y)/{fe})" if by + bh < c.get("frame_h", 1080) else "1"
            alpha = f",format=yuva420p,geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='255*{ex}*{ey}'"
        blur += (f",split=2[bm{j}][bs{j}];[bs{j}]crop={bw}:{bh}:{bx}:{by},boxblur=24:2{alpha}[bx{j}];"
                 f"[bm{j}][bx{j}]overlay={bx}:{by}")
    f = [f"[0:v]{pre}setsar=1{blur},split={n}" + "".join(f"[v{i}]" for i in range(n)),
         f"[0:a]asplit={n}" + "".join(f"[a{i}]" for i in range(n))]
    for i, (s, e) in enumerate(segs):
        zoom = ""
        zoomed = (i in c["punch_segs"]) if "punch_segs" in c else (i % 2 == 1)
        zi = c.get("punch_z", {}).get(i, z if zoomed else 1.0)
        if zi > 1.0:
            qx, qy = c.get("punch_cs", {}).get(i, (px, py))
            cx = qx if qx is not None else (fw / 2)
            cyy = qy if qy is not None else (Y + H / 2)
            zoom = (f",crop={fw / zi:.0f}:{fh / zi:.0f}:{cx * (1 - 1 / zi):.0f}:{cyy * (1 - 1 / zi):.0f}"
                    f",scale={fw}:{fh}:flags=lanczos,setsar=1")
        if step:
            a, b = round(s * 30) * step, round(e * 30) * step
            f.append(f"[v{i}]trim=start_frame={a}:end_frame={b},select='not(mod(n,{step}))',"
                     f"setpts=N/30/TB{zoom}[vs{i}]")
        else:
            f.append(f"[v{i}]trim={s}:{e},setpts=PTS-STARTPTS{zoom}[vs{i}]")
        # no fades where a seg follows on directly in the source (a punch-in cut): they dip mid-word
        fin = "" if i > 0 and abs(segs[i - 1][1] - s) < 1e-3 else ",afade=t=in:d=0.02"
        fout = "" if i + 1 < n and abs(segs[i + 1][0] - e) < 1e-3 else f",afade=t=out:st={e - s - 0.03:.3f}:d=0.03"
        f.append(f"[a{i}]atrim={s}:{e},asetpts=PTS-STARTPTS{fin}{fout}[as{i}]")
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
    hu = c.get("hook_until")  # optional: hide the hook card after this output time (s), with a short fade
    if hu:
        f.append(f"[2:v]format=rgba,fade=t=out:st={hu - 0.2:.3f}:d=0.2:alpha=1[hk]")
        f.append(f"[t2][hk]overlay={(1080 - hw) // 2}:{c.get('hook_y', 150) - 20}:eof_action=pass[t3]")
    else:
        f.append(f"[t2][2:v]overlay={(1080 - hw) // 2}:{c.get('hook_y', 150) - 20}[t3]")
    f.append(f"[t3][3:v]overlay={(1080 - pw) // 2}:{c.get('pill_y', TOP_H - ph // 2)}[t4]")
    f.append(f"[t4]subtitles={out}/{name}.ass:fontsdir=/usr/share/fonts[outv]")
    hp = c.get("highpass", 90)  # 4th-order low cut; raise it (e.g. 130) for a mic with desk rumble
    f.append(f"[ca]highpass=f={hp}:poles=2,highpass=f={hp}:poles=2,acompressor={c.get("comp", "threshold=-24dB:ratio=2.5:attack=15:release=250:makeup=3")},aresample=48000[outa]")
    open(f"{out}/{name}.filter.txt", "w").write(";\n".join(f))
    mov = f"{out}/{name}.tmp.mov"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", c["src"],
           "-stream_loop", "-1", "-ss", f"{c.get('bg_start', 0):.2f}", "-i", c["bg"],
           "-loop", "1", "-i", f"{out}/{name}.hook.png", "-loop", "1", "-i", f"{out}/{name}.pill.png",
           "-filter_complex_script", f"{out}/{name}.filter.txt", "-map", "[outv]", "-map", "[outa]",
           "-t", f"{total_dur:.3f}", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
           "-pix_fmt", "yuv420p", "-c:a", "pcm_s16le", mov]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(name, r.stderr[-2000:]); return
    I = E.lufs(mov)
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mov, "-c:v", "copy",
                        "-af", f"volume={-14.0 - I:.2f}dB,alimiter=limit={c.get("limit", 0.7)}:attack=1:release=50:level=false",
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

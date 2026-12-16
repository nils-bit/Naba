"""Split-screen Short: stream clip on top, brand bar, looping "satisfying" background
(driving POV or slime/ASMR) below, with big one-or-two-word captions on the background.

Usage:  python3 -I split.py <spec.py> <outdir>

Spec keys on top of engine.py's (src, transcript, frame_w/h, chat_box, W, Y, segs, keys,
fix, extra, out_fix, tail, upscale):
  hook="Bro just ended his stream 😭💔"   sentence-case hook over the stream panel (emoji OK)
  platform="TWITCH", channel_url="TWITCH.TV/KAICENAT"   brand bar text
  bg="/path/drive_reel.mp4", bg_start=12.0               background reel (1080x980, no audio)
  optional: H (else W*860/1080), cap_y (default 1035), hook_y (default 760),
            cap_colors (ASS BGR list; drop pink on the pink slime reel)
"""
import os, re, subprocess, sys, runpy
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import engine as E  # noqa: E402

TOP_H = 860           # stream panel 0..860
BAR_H = 80            # brand bar 860..940
BG_Y = TOP_H + BAR_H  # background 940..1920
BG_H = 1920 - BG_Y    # 980
CAP_FS = 112
CAP_MAXW = 980
COLORS = ["&H00C42AE6&", "&H001AE1FF&", "&H0047F23A&", "&H00FFFFFF&"]  # pink, yellow, green, white (BGR)
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
HOOK_FONT = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
EMOJI_RE = re.compile(r"([\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u2190-\u21FF])[\uFE0F\u200D]*")


def hook_png(text, path, size=58):
    """Render the hook line (text + colour emoji) to a transparent 1080-wide PNG."""
    font = ImageFont.truetype(HOOK_FONT, size)
    efont = ImageFont.truetype(EMOJI_FONT, 109)
    eh = int(size * 1.15)
    runs, pos = [], 0
    for m in EMOJI_RE.finditer(text):
        if m.start() > pos:
            runs.append(("t", text[pos:m.start()]))
        runs.append(("e", m.group(1)))
        pos = m.end()
    if pos < len(text):
        runs.append(("t", text[pos:]))

    def emoji_img(ch):
        im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((0, 0), ch, font=efont, embedded_color=True)
        im = im.crop(im.getbbox() or (0, 0, 1, 1))
        return im.resize((int(im.width * eh / im.height), eh), Image.LANCZOS)

    parts, wsum = [], 0
    for kind, s in runs:
        if kind == "t":
            w = int(font.getlength(s)); parts.append((kind, s, w)); wsum += w
        else:
            im = emoji_img(s); parts.append((kind, im, im.width + 4)); wsum += im.width + 4
    scale = min(1.0, 1000 / max(wsum, 1))
    if scale < 1.0:
        return hook_png(text, path, int(size * scale))
    H = eh + 40
    base = Image.new("RGBA", (1080, H), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (1080, H), (0, 0, 0, 0))
    d, ds = ImageDraw.Draw(base), ImageDraw.Draw(shadow)
    x = (1080 - wsum) // 2
    ty = 20 + (eh - size) // 2 - int(size * 0.12)
    for kind, obj, w in parts:
        if kind == "t":
            ds.text((x + 2, ty + 3), obj, font=font, fill=(0, 0, 0, 230))
            d.text((x, ty), obj, font=font, fill=(255, 255, 255, 255))
        else:
            base.alpha_composite(obj, (x + 2, 20))
        x += w
    shadow = shadow.filter(ImageFilter.GaussianBlur(4))
    out = Image.alpha_composite(shadow, base)
    out.save(path)
    return H


def chunk2(words, gap=0.5):
    """One or two words per caption, like the reference."""
    out, cur = [], []
    for w in words:
        line = " ".join(x[2] for x in cur + [w]).replace("~", "").replace("|", "")
        brk = cur and (len(cur) >= 2 or w[0] - cur[-1][1] > gap or w[2].startswith("*")
                       or E.text_w(line, CAP_FS) > CAP_MAXW
                       or (cur[-1][2][-1:] in ".?!,—" and not cur[-1][2].endswith("~")) or cur[-1][2].endswith("|"))
        if brk:
            out.append(cur); cur = []
        cur.append(w)
    if cur:
        out.append(cur)
    for ch in out:
        for w in ch:
            w[2] = w[2].replace("~", "").replace("|", "")
    return out


def make_ass(name, c, dur, total_dur, out):
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Big,Inter Black,{CAP_FS},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,9,5,5,40,40,0,1
Style: Box,Inter Black,10,&H00000000,&H00000000,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: Plat,Inter Black,70,&H00FF4691,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1
Style: Url,Inter Black,34,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,1,0,1,0,0,6,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    T0, T1 = E.ass_time(0), E.ass_time(total_dur)
    ev = [f"Dialogue: 1,{T0},{T1},Box,,0,0,0,,{{\\pos(0,{TOP_H})\\p1}}m 0 0 l 1080 0 1080 {BAR_H} 0 {BAR_H}{{\\p0}}",
          f"Dialogue: 2,{T0},{T1},Plat,,0,0,0,,{{\\pos(56,{TOP_H + BAR_H // 2 + 2})}}{c.get('platform', 'TWITCH')}",
          f"Dialogue: 2,{T0},{T1},Url,,0,0,0,,{{\\pos(1030,{TOP_H + BAR_H // 2 + 2})}}{c['channel_url']}"]
    chs = chunk2(E.align(c, E.build_words(c)))
    cy = c.get("cap_y", 1035)
    for ci, ch in enumerate(chs):
        cs = ch[0][0]
        nxt = chs[ci + 1][0][0] if ci + 1 < len(chs) else dur
        ce = min(max(ch[-1][1] + 0.2, cs + 0.35), nxt - 0.01, dur)
        if ce - cs < 0.08:
            continue
        line = " ".join(x[2] for x in ch)
        fs = CAP_FS
        while E.text_w(line, fs) > CAP_MAXW and fs > 70:
            fs -= 4
        cols = c.get("cap_colors", COLORS)
        col = cols[ci % len(cols)]
        ev.append(f"Dialogue: 3,{E.ass_time(cs)},{E.ass_time(ce)},Big,,0,0,0,,"
                  f"{{\\pos(540,{cy})\\fs{fs}\\1c{col}\\fscx118\\fscy118\\t(0,80,\\fscx100\\fscy100)}}{line}")
    open(f"{out}/{name}.ass", "w").write(hdr + "\n".join(ev) + "\n")


def render(name, c, out):
    segs, W, Y = c["segs"], c["W"], c["Y"]
    H = c.get("H") or round(W * TOP_H / 1080 / 2) * 2
    dur = E.total(segs)
    total_dur = dur + c.get("tail", 0)
    make_ass(name, c, dur, total_dur, out)
    hook_png(c["hook"], f"{out}/{name}.hook.png")
    xexpr = E.crop_expr(E.keys_out(c["keys"], segs), W, Y, H, c)
    pre = f"scale={c.get('frame_w', 2560)}:{c.get('frame_h', 1440)}:flags=lanczos," if c.get("upscale") else ""
    n = len(segs)
    f = [f"[0:v]{pre}setsar=1,split={n}" + "".join(f"[v{i}]" for i in range(n)),
         f"[0:a]asplit={n}" + "".join(f"[a{i}]" for i in range(n))]
    for i, (s, e) in enumerate(segs):
        f.append(f"[v{i}]trim={s}:{e},setpts=PTS-STARTPTS[vs{i}]")
        f.append(f"[a{i}]atrim={s}:{e},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={e - s - 0.03:.3f}:d=0.03[as{i}]")
    f.append("".join(f"[vs{i}][as{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[cv0][ca0]")
    if c.get("tail"):
        f.append(f"[cv0]tpad=stop_mode=clone:stop_duration={c['tail']}[cv]")
        f.append(f"[ca0]afade=t=out:st={dur - 0.25:.3f}:d=0.25,apad=pad_dur={c['tail']}[ca]")
    else:
        f.append("[cv0]null[cv]"); f.append("[ca0]anull[ca]")
    f.append(f"[cv]fps=30,crop={W}:{H}:'{xexpr}':{Y},scale=1080:{TOP_H}:flags=lanczos,setsar=1[top]")
    f.append(f"[1:v]fps=30,scale=1080:{BG_H}:force_original_aspect_ratio=increase,crop=1080:{BG_H},setsar=1[bot]")
    f.append(f"color=c=black:s=1080x1920:r=30:d={total_dur:.3f}[base]")
    f.append(f"[base][top]overlay=0:0:shortest=1[t1]")
    f.append(f"[t1][bot]overlay=0:{BG_Y}:shortest=1[t2]")
    f.append(f"[t2][2:v]overlay=0:{c.get('hook_y', 760)}-h/2[t3]")
    f.append(f"[t3]subtitles={out}/{name}.ass:fontsdir=/usr/share/fonts[outv]")
    f.append("[ca]highpass=f=70,acompressor=threshold=-24dB:ratio=2.5:attack=15:release=250:makeup=3,aresample=48000[outa]")
    open(f"{out}/{name}.filter.txt", "w").write(";\n".join(f))
    mov = f"{out}/{name}.tmp.mov"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", c["src"],
           "-stream_loop", "-1", "-ss", f"{c.get('bg_start', 0):.2f}", "-i", c["bg"],
           "-loop", "1", "-i", f"{out}/{name}.hook.png",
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

"""Blur and darken everything behind the streamer inside a facecam region, to hide
desktop windows, overlays and clutter behind their head.

Usage: python3 -I bgblur.py <src.mp4> <out.mp4> <x> <y> <w> <h> [model.tflite]

Writes a copy of the full source with only that region changed (audio copied), so the
spec can point `src` at the output and keep its crop numbers. Model: mediapipe
selfie_multiclass_256x256.tflite (see PLAYBOOK.md for the download URL).
"""
import os, subprocess, sys
import warnings
import numpy as np, cv2
warnings.filterwarnings("ignore", category=RuntimeWarning)
import mediapipe as mp

src, out = sys.argv[1], sys.argv[2]
x, y, w, h = map(int, sys.argv[3:7])
w -= w % 2; h -= h % 2
model = sys.argv[7] if len(sys.argv) > 7 else "/tmp/clipwork/models/selfie_multiclass_256x256.tflite"
ERODE, FEATHER, DARK = 5, 3, 0.62  # matte erosion (px), edge feather (sigma), background brightness
DEBUG = {int(v) for v in os.environ.get("BGBLUR_DEBUG", "").split(",") if v}
HOLE = 0.004  # enclosed holes smaller than this share of the region are filled
fps = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate",
                      "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip()
opts = mp.tasks.vision.ImageSegmenterOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=model),
    running_mode=mp.tasks.vision.RunningMode.IMAGE, output_confidence_masks=True)
seg = mp.tasks.vision.ImageSegmenter.create_from_options(opts)
FACE = None


def person_conf(f):
    global FACE
    res = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(f)))
    FACE = cv2.resize(res.confidence_masks[3].numpy_view(), (w, h))  # 3 = face skin
    return cv2.resize(1.0 - res.confidence_masks[0].numpy_view(), (w, h))  # 0 = background class


# clean plate: the desktop behind a streamer barely moves, so the per-pixel median of the
# background over the clip tells a real hole in the person (differs from the plate) from a
# gap between fingers or arm and head (shows the plate)
smp = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"crop={w}:{h}:{x}:{y},fps=3", "-f", "rawvideo",
                      "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
smp = np.frombuffer(smp, np.uint8).reshape(-1, h, w, 3)
bgm = np.stack([person_conf(fr) < 0.2 for fr in smp])
plate = np.full((h, w, 3), np.nan, np.float32)
for r0 in range(0, h, 40):
    blk = smp[:, r0:r0 + 40].astype(np.float32)
    blk[~bgm[:, r0:r0 + 40]] = np.nan
    with np.errstate(all="ignore"):
        plate[r0:r0 + 40] = np.nanmedian(blk, axis=0)
known = ~np.isnan(plate[..., 0])
# where the person always sits the plate is unknown: fill it from its surroundings, so a
# gap that opens there (a finger loop by the ear) is still recognised as background
plate_raw = cv2.inpaint(np.nan_to_num(plate).clip(0, 255).astype(np.uint8), (~known).astype(np.uint8), 9,
                        cv2.INPAINT_TELEA).astype(np.float32)
known[:] = True
plate = cv2.GaussianBlur(plate_raw, (0, 0), 2)
del smp, bgm
rd = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"crop={w}:{h}:{x}:{y}", "-f", "rawvideo",
                       "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
tmp = out + ".region.mp4"
wr = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}",
                       "-r", fps, "-i", "-", "-c:v", "libx264", "-crf", "12", "-preset", "fast", "-pix_fmt", "yuv420p", tmp],
                      stdin=subprocess.PIPE)
prev, n = None, 0
while True:
    buf = rd.stdout.read(w * h * 3)
    if len(buf) < w * h * 3:
        break
    f = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
    person = person_conf(f)
    # how far each pixel is from the clean plate (large where something is in front of it)
    pd = np.abs(cv2.GaussianBlur(f, (0, 0), 2).astype(np.float32) - plate).mean(2)
    pd[~known] = 255
    prev = person if prev is None else 0.55 * person + 0.45 * prev  # damp flicker
    # tighter matte: higher threshold, eroded by a few px and feathered, so no halo of the
    # sharp original background (window edges, wall) survives around hair and hands
    core = np.clip((prev - 0.35) / 0.3, 0, 1).astype(np.float32)
    core = cv2.erode(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ERODE, ERODE)))
    # flat near-white UI (window bars, status lines) is never part of a person, even when the
    # segmenter glues it to a hand: push it to the background
    mn, mx = f.min(2).astype(np.int16), f.max(2).astype(np.int16)
    white = ((mn > 205) & (mx - mn < 12)).astype(np.uint8)
    white = cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    white = cv2.dilate(white, np.ones((9, 9), np.uint8)).astype(np.float32)
    # neutral grey wall/monitor patches the segmenter half-believes are person (motion-blurred
    # hands): drop them where its confidence is not high; teeth and eyes (high confidence) stay
    neutral = ((mn > 105) & (mx - mn < 16)).astype(np.uint8)
    neutral = cv2.morphologyEx(neutral, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    neutral = cv2.dilate(neutral, np.ones((5, 5), np.uint8)).astype(np.float32) * (prev < 0.9)
    core = core * (1 - white) * (1 - neutral)
    # small enclosed holes in the person (a highlight on a hand the segmenter doubts) would show
    # the dark blurred background as a grey blot: fill them back with the sharp source
    inv = (core < 0.5).astype(np.uint8)
    k, lab, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    for i in range(1, k):
        bx, by, bw, bh, area = st[i]
        if area < HOLE * w * h and bx > 0 and by > 0 and bx + bw < w and by + bh < h:
            sel = lab == i
            # fill where the segmenter is sure it is the person (a skin highlight the white-UI rule
            # cut out) or the hole is skin-coloured; a grey or white gap between fingers, where it
            # is unsure, is real background and stays blurred
            if pd[sel].mean() > 25 and (prev[sel].mean() > 0.85 or
                                        ((mx - mn)[sel].mean() > 18 and white[sel].mean() < 0.1)):
                core[sel] = 1.0
    # paper-white, colourless UI (a window seen through a finger loop) is never skin or an
    # earbud (both darker and warmer): background, even where the segmenter is confident
    ui = ((mn > 225) & (mx - mn < 9)).astype(np.uint8)
    ui = cv2.dilate(cv2.morphologyEx(ui, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((11, 11), np.uint8))
    core = core * (1 - ui.astype(np.float32))
    # blue-tinted screen content glued to a hand or ear: skin always has more red than blue and
    # the dark shirt is below the brightness floor; the face itself (eyes, glasses) is protected
    fi = f.astype(np.int16)
    blue = ((fi[..., 2] - (fi[..., 0] + fi[..., 1]) // 2 > 8) & (fi.mean(2) > 80) & (mx - mn > 22)  # real colour:
             & (FACE < 0.5)).astype(np.uint8)  # the near-white earbud cable has a cool tint but no chroma
    blue = cv2.dilate(cv2.morphologyEx(blue, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((5, 5), np.uint8))
    core = core * (1 - blue.astype(np.float32))
    # the plate showing through where the segmenter is not certain (between fingers and ear)
    shows_plate = ((pd < 20) & (prev < 0.95)).astype(np.uint8)
    shows_plate = cv2.morphologyEx(shows_plate, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)).astype(np.float32)
    core = core * (1 - shows_plate)
    m = cv2.GaussianBlur(core, (0, 0), FEATHER)[..., None]
    if DEBUG and n in DEBUG:
        np.savez(f"{out}.dbg{n}.npz", m=m[..., 0], prev=prev, pd=pd, f=f)
    # blur the clean plate where it is known, so a gap between fingers shows the same smooth
    # backdrop as its surroundings instead of a smear of the hand
    bsrc = np.where(known[..., None], plate_raw, f).astype(np.uint8)
    bg = cv2.GaussianBlur(bsrc, (0, 0), 22).astype(np.float32) * DARK
    o = (f.astype(np.float32) * m + bg * (1 - m)).astype(np.uint8)
    wr.stdin.write(o.tobytes()); n += 1
wr.stdin.close(); wr.wait(); rd.wait()
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", tmp, "-filter_complex", f"[0:v][1:v]overlay={x}:{y}[v]",
                "-map", "[v]", "-map", "0:a", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-c:a", "copy", out], check=True)
print("frames", n, "->", out)

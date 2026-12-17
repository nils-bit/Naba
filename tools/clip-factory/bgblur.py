"""Blur and darken everything behind the streamer inside a facecam region, to hide
desktop windows, overlays and clutter behind their head.

Usage: python3 -I bgblur.py <src.mp4> <out.mp4> <x> <y> <w> <h> [model.tflite]

Writes a copy of the full source with only that region changed (audio copied), so the
spec can point `src` at the output and keep its crop numbers. Model: mediapipe
selfie_multiclass_256x256.tflite (see PLAYBOOK.md for the download URL).
"""
import subprocess, sys
import numpy as np, cv2
import mediapipe as mp

src, out = sys.argv[1], sys.argv[2]
x, y, w, h = map(int, sys.argv[3:7])
w -= w % 2; h -= h % 2
model = sys.argv[7] if len(sys.argv) > 7 else "/tmp/clipwork/models/selfie_multiclass_256x256.tflite"
fps = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate",
                      "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip()
opts = mp.tasks.vision.ImageSegmenterOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path=model),
    running_mode=mp.tasks.vision.RunningMode.IMAGE, output_confidence_masks=True)
seg = mp.tasks.vision.ImageSegmenter.create_from_options(opts)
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
    res = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(f)))
    person = 1.0 - res.confidence_masks[0].numpy_view()          # 0 = background class
    person = cv2.resize(person, (w, h))
    prev = person if prev is None else 0.55 * person + 0.45 * prev  # damp flicker
    m = cv2.GaussianBlur(np.clip((prev - 0.3) / 0.4, 0, 1), (0, 0), 3)[..., None]
    bg = cv2.GaussianBlur(f, (0, 0), 18).astype(np.float32) * 0.55
    o = (f.astype(np.float32) * m + bg * (1 - m)).astype(np.uint8)
    wr.stdin.write(o.tobytes()); n += 1
wr.stdin.close(); wr.wait(); rd.wait()
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", tmp, "-filter_complex", f"[0:v][1:v]overlay={x}:{y}[v]",
                "-map", "[v]", "-map", "0:a", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-c:a", "copy", out], check=True)
print("frames", n, "->", out)

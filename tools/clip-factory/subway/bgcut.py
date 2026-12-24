"""Cut a per-clip background from the Subway Surfers reel so that it only jumps where
the top panel cuts. usage: python3 -I bgcut.py reel.mp4 spec.py clip_name out.mp4 [start_s] [avoid]
avoid: reel stretches QA flagged, e.g. "24.8:25.7,60:61" (runner off-frame, odd camera)
Reads the reel's cut list from reel.json next to reel.mp4 (written by reel.py), else from
bg_subway.json next to this script. Prints the chunks it used."""
import sys, os, json, runpy, subprocess
reel, spec, name, out = sys.argv[1:5]
start = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
jp = reel.rsplit('.', 1)[0] + '.json'
if not os.path.exists(jp): jp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bg_subway.json')
ends = json.load(open(jp))['segment_ends']
starts = [0.0] + ends[:-1]
# split the reel's segments further wherever the chasing inspector (olive coat) is on screen,
# so chunks only come from clean running
import numpy as np
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', reel, '-vf', 'fps=30,scale=108:102,format=rgb24',
                      '-f', 'rawvideo', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, 102, 108, 3).astype(np.int16)
r, g, b = v[..., 0], v[..., 1], v[..., 2]
guard = (((r > 110) & (g > 110) & (b < 80) & (abs(r - g) < 40))[:, 55:, :].sum((1, 2)) > 40)
# his cap peeks in at the bottom edge a few frames before and after: widen each sighting
guard = np.convolve(guard.astype(float), np.ones(9), 'same') > 0
# orange blasts (hoverboard crash / power-up burst) and the second after them, when the runner can vanish
burst = ((r > 200) & (g < 170) & (b < 90)).mean((1, 2)) > 0.06
for i in np.where(burst)[0]: guard[max(0, i - 9):i + 45] = True
for rng in (sys.argv[6].split(',') if len(sys.argv) > 6 and sys.argv[6] else []):
    a, b = map(float, rng.split(':')); guard[int(a * 30):int(b * 30) + 1] = True
cs, ce = [], []
for a, e in zip(starts, ends):
    t = a
    while t < e:
        while t < e and guard[min(int(t * 30), len(guard) - 1)]: t += 1 / 30
        u = t
        while u < e and not guard[min(int(u * 30), len(guard) - 1)]: u += 1 / 30
        if u - t > 0.3: cs.append(round(t + 0.1, 3)); ce.append(round(u - 0.1, 3))
        t = u
starts, ends = cs, ce
print(f'inspector or blast on screen in {guard.mean():.0%} of the reel; {len(starts)} clean segments')
c = runpy.run_path(spec)['CLIPS'][name]
durs = [round(b * 30) / 30 - round(a * 30) / 30 for a, b in c['segs']]  # same 30 fps grid as stack.py
durs[-1] += c.get('tail', 0) + 0.5  # a little spare at the end
def seg_of(t):
    for k, (a, b) in enumerate(zip(starts, ends)):
        if a <= t < b: return k
    return None
t, chunks, used = start, [], set()
k = seg_of(t)
if k is None:  # start inside a dropped stretch: move to the next clean segment
    k = next((j for j in range(len(starts)) if starts[j] >= t), 0); t = starts[k]
for d in durs:
    if t + d > ends[k] - 0.05:  # does not fit: jump to the next reel segment that can hold it
        # prefer a reel segment this clip has not used yet, so no stretch plays twice
        fits = lambda j: ends[j] - starts[j] >= d + 0.1
        order = list(range(k + 1, len(ends))) + list(range(k + 1))
        k2 = next((j for j in order if fits(j) and j not in used), None)
        if k2 is None: k2 = next(j for j in order if fits(j))
        k, t = k2, starts[k2] + 0.05
    used.add(k); chunks.append((round(t, 3), round(t + d, 3))); t += d
# a chunk that follows on directly from the previous one plays as one trim, so it never skips a frame
merged = []
for a, b in chunks:
    if merged and abs(merged[-1][1] - a) < 1e-3: merged[-1] = (merged[-1][0], b)
    else: merged.append((a, b))
chunks = merged
print('chunks', chunks)
f = ';'.join(f'[0:v]trim={a}:{b},setpts=PTS-STARTPTS[v{i}]' for i, (a, b) in enumerate(chunks))
f += ';' + ''.join(f'[v{i}]' for i in range(len(chunks))) + f'concat=n={len(chunks)}:v=1:a=0,crop=iw:ih*0.965:0:0,scale=1080:1020:flags=lanczos[v]'
# (the crop drops the power-up timer bar that can sit on the bottom edge)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', reel, '-filter_complex', f, '-map', '[v]',
                '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-an', out], check=True)

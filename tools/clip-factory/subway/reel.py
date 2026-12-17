"""Build a clean Subway Surfers background reel from bot.js recordings.
usage: python3 -I reel.py S out.mp4 dir1 [dir2 ...]
Keeps gameplay only: drops menus, tutorial prompts and the last PRE game-seconds before each crash."""
import sys, json, os, subprocess
import numpy as np
from PIL import Image
S = float(sys.argv[1]); OUT = sys.argv[2]; DIRS = sys.argv[3:]
PRE, POST, MINSEG, FPS = 1.6, 0.4, 4.0, 30
_cache = {}
def feats(path):
    if path in _cache: return _cache[path]
    a = np.asarray(Image.open(path).convert('RGB').resize((160, 195))).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx, mn = a.max(2), a.min(2)
    txt = ((r > 200) & (g > 200) & (b > 200) & (mx - mn < 45))[90:102, 40:120].sum()
    light = ((r > 220) & (g > 220) & (b > 220))[60:130, 50:110].sum()
    sat = ((mx - mn) > 150).sum()
    hud = ((r > 220) & (g > 220) & (b > 220))[3:12, 120:158].sum()  # score digits visible = running
    thumb = a[30:170].mean(2)  # gameplay area, grey
    _cache[path] = (txt, light, sat, hud, thumb)
    return _cache[path]
segs = []
for d in DIRS:
    ts = json.load(open(f'{d}/times.json')); ev = json.load(open(f'{d}/events.json'))
    gt = [(t - ts[0]) * S for t in ts]
    menus = [((e['t'] / 1000 - ts[0]) * S) for e in ev if e['e'] == 'menu' and e.get('kind') in ('saveme', 'score')]
    ok = []
    for i in range(len(ts)):
        f = feats(f'{d}/{i:06d}.jpg')
        good = f[1] <= 400 and f[2] <= 18000 and f[3] >= 15
        if any(m - PRE <= gt[i] <= m + POST for m in menus): good = False
        ok.append(good)
    # frozen game (pause, lag): 4+ consecutive near-identical frames are dropped
    th = [feats(f'{d}/{i:06d}.jpg')[4] for i in range(len(ts))]
    still = [False] + [np.abs(th[i] - th[i - 1]).mean() < 0.6 for i in range(1, len(ts))]
    i = 0
    while i < len(ts):
        if still[i]:
            j = i
            while j + 1 < len(ts) and still[j + 1]: j += 1
            if j - i + 1 >= 3:
                for k in range(max(0, i - 1), j + 1): ok[k] = False
            i = j + 1
        else: i += 1
    # crash -> save-me dialog / game over: bad stretch longer than ~0.5 s, drop PRE seconds before it (applied below)
    bad_starts = [gt[i] for i in range(1, len(ok)) if ok[i - 1] and not ok[i] and sum(1 for j in range(i, min(i + 30, len(ok))) if not ok[j]) > 20]
    # hoverboard crash = short burst of saturated explosion frames: drop 0.3 s before, 0.4 s after
    sat = [None] * len(ts)
    for i in range(len(ts)):
        if not ok[i] and feats(f'{d}/{i:06d}.jpg')[2] > 18000: sat[i] = True
    for i in range(len(ts)):
        if sat[i]:
            for k in range(len(ts)):
                if gt[i] - 0.3 <= gt[k] <= gt[i] + 0.4: ok[k] = False
    for i in range(len(ok)):
        if ok[i] and any(b - PRE <= gt[i] < b for b in bad_starts): ok[i] = False
    i = 0
    while i < len(ok):
        if ok[i]:
            j = i
            while j + 1 < len(ok) and ok[j + 1]: j += 1
            if gt[j] - gt[i] >= MINSEG: segs.append((d, i, j, gt))
            i = j + 1
        else: i += 1
cuts, t = [], 0.0
for d, i, j, g in segs:
    t += int((g[j] - g[i]) * FPS + 1e-9 + 1) / FPS; cuts.append(round(t, 3))
json.dump({'S': S, 'segment_ends': cuts}, open(OUT.rsplit('.', 1)[0] + '.json', 'w'))
print('segments', [(os.path.basename(d), i, j, round(g[j] - g[i], 1)) for d, i, j, g in segs], 'total', round(sum(g[j] - g[i] for d, i, j, g in segs), 1))
# resample to constant 30 fps on the game clock: each output frame shows the source frame
# nearest to its time (the concat demuxer would quantise image timestamps to 1/25 s)
enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '640x780',
    '-r', str(FPS), '-i', '-',
    '-vf', 'delogo=x=316:y=684:w=38:h=40,crop=608:574:16:118,scale=1080:1020:flags=lanczos,unsharp=5:5:0.5,format=yuv420p',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-an', OUT], stdin=subprocess.PIPE)
for d, i, j, g in segs:
    k, t = i, g[i]
    while t <= g[j]:
        while k + 1 <= j and abs(g[k + 1] - t) <= abs(g[k] - t): k += 1
        im = Image.open(f'{d}/{k:06d}.jpg').convert('RGB')
        if im.size != (640, 780): im = im.resize((640, 780))
        enc.stdin.write(im.tobytes()); t += 1 / FPS
enc.stdin.close(); enc.wait()

# Subway Surfers background reel

The bottom half of every Short is Subway Surfers gameplay, recorded from the web
version on Poki (the owner's decision in December 2026; SYBO's terms allow personal,
non-commercial use only, and the owner accepted that risk). Only refresh the reel
when it starts to repeat noticeably; the hosted one is listed in `../BACKGROUNDS.md`.

## Record

```bash
cd tools/clip-factory/subway
node bot.js 600 /tmp/clipwork/ss/r1 0.3     # seconds of wall time, frame dir, game speed
```

`bot.js` opens poki.com in headless Chromium (Playwright, SwiftShader WebGL),
blows the game frame up to 640x780, and:

- slows the game clock to `S` (0.3 = 30 % speed) by scaling `performance.now`,
  `Date.now`, `requestAnimationFrame` and timers, so the ~12 fps screencast becomes
  ~40 frames per game second;
- edits the game's own save in `localStorage` (tutorial done, many keys and
  hoverboards) so runs go on for minutes;
- plays with a small vision bot: dodges trains by their yellow windows, jumps or
  rolls at red/white barriers, revives with a key on "Save me!", and restarts from
  the score screen;
- writes JPEG frames, `times.json` (wall-clock time per frame) and `events.json`.

The browser profile is kept in `/tmp/clipwork/ss/profile` (or `$PROFILE`) so the save survives.

## Cut

```bash
python3 -I reel.py 0.3 /tmp/clipwork/bg/bg_subway.mp4 /tmp/clipwork/ss/r1 [more dirs]
```

`reel.py` turns the frames into a 30 fps, 1080x1020 reel at real game speed and keeps
gameplay only: no menus, "Save me!" dialogs, the 1.6 s before a crash, hoverboard
crash bursts or frozen stretches (3+ identical frames), and it crops off the score
HUD, the Poki button and the hoverboard bar. Frames are resampled on the game clock
and piped raw to the encoder (the concat demuxer rounds to 1/25 s and judders).
Segments shorter than 4 s are dropped. It writes the cut list to `<out>.json`; copy
it to `bg_subway.json` here when the hosted reel changes. Look at a contact sheet
before hosting it.

## Per clip

```bash
python3 -I bgcut.py /tmp/clipwork/bg/bg_subway.mp4 spec.py <clip_name> /tmp/clipwork/bg/today.mp4 <start_s>
```

`bgcut.py` builds the clip's background so it only jumps where the top panel cuts.
It also skips every stretch where the chasing inspector is on screen (after a
stumble) and the second after an orange blast, and it trims the bottom edge where a
power-up timer bar can sit. Pick a different start each day so the gameplay does not
repeat.

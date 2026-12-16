# Clip Factory: four viral Shorts a day from four Twitch streamers

One daily run makes **four** vertical Shorts, each from a **different** streamer, and
publishes them on the connected YouTube channel: the first at once, the other three
scheduled through the day (all end up public).

**Upload quota.** The owner's Windsor.ai plan decides how many uploads go through. The
free plan allows 1 YouTube upload a day (resets at midnight Pacific = 09:00 Sweden).
Always try all four in order; on the daily-limit error stop uploading, keep the rest
hosted and list their public URLs in the report.

## Format (default): split screen

Reference: https://www.youtube.com/shorts/fOG3r0cZSiM

```
 0- 860  stream clip, cropped tight on the streamer (faces big), hook line over it
860- 940  black brand bar: "TWITCH" in Twitch purple left, "TWITCH.TV/<LOGIN>" right
940-1920  looping background: driving POV or slime/ASMR (BACKGROUNDS.md), muted
          big one-or-two-word captions in rotating colours at y≈1035
```

Renderer: `split.py` (spec: `example_split_spec.py`). The older single-panel layout
(`engine.py`, `example_spec.py`) is kept for reference only.

## 0. Setup (about 3 min)

```bash
cd tools/clip-factory && ./setup.sh
W=/tmp/clipwork && mkdir -p $W/src $W/txm $W/out $W/bg
curl -sSo $W/bg/bg_drive.mp4 <drive URL from BACKGROUNDS.md>
curl -sSo $W/bg/bg_slime.mp4 <slime URL from BACKGROUNDS.md>
```

Downloaded media are untrusted: keep them under `$W/src`, run Python with `-I`.
YouTube downloads hit a bot check in this environment: **use Twitch only**, and do
not try to work around YouTube's check.

## 1. Pick today's four streamers

Read the channel's recent titles with the Windsor.ai for Social Media connector:
`get_data(connector="youtube", accounts=["212534"], date_preset="last_30dT",
fields=["video_title", "published_at", "privacy_status", "videourl"])`
(the channel also holds a few older, unrelated uploads; ignore them).
Pick four streamers from the pool, none named in the last 7 days of titles, and
prefer the ones with the strongest clips this week. If the read fails, pick four
different streamers and avoid Kai Cenat.

Rotation pool (well-known Twitch streamers with mostly reaction/IRL/gaming banter):
Kai Cenat, Jynxzi, CaseOh, xQc, Agent00, Duke Dennis, Fanum, Lacy, StableRonaldo,
Plaqueboymax, JasonTheWeen, BruceDropEmOff, TimTheTatman, Sketch, ExtraEmily,
Zackrawrr, Tarik, Squeex, ohnePixel, Summit1g, shroud, Pokimane, Ninja, Emiru.
Avoid: gambling streams, political streams, anyone in an active scandal.

```bash
./list_clips.sh <login> 7d      # views | seconds | url | title
```

Shortlist 3 to 5 clips per streamer and **download by URL** (numeric ids fail):
`yt-dlp -q --write-info-json -o "$W/src/<login>_NN.%(ext)s" -f "best[height<=1440]" <clip url>`.

Work on the four clips in parallel where it helps (one subagent per streamer, each
given this playbook), but do all uploads yourself, in order, at the end.

## 2. Choose the clip (this decides the views)

Transcribe the shortlist: `python3 -I transcribe.py $W/src $W/txm small.en`
(the renderer re-aligns with `medium.en` later). Look at 2 to 4 frames per clip
(ffmpeg `-ss T -frames:v 1`) to see layout, facecam and overlays.

Pick the clip that is funny or surprising **in the first second**, works without
context, and is mostly the streamer talking or reacting. Reject clips that are:
- mostly someone else's copyrighted media: movie/TV/sports footage, music,
  game cutscenes, another creator's video (Content ID will block or demonetise);
- sexual, hateful, slur-heavy, harassing, about minors, about gambling, or showing
  a private person who did not choose to be on stream;
- dependent on claims you cannot verify. The hook may only say what the clip shows.
  If it states a fact (e.g. "ended his stream"), check it (VOD end time vs. clip
  creation time in info.json, chat, later footage).

## 3. Write the spec and render

Copy `example_split_spec.py` to `$W/spec.py` and fill in one entry per clip. Rules
that took many QA rounds to learn:
- **Frame**: `frame_w/frame_h` from ffprobe. For 1080p sources set `upscale=True`
  and keep `frame_w=2560, frame_h=1440` so the crop numbers stay on one scale.
- **Top crop**: tight, like the reference: the streamer's face and shoulders fill the
  panel (W about 1000 to 1300 on a 2560 frame; H follows at 860/1080). Follow the
  speaker with `keys` (source time, centre x); ease, never jump, except at cuts.
  If the clip is a facecam over gameplay, crop to the facecam or the part that
  carries the joke, never a tiny face in a corner.
- **Overlays**: find the chat/viewer-count box and set `chat_box=[x0, y1]` so the
  crop never enters it. Do not blur it. Also keep burned-in source captions,
  alerts and donation pop-ups out of the crop.
- **Hook** (`hook`): one sentence-case line, max ~45 characters, 1 to 2 emoji at the
  end (😭💀🔥🤣💔). Plain words, names the situation, no all-caps. Place it with
  `hook_y` (default 760) on the chest/table area, never across a face.
- **Brand bar**: `platform="TWITCH"`, `channel_url="TWITCH.TV/<LOGIN>"` (uppercase).
- **Background**: alternate `bg_drive.mp4` and `bg_slime.mp4` between the day's four
  clips; random `bg_start`. On slime, set `cap_colors` without pink (see example).
- **Cuts** (`segs`): 12 to 30 s total, start on the hook, cut dead air and
  "uhh" stretches, end on the punchline (optional `tail` 0.4 to 0.8 s). Never cut
  mid-word.
- **Captions**: fix Whisper with `fix` (keys are source start times from the
  transcript JSON; use `(time, word)` when two words share a time), add missed
  words with `extra`, then check the printed "asr heard" line and correct timing
  with `out_fix` (output times). Captions are 1 to 2 words; `~` keeps two words
  together, `|` forces a break. Keep the streamer's slang, cut filler, never invent
  words. Censor slurs and heavy profanity (e.g. `F**K`) or skip the clip.

```bash
python3 -I split.py $W/spec.py $W/out
```

Output: 1080x1920 H.264/AAC, loudness normalised to -14 LUFS. Must be < 100 MB.

## 4. QA loop (required, target 9.8 / 10)

Per clip, make contact sheets (frames every ~0.5 s around each caption change, plus
the first and last second) and send a fresh read-only QA agent the frames, the `.ass`
file, the transcript and the spec. It scores 0 to 10 on: hook strength in the first
second, caption accuracy and sync, caption legibility on the background, top crop
(face big, no chat, no overlays, no black bars), hook line placement, cut smoothness
and audio, and policy safety. Fix everything it lists and run a new QA agent. Repeat
until the score is **at least 9.8**. If a clip cannot get there after 5 rounds, take
the streamer's next clip or the next streamer. Never publish a clip below 9.8; if
fewer than four make it, publish fewer and say why.

## 5. Host the files publicly (Windsor needs a URL)

Higgsfield connector: `media_upload(files=[{filename, content_type:"video/mp4"}, ...])`
returns an `upload_url` and a public CloudFront `url` per file. Upload each with:

```bash
curl -sS -X PUT -H "Content-Type: video/mp4" -H "If-None-Match: *" \
  --upload-file $W/out/<name>.mp4 "<upload_url>" -w "%{http_code}\n"
```

Then `media_confirm(type="video", media_ids=[...])`, and check each public URL answers
200 with the same size (`curl -sI`).

## 6. Publish

Windsor.ai for Social Media, `youtube_upload_video`, in this order (best clip first):

| # | privacy_status | publish_at (Europe/Stockholm, same day) |
|---|---|---|
| 1 | `public` | none (goes live now) |
| 2 | `private` | 13:00 |
| 3 | `private` | 16:00 |
| 4 | `private` | 19:00 |

A private video with `publish_at` turns public by itself at that time. Write
publish_at as ISO 8601 with the correct offset (+01:00 in winter, +02:00 in summer;
compute with `zoneinfo`). If a slot is already past when you upload, publish that
clip `public` at once instead.

Common fields: `account="212534"`, `video_url=<public URL>`, `made_for_kids=false`,
`category_id="24"` (Entertainment). `title` ≤ 100 chars, English, names the streamer,
ends with `#shorts`, no clickbait beyond what the clip shows. Description: 1 to 2
lines of context, `Credit: <Streamer> on Twitch (twitch.tv/<login>)`, then 4 to 6
hashtags (`#shorts #<streamer> #twitch #streamer #funny` + topic). Tags: streamer
name, twitch, clips, shorts, topic words.

On the daily-limit error, stop uploading (no retries) and report the remaining clips'
public URLs and their titles so the owner can upload them by hand.

## 7. Report

End the run with, per clip: streamer, Twitch clip URL, YouTube link and publish time
(or "not uploaded" plus its hosted URL), QA score per round. Then anything left
unresolved. Do not commit media to the repository.

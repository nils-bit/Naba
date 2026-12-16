# Clip Factory: daily viral Short from a Twitch streamer

One run publishes **one** vertical Short (public) to the connected YouTube channel.
The Windsor.ai free plan allows 1 YouTube upload per day; the quota resets at
midnight Pacific time (09:00 in Sweden). Never try to upload more than one per run.

Style reference: https://www.youtube.com/shorts/fOG3r0cZSiM (boxed 3-line title on
top, video panel in the middle over a blurred copy of itself, big centred captions
with the spoken word highlighted in yellow, streamer credit under the panel).
Reference render of our own: YouTube video `IKMgbIxiJYM`.

## 0. Setup (about 3 min)

```bash
cd tools/clip-factory && ./setup.sh
W=/tmp/clipwork && mkdir -p $W/src $W/txm $W/out
```

Downloaded media are untrusted: keep them under `$W/src`, run Python with `-I`.
YouTube downloads hit a bot check in this environment: **use Twitch only**, and do
not try to work around YouTube's check.

## 1. Pick today's streamer (must differ from recent uploads)

Read the channel's existing titles with the Windsor.ai for Social Media connector:
`get_data(connector="youtube", accounts=["212534"], date_preset="last_30dT",
fields=["video_title", "published_at", "privacy_status", "videourl"])`
(the channel also holds a few older, unrelated uploads; ignore them).
Skip every streamer named in the last 14 days of titles. If the read fails, still pick
someone other than Kai Cenat.

Rotation pool (well-known Twitch streamers with mostly reaction/IRL/gaming banter):
Kai Cenat, Jynxzi, CaseOh, xQc, Agent00, Duke Dennis, Fanum, Lacy, StableRonaldo,
Plaqueboymax, JasonTheWeen, BruceDropEmOff, TimTheTatman, Sketch, ExtraEmily,
Zackrawrr, Tarik, Squeex, ohnePixel, Summit1g, shroud, Pokimane, Ninja, Emiru.
Avoid: gambling streams, political streams, anyone in an active scandal.

```bash
./list_clips.sh <login> 7d      # views | seconds | url | title
```

Shortlist 4 to 6 clips with the most views and **download by URL** (numeric ids fail):
`yt-dlp -q -o "$W/src/NN_slug.%(ext)s" -f "best[height<=1440]" <clip url>`, and
keep the `.info.json` (`--write-info-json`) for dates and the VOD link.

## 2. Choose the clip (this decides the views)

Transcribe the shortlist: `python3 -I transcribe.py $W/src $W/txm small.en`
(the engine re-aligns with `medium.en` later). Look at 2 to 4 frames per clip
(ffmpeg `-ss T -frames:v 1`) to see layout, facecam and overlays.

Pick the clip that is funny or surprising **in the first second**, works without
context, and is mostly the streamer talking or reacting. Reject clips that are:
- mostly someone else's copyrighted media: movie/TV/sports footage, music,
  game cutscenes, another creator's video (Content ID will block or demonetise);
- sexual, hateful, slur-heavy, harassing, about minors, about gambling, or showing
  a private person who did not choose to be on stream;
- dependent on claims you cannot verify. A title may only say what the clip shows.
  If the title states a fact (e.g. "ENDED THE STREAM"), check it (VOD end time vs.
  clip creation time in info.json, chat, later footage).

## 3. Write the spec and render

Copy `example_spec.py` to `$W/spec.py` and fill it in. Rules that took many QA rounds
to learn:
- **Frame**: `frame_w/frame_h` from ffprobe. For 1080p sources set `upscale=True`
  and keep `frame_w=2560, frame_h=1440` so the crop numbers stay on one scale.
- **Crop**: about 9:10 to 4:5 (e.g. W=1152 H=1440, or W=1100 H=1240). Follow the
  speaker with `keys` (source time, centre x); ease, never jump, except at cuts.
- **Overlays**: find the chat/viewer-count box and set `chat_box=[x0, y1]` so the
  crop never enters it. Do not blur it (looked bad). Also keep burned-in source
  captions, alerts and donation pop-ups out of the crop (lower `H` or raise `Y`).
- **Cuts** (`segs`): 12 to 30 s total, start on the hook, cut dead air and
  "uhh" stretches, end on the punchline (optional `tail` 0.4 to 0.8 s of freeze, or
  an `endcard` when it adds a payoff). Never cut mid-word.
- **Title**: 3 short lines, ALL CAPS, max ~22 characters each, highlight the payoff
  line with `hl`. Name the streamer.
- **Captions**: fix Whisper with `fix` (keys are source start times from the
  transcript JSON; use `(time, word)` when two words share a time), add missed
  words with `extra`, then check the printed "asr heard" line and correct timing
  with `out_fix` (output times). Max 4 words per caption; `~` keeps two words
  together, `|` forces a break. Keep the streamer's slang, cut filler, never invent
  words. Censor slurs and heavy profanity (e.g. `F**K`) or skip the clip.
- **Captions position**: default `cap_y` 1290 sits on the lower part of the panel;
  move it (e.g. 1520) when it would cover a face.
- `credit="<STREAMER>  •  TWITCH"`.

```bash
python3 -I engine.py $W/spec.py $W/out
```

Output: 1080x1920 H.264/AAC, loudness normalised to -14 LUFS. Must be < 100 MB.

## 4. QA loop (required, target 9.8 / 10)

Make contact sheets (frames every ~0.5 s around each caption change, plus the first
and last second) and send a fresh read-only QA agent the frames, the `.ass` file, the
transcript and the spec. It scores 0 to 10 on: hook strength in the first second,
caption accuracy and sync, caption legibility and placement (never on faces, never
over the title), crop/framing (no chat, no overlays, no black bars), cut smoothness
and audio, title accuracy and punch, and policy safety. Fix everything it lists and
run a new QA agent. Repeat until the score is **at least 9.8**. If a clip cannot get
there after 5 rounds, pick another clip. If nothing reaches 9.8, publish nothing that
day and say why in the run summary.

## 5. Host the file publicly (Windsor needs a URL)

Higgsfield connector: `media_upload(filename="<name>.mp4", content_type="video/mp4")`
returns an `upload_url` and a public CloudFront URL. Upload with:

```bash
curl -sS -X PUT -H "Content-Type: video/mp4" -H "If-None-Match: *" \
  --upload-file $W/out/<name>.mp4 "<upload_url>" -w "%{http_code}\n"
```

Then `media_confirm` it, and check the public URL answers 200 with the same size
(`curl -sI`).

## 6. Publish (public)

Windsor.ai for Social Media, `youtube_upload_video`:
`account="212534"`, `video_url=<public URL>`, `privacy_status="public"`,
`made_for_kids=false`, `category_id="24"` (Entertainment),
`title` ≤ 100 chars, English, ends with `#shorts`, names the streamer, no clickbait
beyond what the clip shows. Description: 1 to 2 lines of context, credit line
`Credit: <Streamer> on Twitch (twitch.tv/<login>)`, then 4 to 6 hashtags
(`#shorts #<streamer> #twitch #streamer #funny` + topic). Tags: streamer name,
twitch, clips, shorts, topic words.

If the upload fails with the daily-limit error, do not retry; report it.

## 7. Report

End the run with: streamer, clip URL, YouTube video id/link, QA score per round,
and anything left unresolved. Do not commit media to the repository.

# Clip Factory: one viral Short a day from a Twitch streamer

One daily run makes **one** vertical Short from a streamer who was not on the channel
recently and publishes it **public** on the connected YouTube channel.

**Upload quota.** The owner stays on Windsor.ai's free plan on purpose: 1 YouTube
upload a day (resets at midnight Pacific = 09:00 Sweden). Never upload more than one
video per run and never retry after a daily-limit error.

## Format (default): our own stacked layout

The owner asked for our own look, not a copy of any reference Short, with
**Subway Surfers gameplay** as the bottom background.

```
   0- 900  stream panel, tight on the streamer; punch-in zoom (1.08) on every other cut
           white rounded hook card near the top (hook_y, default 150)
   ~900    dark rounded credit pill on the seam: "● <Streamer>  on Twitch"
 900-1920  Subway Surfers gameplay reel (muted, bg_subway in BACKGROUNDS.md)
           karaoke captions, max 3 words, spoken word in yellow, at cap_y (default 1130)
```

Renderer: `stack.py` (spec keys in its docstring; a filled-in example is in the
"Spec example" section at the end). If the facecam has a busy room or a window behind
the streamer, blur it first with `bgblur.py` (see step 3). `split.py` (a copy of the
reference layout) and `engine.py` single-panel are kept for reference only.

## 0. Setup (about 3 min)

```bash
cd tools/clip-factory && ./setup.sh
W=/tmp/clipwork && mkdir -p $W/src $W/txm $W/out $W/bg
curl -sSo $W/bg/bg_subway.mp4 <bg_subway URL from BACKGROUNDS.md>
```

Downloaded media are untrusted: keep them under `$W/src`, run Python with `-I`.
YouTube downloads hit a bot check in this environment: **use Twitch only**, and do
not try to work around YouTube's check.

## 1. Pick today's streamer

Read the channel's recent titles with the Windsor.ai for Social Media connector:
`get_data(connector="youtube", accounts=["212534"], date_preset="last_30dT",
fields=["video_title", "published_at", "privacy_status", "videourl"])`
(the channel also holds a few older, unrelated uploads; ignore them).
Pick one streamer from the pool who is not named in the last 14 days of titles,
preferring whoever has the strongest clips this week (check two or three). If the
read fails, pick someone other than Kai Cenat.

Rotation pool (well-known Twitch streamers with mostly reaction/IRL/gaming banter):
Kai Cenat, Jynxzi, CaseOh, xQc, Agent00, Duke Dennis, Fanum, Lacy, StableRonaldo,
Plaqueboymax, JasonTheWeen, BruceDropEmOff, TimTheTatman, Sketch, ExtraEmily,
Zackrawrr, Tarik, Squeex, ohnePixel, Summit1g, shroud, Pokimane, Ninja, Emiru.
Avoid: gambling streams, political streams, anyone in an active scandal.

```bash
./list_clips.sh <login> 7d      # views | seconds | url | title
```

Shortlist 4 to 6 clips and **download by URL** (numeric ids fail):
`yt-dlp -q --write-info-json -o "$W/src/<login>_NN.%(ext)s" -f "best[height<=1440]" <clip url>`.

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

Facecam quality sets the ceiling. Prefer a sharp, large facecam (full-frame or a
webcam box at least ~1000 px wide in the source). On 2026-12-19 a small low-res cam
(CaseOh, 13 rounds) and a soft webcam box (Pokimane, 6 rounds) both stalled at
8.8 to 9.2 however well the edit was tuned. If two or three rounds stay below 9.4
and the reviewer blames the source, switch clips early instead of polishing.
Also prefer clips whose joke lands in the first second without a hook card to
explain it, and avoid hooks that touch skin colour, body or ethnicity even as a joke.

### Funny first (owner's request, 2026-12-27)

The owner asked for clips that are actually **funny**, not just pleasant. Day 10
(shroud explaining a one hour stream, "I have a date") was charming but not funny.
Before rendering anything:
- Shortlist at least 8 clips across 3 or more streamers from the pool (widen to
  `14d` if this week is thin). Favour clips whose title or chat reacts with
  laughter (LMAO, 😭, 💀, "bro", "NAHH"), and clips where the streamer or someone
  near them visibly or audibly loses it.
- Look for a real comedic beat: a fail or mishap on camera, a savage one-liner, an
  absurd situation, a jumpscare or overreaction, a contradiction caught live, or a
  roast. A calm explanation or a sweet moment is not enough.
- Send the top 3 candidates (transcript, 4 frames each, clip title and views) to a
  fresh agent that scores each 0 to 10 on "would a stranger scrolling Shorts laugh
  out loud". Render the highest one, and only if it scores **8 or more**; if none
  does, widen the shortlist (other streamers, 14 days) once and score again, then
  take the best available.
- The QA loop in section 4 adds an eleventh score, **funny**, and the report names it.

## 3. Write the spec and render

Write `$W/spec.py` (see "Spec example" at the end). Rules that took many QA rounds
to learn:
- **Frame**: `frame_w/frame_h` from ffprobe. For 1080p sources set `upscale=True`
  and keep `frame_w=2560, frame_h=1440` so the crop numbers stay on one scale.
- **Top crop** (`W`, `Y`, `keys`): the panel is 1080x900, so H = W*900/1080. Tight:
  face and shoulders fill it. Follow the speaker with `keys` (source time, centre x);
  ease, never jump, except at cuts. Facecam over gameplay: crop to the facecam.
  `punch=1.08` zooms every other cut so cuts feel intentional; set `punch_c` to the
  face (source px) so the zoom stays on it.
- **Busy background behind the streamer** (window, screen, text, a room): blur it
  before rendering: `python3 -I bgblur.py src.mp4 clean.mp4 X Y W H` (region in
  source px that the top panel shows; people stay sharp, the rest is blurred and
  darkened). Then use `clean.mp4` as `src`. It builds a clean plate (median of the
  static desktop) and blurs that, so gaps between fingers show a soft backdrop. Before
  QA, zoom in on the hands and ears in every fast hand move: look for sharp desktop,
  white UI or blue screen content in finger loops, grey blots on skin, and an eaten
  earbud cable. `BGBLUR_DEBUG=<frame numbers>` dumps the matte maps for those frames.
- **Overlays**: set `chat_box=[x0, y1]` so the crop never enters chat; keep burned-in
  captions, alerts and donation pop-ups out of the crop.
- **Hook** (`hook`): one sentence-case line, max ~40 characters, 1 emoji at the end
  (😭💀🔥🤣💔). Plain words, names the situation; may stress one word in caps.
  It wraps to two lines on its own. Best when it adds what the first spoken line does
  not say ("He ate ALL of this before bed 😭" over "Bro, I slept absolutely terrible").
- **Open on the strongest line** even if it sits before the story: QA round 3 wanted
  the reaction first. A swear word in it can be cut out with a jump cut on the next
  seg (the punch-in hides it); check the joined audio with faster-whisper that no
  syllable of it is left.
- **Credit**: `streamer="<display name>"` (shows "● <name>  on Twitch").
- **Background**: Subway Surfers. Once `segs` are final, cut a per-clip background
  that only jumps where the top panel cuts:
  `python3 -I subway/bgcut.py $W/bg/bg_subway.mp4 $W/spec.py <clip_name> $W/bg/today.mp4 <start>`
  (its cut list is `subway/bg_subway.json` in the repo; pick `<start>` at random, different from
  the last few days if you can tell). It skips stretches with the chasing inspector or
  a blast on screen. Then set `bg=f"{W}/bg/today.mp4", bg_start=0`, and look at a 2 fps
  contact sheet of `today.mp4` (no inspector, no HUD, the runner always visible).
- **Cuts** (`segs`): 12 to 30 s total, start on the hook, cut dead air and "uhh"
  stretches, end on the punchline (`tail=0` unless the punchline needs a beat).
  Never cut mid-word.
- **Captions**: fix Whisper with `fix` (keys are source start times from the
  transcript JSON; `None` drops a word), add missed words with `extra`
  `(src_start, src_end, "WORD")` at a time **inside** a seg (words outside segs are
  dropped, and so is a word that starts even slightly before its seg: re-add it with
  `extra` and drop the original with `fix`), then check the printed caption list. `~` glues a word to the next one,
  `|` forces a break after it. Keep the streamer's slang, cut filler, never invent
  words. Cut or censor slurs and heavy profanity.
- **Captions at cuts**: a caption that runs over a cut looks stale on the new shot.
  Move the first word after each cut onto the cut with `out_fix`
  `("WORD", old_output_time, cut_output_time)` (nearest match wins). On fast lines set
  `cap_maxw=860` so three short words still fit one row at full size.
- **Long segs and bgcut**: the clean stretches of the Subway reel are at most about
  4.8 s, so a seg longer than that cannot be served. Split it into two segs at a
  pause (a zoom cut there looks intentional) and rerun bgcut.
- **Dead beats**: a pause over ~0.3 s between lines (for example after a question)
  costs retention. Split the seg around it and land the next line on a punch-in.
- **Limits of bgblur**: it treats white things as UI, so it eats white headphones
  and white clothing. Then use the raw source; a dark, static room is fine.
- **Burned-in source captions** (the streamer's own subtitles): keep the crop's
  bottom edge above them; it limits how low `Y + H` can go.

```bash
python3 -I stack.py $W/spec.py $W/out
```

Output: 1080x1920 H.264/AAC, loudness normalised to -14 LUFS. Must be < 100 MB.

## 4. QA loop (required, target 9.8 / 10)

Make contact sheets (frames every ~0.5 s around each caption change, plus
the first and last second) and send a fresh read-only QA agent the frames, the `.ass`
file, the transcript and the spec. It scores 0 to 10 on: hook strength in the first
second, caption accuracy and sync, caption legibility on the gameplay, top crop
(face big, no chat, no overlays, no busy background, no black bars), hook card
placement, credit pill, cut smoothness (punch-ins), background (smooth gameplay, no
menus, crashes or HUD), audio, policy safety, and funny (does the edit land the laugh, does the ending punch). Fix everything it lists and run a new QA agent. Repeat
until the score is **at least 9.8**. If a clip stalls (two rounds without gain, or the
reviewer blames the source), take the next clip. Spend at most about 8 QA rounds in
total per day.

**Publish one video every day, without asking the owner.** The owner asked on
2026-12-21 never to be asked whether to upload. If nothing reaches 9.8, publish the
best-scoring clip and give its score in the report. The content rules in section 2
(copyright, sexual, hateful, harassing, minors, gambling, unverifiable claims, risky
hooks) still disqualify a clip outright; a disqualified clip is never published.

## 5. Host the file publicly (Windsor needs a URL)

Higgsfield connector: `media_upload(filename="<name>.mp4", content_type="video/mp4")`
returns an `upload_url` and a public CloudFront `url`. Upload with:

```bash
curl -sS -X PUT -H "Content-Type: video/mp4" -H "If-None-Match: *" \
  --upload-file $W/out/<name>.mp4 "<upload_url>" -w "%{http_code}\n"
```

Then `media_confirm(type="video", media_id=...)`, and check the public URL answers
200 with the same size (`curl -sI`).

## 6. Publish (public, one video)

Windsor.ai for Social Media, `youtube_upload_video`, `privacy_status="public"`.
Common fields: `account="212534"`, `video_url=<public URL>`, `made_for_kids=false`,
`category_id="24"` (Entertainment). `title` ≤ 100 chars, English, names the streamer,
ends with `#shorts`, no clickbait beyond what the clip shows. Description: 1 to 2
lines of context, `Credit: <Streamer> on Twitch (twitch.tv/<login>)`, then 4 to 6
hashtags (`#shorts #<streamer> #twitch #streamer #funny` + topic). Tags: streamer
name, twitch, clips, shorts, topic words.

On the daily-limit error, do not retry: report the hosted URL and title so the owner
can upload it by hand.

## 7. Report

End the run with: streamer, Twitch clip URL, YouTube link (or "not uploaded" plus the
hosted URL), QA score per round. Then anything left
unresolved. Do not commit media to the repository.

## Spec example (stack.py)

```python
W = "/tmp/clipwork"
CLIPS = {
 "ohnepixel_bedtime_snacks": dict(
    src=f"{W}/src/ohnepixel_01_clean.mp4", transcript=f"{W}/txm/ohnepixel_01.json",
    frame_w=2560, frame_h=1440, chat_box=None,
    W=600, Y=940, punch=1.08, punch_c=(300, 1130),
    segs=[(3.30, 6.55), (7.95, 10.72), (11.70, 12.50)],
    keys=[(0, 300), (30, 300)],
    hook="He ate ALL of this right before bed 😭",
    streamer="ohnePixel",
    bg=f"{W}/bg/today.mp4", bg_start=0,   # from subway/bgcut.py
    fix={3.56: "QUICK", 8.76: "CHOCOLATE,", 5.88: "EAT|", 2.68: None},
    extra=[(3.32, 3.5, "QUICK,"), (8.02, 8.3, "50")],
    tail=0.0,
 ),
}
```

Optional keys: `cap_fs` (caption font size), `cap_maxw` (max line width in px),
`min_hl` (shortest word highlight, default 0.12 s; lower it for fast talkers),
`pill_y` (credit pill y, to move it off the seam), `lead=[(word, out_t, show_t)]`
(show a caption group white a moment before its first word lights, e.g. at a cut),
and `~` after a word in `fix` to glue it to the next one (allows a 4-word group).

Per-seg framing (added December 2026): `punch_z={seg: zoom}` and `punch_cs={seg: (x, y)}`
set each seg's zoom and fixed point. A fixed point ABOVE the face (e.g. y 0 to 600)
pushes the face down, which keeps the eyes clear of the hook card when the streamer
sits up; a fixed point below the face pushes it up. Check the chat box after every
change: the visible source top is `y + (Y - y) / zoom`. To change zoom mid-sentence
without an audio seam, split a seg into two that touch (end of one == start of the
next): stack.py joins those without a fade. `other=[(t0, t1)]` styles output ranges
spoken by someone off camera (italic, gold highlight). Use `hook_y` about 100, not 16,
so the card clears the Shorts top controls. Every seg change shifts the output times,
so recompute `out_fix`, `lead` and `other` after each re-cut, never by hand.

## Refreshing the Subway Surfers reel (only when it is worn out)

The reel is recorded from the web version (owner's decision, December 2026) with
`subway/bot.js` (Playwright + a small vision bot on a slowed game clock) and cut with
`subway/reel.py`, which keeps gameplay only (no menus, tutorial prompts, crashes or
HUD). See `subway/README.md`. Host the result like a clip (step 5) and update
BACKGROUNDS.md.

**Lessons from day 6 (Jynxzi, advice clip).** A calm advice clip has no gag in its first second, so open cold on its strongest line and play the setup after it: segs may run out of source order, and QA moved hook strength from 7.8 to 9.5 with that one change. When a seg starts after a word that the transcript placed just before it (a "bro" at 19.72 with the seg at 19.7333), the word is dropped silently and `out_fix` then grabs the nearest word of the same text elsewhere: re-add it via `extra` and set its `fix` key to None. A `~` glue lets a row grow past CAP_MAXW, so the font shrinks (fs76 instead of 92); prefer `|` breaks and check the printed font sizes. Give `bgcut.py` an avoid list ("24.8:25.7,122.3:123.4") for reel stretches QA flags, such as a runner leaving the frame or a hidden cut inside the reel, and scan the bottom panel's frame differences: big jumps must only fall on the top panel's cuts. Fresh reviewers keep finding new small things once a clip sits around 9.3 to 9.5; when two rounds bring no gain, fix only clear defects and publish.

**Lessons from day 7 (ExtraEmily, phone call).** `other` ranges are OUTPUT time: generate them from source ranges through the seg map (a small mkspec.py that writes spec.py and the cut list), never by hand. To tell a phone-speaker voice from the streamer's mic, compare bands: the phone voice has almost no energy under 300 Hz and a high share above 4.5 kHz. Never split a seg inside a drawn-out word ("Gooood", "Woooow"): QA heard the chop at once and the score fell from 8.9 to 8.6; check pitch and the RMS envelope before cutting a pause, and if the pause holds a stretched vowel keep it and let the caption row hold until the next one (lengthen the `extra` end). Keep the facts that make the hook true inside the clip: the hook said "Tesla", so the "I'm trading in my Tesla" line went back in, and "14k" got its "after trading it's like 15,900" context so viewers would not read it as the car's price. Use one `cap_fs` for the whole clip and measure merges at that size, so no row shrinks. Leads at cuts: floor the cut time to 0.01 s, or libass shows the old row on the new shot's first frame. A `fix` key shared by two words (same rounded start) needs the `(start, "word")` form.
Later the same day: a reviewer heard "Tesla" cut to "Tess" (seg ended in the s before the voiced "la"); trial-cut the source and run whisper on each end point before trusting a seg edge on a key word. `bgcut.py` now prefers reel segments the clip has not used yet, but a seg longer than any other clean stretch still forces a reuse: split such a seg where it pauses and give the second half a clear punch-in (1.12 to 1.25). `hold=[(word, out_t, until)]` keeps a row on screen over a drawn-out sound. A hook card that wraps to two lines covers the eyes; keep it to one line.

## Lessons from day 8 (JasonTheWeen, wide room camera)

- Wide static room cams: the streamer stands up into the hook card's place. Use `hook_until` and end the fade at least one frame before the cut.
- A chat the crop cannot avoid: `blur_boxes=[(x, y, w, h, feather)]`. Keep the box tight to the real chat extent (feather about 24 px). A wide, soft feather smears a face that comes close to it, and a crop edge inside an unfeathered box shows a hard grey strip.
- Removed swear words: whisper-test the join. A cut 0.1 s early still leaves "-king" audible ("whole hulking environment"). Cut in the RMS dip between words, not on the transcript's word edge.
- Medium alignment often puts the first word of a seg just before the cut. Move it with `out_fix` (m(source) maps source to output time in mkspec) so no row starts on the old shot.
- mkleads: pick the earliest row start after each cut (allow 0.08 s before it), not the first in file order.
- A seated face that sits low in a bottom-anchored zoom rises with more zoom (z 1.55 to 1.65), at the cost of softness.
- A filler word that repeats a fact ("earthquake. Again.") can read as a second event. Cut it.
- Check the very end for a trailing syllable of a cut word ("die-uh"), and keep `tail=0` unless the last row is held through it.
- Limiter: `alimiter=limit=0.7:attack=1:release=50` keeps true peak at about -2 dBTP. 0.78 without fast attack let AAC overshoot to +0.1.
- Full-file whisper can hallucinate around runs of "whoa" or hisses. Confirm odd words on short snippets.

## Lessons from day 9 (StableRonaldo, webcam with burned-in stream captions)

- Streams with their own burned-in captions: set Y so the crop bottom stays above them (check one full frame with a drawn box).
- A clip that starts mid-word: start seg 0 a few frames in and re-add the first full word via `extra` (its transcript start is before the seg and gets dropped).
- Medium alignment snaps repeated words ("I will, I will") and short words at cuts to the wrong copy. Lock them with `out_fix` written as `m(source_time)` in mkspec, never as hard output times: every seg change shifts output times.
- A word that should open the next row after a cut needs a `|` on the word before it, or the row keeps it and it never lights.
- mkleads: show the row 0.01 s before the cut so the old row never lingers on the cut frame.
- Desk mic rumble: check the share of energy below 100 Hz per seg. Default low cut is now 4th-order 90 Hz; raise it per clip with `highpass=130`.
- bgcut can still reuse a reel stretch inside one video when a seg is long. Check its printed chunks for repeats and try other start values (0, 40, 130).

## Lessons from day 10 (shroud, native 1440p cam inside a stream frame)

- A 2560x1440 source needs no upscale; keep the crop inside the cam frame's border (check one full frame).
- Peaky mics (sharp transients, noise gate) end below -14 LUFS because the final limiter eats the gain. Use `comp="threshold=-30dB:ratio=6:attack=6:release=150:makeup=4"` and `limit=0.84` (true peak stays near -1.3 dBTP). An attack of 2 ms made "s" sounds harsh.
- A row starts when its first word lights, so a row that shows before a cut means that word is aligned too early: fix the word with `out_fix`, not with `lead` or `hold`.
- A word whose small-transcript start falls just before a seg start is dropped: re-add it with `extra`. When a later seg change brings the transcript's own word back inside, remove the `extra` or the word shows twice.
- Snippet whisper and RMS beat the whole-file alignment for first words after a cut (the "I have to go" row was 0.4 s late).
- Cut a repeated line even when it is the setup: the payoff should land by about 6 s.
- Zoom: alternate two levels (1.0 and 1.12) and save one bigger punch (1.3) for the payoff; four levels in a row reads frantic.
- Keep the title from quoting the payoff when the hook card builds a curiosity gap.
- bgcut fails with StopIteration when a seg is longer than every clean reel stretch: split it at a silent dip into two touching segs.

**Lessons from day 11 (PlaqueBoyMax, friend's apartment on Discord).**
- **Funny gate in practice.** 28 clips from 10 streamers, then a 14-day widening with 14 more, and nothing reached 8. The best was a 6, so per the rule we took it. Funny in QA rose 7.0, 7.8, 8.3 as the edit tightened. What paid off:
  - Open cold on the funniest question.
  - Cut the reassurance line down to its punch.
  - End on a tight close-up of the streamer doubled over laughing.
  - Clips titled "LMAO" or "😭" are often inside jokes. Weigh whether a stranger can see the cause on screen; laughing at something off camera scored 3.
- **Discord and phone-feed layouts.**
  - Use W=1728, Y=0 (full 1440 height) for the whole clip and frame each seg with `punch_z` and `punch_cs`. With a fixed point (cx, cy) and zoom z, the visible source rows run from cy*(1-1/z) to cy+(1440-cy)/z.
  - A 600 px wide portrait phone feed needs z of about 2.8 to fill the panel width. Use z 1.3 on a cam grid so the Discord control bar and the black bands drop out. Use z 3.0 to close up on one cam tile. Nudge cy by about 12 px if the green speaking border shows.
  - To jump the crop at a cut, give `keys` two points 0.0001 s apart, for example (31.4333, 1276), (31.4334, 1660).
- **Slurs.** Cut segs around them; never bleep. Check every seg edge with snippet whisper: a word that ends at 6.36 needs the seg to start at 6.40 or later. Caption "fuck" as F*** through `fix`, and expect QA to flag the audible word as an ad-suitability risk.
- **Mumbled payoff lines.** When models disagree ("sold" or "told"), caption the reading that fits the context. Leave laughter-only stretches uncaptioned, and drop any `extra` word that nobody can hear.
- **mkspec gotcha.** Any expression that uses `m()` inside the spec f-string must sit in single braces, for example `hook_until={round(m(30.4), 2) - 0.05}`. Otherwise stack.py fails with NameError.

## Lessons from day 12 (YourRAGE, IRL age guess in a store)

- **Funny gate, second pass.** The first 16 clips scored at most 6. Widening to 14 days and a further 30 streamers added nothing better. Take the cleanest setup-and-payoff exchange (question, roast, a second punchline) over a louder clip with a slur in the punchline.
- **Hooks must match who speaks.** Find out which person is the streamer before writing the hook. "He asked him…" was ambiguous. "Never ask him to guess your age 💀" works whoever is talking.
- **Moving seg edges silently drops words.** A word whose small-transcript start falls outside the new seg disappears ("SEVEN", "OKAY"). After every seg change, diff the words.py rows against the script. Re-add a dropped word with `extra`, and drop its old entry with `fix`.
- **out_fix matches the nearest word with the same text.** Two out_fix entries for the same word can cancel each other (two "YOU"s). Keep one entry per word occurrence.
- **Rows.** Glueing with `~` can push the last word onto a row of its own. A `|` break right after a short word can flash a row for 0.1 s. Check row durations in words.py and keep each row at 0.3 s or more.
- **Ending.** Do not end on `tail` padding: it drops to digital silence. Extend the last seg through room tone up to the next spoken word, and `hold` the payoff row to the end. A 1.5× zoom plus a keys jump onto the speaker makes a dry last word land harder.
- **Reviewer disagreement.** Reviewers flipped on IF timing and on seg end points (the clipped "91" against a stray "Oh"). Settle it with RMS and a snippet whisper on the source, then pick the reading that both support.
- **Result.** QA 8.5, 9.13, 9.40, 9.13. Funny peaked at 8.6 and the reviewers blamed the source ("Close." is dry). Published after the stop rule.

## Lessons from day 13 (Lacy, calm then a scream)

- **Funny gate.** Two batches, 22 clips from about 70 streamers. The winner was a pure contrast beat: calm talk, then a sudden scream. These work even without context, so the hook should name the contrast ("0 to 100 in one second 💀") rather than guess at a cause that chat only hints at.
- **Short sources.** When the laugh is a single beat, a 4.5–6 s Short is fine. Cut the dead air before the payoff, and keep about 0.9 s of stunned face after it for the loop. Never pad with the silence that follows.
- **Scream dynamics.** The calm part was 16 LU below the scream. `comp='threshold=-36dB:ratio=3:attack=5:release=200:makeup=6'` brought it to about 12 LU with no pumping. `limit` is not wired into the filter chain, so leave it out.
- **Crop around chat.** Measure where the chat really ends in the source frames (it reached x≈530, not 420). Keep 15 px or more of margin.
- **Trimming the first seg shifts every literal out_fix target.** Write targets as `m(source_t)`, never as output numbers, and re-add any word whose transcript start now falls before the seg with `extra` plus `fix None`.
- **Glue across a cut is risky.** `~` across a seg boundary pulled "MY-" early and showed the scream row before the scream. Prefer two short rows to a spoiled payoff.
- **Result.** QA 8.57, 9.59, 9.38 (funny 8.3, 9.2, 8.5). Stop rule applied; published after three clear fixes.

## Lessons from day 14 (Kai Cenat, the gift that erupts)

- **IRL clips with a visual payoff beat talking heads for "funny".** Praise turns into disaster: Kai called a party cannon "the most creative gift I have ever seen" and it went off in his hands. Hook on the irony ("He called it the most creative gift ever... seconds later 😭") and quote his words exactly, because reviewers flag paraphrases.
- **bgcut needs every seg shorter than the longest clean stretch of the Subway reel** (about 3–4 s). Split long continuous segs into contiguous pieces (`(19.17, 21.5), (21.5, 23.67)`); the joins are seamless. A StopIteration in bgcut means a seg is too long.
- **Get to the payoff by about 3.5 s.** Cut everything between the last setup line and the boom, including a reaction that comes before anything visible happens. Each round that shortened the setup raised the score.
- **Loud payoffs (roar, explosion) need explicit ducking.** A compressor alone leaves 8–10 LU between speech and roar. The `comp` string is a filter chain, so you can append `volume=volume=1-0.70*clip((t-A)/0.01\\,0\\,1)*clip((B-t)/0.15\\,0\\,1):eval=frame` with A and B from `m()` in mkspec. Ramp every gain change (120–150 ms): hard `enable=` steps are audible. Result: LRA about 2.
- **Source UI (viewer counter) at the top edge:** either crop it out with a small punch-in anchored at the bottom (`punch_z 1.07` around `(cx, 1440)`), or blur it. `blur_boxes` need a height of about 110 px or more, or boxblur fails ("chroma radius").
- **Punch-in anchor sets where the subject lands.** For the floor ending, anchor at y=200, not on the subject: anchoring on the subject pushed his head and torso out of the panel top. Work out the visible source range `[P-P/z, P+(1250-P)/z]` before rendering.
- **A caption row that spans a cut shows the next row at the cut.** mkleads pre-shows the next row there. Put `|` breaks on the last word before each cut (`fix` on the small-transcript start) so every row starts after its cut.
- **A digital-silence dropout inside a seg reads as a stutter.** Find dropouts with RMS (below −50 dB) and trim seg edges around them.
- **Result.** QA 8.2, 7.6, 8.7, 8.4 (funny 8.3, 7.5, 8.5, 8.0). The reviewer blamed the source (no face, saturated mic, smoke), so the stop rule applied: final clear fixes, then publish.

## Lessons from day 15 (Jerma, "talking dog" Glade ad)

- Search wide before you commit. Keyword-filtered scans ("scared", "lmao") turned up mostly rule breakers (n-word, rape joke, in-game nudity). A plain "top 4 clips per streamer over 14 days" list across about 40 streamers found the day's winner.
- Visual-only IRL slapstick with no speech (Fanum's "Davis runs through the Grinch") capped at 7.6 and then 6.8. The hit is a motion-blurred 0.4 s, nobody reacts out loud, and the replay read as a glitch. Skip clips where the payoff has no voice reaction.
- Slow-mo replay: stack.py has no speed control. Build a derived source (the original plus `trim,setpts=2*PTS` of the hit) and cut from that. Also set `fps=60` on the slowed part, or it judders at 15 fps.
- Tiny facecam (about 350 px): build a derived 1080x900 top-panel source with ffmpeg (frame_w=1080, frame_h=900, W=1080, Y=0). Use the content under a blurred strip with a white-bordered webcam inset, then switch to a full-height webcam over a blurred background (`overlay=enable='gte(t,T)'`) when the reaction starts. Keep the inset clear of the thing that carries the joke (here the dog's mouth).
- Patch source UI in the derived copy with `delogo` (YouTube title, play-icon flash, mouse cursor), with enable windows where needed.
- Caption rows hold at most 3 tokens. A `~` on the 3rd word allows a 4th ("THAT WAS A~ REAL"). `|` forces a break. Don't split a brand name across rows.
- Paused-video gaps are true digital silence. Start each seg no more than about 0.05 s before the first word so the dropout is too short to hear.
- The hook should set up the joke, not explain it. "Jerma paused a 90s ad to say this 😭" beat "Jerma is convinced this dog can talk".
- Day 15 QA: Grinch 7.6 then 6.8 (dropped). Jerma 7.9 and 7.9, then defect fixes and published under the stop rule.

## Lessons from day 16 (IShowSpeed, NPC lookalike)

- Game clips with a moving in-game camera need a tracked crop. Sample frames every 0.5 s on a gridline sheet, note the head centre per time, smooth with a 1-2-1 average, and put it into ffmpeg `crop=...:x='if(lt(t,a),...)'` as a piecewise-linear expression (escape commas as `\,`; write the graph to a file and pass `-filter_complex_script`). Clamp x so the source webcam never enters from the left (`max(395,expr)`).
- Masking source UI: `maskedmerge` with a grey PNG did nothing visible (chat stayed readable). What worked: crop a heavily blurred copy (`boxblur=40:3`) for each UI area, `alphamerge` it with a small feathered PNG mask (feather only the sides that face the picture), and overlay it back. Keep patches as small as the UI itself, because big patches read as beige smears over the subject.
- A source that fades to black at the end: freeze the last sharp frame with `trim` + `loop` + `setpts=PTS+T/TB` + `overlay=enable='gte(t,T)'`, and let the audio finish the last word.
- Move the webcam inset per segment (`overlay=...:enable='lt(t,T)'`, then a second overlay with `gte`) so it never covers the visual gag. Here the NPC's neck scratch was hidden behind the bottom-left inset until the inset moved right.
- A silent visual beat needs a short editorial label on one row ("SAME NECK SCRATCH"). A label split across two rows left the second half on screen for 0.3 s.
- A blurred top strip under the hook card gets a 36 px alpha ramp on the content's top edge, so the seam doesn't show.
- Day 16 QA: 7.4, 7.6, 7.9, then defect fixes and published under the stop rule. Reviewers again put the ceiling of a deadpan, no-escalation clip at about 8.5 to 9 on "funny".

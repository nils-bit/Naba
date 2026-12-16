# clip-factory

Turns Twitch clips into vertical YouTube Shorts. One Short a day. Default layout (`split.py`): stream
clip on top, brand bar, driving or slime/ASMR background below with big captions.
Used by the daily scheduled run; the full procedure is in [PLAYBOOK.md](PLAYBOOK.md).

- `setup.sh`: installs ffmpeg, Inter, yt-dlp, faster-whisper
- `list_clips.sh <login>`: top clips of the last 7 days
- `transcribe.py <srcdir> <outdir> [model]`: word timestamps per clip
- `split.py <spec.py> <outdir>`: split-screen renderer (`example_split_spec.py`)
- `engine.py <spec.py> <outdir>`: single-panel renderer and shared caption code (`example_spec.py`)
- `BACKGROUNDS.md`: hosted background reels and their licences

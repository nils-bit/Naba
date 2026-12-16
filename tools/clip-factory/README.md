# clip-factory

Turns a Twitch clip into a vertical YouTube Short with a boxed title, a framed video
panel over a blurred background and word-by-word captions. Used by the daily
scheduled run; the full procedure is in [PLAYBOOK.md](PLAYBOOK.md).

- `setup.sh`: installs ffmpeg, Inter, yt-dlp, faster-whisper
- `list_clips.sh <login>`: top clips of the last 7 days
- `transcribe.py <srcdir> <outdir> [model]`: word timestamps per clip
- `engine.py <spec.py> <outdir>`: renders every clip in the spec (`example_spec.py`)

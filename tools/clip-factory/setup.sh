#!/usr/bin/env bash
# Installs what the daily clip run needs. Idempotent; safe to re-run.
set -e
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg)
[ -f /usr/share/fonts/opentype/inter/Inter-Black.otf ] || (apt-get update -qq && apt-get install -y -qq fonts-inter)
python3 -c "import faster_whisper, yt_dlp, PIL" 2>/dev/null || pip install -q -U yt-dlp faster-whisper pillow numpy
yt-dlp --version

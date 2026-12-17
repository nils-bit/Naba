#!/usr/bin/env bash
# Installs what the daily clip run needs. Idempotent; safe to re-run.
set -e
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg)
[ -f /usr/share/fonts/opentype/inter/Inter-Black.otf ] || (apt-get update -qq && apt-get install -y -qq fonts-inter)
python3 -c "import faster_whisper, yt_dlp, PIL" 2>/dev/null || pip install -q -U yt-dlp faster-whisper pillow numpy
yt-dlp --version
# stack.py format: facecam background blur (bgblur.py) needs mediapipe + EGL and the selfie model
python3 -c "import mediapipe" 2>/dev/null || pip install -q mediapipe
ldconfig -p | grep -q libEGL.so.1 || (apt-get update -qq && apt-get install -y -qq libegl1 libgles2)
M=/tmp/clipwork/models/selfie_multiclass_256x256.tflite
[ -f $M ] || (mkdir -p /tmp/clipwork/models && curl -sSLo $M https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite)

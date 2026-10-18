#!/bin/zsh
# Builds "Notch Black Hole.app" into ./build and (unless --no-launch) launches it.
# Usage: ./build.sh [--no-launch] [--preview]
#   --preview  launch with the hole visible for 6 s so you can see it without dragging.
set -euo pipefail
cd "$(dirname "$0")"
APP="build/Notch Black Hole.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS"
swiftc -O -framework AppKit Sources/*.swift -o "$APP/Contents/MacOS/NotchBlackHole"
cp Info.plist "$APP/Contents/Info.plist"
codesign --force --sign - "$APP" >/dev/null 2>&1 || true
echo "Built $APP"
if [[ "${1:-}" != "--no-launch" ]]; then
  pkill -x NotchBlackHole 2>/dev/null || true
  open -n "$APP" --args "${@}"
fi

#!/usr/bin/env bash
# Top Twitch clips for a channel over the last 7 days, sorted by views.
# Usage: ./list_clips.sh <twitch_login> [range: 24hr|7d|30d]
yt-dlp --flat-playlist --print "%(view_count)s | %(duration)s | %(url)s | %(title)s" \
  "https://www.twitch.tv/$1/clips?filter=clips&range=${2:-7d}" 2>/dev/null | sort -t'|' -k1,1nr | head -25

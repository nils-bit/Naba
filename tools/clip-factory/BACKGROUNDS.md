# Background reels

## stack.py (current format)

| Reel | URL | Length | Content |
|---|---|---|---|
| `bg_subway.mp4` | https://d2ol7oe51mr4n9.cloudfront.net/user_31dNOGDqYXy9Xv7raTq95g94MvU/8f1594b3-35b9-469a-a800-186692de0cb7.mp4 | 181.1 s | Subway Surfers gameplay, 1080x1020, 30 fps, muted |

Recorded from the Poki web version with `subway/bot.js` and cut with `subway/reel.py`
(see `subway/README.md`). Its cut list is `subway/bg_subway.json`; `subway/bgcut.py`
needs it, so replace both together. SYBO's terms allow personal, non-commercial use
only: the channel owner chose to use it anyway in December 2026 and accepted the risk.

## split.py (older format)


Muted, pre-cropped to 1080x980, 30 fps. Download into `$W/bg/` at the start of a run.

| Reel | URL | Length | Content |
|---|---|---|---|
| `bg_drive.mp4` | https://d2ol7oe51mr4n9.cloudfront.net/user_31dNOGDqYXy9Xv7raTq95g94MvU/9604a53c-a8c4-4363-8236-2b1842a0dd1c.mp4 | 83 s | driving POV, highways and mountain roads |
| `bg_slime.mp4` | https://d2ol7oe51mr4n9.cloudfront.net/user_31dNOGDqYXy9Xv7raTq95g94MvU/22960334-aac8-42ed-b499-ba9e6e9a74aa.mp4 | 167 s | slime and plasticine ASMR on a pink backdrop |

Pick `bg_start` at random (0 to length minus clip length) so consecutive uploads look
different. Alternate drive and slime between the day's clips.

Source footage: Mixkit, every item checked as "Stock Video Free License" (free for
commercial use, no attribution). Items marked "Restricted" were not used.
Drive: 44651, 41576, 44652, 21572. Slime: 47349, 47327, 47340, 47335, 47348, 47350, 47344
(https://mixkit.co/free-stock-video/<slug>-<id>/).

To add more stock reels: only Mixkit items whose page carries `data-license="videoFree"`;
no music videos or other creators' content. The Subway Surfers reel above is the one
game-footage exception, by the owner's decision.

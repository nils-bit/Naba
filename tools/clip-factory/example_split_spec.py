# Example spec for split.py (the default layout since 2026-12-16).
# Shared keys (src, transcript, crop, segs, keys, fix, extra, out_fix) work exactly as in example_spec.py.
WORK = "/tmp/clipwork"

CLIPS = {
 "rdj_ends_stream": dict(
    src=f"{WORK}/src/01_rdj_ends.mp4",
    transcript=f"{WORK}/txm/01_rdj_ends.json",
    frame_w=2560, frame_h=1440, chat_box=[2065, 500],
    W=1150, Y=370,                       # top panel crop; H = W*860/1080 (here 916) unless given
    segs=[(2.38, 15.55), (20.3, 22.2), (22.7, 30.0)],
    keys=[(2.4, 1520), (20, 1530), (24, 1450), (30, 1420)],
    hook="Robert Downey Jr accidentally ended Kai's stream 😭💀",
    platform="TWITCH", channel_url="TWITCH.TV/KAICENAT",
    bg=f"{WORK}/bg/bg_drive.mp4", bg_start=3.0,  # see BACKGROUNDS.md
    fix={3.36: "MILLION|", 3.66: "WATCHING|", 4.12: "NOW."},
    tail=0.6,
    # on the slime reel use: cap_colors=["&H001AE1FF&", "&H0047F23A&", "&H00FFFFFF&"]
 ),
}

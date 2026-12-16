# Example spec: the "Kai asks Marvel why they never cast him" clip (published as a reference).
# Paths are filled in by the daily run; times are in SOURCE seconds unless noted.
WORK = "/tmp/claude-0/s/626061424213/scratchpad"   # daily runs: replace with their own work dir

CLIPS = {
 "B_mackie_bad_actor": dict(
    src=f"{WORK}/src/05_mackie_meme.mp4",            # downloaded Twitch clip
    transcript=f"{WORK}/txm/05_mackie_meme.json",     # transcribe.py output for that clip
    frame_w=2560, frame_h=1440,                       # source frame size (ffprobe)
    chat_box=[2065, 500],                             # stream overlay at x>=2065, y<500: crop never enters it
    W=800, H=940, Y=500,                              # crop window (source px); W/H ratio sets panel height
    segs=[(48.35, 60.0)],                             # kept ranges, concatenated in order
    keys=[(48.3, 2050), (53, 2030), (60, 2020)],      # (source time, crop centre x), cosine-eased
    title=["KAI ASKS MARVEL", "WHY THEY NEVER", "CAST HIM IN A MOVIE"], hl=[1, 2],
    credit="KAI CENAT  •  TWITCH",
    # fix: source word start time (or (time, word)) -> None (drop) | "TEXT" | ("TEXT", dt)
    #   "~" suffix = never break after this word, "|" suffix = always break after it
    fix={(49.66, "do"): "DO", (49.66, "y"): "Y'ALL", (50.24, "'all"): None, (50.24, "know"): "KNOW", 51.02: "AM?", 51.62: "YES!",
         53.22: "UP,~", 53.44: "MAN?", 54.0: "Y'ALL", 54.12: None, 54.5: "Y'ALL", 54.62: None, 55.62: "TIME,", 56.12: "Y'ALL", 56.2: None, 58.18: "NAH,"},
    extra=[(59.45, 59.8, "DUDE.")],                   # words Whisper missed (source times)
    out_fix=[("MAN?", 5.0, 5.12), ("SO", 5.13, 5.62)], # (word, old OUTPUT time, new OUTPUT time) after alignment
    # optional: cap_y=1520, upscale=True (for 1080p sources), tail=0.6, endcard=("STREAM ENDED.", 1.4)
 ),
}

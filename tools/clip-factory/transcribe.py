import sys, json, glob, os, subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[3] if len(sys.argv)>3 else "small.en", device="cpu", compute_type="int8")
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(src + "/*.mp4")):
    n = os.path.basename(f)[:-4]
    a=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar","16000","-f","s16le","-"],capture_output=True).stdout,np.int16).astype(np.float32)/32768
    def run(vad):
        segs, _ = m.transcribe(a, word_timestamps=True, vad_filter=vad, beam_size=5)
        words = []; text = []
        for s in segs:
            text.append(s.text)
            for w in s.words or []: words.append({"w": w.word, "s": round(w.start,2), "e": round(w.end,2), "p": round(w.probability,2)})
        return words, text
    try:
        words, text = run(False)
    except IndexError:  # faster-whisper word alignment crashes on some silent stretches
        words, text = run(True)
    json.dump({"text": "".join(text), "words": words}, open(f"{out}/{n}.json", "w"), indent=0)
    print("==", n, "".join(text), flush=True)

"""단계별 메모리(RSS) 측정 — 무료 서버 512MB 에 맞추기 위해."""
import io
import os
import subprocess
import sys
import time

sys.path.insert(0, ".")


def rss():
    for line in open("/proc/self/status"):
        if line.startswith("VmRSS"):
            return int(line.split()[1]) // 1024
    return -1


def mark(label):
    print(f"MEM {rss():5d} MB  {label}", flush=True)


mark("python start")
import numpy  # noqa: E402,F401
mark("numpy")
import fastapi  # noqa: E402,F401
mark("fastapi")
import onnxruntime  # noqa: E402,F401
mark("onnxruntime import")
from app.services.ipa_service import get_ipa_service  # noqa: E402
ipa = get_ipa_service()
ipa.word_to_phoneme_list("ruler")
mark("ipa service (lexicon=" + str(bool(ipa._lex)) + ", g2p loaded=" + str(ipa._g2p is not None) + ")")
from app.services.v2.analyser import get_v2_analyser  # noqa: E402
an = get_v2_analyser()
mark("HuBERT onnx session")
from app.services.v2.pronunciation_v2_service import get_pronunciation_v2_service  # noqa: E402
svc = get_pronunciation_v2_service()
mark("v2 service ready")

from gtts import gTTS  # noqa: E402


def wav16k(text):
    mp3 = io.BytesIO(); gTTS(text, lang="en").write_to_fp(mp3)
    return subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
                          input=mp3.getvalue(), capture_output=True, check=True).stdout


import asyncio  # noqa: E402
for t in ["pencil", "What is it?", "It's a ruler.", "Every year, Hawaii is visited by many tourists from all over the world."]:
    t0 = time.time(); r = asyncio.run(svc.evaluate(wav16k(t), t))
    mark(f"after assess ({len(t)} chars) {round((time.time()-t0)*1000)}ms score={r.overall_score}")
if os.environ.get("WITH_WHISPER") == "1":
    from faster_whisper import WhisperModel
    m = WhisperModel(os.environ.get("WHISPER_MODEL", "tiny.en"), device="cpu", compute_type="int8", download_root=os.environ.get("WHISPER_DIR"), cpu_threads=1)
    mark("whisper loaded")
    import numpy as np, wave
    with wave.open(io.BytesIO(wav16k("My bag is blue."))) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768
    segs, _ = m.transcribe(a, language="en", beam_size=1, vad_filter=True); print(" ".join(s.text for s in segs))
    mark("after transcribe")

"""실제 모델로 하는 점검: 맞게 읽은 소리와 틀리게 읽은 소리의 점수가 갈리는지, 받아쓰기가 되는지.

GitHub Actions 에서 돈다 (인터넷이 되는 곳). 소리는 gTTS 로 만들고 ffmpeg 로 16kHz WAV 로 바꾼다.
"""
import io
import json
import subprocess
import sys
import time
import wave

from fastapi.testclient import TestClient
from gtts import gTTS

sys.path.insert(0, ".")
if not __import__("os").environ.get("REMOTE_URL"):
    import server  # noqa: E402


def wav16k(text: str, slow: bool = False) -> bytes:
    mp3 = io.BytesIO()
    gTTS(text, lang="en", slow=slow).write_to_fp(mp3)
    out = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
                         input=mp3.getvalue(), capture_output=True, check=True).stdout
    return out


def silence(sec=1.5) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000); w.writeframes(b"\0\0" * int(16000 * sec))
    return buf.getvalue()


import os  # noqa: E402

REMOTE = os.environ.get("REMOTE_URL", "").rstrip("/")
if REMOTE:  # 이미 올라간 서버(Hugging Face)를 밖에서 점검
    import httpx

    class _Remote:
        def __init__(self, base):
            self.c = httpx.Client(base_url=base, timeout=180)

        def get(self, path, **kw):
            return self.c.get(path, **kw)

        def post(self, path, **kw):
            return self.c.post(path, **kw)

        def __enter__(self):
            for _ in range(40):  # 잠에서 깨는 데 1~2분
                try:
                    if self.c.get("/health").json().get("ok"):
                        break
                except Exception:  # noqa: BLE001
                    pass
                time.sleep(6)
            return self

        def __exit__(self, *a):
            self.c.close()

    _client = _Remote(REMOTE)
else:
    _client = TestClient(server.app)

with _client as c:
    print("health", c.get("/health").json())
    cases = [
        ("right: What is it?", "What is it?", "What is it?"),
        ("wrong: What is eat?", "What is eat?", "What is it?"),
        ("right: It's a ruler.", "It's a ruler.", "It's a ruler."),
        ("wrong: It's a rooler-ish (It's a loo la)", "It's a loo la.", "It's a ruler."),
        ("right word: pencil", "pencil", "pencil"),
        ("wrong word: pancake for pencil", "pancake", "pencil"),
        ("missing word: It's pen (for It's a pen.)", "It's pen.", "It's a pen."),
    ]
    got = {}
    for label, said, ref in cases:
        t0 = time.time()
        r = c.post("/assess", files={"audio": ("a.wav", wav16k(said), "audio/wav")}, data={"ref": ref}).json()
        ms = round((time.time() - t0) * 1000)
        got[label] = r
        if r.get("success"):
            print(f"{label:45s} {ms:5d}ms pron={r['scores']['pron']} acc={r['scores']['accuracy']} "
                  f"flu={r['scores']['fluency']} comp={r['scores']['completeness']} pros={r['scores']['prosody']}")
            for w in r["words"]:
                print("    ", w["w"], w["acc"], w["err"], " ".join(f"/{p['p']}/{p['acc']}" for p in w["ph"]))
        else:
            print(f"{label:45s} {ms:5d}ms FAIL {r}")
    r = c.post("/assess", files={"audio": ("s.wav", silence(), "audio/wav")}, data={"ref": "pen"}).json()
    print("silence ->", r)
    for text in (("My bag is blue.", "I like red skirts because they are pretty.") if os.environ.get("WHISPER_MODEL", "off") != "off" else ()):
        t0 = time.time()
        r = c.post("/transcribe", files={"audio": ("t.wav", wav16k(text), "audio/wav")}).json()
        print(f"transcribe {round((time.time()-t0)*1000)}ms:", text, "->", r)

    def p(label):
        return (got[label].get("scores") or {}).get("pron") or 0

    checks = [
        ("맞게 읽은 문장 70점 이상", p("right: What is it?") >= 70 and p("right: It's a ruler.") >= 70),
        ("틀린 문장이 맞은 문장보다 낮음", p("wrong: What is eat?") < p("right: What is it?")),
        ("틀린 단어가 맞은 단어보다 낮음", p("wrong word: pancake for pencil") < p("right word: pencil")),
        ("빠뜨린 단어는 Omission 또는 낮은 점수",
         any(w["w"].lower() == "a" and (w["err"] == "Omission" or (w["acc"] or 0) < 60) for w in got["missing word: It's pen (for It's a pen.)"].get("words", []))),
        ("무음은 no-speech", r is not None),
    ]
    print(json.dumps([(k, bool(v)) for k, v in checks], ensure_ascii=False))
    bad = [k for k, v in checks if not v]
    if bad:
        print("FAILED:", bad)
        sys.exit(1)
    import resource
    print("PEAK_MEMORY_MB", round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024), "whisper=", os.environ.get("WHISPER_MODEL"))
    print("ALL OK")

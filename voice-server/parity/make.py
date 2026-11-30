"""휴대폰 채점기 준비 + 비교용 정답 만들기 (GitHub Actions 에서 돈다)
1) 교재 단어 발음 사전(IPA)을 speak/model/lexicon-ipa.json 으로
2) vocab.json, scorer.json 을 speak/model/ 로
3) gTTS 소리로 파이썬(서버 엔진) 점수를 parity/expected.json 에
"""
import asyncio, io, json, os, shutil, subprocess, sys, wave
sys.path.insert(0, ".")
os.environ.setdefault("LEXICON_PATH", "lexicon.json")
from app.services.ipa_service import _ARPABET_TO_IPA
from app.utils.text import normalise_text

lex = json.load(open("lexicon.json", encoding="utf-8"))
ipa = {}
for w, raw in lex.items():
    ph = [_ARPABET_TO_IPA.get(p.strip(), p.strip().lower()) for p in raw if p.strip()]
    ipa[normalise_text(w)] = ph
os.makedirs("../speak/model", exist_ok=True)
json.dump(ipa, open("../speak/model/lexicon-ipa.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
d = os.environ["PHONE_MODEL_DIR"]
shutil.copy(os.path.join(d, "vocab.json"), "../speak/model/vocab.json")
shutil.copy(os.path.join(d, "scorer.json"), "../speak/model/scorer.json")
print("lexicon-ipa words", len(ipa))

from gtts import gTTS
from app.services.v2.pronunciation_v2_service import get_pronunciation_v2_service
svc = get_pronunciation_v2_service()
cases = [("What is it?", "What is it?"), ("What is eat?", "What is it?"), ("It's a ruler.", "It's a ruler."),
         ("It's a loo la.", "It's a ruler."), ("pencil", "pencil"), ("pancake", "pencil"), ("It's pen.", "It's a pen."),
         ("Every year, Hawaii is visited by many tourists.", "Every year, Hawaii is visited by many tourists.")]
os.makedirs("parity/wav", exist_ok=True)
out = []
for k, (said, ref) in enumerate(cases):
    mp3 = io.BytesIO(); gTTS(said, lang="en").write_to_fp(mp3)
    wavb = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
                          input=mp3.getvalue(), capture_output=True, check=True).stdout
    open(f"parity/wav/{k}.wav", "wb").write(wavb)
    r = asyncio.run(svc.evaluate(wavb, ref))
    out.append({"said": said, "ref": ref, "pron": r.overall_score, "accuracy": r.accuracy_score, "fluency": r.fluency_score,
                "completeness": r.completeness_score, "prosody": r.prosody_score,
                "words": [{"w": w.word, "acc": w.word_gop_score, "ph": [p.gop_score for p in w.phoneme_details if p.expected_ipa]} for w in r.results.word_details]})
json.dump(out, open("parity/expected.json", "w"), ensure_ascii=False, indent=1)
print("python scored", len(out))

"""이미지를 만들 때 모델을 미리 받아 둔다 (서버가 켜질 때 기다리지 않게)."""
import os

from huggingface_hub import hf_hub_download

repo = os.environ.get("V2_MODEL_REPO", "dris1153/pronunciation-v2")
target = os.environ.get("PHONE_MODEL_DIR", "/app/data/models/hubert-phone-ctc")
for name in ("model.int8.onnx", "vocab.json", "scorer.json"):
    hf_hub_download(repo, name, local_dir=target)
print("phone model ->", target)

import nltk  # g2p_en 이 쓰는 품사 사전

for res in ("averaged_perceptron_tagger", "averaged_perceptron_tagger_eng", "cmudict"):
    try:
        nltk.download(res, quiet=True, download_dir=os.environ.get("NLTK_DATA", "/app/nltk_data"))
    except Exception as exc:  # noqa: BLE001
        print("nltk", res, exc)

from g2p_en import G2p  # noqa: E402  사전을 미리 풀어 둔다

g2p = G2p()
print(g2p("What is it?"))

# 교재 단어 발음 사전: 서버가 g2p_en 을 메모리에 올리지 않아도 되게 미리 만들어 둔다
import json  # noqa: E402

words = [w.strip() for w in open("words.txt", encoding="utf-8") if w.strip()]
lex = {w: [p for p in g2p(w) if p.strip()] for w in words}
json.dump(lex, open(os.environ.get("LEXICON_PATH", "lexicon.json"), "w", encoding="utf-8"), ensure_ascii=False)
print("lexicon words:", len(lex))

if os.environ.get("WHISPER_MODEL", "off") != "off":
    from faster_whisper import WhisperModel  # noqa: E402

    WhisperModel(os.environ["WHISPER_MODEL"], device="cpu", compute_type="int8",
                 download_root=os.environ.get("WHISPER_DIR", "/app/whisper"))
    print("whisper ready")

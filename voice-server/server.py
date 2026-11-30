"""웨일리 음성 서버 — 무료로 직접 돌리는 발음(음소) 채점 + 받아쓰기

학원 워커(hello-world)가 아이 녹음(16kHz WAV)을 이 서버로 보낸다.
  POST /assess      audio + ref(읽어야 할 문장) → 발음·정확도·유창성·완성도·운율, 단어·음소 점수
  POST /transcribe  audio → 아이가 말한 영어 글자 (AI 자유 대화용)
  GET  /health      준비 상태

채점은 공개 프로그램 pronunciation-service(Apache-2.0, dris1153)의 v2 엔진을 그대로 쓴다
(HuBERT 음소 모델 ONNX INT8 + speechocean762 전문가 점수로 학습한 채점기). 원본 저작권 표시는 NOTICE·LICENSE.
받아쓰기(자유 대화)는 기본으로 꺼 둔다(WHISPER_MODEL=off). 무료 서버 512MB 에 맞추려고 학원 워커가 Cloudflare 무료 AI 로 받아쓴다.
메모리가 넉넉한 서버라면 WHISPER_MODEL=tiny.en 이나 base.en 으로 켤 수 있다.

열쇠: 환경 변수 WHALE_KEY 를 넣으면 X-Whale-Key 머리말이 맞는 요청만 받는다(비우면 누구나).
"""
from __future__ import annotations

import asyncio
import io
import os
import time
import wave

import numpy as np
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import JSONResponse

app = FastAPI(title="Whale voice server", docs_url=None, redoc_url=None)
MAX_BYTES = 4 * 1024 * 1024
STARTED = time.time()
_state: dict = {"assess": None, "whisper": None, "errors": {}}


def _check_key(given: str | None) -> None:
    want = os.environ.get("WHALE_KEY", "")
    if want and given != want:
        raise HTTPException(status_code=401, detail="bad key")


def _assess_service():
    if _state["assess"] is None:
        from app.services.v2.pronunciation_v2_service import get_pronunciation_v2_service
        _state["assess"] = get_pronunciation_v2_service()
    return _state["assess"]


def _whisper():
    if os.environ.get("WHISPER_MODEL", "off") == "off":
        raise RuntimeError("whisper off")
    if _state["whisper"] is None:
        from faster_whisper import WhisperModel
        name = os.environ.get("WHISPER_MODEL")
        _state["whisper"] = WhisperModel(name, device="cpu", compute_type="int8",
                                         download_root=os.environ.get("WHISPER_DIR", "/app/whisper"))
    return _state["whisper"]


@app.on_event("startup")
async def _warm() -> None:
    # 첫 아이가 기다리지 않게 미리 불러 둔다. 실패해도 서버는 뜨고 /health 에 이유가 보인다.
    jobs = [("assess", _assess_service)]
    if os.environ.get("WHISPER_MODEL", "off") != "off":
        jobs.append(("whisper", _whisper))
    for name, fn in jobs:
        try:
            await asyncio.to_thread(fn)
        except Exception as exc:  # noqa: BLE001
            _state["errors"][name] = repr(exc)[:300]


@app.get("/")
@app.get("/health")
async def health() -> dict:
    import resource
    return {
        "memMB": round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024),
        "ok": _state["assess"] is not None,
        "assess": _state["assess"] is not None,
        "transcribe": _state["whisper"] is not None,
        "errors": _state["errors"],
        "uptimeSec": round(time.time() - STARTED),
    }


def _num(v):
    try:
        return round(max(0.0, min(100.0, float(v))), 1)
    except (TypeError, ValueError):
        return None


def _normalize(resp) -> dict:
    """원본 응답 → 학원 앱이 쓰는 모양 (Azure 결과와 같은 칸)."""
    words = []
    for w in resp.results.word_details:
        err = getattr(w.error_type, "value", str(w.error_type))
        if err not in ("Omission", "Mispronunciation", "Insertion"):
            err = "None"
        words.append({
            "w": w.word,
            "acc": _num(w.word_gop_score),
            "err": err,
            "ph": [{"p": p.expected_ipa, "acc": _num(p.gop_score)} for p in w.phoneme_details if p.expected_ipa],
        })
    return {
        "success": True,
        "engine": "whale",
        "heard": "",
        "heardIpa": resp.transcribed_text,
        "scores": {
            "pron": _num(resp.overall_score),
            "accuracy": _num(resp.accuracy_score),
            "fluency": _num(resp.fluency_score),
            "completeness": _num(resp.completeness_score),
            "prosody": _num(resp.prosody_score),
        },
        "words": words,
    }


@app.post("/assess")
async def assess(audio: UploadFile = File(...), ref: str = Form(...), x_whale_key: str | None = Header(default=None)):
    _check_key(x_whale_key)
    data = await audio.read()
    if len(data) < 2000:
        return JSONResponse({"success": False, "error": "too-short"})
    if len(data) > MAX_BYTES:
        return JSONResponse({"success": False, "error": "too-long"})
    ref = " ".join(ref.split())[:300]
    if not ref:
        return JSONResponse({"success": False, "error": "no-ref"})
    try:
        resp = await _assess_service().evaluate(data, ref)
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        return JSONResponse({"success": False, "error": "assess-failed", "message": str(exc)[:200]})
    out = _normalize(resp)
    if not out["scores"]["pron"]:
        # 원본은 소리가 없거나 말을 못 알아들으면 0점을 준다 → 앱에서 '다시 읽기' 안내
        return JSONResponse({"success": False, "error": "no-speech"})
    return out


def _decode_wav16k(data: bytes) -> np.ndarray:
    try:
        with wave.open(io.BytesIO(data)) as w:
            if w.getframerate() == 16000 and w.getsampwidth() == 2 and w.getnchannels() == 1:
                return np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    except wave.Error:
        pass
    from app.utils.audio import load_audio_from_bytes
    wav, _ = load_audio_from_bytes(data)
    return wav.astype(np.float32)


@app.post("/transcribe")
async def transcribe(audio: UploadFile = File(...), x_whale_key: str | None = Header(default=None)):
    _check_key(x_whale_key)
    data = await audio.read()
    if len(data) < 2000 or len(data) > MAX_BYTES:
        return JSONResponse({"success": False, "error": "bad-size"})

    def run() -> str:
        wav = _decode_wav16k(data)
        segs, _ = _whisper().transcribe(wav, language="en", beam_size=1, vad_filter=True,
                                        condition_on_previous_text=False)
        return " ".join(s.text.strip() for s in segs).strip()

    try:
        text = await asyncio.to_thread(run)
    except Exception as exc:  # noqa: BLE001
        return JSONResponse({"success": False, "error": "transcribe-failed", "message": str(exc)[:200]})
    if not text:
        return JSONResponse({"success": False, "error": "no-speech"})
    return {"success": True, "heard": text}

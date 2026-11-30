---
title: Whale Voice
emoji: 🐳
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
license: apache-2.0
---

# 웨일리 음성 서버 (고래영어)

웨일리 스피킹 앱의 **무료 발음 채점·받아쓰기 서버**입니다. 학원 워커가 아이 녹음을 보내면
발음·정확도·유창성·완성도·운율 점수와 단어·음소(소리)별 점수, 자유 대화 받아쓰기를 돌려줍니다.

| 주소 | 하는 일 |
|---|---|
| `POST /assess` (audio, ref) | 정해진 문장 발음 채점 |
| `POST /transcribe` (audio) | 아이가 말한 영어 받아쓰기 (AI 대화용) |
| `GET /health` | 준비 상태 |

- 채점: [pronunciation-service](https://github.com/dris1153/pronunciation-service) v2 (Apache-2.0) —
  HuBERT 음소 모델(ONNX INT8) + speechocean762 전문가 점수로 학습한 채점기. 원본 표시는 `NOTICE`, `LICENSE`.
- 받아쓰기: faster-whisper `base.en` (MIT).
- PyTorch 없이, 교재 단어 발음 사전(`words.txt` → `lexicon.json`)과 가벼운 ONNX 설정으로 **메모리 약 250MB**.
  Render 무료 서버(512MB)에서 돌아간다. 한 문장 0.2~0.5초.
- 자유 대화 받아쓰기는 기본으로 꺼 둠(`WHISPER_MODEL=off`). 학원 워커가 Cloudflare 무료 AI 로 받아쓴다.

## Render 무료 서버에 올리기 (카드 없음)
1. render.com 가입 → **New + → Web Service** → **Public Git Repository**: `https://github.com/a28008005-sketch/dailytest`
2. Name `whale-voice` · Region **Singapore** · Branch `main` · Root Directory `voice-server` · Language **Docker** · Instance **Free**
3. **Deploy** → 몇 분 뒤 `https://whale-voice….onrender.com/health` 에서 `"ok":true`
4. 학원 워커 변수 `WHALE_VOICE_URL` 에 그 주소를 넣는다.

무료 서버는 15분 동안 아무도 안 쓰면 잠든다. 아이가 [출발!]을 누르면 워커가 먼저 깨운다(30초~1분).

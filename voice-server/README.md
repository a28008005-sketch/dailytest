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
- PyTorch 없이 돌려서 무료 CPU(2코어)에서도 짧은 문장 하나에 0.3초 안팎.

# 웨일리 음성 서버 — Hugging Face Spaces(무료 CPU)에서 그대로 돌아가게 만든 이미지
FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libsndfile1 \
 && rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 1000 user
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

ENV PHONE_MODEL_DIR=/app/data/models/hubert-phone-ctc \
    PHONE_MODEL_INT8=true \
    NLTK_DATA=/app/nltk_data \
    WHISPER_DIR=/app/whisper \
    WHISPER_MODEL=base.en \
    MAX_CONCURRENT_INFERENCES=2 \
    HF_HUB_DISABLE_TELEMETRY=1 \
    PYTHONUNBUFFERED=1

COPY download_models.py .
RUN python download_models.py

COPY . .
RUN chown -R user:user /app
USER user

EXPOSE 7860
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "7860", "--workers", "1"]

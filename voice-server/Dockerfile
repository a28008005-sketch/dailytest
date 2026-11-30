# 웨일리 음성 서버 — Render 무료 서버(메모리 512MB)나 아무 Docker 서버에서 그대로 돌아가는 이미지
# 서버가 정해 주는 PORT 로 열린다 (Render 10000, Hugging Face 7860)
FROM python:3.11-slim


RUN useradd -m -u 1000 user
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

ENV PHONE_MODEL_DIR=/app/data/models/hubert-phone-ctc \
    PHONE_MODEL_INT8=true \
    NLTK_DATA=/app/nltk_data \
    WHISPER_DIR=/app/whisper \
    WHISPER_MODEL=off \
    ORT_LEAN=1 \
    LEXICON_PATH=/app/lexicon.json \
    MAX_CONCURRENT_INFERENCES=1 \
    OMP_NUM_THREADS=1 \
    MALLOC_ARENA_MAX=2 \
    HF_HUB_DISABLE_TELEMETRY=1 \
    PYTHONUNBUFFERED=1

COPY download_models.py words.txt ./
RUN python download_models.py

COPY . .
RUN chown -R user:user /app
USER user

EXPOSE 7860
CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port ${PORT:-7860} --workers 1"]

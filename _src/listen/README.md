# 데일리 듣기 음원 (미국 남성)

`index.html`(데일리 듣기)과 `test/index.html`(데일리테스트)이 함께 쓰는 단어·문장별 음원 `listen/*.mp3`.

- 목소리: Kokoro-82M v1.0 `am_fenrir` (Apache-2.0), 만드는 빠르기 0.72
- 발음 기호: misaki(미국식). 사전에 없는 이름과 뜻에 따라 읽는 법이 다른 낱말은 `ph.py` 의 `D`·`FIX` 에 적는다
- 낱말만 읽히면 첫 f·s 가 v·z 로 뭉개져서, 앞에 말을 붙여 읽힌 뒤 그 낱말만 잘라 쓴다 (`speak`). `kd.onnx` 는 kokoro-v1.0.onnx 에 길이 출력 `/encoder/Clip_output_0` 을 더한 것
- `gen.py` 는 단어·짧은 구를 whisper 로 다시 들어 보고, 다르게 들리면 빠르기를 바꿔 새로 만든다 (긴 문장은 여섯에 하나꼴로 확인)
- 화면 속도: 천천히 0.75 · 보통 1 · 빠르게 1.2 (`SPEEDS`). 재생 중에도 바뀐다
- `audio/`(옛 하루치 음원)는 다른 앱의 조각 자르기가 쓰므로 남겨 둔다

단어·문장을 바꾸거나 더했을 때:

    pip install kokoro-onnx misaki sherpa-onnx soundfile spacy
    # kokoro-v1.0.onnx, voices-v1.0.bin (thewh1teagle/kokoro-onnx 릴리스), sherpa-onnx-whisper-small.en 을 작업 폴더에 둔다
    python3 _src/listen/gen.py 0 1                 # 작업 폴더에서 실행 → out/
    python3 _src/listen/install.py <작업폴더>/out    # 저장소 루트에서 실행 → listen/

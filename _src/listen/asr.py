import sherpa_onnx,re
d='sherpa-onnx-whisper-small.en/small.en-'
def rec(th=2): return sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',language='en',num_threads=th)
def hear(r,a,sr):
    s=r.create_stream(); s.accept_waveform(sr,a); r.decode_stream(s); return s.result.text.strip()
def n(t): return re.sub(r"[^a-z0-9 ]","",t.lower().replace('’',"'")).strip()

/* 웨일리 목소리 찾기 일꾼 — Silero VAD(MIT, model/silero_vad_LICENSE.txt)로
   녹음 속에서 '사람 목소리'인 부분을 32ms 단위로 찾아 준다. 화면이 멈추지 않게 따로 돈다. */
var ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
importScripts(ORT + 'ort.min.js');
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = ORT;
var sess = null, loading = null;
function load() {
  if (!loading) loading = ort.InferenceSession.create('model/silero_vad_v5.onnx', { executionProviders: ['wasm'] })
    .then(function (s) { sess = s; return s; }).catch(function (e) { loading = null; throw e; });
  return loading;
}
self.onmessage = async function (e) {
  var m = e.data || {};
  if (m.type === 'load') { load().then(function () { self.postMessage({ type: 'ready' }); }, function (err) { self.postMessage({ type: 'fail', error: String(err && err.message || err) }); }); return; }
  if (m.type === 'vad') {
    try {
      await load();
      var x = m.pcm, n = Math.floor(x.length / 512), out = new Float32Array(n);
      var state = new ort.Tensor('float32', new Float32Array(2 * 128), [2, 1, 128]);
      var sr = new ort.Tensor('int64', BigInt64Array.from([16000n]), []);
      var buf = new Float32Array(576);
      for (var i = 0; i < n; i++) {
        buf.copyWithin(0, 512, 576);           // 앞 조각의 끝 64개를 이어 붙인다 (v5 규칙)
        buf.set(x.subarray(i * 512, i * 512 + 512), 64);
        var r = await sess.run({ input: new ort.Tensor('float32', buf.slice(), [1, 576]), state: state, sr: sr });
        out[i] = r.output.data[0]; state = r.stateN;
      }
      self.postMessage({ type: 'probs', id: m.id, probs: out }, [out.buffer]);
    } catch (err) { self.postMessage({ type: 'probs', id: m.id, probs: null, error: String(err && err.message || err) }); }
  }
};

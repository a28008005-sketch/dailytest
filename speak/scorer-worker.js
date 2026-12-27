/* 웨일리 휴대폰 채점기 일꾼 — 화면이 멈추지 않게 채점은 따로 돈다 */
var ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
importScripts(ORT + 'ort.min.js', 'whale-scorer.js');
var scorer = null, loading = null;
self.onmessage = async function (e) {
  var m = e.data || {};
  if (m.type === 'load') {
    if (!loading) {
      loading = WhaleScorer.load({ ort: self.ort, wasmPaths: ORT, onProgress: function (p) { self.postMessage({ type: 'progress', p: p }); } })
        .then(function (s) { scorer = s; self.postMessage({ type: 'ready' }); return s.warm(); })
        .catch(function (err) { loading = null; self.postMessage({ type: 'fail', error: String(err && err.message || err) }); });
    }
    return;
  }
  if (m.type === 'assess') {
    var r;
    try { r = scorer ? await scorer.assess(m.wave, m.ref) : { success: false, error: 'not-ready' }; }
    catch (err) { r = { success: false, error: 'local-failed', message: String(err && err.message || err) }; }
    self.postMessage({ type: 'result', id: m.id, r: r });
  }
};

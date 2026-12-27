/* 웨일리 휴대폰 채점기 — 서버 없이 아이 휴대폰 안에서 발음(음소)을 채점한다.
 *
 * 학원 음성 서버(voice-server)와 같은 엔진을 그대로 옮겼다:
 *   pronunciation-service v2 (Apache-2.0, dris1153) — HuBERT 음소 모델(ONNX INT8)
 *   + CTC 강제 정렬 + GOP 특징 + speechocean762 로 학습한 채점기(scorer.json)
 * 원본 파이썬: voice-server/app/services/v2/*.py, phoneme_align.py, ipa_service.py
 *
 * 브라우저: window.WhaleScorer.load({ ort, onProgress }) → scorer.assess(float32Wave16k, refText)
 * Node(점검용): const WS = require('./whale-scorer.js'); WS.create({ ort, model, vocab, scorer, lexicon })
 */
(function (root) {
  'use strict';

  var ARPA = {
    AA: 'ɑ', AE: 'æ', AH: 'ʌ', AH0: 'ə', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', B: 'b', CH: 'tʃ', D: 'd', DH: 'ð',
    EH: 'ɛ', ER: 'ɝ', ER0: 'ɚ', EY: 'eɪ', F: 'f', G: 'ɡ', HH: 'h', IH: 'ɪ', IY: 'i', JH: 'dʒ', K: 'k',
    L: 'l', M: 'm', N: 'n', NG: 'ŋ', OW: 'oʊ', OY: 'ɔɪ', P: 'p', R: 'ɹ', S: 's', SH: 'ʃ', T: 't',
    TH: 'θ', UH: 'ʊ', UW: 'u', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ'
  };
  function arpaToIpa(p) {
    if (ARPA[p]) return ARPA[p];
    var base = p.replace(/[0-2]$/, '');
    if (base === 'AH' && /0$/.test(p)) return 'ə';
    if (base === 'ER' && /0$/.test(p)) return 'ɚ';
    return ARPA[base] || p.toLowerCase();
  }
  // 파이썬 sorted(set(_ARPABET_TO_IPA.values())) 와 같은 순서 (코드 포인트 순)
  var PHONES = (function () {
    var set = {};
    Object.keys(ARPA).forEach(function (k) { set[ARPA[k]] = 1; });
    return Object.keys(set).sort(function (a, b) { return cmpCode(a, b); });
  })();
  function cmpCode(a, b) { // 파이썬 문자열 비교와 같게: 코드 포인트 순
    var A = Array.from(a), B = Array.from(b);
    for (var i = 0; i < Math.min(A.length, B.length); i++) {
      var d = A[i].codePointAt(0) - B[i].codePointAt(0);
      if (d) return d;
    }
    return A.length - B.length;
  }
  var PHONE_IDX = {}; PHONES.forEach(function (p, i) { PHONE_IDX[p] = i; });

  var GROUPS = [['i', 'ɪ', 'eɪ', 'ɛ', 'æ'], ['ʌ', 'ə', 'ɑ', 'ɚ', 'ɝ'], ['u', 'ʊ', 'oʊ', 'ɔ'], ['aɪ', 'aʊ', 'ɔɪ'],
    ['p', 't', 'k'], ['b', 'd', 'ɡ'], ['f', 'θ', 's', 'ʃ', 'h'], ['v', 'ð', 'z', 'ʒ'], ['tʃ', 'dʒ'], ['m', 'n', 'ŋ'], ['l', 'ɹ', 'w', 'j']];
  var GROUP_OF = {}; GROUPS.forEach(function (g, i) { g.forEach(function (p) { GROUP_OF[p] = i; }); });
  function similarity(a, b) {
    if (a === b) return 1;
    var ga = GROUP_OF[a], gb = GROUP_OF[b];
    return ga !== undefined && ga === gb ? 0.3 : 0;
  }

  // ── 글자 정리 (파이썬 normalise_text / text_to_words) ──
  function normalise(text) {
    var t = String(text).toLowerCase().trim().normalize('NFKD');
    t = t.replace(/[^a-z0-9\s']/g, '').replace(/\s+/g, ' ').trim();
    return t;
  }
  function textToWords(text) { var t = normalise(text); return t ? t.split(' ') : []; }

  // ── 음소 정렬 (파이썬 _align_phonemes, 같은 비용·같은 되짚기 순서) ──
  function alignPhonemes(ref, act) {
    var n = ref.length, m = act.length, dp = [], i, j;
    for (i = 0; i <= n; i++) { dp.push(new Float64Array(m + 1)); dp[i][0] = i; }
    for (j = 0; j <= m; j++) dp[0][j] = j;
    var cost = function (a, b) { return a === b ? 0 : (similarity(a, b) > 0 ? 0.85 : 1); };
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost(ref[i - 1], act[j - 1]));
    }
    var ops = []; i = n; j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0) {
        var diag = dp[i - 1][j - 1] + cost(ref[i - 1], act[j - 1]), up = dp[i - 1][j] + 1, best = dp[i][j];
        if (Math.abs(best - diag) < 1e-6) { ops.push([ref[i - 1] === act[j - 1] ? 'match' : 'substitute', ref[i - 1], act[j - 1]]); i--; j--; }
        else if (Math.abs(best - up) < 1e-6) { ops.push(['delete', ref[i - 1], '']); i--; }
        else { ops.push(['insert', '', act[j - 1]]); j--; }
      } else if (i > 0) { ops.push(['delete', ref[i - 1], '']); i--; }
      else { ops.push(['insert', '', act[j - 1]]); j--; }
    }
    return ops.reverse();
  }

  // ── CTC 강제 정렬 (파이썬 forced_align) ── lp: Float64Array T*V
  var NEG = -1e30;
  function forcedAlign(lp, T, V, targets) {
    var L = targets.length;
    if (!L) return [];
    var repeats = 0; for (var k = 1; k < L; k++) if (targets[k] === targets[k - 1]) repeats++;
    if (T < L + repeats) throw new Error('too-short');
    var S = 2 * L + 1, labels = new Int32Array(S), skip = new Uint8Array(S), s, t;
    for (k = 0; k < L; k++) labels[2 * k + 1] = targets[k];
    for (s = 3; s < S; s += 2) skip[s] = targets[(s - 1) / 2] !== targets[(s - 3) / 2] ? 1 : 0;
    var alpha = new Float64Array(S).fill(NEG), next = new Float64Array(S);
    var back = new Uint8Array(T * S);
    alpha[0] = lp[labels[0]]; alpha[1] = lp[labels[1]];
    for (t = 1; t < T; t++) {
      var row = t * V;
      for (s = 0; s < S; s++) {
        var stay = alpha[s], p1 = s >= 1 ? alpha[s - 1] : NEG, p2 = skip[s] && s >= 2 ? alpha[s - 2] : NEG;
        var c = 0, v = stay;
        if (p1 > v) { v = p1; c = 1; }
        if (p2 > v) { v = p2; c = 2; }
        back[t * S + s] = c;
        next[s] = v + lp[row + labels[s]];
      }
      var tmp = alpha; alpha = next; next = tmp;
    }
    s = alpha[S - 1] >= alpha[S - 2] ? S - 1 : S - 2;
    var path = new Int32Array(T);
    for (t = T - 1; t >= 0; t--) { path[t] = s; s -= back[t * S + s]; }
    var spans = [];
    for (k = 0; k < L; k++) {
      var a = -1, b = -1;
      for (t = 0; t < T; t++) if (path[t] === 2 * k + 1) { if (a < 0) a = t; b = t; }
      spans.push([a, b + 1]);
    }
    return spans;
  }

  // ── 채점기 (파이썬 Mlp / Linear) ──
  function matvec(x, W) { // x[in] · W[in][out]
    var out = new Float64Array(W[0].length);
    for (var i = 0; i < x.length; i++) { var xi = x[i]; if (!xi) continue; var r = W[i]; for (var j = 0; j < r.length; j++) out[j] += xi * r[j]; }
    return out;
  }
  function mlpPredict(m, x) {
    var h = new Float64Array(x.length);
    for (var i = 0; i < x.length; i++) h[i] = Math.max(-10, Math.min(10, (x[i] - m.mean[i]) / m.std[i]));
    for (var l = 0; l < m.layers.length; l++) {
      var W = m.layers[l][0], b = m.layers[l][1], o = matvec(h, W);
      for (var j = 0; j < o.length; j++) { o[j] += b[j]; if (l < m.layers.length - 1 && o[j] < 0) o[j] = 0; }
      h = o;
    }
    return h[0];
  }
  function linPredict(m, x) {
    var s = m.b;
    for (var i = 0; i < x.length; i++) s += (x[i] - m.mean[i]) / m.std[i] * m.w[i];
    return s;
  }
  var mean = function (a) { return a.reduce(function (p, c) { return p + c; }, 0) / a.length; };
  var std = function (a) { var mu = mean(a); return Math.sqrt(mean(a.map(function (v) { return (v - mu) * (v - mu); }))); };
  var clip = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var FRAME_MS = 20;

  function analyse(lp, T, V, words, vocab) {
    var pid = {}; vocab.forEach(function (p, i) { pid[p] = i; });
    var analysed = words.map(function (w) {
      return { word: w[0], phones: w[1].filter(function (p) { return p in pid; }).map(function (p) { return { expected: p, heard: '', start: 0, end: 0, lpp: 0, features: null }; }), inserted: [] };
    }).filter(function (w) { return w.phones.length; });
    if (!analysed.length) throw new Error('no-pronounceable');
    var flat = []; analysed.forEach(function (w, wi) { w.phones.forEach(function (ph) { flat.push([wi, ph]); }); });
    var targets = flat.map(function (f) { return pid[f[1].expected]; });
    var spans = forcedAlign(lp, T, V, targets);
    flat.forEach(function (f, k) {
      var ph = f[1], sp = spans[k];
      ph.start = sp[0]; ph.end = sp[1];
      var timingEnd = k + 1 < spans.length ? spans[k + 1][0] : sp[1];
      var mu = new Float64Array(V);
      for (var t = sp[0]; t < sp[1]; t++) for (var v = 0; v < V; v++) mu[v] += lp[t * V + v];
      for (v = 0; v < V; v++) mu[v] /= (sp[1] - sp[0]);
      var lpp = mu[targets[k]], feats = [lpp];
      for (v = 1; v < V; v++) feats.push(lpp - mu[v]);
      feats.push(Math.log(Math.max(1, timingEnd - sp[0])));
      ph.features = feats; ph.lpp = lpp;
    });
    // 들린 소리: 프레임마다 가장 높은 것, 겹침·빈칸 빼기
    var heard = [], prev = -1;
    for (var t = 0; t < T; t++) {
      var best = 0, bv = -Infinity;
      for (var v = 0; v < V; v++) if (lp[t * V + v] > bv) { bv = lp[t * V + v]; best = v; }
      if (best !== prev && best !== 0) heard.push(vocab[best]);
      prev = best;
    }
    var pos = 0, lastWord = 0, expected = flat.map(function (f) { return f[1].expected; });
    alignPhonemes(expected, heard).forEach(function (op) {
      if (op[0] === 'insert') { analysed[lastWord].inserted.push(op[2]); return; }
      lastWord = flat[pos][0];
      flat[pos][1].heard = op[0] === 'delete' ? '' : op[2];
      pos++;
    });
    analysed.forEach(function (w) { w.start = w.phones[0].start; w.end = w.phones[w.phones.length - 1].end; });
    return { words: analysed, heard: heard, nFrames: T };
  }

  function score(sc, a) {
    var phonePred = a.words.map(function (w) {
      var lpps = w.phones.map(function (p) { return p.lpp; }), mu = mean(lpps), mn = Math.min.apply(null, lpps);
      return w.phones.map(function (p, i) {
        var sim = p.heard ? similarity(p.expected, p.heard) : 0;
        var oh = new Array(PHONES.length).fill(0); oh[PHONE_IDX[p.expected]] = 1;
        var row = p.features.concat([Math.exp(p.lpp), Math.max(p.lpp, -10)], oh,
          [p.heard === '' ? 1 : 0, (p.heard !== '' && p.heard !== p.expected && sim > 0) ? 1 : 0, (p.heard !== '' && p.heard !== p.expected && sim === 0) ? 1 : 0],
          [i ? lpps[i - 1] : 0, i + 1 < lpps.length ? lpps[i + 1] : 0, mu, mn]);
        return clip(mlpPredict(sc.phone, row), 0, 2);
      });
    });
    var wordPred = a.words.map(function (w, wi) {
      var n = Math.max(1, w.phones.length), p = phonePred[wi].length ? phonePred[wi] : [0];
      var lpp = w.phones.map(function (x) { return x.lpp; });
      var del = w.phones.filter(function (x) { return x.heard === ''; }).length, wrong = w.phones.filter(function (x) { return x.heard !== x.expected; }).length;
      var x = [mean(p), Math.min.apply(null, p), Math.max.apply(null, p), std(p), mean(lpp), Math.min.apply(null, lpp), w.phones.length,
        del / n, wrong / n, w.inserted.length, (w.end - w.start) * FRAME_MS / 1000];
      return clip(linPredict(sc.word, x), 0, 10);
    });
    var flat = [].concat.apply([], phonePred); if (!flat.length) flat = [0];
    var phones = [].concat.apply([], a.words.map(function (w) { return w.phones; })), n = Math.max(1, phones.length);
    var starts = a.words.map(function (w) { return w.start; }), ends = a.words.map(function (w) { return w.end; });
    var dur = Math.max(0.1, (Math.max.apply(null, ends) - Math.min.apply(null, starts)) * FRAME_MS / 1000);
    var gaps = []; for (var g = 1; g < starts.length; g++) gaps.push((starts[g] - ends[g - 1]) * FRAME_MS / 1000);
    if (!gaps.length) gaps = [0];
    var x = [mean(flat), Math.min.apply(null, flat), std(flat), mean(flat.map(function (v) { return v < 1 ? 1 : 0; })),
      mean(wordPred), Math.min.apply(null, wordPred), std(wordPred), mean(phones.map(function (p) { return p.lpp; })),
      phones.filter(function (p) { return p.heard !== p.expected; }).length / n, phones.filter(function (p) { return p.heard === ''; }).length / n,
      a.words.reduce(function (s, w) { return s + w.inserted.length; }, 0) / n,
      phones.length / dur, dur, mean(gaps), Math.max.apply(null, gaps), gaps.reduce(function (s, v) { return s + v; }, 0) / dur, a.words.length];
    var utt = {}; Object.keys(sc.utt).forEach(function (k) { utt[k] = clip(linPredict(sc.utt[k], x), 0, 10); });
    var completeness = 10 * (1 - phones.filter(function (p) { return p.heard === ''; }).length / n);
    return { phone: phonePred, word: wordPred, utt: utt, completeness: completeness };
  }

  var remap = function (v) { return Math.round(100 * Math.pow(clip(v, 0, 10) / 10, 1.4) * 10) / 10; };
  var c100 = function (v) { return Math.round(clip(v, 0, 100) * 10) / 10; };

  function create(opts) {
    var ort = opts.ort, vocab = opts.vocab, sc = opts.scorer, lex = opts.lexicon, session = opts.session;
    function phonesOf(word) { return lex[word] || null; }
    return {
      knows: function (text) { return textToWords(text).every(function (w) { return !!phonesOf(w); }); },
      // 켜자마자 한 번 헛돌려 둔다 → 아이의 첫 단어 점수도 늦지 않게
      warm: function () { return session.run({ wave: new ort.Tensor('float32', new Float32Array(16000).fill(0.001), [1, 16000]) }).then(function () {}, function () {}); },
      assess: async function (wave, ref) {
        var words = textToWords(ref).map(function (w) { return [w, phonesOf(w)]; });
        if (words.some(function (w) { return !w[1]; })) return { success: false, error: 'unknown-word' };
        // 소리가 거의 없으면 채점하지 않는다 (원본 is_silent: RMS < 0.01)
        var e = 0, peak = 0;
        for (var i = 0; i < wave.length; i++) { e += wave[i] * wave[i]; var a = Math.abs(wave[i]); if (a > peak) peak = a; }
        if (wave.length < 400 || Math.sqrt(e / wave.length) < 0.01 || !peak) return { success: false, error: 'no-speech' };
        var norm = new Float32Array(wave.length);
        for (i = 0; i < wave.length; i++) norm[i] = wave[i] / peak;
        var out = await session.run({ wave: new ort.Tensor('float32', norm, [1, norm.length]) });
        var logits = out[Object.keys(out)[0]], T = logits.dims[1], V = logits.dims[2], d = logits.data;
        var lp = new Float64Array(T * V);
        for (var t = 0; t < T; t++) { // log-softmax
          var mx = -Infinity, v; for (v = 0; v < V; v++) if (d[t * V + v] > mx) mx = d[t * V + v];
          var se = 0; for (v = 0; v < V; v++) se += Math.exp(d[t * V + v] - mx);
          var ls = Math.log(se); for (v = 0; v < V; v++) lp[t * V + v] = d[t * V + v] - mx - ls;
        }
        var an;
        try { an = analyse(lp, T, V, words, vocab); } catch (err) { return { success: false, error: 'no-speech', message: String(err.message || err) }; }
        var expected = an.words.reduce(function (s, w) { return s + w.phones.length; }, 0);
        if (an.heard.length < Math.max(1, 0.2 * expected)) return { success: false, error: 'no-speech' };
        var s = score(sc, an);
        return {
          success: true, engine: 'whale-device', heard: '', heardIpa: an.heard.join(''),
          scores: { pron: remap(s.utt.total), accuracy: remap(s.utt.accuracy), fluency: remap(s.utt.fluency), completeness: c100(s.completeness * 10), prosody: remap(s.utt.prosodic) },
          words: an.words.map(function (w, wi) {
            var wg = c100(s.word[wi] * 10);
            var err = w.phones.length && w.phones.every(function (p) { return p.heard === ''; }) ? 'Omission' : wg < 60 ? 'Mispronunciation' : 'None';
            return { w: w.word, acc: wg, err: err, ph: w.phones.map(function (p, pi) { return { p: p.expected, acc: c100(s.phone[wi][pi] * 50) }; }) };
          })
        };
      }
    };
  }

  // ── 브라우저: 모델 내려받기(처음 한 번, 기기에 보관) ──
  // 모델(122MB)은 우리 사이트에 두 조각으로 올려 두었다 (한 파일 100MB 제한). 받아서 이어 붙인다.
  var MODEL_PARTS = ['model/model.int8.onnx.part0', 'model/model.int8.onnx.part1'], PART_SIZE = 60987835; // 모델을 바꾸면 조각 크기도 함께 고친다
  var CACHE = 'whale-scorer-v1';
  // 조각을 한 덩어리(out)의 제자리에 바로 써 넣는다 — 예전에는 조각·합본을 따로 들고 있어서 메모리를 두 배로 썼다
  async function pull(res, out, at, onBytes) {
    var got = 0, total = Number(res.headers.get('content-length')) || 0;
    if (res.body && res.body.getReader) {
      var rd = res.body.getReader();
      for (;;) { var r = await rd.read(); if (r.done) break; out.set(r.value, at + got); got += r.value.length; onBytes(got, total); }
    } else { var whole = new Uint8Array(await res.arrayBuffer()); out.set(whole, at); got = whole.length; onBytes(got, got); }
    return got;
  }
  async function cachedFetch(url, out, at, size, onBytes) {
    var cache = null;
    try {
      cache = await caches.open(CACHE); var hit = await cache.match(url);
      if (hit && await pull(hit, out, at, onBytes) === size) return;
      if (hit) await cache.delete(url); // 받다가 끊긴 조각이 보관돼 있으면 버리고 다시 받는다
    } catch (e) { cache = null; }
    var res = await fetch(url);
    if (!res.ok) throw new Error('download ' + res.status + ' ' + url);
    if (await pull(res, out, at, onBytes) !== size) throw new Error('download-cut ' + url);
    if (cache) { try { await cache.put(url, new Response(out.subarray(at, at + size), { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) { /* 저장 공간 부족: 다음에 다시 받음 */ } }
  }
  async function load(opts) {
    opts = opts || {};
    var ort = opts.ort || root.ort;
    if (!ort) throw new Error('no-ort');
    ort.env.wasm.numThreads = 1;
    if (opts.wasmPaths) ort.env.wasm.wasmPaths = opts.wasmPaths;
    var base = opts.base || '';
    var meta = await Promise.all([
      fetch(base + 'model/vocab.json').then(function (r) { return r.json(); }),
      fetch(base + 'model/scorer.json').then(function (r) { return r.json(); }),
      fetch(base + 'model/lexicon-ipa.json').then(function (r) { return r.json(); })
    ]);
    var parts = opts.modelParts || MODEL_PARTS, prog = parts.map(function () { return [0, 0]; });
    var report = function () {
      if (!opts.onProgress) return;
      var g = 0, t = 0; prog.forEach(function (x) { g += x[0]; t += x[1] || 61000000; });
      opts.onProgress(Math.min(1, g / t));
    };
    var size = opts.partSize || PART_SIZE, bytes = new Uint8Array(size * parts.length);
    await Promise.all(parts.map(function (u, k) {
      return cachedFetch(base + u, bytes, k * size, size, function (got, total) { prog[k] = [got, total]; report(); });
    }));
    var session = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    try { if (bytes.buffer.transfer) bytes.buffer.transfer(0); } catch (e) { /* 옛 브라우저는 알아서 치운다 */ } // 엔진이 복사해 갔으니 원본 122MB 는 바로 비운다
    bytes = null;
    return create({ ort: ort, session: session, vocab: meta[0], scorer: meta[1], lexicon: meta[2] });
  }

  var api = { create: create, load: load, textToWords: textToWords, arpaToIpa: arpaToIpa, PHONES: PHONES, _alignPhonemes: alignPhonemes, _forcedAlign: forcedAlign };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WhaleScorer = api;
})(typeof self !== 'undefined' ? self : this);

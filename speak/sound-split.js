/* 웨일리 스피킹 — 낱말을 '소리 단위'로 나누기 (ship → sh·i·p)
 * 발음 사전(model/lexicon-ipa.json)의 소리와 철자를 맞춰 본다.
 *   split('ship', ['ʃ','ɪ','p']) → [{ g:'sh', p:['ʃ'] }, { g:'i', p:['ɪ'] }, { g:'p', p:['p'] }]
 * p 가 빈 배열이면 소리 나지 않는 글자(cake 의 e). 잘 맞지 않으면 null — 틀리게 보여 주느니 안 보여 준다.
 */
(function (root) {
  'use strict';
  var T = {
    'b': 'b bb', 'd': 'd dd ed', 'f': 'f ff ph gh', 'ɡ': 'g gg gh gu gue', 'h': 'h wh', 'k': 'k c ck cc ch qu que q lk', 'l': 'l ll',
    'm': 'm mm mb mn lm', 'n': 'n nn kn gn', 'ŋ': 'ng n', 'p': 'p pp', 'ɹ': 'r rr wr rh', 's': 's ss c sc st ps sw', 't': 't tt ed bt ght',
    'v': 'v vv f', 'w': 'w wh u', 'j': 'y i', 'z': 'z zz s ss', 'ʃ': 'sh ti ci ssi ch s ss si', 'ʒ': 'si s g', 'tʃ': 'ch tch t ti',
    'dʒ': 'j g dg d dge ge', 'θ': 'th', 'ð': 'th',
    'æ': 'a au', 'ɛ': 'e ea ai a ie ei u ay', 'ɪ': 'i y e u ui o a ee ea ie', 'i': 'ee ea e y ie ey i ei eo ay', 'ɑ': 'o a ah ow aw au ea ough augh',
    'ʌ': 'u o ou oo a oe', 'ə': 'a e i o u ou ai y ia io eo ie ei ah oi', 'ɔ': 'aw au o a augh ough oa ou al oo', 'ʊ': 'oo u ou o oul', 'u': 'oo u ue ew o ou ui oe ough eu',
    'eɪ': 'a ai ay ei ey ea eigh', 'aɪ': 'i igh y ie ye uy eigh eye ei ai', 'oʊ': 'o oa ow oe ew ough ou oh', 'aʊ': 'ow ou ough', 'ɔɪ': 'oi oy',
    'ɝ': 'er ir ur ear or our ere urr err yr irr orr', 'ɚ': 'er or ar ur ure ir our re ier yr arr urr orr irr',
    // 한 덩어리로 배우는 소리
    'k s': 'x xc', 'ɡ z': 'x', 'k w': 'qu', 'j u': 'u ew ue eau iew', 'j ə': 'u', 'j ʊ': 'u', 'ə l': 'le l al el il', 'w ʌ': 'o', 'w ɑ': 'oi', 'ə n': 'n', 'ə m': 'm',
    'ɑ ɹ': 'ar ear', 'ɔ ɹ': 'or ore oor our oar ar', 'ɛ ɹ': 'air are ear ere eir ar err arr', 'ɪ ɹ': 'ear eer ere ier eir', 'ʊ ɹ': 'our ure oor', 'aɪ ɚ': 'ire', 'aʊ ɚ': 'our', 't s': 'zz z', 'j ɚ': 'ure'
  };
  var U = {}; // 소리 → { 철자: 1 }
  Object.keys(T).forEach(function (k) { var o = U[k] = {}; T[k].split(' ').forEach(function (g) { o[g] = 1; }); });
  var EXC = { one: [['o', 'w ʌ'], ['n', 'n'], ['e', '']], once: [['o', 'w ʌ'], ['n', 'n'], ['c', 's'], ['e', '']], two: [['t', 't'], ['w', ''], ['o', 'u']],
    who: [['wh', 'h'], ['o', 'u']], eye: [['eye', 'aɪ']], eyes: [['eye', 'aɪ'], ['s', 'z']], are: [['ar', 'ɑ ɹ'], ['e', '']], choir: null };

  function split(word, ipa) {
    var w = String(word).toLowerCase().replace(/[’‘`]/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, '');
    if (!w || !ipa || !ipa.length || /[^a-z']/.test(w)) return null;
    if (Object.prototype.hasOwnProperty.call(EXC, w)) return EXC[w] && EXC[w].map(function (x) { return { g: x[0], p: x[1] ? x[1].split(' ') : [] }; });
    var n = w.length, m = ipa.length, memo = {};
    function go(i, j) {
      if (i === n && j === m) return { c: 0, l: null };
      var key = i + ',' + j; if (key in memo) return memo[key];
      var best = null;
      function put(cost, len, take) {
        var r = go(i + len, j + take); if (!r) return;
        if (!best || r.c + cost < best.c) best = { c: r.c + cost, l: { g: w.substr(i, len), p: ipa.slice(j, j + take), next: r.l } };
      }
      if (i < n) {
        if (w[i] === "'") put(0, 1, 0);
        for (var take = 1; take <= 2 && j + take <= m; take++) {
          var u = U[ipa.slice(j, j + take).join(' ')]; if (!u) continue;
          for (var len = 1; len <= 4 && i + len <= n; len++) if (u[w.substr(i, len)]) put(take === 2 ? 1.2 : 1, len, take);
        }
        // 소리 없는 글자: 끝의 e 는 흔하고, 나머지는 드물다
        put(w[i] === 'e' && i > 0 ? (i === n - 1 || /^e(s|d|ly|ful|r)?$/.test(w.slice(i)) ? 0.6 : 1.1) : /[ghlwtkbdcuo]/.test(w[i]) ? 1.9 : 3, 1, 0);
      }
      return memo[key] = best;
    }
    var r = go(0, 0); if (!r) return null;
    var out = [], odd = 0;
    for (var x = r.l; x; x = x.next) {
      if (x.g === "'") { if (out.length) out[out.length - 1].g += "'"; continue; }
      if (!x.p.length && x.g !== 'e') odd++;
      out.push({ g: x.g, p: x.p });
    }
    return odd > 1 ? null : out;
  }
  var A = { split: split };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.SoundSplit = A;
})(typeof window !== 'undefined' ? window : globalThis);

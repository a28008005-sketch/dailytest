/* 웨일리 스피킹 — 입모양 보기
 * 낱말의 소리 방울을 누르면 그 소리의 입모양(앞모습)과 혀 자리(옆모습)를 움직이는 그림으로 보여 준다.
 * 그림은 모두 이 파일이 숫자(SH)로 그린다. 소리는 mouth/snd/*.mp3 (_src/speak/build_sounds.py).
 *
 * 선생님이 직접 찍은 영상을 쓰려면: speak/mouth/clip/<이름>.mp4 로 올리고 아래 CLIPS 에 이름을 적는다.
 *   예) var CLIPS = { th: 1, r: 1 };   → 그 소리에는 '사람 입' 탭이 생기고 먼저 보인다. 이름은 NAME 표.
 */
(function (root) {
  'use strict';
  // 지금 영상은 제미나이로 만든 가상의 사람(AI)이다. 선생님이 찍은 영상으로 바꾸면 값을 2로 적는다 (AI 표시가 사라진다).
  var CLIPS = { r: 1, m: 1, p: 1, b: 1, s: 1, z: 1, sh: 1, aa: 1, iy: 1, uw: 1, ow: 1, l: 1, f: 1, v: 1, t: 1, d: 1, n: 1, th: 1, dh: 1, k: 1, g: 1, ae: 1, ih: 1, eh: 1, w: 1, er: 1, axr: 1 };
  // 영상에서 소리가 나는 때(초). '천천히' 는 영상만 느리게 하고 소리는 이때 원래 빠르기로 낸다 (늘이면 기계음이 난다)
  var AT = {l: 1.15, f: 1.1, v: 1.1, n: 1.25, th: 1.05, dh: 1.05, k: 1.25, g: 1.25, ae: 0.7, ih: 0.45, eh: 1.0, aa: 0.45, b: 1.14, iy: 0.6, m: 0.42, ow: 0.34, p: 1.13, r: 0.91, s: 0.65, sh: 0.71, uw: 0.68, z: 0.69, t: 1.04, d: 1.04, w: 1.62, er: .91, axr: .91};
  // 단어 전체에서 쓰는 사람 입모양 사진 (mouth/faces.jpg, 4칸씩) — 그림 입모양 이름 → 사진
  var FACES = ['m', 'f', 'th', 's', 'sh', 't', 'n', 'l', 'k', 'r', 'iy', 'ih', 'eh', 'ae', 'aa', 'ow', 'uw'];
  var FACE = { rest: 'm', shut: 'm', hum: 'm', open: 'eh', lipbite: 'f', teeth: 'th', s: 's', sh: 'sh', ridge: 't', ridgeN: 'n', el: 'l', back: 'k', backN: 'k', r: 'r', er: 'r', ee: 'iy', ih: 'ih', eh: 'eh', ae: 'ae', ah: 'aa', uh: 'eh', ax: 'ih', aw: 'ow', oh: 'ow', oo: 'uw', uw: 'uw', h: 'eh' };
  var NAME = { 'æ': 'ae', 'ɛ': 'eh', 'ɪ': 'ih', 'i': 'iy', 'ɑ': 'aa', 'ʌ': 'uh', 'ə': 'ax', 'ɔ': 'ao', 'ʊ': 'oo', 'u': 'uw', 'eɪ': 'ey', 'aɪ': 'ay', 'oʊ': 'ow', 'aʊ': 'aw', 'ɔɪ': 'oy', 'ɝ': 'er', 'ɚ': 'axr', 'θ': 'th', 'ð': 'dh', 'ʃ': 'sh', 'ʒ': 'zh', 'ŋ': 'ng', 'ɹ': 'r', 'ɡ': 'g', 'tʃ': 'ch', 'dʒ': 'jh', 'j': 'y' };
  var V = '?v=3'; // 영상·소리를 바꾸면 올린다 (휴대폰에 남은 예전 파일을 쓰지 않게)
  function name(ph) { return ph.map(function (p) { return NAME[p] || p; }).join('-'); }

  /* 입모양 숫자: w 입 너비, o 벌림, r 동그랗게 내밀기, t 윗니, l 아랫니, g 혀 보임, tip 혀끝 물기, bite 아랫입술 물기,
   *             hx·hy 혀 등 자리, px·py 혀끝 자리(옆모습), v 코길 열림 */
  function S(w, o, r, t, l, g, hx, hy, px, py, x) { var s = { w: w, o: o, r: r, t: t, l: l, g: g, tip: 0, bite: 0, hx: hx, hy: hy, px: px, py: py, v: 0 }; for (var k in x || {}) s[k] = x[k]; return s; }
  var SH = {
    rest: S(50, 0, 0, 0, 0, 0, 180, 142, 122, 150),
    shut: S(48, 0, 0, 0, 0, 0, 182, 142, 122, 152), hum: S(48, 0, 0, 0, 0, 0, 182, 142, 122, 152, { v: 1 }),
    open: S(48, 22, 0, .5, 0, .5, 184, 146, 124, 160),
    lipbite: S(50, 9, 0, 1, 0, 0, 182, 144, 124, 154, { bite: 1 }),
    teeth: S(50, 17, 0, 1, .5, 1, 168, 134, 92, 137, { tip: 1 }),
    s: S(56, 9, 0, 1, 1, 0, 164, 118, 119, 131), sh: S(30, 19, .85, 1, .9, 0, 166, 109, 131, 129),
    ridge: S(48, 17, 0, .8, 0, .9, 172, 134, 117, 121), ridgeN: S(48, 15, 0, .8, 0, .9, 172, 134, 117, 121, { v: 1 }), el: S(48, 24, 0, .7, 0, 1, 184, 146, 117, 121),
    back: S(46, 20, 0, .5, .2, .45, 200, 101, 130, 164), backN: S(46, 18, 0, .5, .2, .45, 206, 104, 130, 164, { v: 1 }),
    r: S(30, 17, .7, .5, .5, .2, 192, 122, 143, 124), er: S(33, 21, .55, .5, .4, .3, 190, 124, 144, 126),
    ee: S(66, 13, 0, 1, .7, .3, 154, 103, 119, 146), ih: S(56, 18, 0, .9, .3, .4, 160, 114, 120, 150),
    eh: S(56, 31, 0, .8, .2, .6, 164, 130, 119, 158), ae: S(64, 45, 0, .9, .4, .8, 166, 148, 118, 172),
    ah: S(50, 56, 0, .6, .3, .7, 206, 160, 132, 182), uh: S(46, 28, 0, .6, 0, .5, 188, 145, 126, 162), ax: S(44, 18, 0, .5, 0, .4, 184, 140, 124, 154),
    aw: S(34, 44, .7, .2, 0, .4, 210, 146, 138, 174), oh: S(27, 31, .85, .1, 0, .2, 208, 132, 140, 168),
    oo: S(27, 20, .75, .3, 0, .2, 199, 119, 138, 158), uw: S(15, 13, 1, 0, 0, 0, 206, 107, 140, 156), h: S(46, 26, 0, .5, 0, .5, 184, 146, 124, 160)
  };
  // 소리마다 [모양, 머무는 시간] 차례
  var PH = {
    p: ['shut', 3, 'open', 2], b: ['shut', 3, 'open', 2], m: ['hum', 5], f: ['lipbite', 5], v: ['lipbite', 5], 'θ': ['teeth', 5], 'ð': ['teeth', 5],
    s: ['s', 5], z: ['s', 5], 'ʃ': ['sh', 5], 'ʒ': ['sh', 5], 'tʃ': ['ridge', 1.4, 'sh', 3], 'dʒ': ['ridge', 1.4, 'sh', 3],
    t: ['ridge', 3, 'open', 2], d: ['ridge', 3, 'open', 2], n: ['ridgeN', 5], l: ['el', 5], k: ['back', 3, 'open', 2], 'ɡ': ['back', 3, 'open', 2], 'ŋ': ['backN', 5],
    'ɹ': ['r', 5], w: ['uw', 3, 'uh', 2], j: ['ee', 3, 'uh', 2], h: ['h', 5],
    i: ['ee', 5], 'ɪ': ['ih', 5], 'ɛ': ['eh', 5], 'æ': ['ae', 5], 'ɑ': ['ah', 5], 'ʌ': ['uh', 5], 'ə': ['ax', 5], 'ɔ': ['aw', 5], 'ʊ': ['oo', 5], u: ['uw', 5],
    'eɪ': ['eh', 3, 'ih', 2.4], 'aɪ': ['ah', 3, 'ih', 2.4], 'oʊ': ['oh', 3, 'uw', 2.4], 'aʊ': ['ah', 3, 'uw', 2.4], 'ɔɪ': ['aw', 3, 'ih', 2.4], 'ɝ': ['er', 5], 'ɚ': ['er', 5]
  };
  var QUIET = { p: 1, t: 1, k: 1, f: 1, 'θ': 1, s: 1, 'ʃ': 1, 'tʃ': 1, h: 1 }, NASAL = { m: 1, n: 1, 'ŋ': 1 };
  var VOWEL = /^[iɪɛæɑʌəɔʊueaoɝɚ]/;
  var MORE = { 'k s': '“ㅋ” 다음에 바로 “ㅅ”, 두 소리를 빠르게 이어요', 'ɡ z': '“ㄱ” 다음에 바로 떨리는 “즈”, 두 소리를 이어요', 'k w': '“ㅋ” 하면서 입술을 동그랗게 모아 “쿠어”', 'j u': '“이”에서 시작해 입술을 모으며 “유-”',
    'ə l': '입을 살짝 벌렸다가 혀끝을 윗니 뒤에 붙여 “얼”', 'w ʌ': '입술을 동그랗게 모았다가 풀며 “워”', 'w ɑ': '입술을 동그랗게 모았다가 크게 벌려 “와”', 'ɑ ɹ': '입을 크게 벌려 “아” 하다가 혀를 말아요', 'ɔ ɹ': '입술을 둥글게 “오” 하다가 혀를 말아요',
    'ɛ ɹ': '“에” 하다가 혀를 말아요', 'ɪ ɹ': '“이” 하다가 혀를 말아요', 'ʊ ɹ': '“우” 하다가 혀를 말아요', 'aɪ ɚ': '“아이” 하다가 혀를 말아요', 'aʊ ɚ': '“아우” 하다가 혀를 말아요' };

  // 따로 떼어 낸 소리가 또렷하지 않은 것은 그 소리가 든 짧은 낱말로 들려준다 ('' = 지금 낱말)
  var VIA = { 'ʒ': 'television', 'j ə': '', 'j ɚ': '', 'j ʊ': '', 'ʊ ɹ': '', 'ə l': '', 'w ɑ': '' };

  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
  function mix(a, b, k) { var o = {}; for (var x in a) o[x] = a[x] + (b[x] - a[x]) * k; return o; }
  function line(ph) { var a = [], t = 0; ph.forEach(function (p) { var q = PH[p] || ['ax', 4]; for (var i = 0; i < q.length; i += 2) { a.push([SH[q[i]], t, t + q[i + 1]]); t += q[i + 1]; } }); a.len = t; return a; }
  // u: 0~1 진행 → 그 순간의 입모양 (모양이 바뀌는 데 걸리는 시간 = 1.1칸)
  function at(tl, u, from) {
    var x = u * tl.len, cur = from || SH.rest;
    for (var i = 0; i < tl.length; i++) { if (x < tl[i][1]) break; cur = mix(cur, tl[i][0], ease((x - tl[i][1]) / 1.1)); }
    return cur;
  }

  /* ── 앞모습 ── */
  function n1(v) { return v.toFixed(1); }
  function front(s) {
    var cx = 160, cy = 134 + s.o * .1, w = s.w, up = s.o * .42, dn = s.o * .58 * (1 - s.bite * .8), tu = 15 + s.r * 5, td = 19 + s.r * 5, ow = w + 13 + s.r * 3;
    function P(x, y) { return n1(cx + x) + ' ' + n1(cy + y); }
    var inner = 'M' + P(-w, 0) + 'C' + P(-w * .6, -up * 1.25) + ' ' + P(-w * .22, -up * 1.1) + ' ' + P(0, -up) + 'C' + P(w * .22, -up * 1.1) + ' ' + P(w * .6, -up * 1.25) + ' ' + P(w, 0) + 'C' + P(w * .62, dn * 1.28) + ' ' + P(w * .3, dn * 1.05) + ' ' + P(0, dn) + 'C' + P(-w * .3, dn * 1.05) + ' ' + P(-w * .62, dn * 1.28) + ' ' + P(-w, 0) + 'Z';
    var outer = 'M' + P(-ow, 0) + 'C' + P(-ow * .66, -up - tu * .8) + ' ' + P(-ow * .32, -up - tu * 1.35) + ' ' + P(-ow * .15, -up - tu) + 'Q' + P(0, -up - tu * .62) + ' ' + P(ow * .15, -up - tu) + 'C' + P(ow * .32, -up - tu * 1.35) + ' ' + P(ow * .66, -up - tu * .8) + ' ' + P(ow, 0) + 'C' + P(ow * .7, dn + td * .95) + ' ' + P(ow * .36, dn + td * 1.12) + ' ' + P(0, dn + td * 1.08) + 'C' + P(-ow * .36, dn + td * 1.12) + ' ' + P(-ow * .7, dn + td * .95) + ' ' + P(-ow, 0) + 'Z';
    var tw = Math.max(w * .9, 10), uh = Math.min(15, up + 7) * s.t, lh = 10 * s.l, h = '', i;
    function teeth(y0, hh, up1) { // 이 여섯 개
      if (hh < 1.5) return ''; var out = '', k = tw * 2 / 6;
      for (i = 0; i < 6; i++) { var a = Math.abs(i - 2.5), th = hh * (1 - a * .07); out += '<rect x="' + n1(cx - tw + i * k + .6) + '" y="' + n1(up1 ? y0 : y0 + hh - th) + '" width="' + n1(k - 1.2) + '" height="' + n1(th) + '" rx="' + n1(Math.min(4, k * .3)) + '" fill="url(#mTooth)"/>'; }
      return out;
    }
    h += '<path d="' + inner + '" fill="#5a1626"/><g clip-path="url(#mIn)"><ellipse cx="160" cy="' + n1(cy - up * .1) + '" rx="' + n1(w * .7) + '" ry="' + n1(s.o * .36) + '" fill="#36091a"/>';
    if (s.g > .02 && !(s.tip > .4)) h += '<ellipse cx="160" cy="' + n1(cy + dn + 13 - s.g * s.o * .3 - Math.max(0, 134 - s.py) * .35) + '" rx="' + n1(w * .66) + '" ry="' + n1(15 + s.o * .16) + '" fill="url(#mTong)"/><path d="M160 ' + n1(cy + dn + 4 - s.g * s.o * .3 - Math.max(0, 134 - s.py) * .35) + 'v14" stroke="#c9526a" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
    h += teeth(cy - up - 4, uh + 4, true) + teeth(cy + dn - lh + 2, lh + 3, false) + '</g>';
    h += '<path d="' + outer + inner + '" fill-rule="evenodd" fill="url(#mLip)" stroke="#b8475a" stroke-opacity=".35" stroke-width="1.2"/>';
    h += '<path d="M' + P(-ow * .3, dn + td * .55) + 'Q' + P(0, dn + td * .78) + ' ' + P(ow * .3, dn + td * .55) + '" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>';
    if (s.o < 1.5) h += '<path d="M' + P(-w, 0) + 'Q' + P(-w * .3, 3) + ' ' + P(0, 1) + 'Q' + P(w * .3, 3) + ' ' + P(w, 0) + '" fill="none" stroke="#8d2c40" stroke-width="2.6" stroke-linecap="round"/>';
    if (s.bite > .3) { h += '<g opacity="' + n1(Math.min(1, s.bite * 1.4 - .3)) + '">'; var bk = tw * .56 * 2 / 4; for (i = 0; i < 4; i++) h += '<rect x="' + n1(cx - tw * .56 + i * bk + .6) + '" y="' + n1(cy - up) + '" width="' + n1(bk - 1.2) + '" height="' + (i === 0 || i === 3 ? 11 : 13) + '" rx="4" fill="url(#mTooth)" stroke="#d9cfd0" stroke-width=".6"/>'; h += '</g>'; }
    if (s.tip > .05) h += '<path d="M' + P(-w * .5, 1) + 'Q' + P(-w * .46, 6 + 15 * s.tip) + ' ' + P(0, 7 + 16 * s.tip) + 'Q' + P(w * .46, 6 + 15 * s.tip) + ' ' + P(w * .5, 1) + 'Q' + P(0, -4) + ' ' + P(-w * .5, 1) + 'Z" fill="url(#mTong)" stroke="#c9526a" stroke-width="1" opacity="' + n1(Math.min(1, s.tip * 2)) + '"/>';
    return '<defs><clipPath id="mIn"><path d="' + inner + '"/></clipPath><linearGradient id="mLip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9667a"/><stop offset=".5" stop-color="#e98291"/><stop offset="1" stop-color="#d45f74"/></linearGradient><linearGradient id="mTooth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eee6e2"/><stop offset=".5" stop-color="#fff"/></linearGradient><linearGradient id="mTong" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f59aaa"/><stop offset="1" stop-color="#df6b82"/></linearGradient><radialGradient id="mSkin" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#ffe3cf"/><stop offset="1" stop-color="#f4c3a4"/></radialGradient></defs>' +
      '<rect width="320" height="240" fill="url(#mSkin)"/><path d="M136 42q-9 14 4 18q10-3 20 3q10-6 20-3q13-4 4-18" fill="none" stroke="#d99b7c" stroke-width="3.5" stroke-linecap="round"/><path d="M153 74q-2 12-5 20M167 74q2 12 5 20" fill="none" stroke="#e3ab8d" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="62" cy="126" rx="34" ry="22" fill="#ff9d8f" opacity=".28"/><ellipse cx="258" cy="126" rx="34" ry="22" fill="#ff9d8f" opacity=".28"/><path d="M118 ' + n1(214 + s.o * .22) + 'q42 17 84 0" fill="none" stroke="#dfa483" stroke-width="3.5" stroke-linecap="round"/>' + h;
  }

  /* ── 옆모습 (얼굴이 왼쪽을 본다) ── */
  function side(s, air, voice, nasal) {
    var j = s.o * .42 + s.t * 2, lx = -s.r * 13, up = -s.bite * 5, ly = j + (s.bite ? -j * .5 : 0) + up, closed = s.o < 2 ? 1 : 0;
    var jaw = 142 + j, h = '';
    h += '<rect width="320" height="240" fill="#e6f5fd"/>';
    // 얼굴 + 목
    h += '<path d="M118 0C108 24 104 40 100 54C92 70 78 80 72 90C70 97 78 100 90 101C93 104 92 107 90 110C' + n1(80 + lx) + ' 112 ' + n1(78 + lx) + ' 126 ' + n1(90 + lx * .7) + ' 130L112 131L112 ' + n1(jaw - 4) + 'L' + n1(92 + lx * .7) + ' ' + n1(134 + ly) + 'C' + n1(80 + lx) + ' ' + n1(138 + ly) + ' ' + n1(82 + lx) + ' ' + n1(152 + ly) + ' 95 ' + n1(156 + j) + 'C88 ' + n1(172 + j) + ' 94 ' + n1(190 + j * .8) + ' 116 ' + n1(196 + j * .7) + 'C150 204 176 208 188 240L320 240L320 0Z" fill="#f9d3b8"/>';
    // 입안·목·코길
    h += '<path d="M104 114C116 112 122 104 134 96C156 82 184 84 206 92L236 112C246 130 250 170 250 240L214 240C214 214 206 204 186 200L128 ' + n1(186 + j * .5) + 'C112 ' + n1(178 + j) + ' 108 ' + n1(160 + j) + ' 104 ' + n1(140 + j) + 'Z" fill="#8a2c40"/>';
    h += '<path d="M92 96C120 70 160 56 196 62C226 66 246 86 250 130L236 128C232 100 220 86 196 82C160 76 128 84 108 102Z" fill="#c96a78"/>';
    // 입천장과 여린입천장(코길 문)
    var vx = 238 - s.v * 14, vy = 98 + s.v * 40;
    h += '<path d="M108 110C120 108 124 100 136 92C158 78 186 80 206 88" fill="none" stroke="#e79aa4" stroke-width="9" stroke-linecap="round"/><path d="M206 88Q' + n1(226 - s.v * 4) + ' ' + n1(88 + s.v * 8) + ' ' + n1(vx) + ' ' + n1(vy) + '" fill="none" stroke="#e79aa4" stroke-width="10" stroke-linecap="round"/>';
    // 혀
    var hx = s.hx, hy = Math.max(s.hy, 97) + j * .12, px = s.px, py = s.py + (s.py > 140 ? j * .25 : 0);
    h += '<path d="M232 214C234 180 ' + n1(hx + 34) + ' ' + n1(hy + 2) + ' ' + n1(hx) + ' ' + n1(hy) + 'C' + n1(hx - 22) + ' ' + n1(hy - 1) + ' ' + n1(px + 26) + ' ' + n1(Math.max(py - 4, (hy + py) / 2 - 2)) + ' ' + n1(px + 2) + ' ' + n1(py - 3) + 'C' + n1(px - 5) + ' ' + n1(py) + ' ' + n1(px - 3) + ' ' + n1(py + 9) + ' ' + n1(px + 6) + ' ' + n1(py + 11) + 'C' + n1(px + 22) + ' ' + n1(py + 16) + ' 138 ' + n1(186 + j * .3) + ' 160 200C186 210 214 222 232 214Z" fill="#f07f95" stroke="#cf5871" stroke-width="2.5" stroke-linejoin="round"/>';
    // 이
    h += '<path d="M101 112h11l-2 19q-4 4-7 0Z" fill="#fff" stroke="#cbb9b9" stroke-width="1.2"/><path d="M103 ' + n1(jaw + 17) + 'h10l-2-17q-3-4-6 0Z" fill="#fff" stroke="#cbb9b9" stroke-width="1.2"/>';
    // 입술
    var ux = 92 + lx, dy = closed ? 133 : 141 + ly;
    h += '<path d="M' + n1(ux + 8) + ' 106C' + n1(ux - 8) + ' 108 ' + n1(ux - 11) + ' ' + (closed ? 126 : 124) + ' ' + n1(ux) + ' ' + (closed ? 129 : 127) + 'C' + n1(ux + 9) + ' 128 101 122 101 112Z" fill="#dd6b7f"/><path d="M' + n1(ux + (s.bite ? 8 : 0)) + ' ' + n1(dy - 4) + 'C' + n1(ux - 12) + ' ' + n1(dy - 2) + ' ' + n1(ux - 9) + ' ' + n1(dy + 18) + ' ' + n1(ux + 6) + ' ' + n1(dy + 19) + 'L103 ' + n1(dy + 16) + 'C104 ' + n1(dy + 6) + ' 100 ' + n1(dy - 3) + ' ' + n1(ux + (s.bite ? 8 : 0)) + ' ' + n1(dy - 4) + 'Z" fill="#dd6b7f"/>';
    // 바람과 목 울림
    if (air > 0) { var ay = nasal ? 96 : 131 + j * .3, a0 = 62 + Math.min(lx, 0) - (1 - air) * 6; h += '<g fill="none" stroke="#2f9be0" stroke-width="4" stroke-linecap="round" opacity="' + n1(Math.min(1, air * 1.6)) + '">' + [-9, 0, 9].map(function (d, i) { return '<path d="M' + n1(a0) + ' ' + n1(ay + d) + 'q-9 ' + (d / 4) + ' -' + (i === 1 ? 26 : 19) + ' ' + (d / 2) + '"/>'; }).join('') + '</g>'; }
    if (voice > 0) h += '<g fill="none" stroke="#ff8a1f" stroke-width="4" stroke-linecap="round" opacity="' + n1(voice) + '"><path d="M206 222q6-7 12 0t12 0t12 0t12 0"/><path d="M206 234q6-7 12 0t12 0t12 0t12 0"/></g>';
    return h;
  }

  /* ── 재생기 ── */
  function css() {
    if (document.getElementById('mthCss')) return; var el = document.createElement('style'); el.id = 'mthCss';
    el.textContent = '.snds{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0 16px}.snds .lb{flex-basis:100%;text-align:center;font-weight:800;font-size:13px;color:var(--muted)}' +
      '.sbub{border:0;min-width:54px;min-height:54px;border-radius:27px;padding:4px 13px;background:radial-gradient(circle at 32% 24%,#fff 0 9%,#d5effd 34%,#a9dbf7);box-shadow:0 4px 0 #7fbfe4;color:#0e3a63;font-family:var(--f-e);font-weight:900;font-size:25px;line-height:1;transition:transform .1s,box-shadow .1s}' +
      '.sbub:active{transform:translateY(3px);box-shadow:0 1px 0 #7fbfe4}.sbub small{display:block;font-size:12px;font-weight:800;margin-top:3px;opacity:.75;font-family:"Noto Sans","Nunito",sans-serif}' +
      '.sbub.g{background:radial-gradient(circle at 32% 24%,#fff 0 9%,#dff8cd 34%,#b5e996);box-shadow:0 4px 0 #86c462;color:#24600a}.sbub.m{background:radial-gradient(circle at 32% 24%,#fff 0 9%,#fff0c9 34%,#ffd983);box-shadow:0 4px 0 #e0ad42;color:#7c4c00}.sbub.l{background:radial-gradient(circle at 32% 24%,#fff 0 9%,#ffdcd6 34%,#ffb0a6);box-shadow:0 4px 0 #e27e72;color:#a4231a}' +
      '.sbub.q{background:#eceef4;box-shadow:0 4px 0 #d3d7e2;color:#8a90a6}.sbub.on{outline:4px solid #ffc61a;outline-offset:2px}' +
      '.mth{position:fixed;inset:0;z-index:60;background:rgba(9,32,66,.55);display:flex;align-items:flex-end;justify-content:center}.mth .pan{background:#fff;width:100%;max-width:820px;max-height:96dvh;overflow:auto;border-radius:28px 28px 0 0;padding:14px 16px calc(18px + env(safe-area-inset-bottom));animation:up .3s both;overscroll-behavior:contain}' +
      '.mth .hd{display:flex;align-items:center;gap:10px}.mth .hd b{flex:1;font-family:var(--f-e);font-weight:900;font-size:34px;line-height:1.15;color:#b3bacb;overflow-wrap:anywhere}.mth .hd b i{font-style:normal;color:#003c70;box-shadow:inset 0 -.28em #ffd84d}.mth .cl{border:0;background:#eef2f7;width:46px;height:46px;border-radius:50%;font-size:20px;font-weight:900;color:#4b5274;flex:none}' +
      '.mth .bd{display:flex;gap:14px;margin-top:10px;align-items:stretch}.mth .lf{flex:none;width:78px;display:flex;flex-direction:column;gap:12px;overflow:auto;max-height:54dvh;padding:6px 6px 8px}.mth .lf .sbub{width:100%;flex:none;padding:4px}' +
      '.mth .rt{flex:1;min-width:0}.mth .tb{display:flex;gap:6px;background:#eef6fc;border-radius:16px;padding:5px;margin-bottom:8px}.mth .tb button{flex:1;border:0;background:none;border-radius:12px;min-height:40px;font-family:var(--f-t);font-size:16px;color:#4b5274;padding:4px}.mth .tb button.on{background:#003c70;color:#fff}' +
      '.mth .vw{display:flex;gap:10px}.mth .vw>*{flex:1;min-width:0;width:100%;border-radius:20px;display:block;background:#e6f5fd}.mth video,.mth canvas{aspect-ratio:4/3;object-fit:cover;height:auto}.mth .fc{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.mth .fc span{border-radius:999px;padding:4px 11px;font-weight:800;font-size:13px;background:#eef2f7;color:#4b5274}.mth .fc .vo{background:#fff0dc;color:#a35300}.mth .fc .ai{background:#e2f2ff;color:#0b5f9e}' +
      '.mth .tp{font-weight:700;font-size:16px;line-height:1.55;color:#1b2347;margin:9px 0 0}.mth .ac{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.mth .ac .b3{flex:1 1 auto;padding-left:12px;padding-right:12px;white-space:nowrap}' +
      '@media(min-width:740px){.mth{align-items:center}.mth .pan{border-radius:28px;padding:20px 24px 24px}.mth .lf{width:104px}.mth .hd b{font-size:44px}}';
    document.head.appendChild(el);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bubble(u, i, grade) { return '<button type="button" class="sbub ' + (u.p.length ? grade || '' : 'q') + '" data-u="' + i + '" aria-label="' + esc(u.g) + (u.p.length ? ' 입모양 보기' : ' 소리 없는 글자') + '">' + esc(u.g) + '<small>' + (u.p.length ? '/' + esc(u.p.join('')) + '/' : '조용') + '</small></button>'; }

  var box = null, st = null, raf = 0, au = null, SVG = function (v, l, c) { return '<svg viewBox="' + v + '" role="img" aria-label="' + l + '" class="' + c + '"></svg>'; };
  function draw(s, air, voice, nasal) { st.now = s; if (st.f) st.f.innerHTML = front(s); if (st.s) st.s.innerHTML = side(s, air || 0, voice || 0, nasal); }
  function halt() { cancelAnimationFrame(raf); raf = 0; var v = box && box.querySelector('video'); if (v) v.pause(); if (au) { au.onended = null; au.pause(); au = null; } }
  function playUnit(slow) {
    halt(); var u = st.units[st.i]; if (st.opt.stop) st.opt.stop(); if (!u.p.length) { draw(SH.rest); return; }
    var vid = box.querySelector('video'); if (st.tab === 'clip' && CLIPS[name(u.p)] ? box.querySelector('canvas') : st.tab !== 'clip' && !st.f && !st.s) { stage(); vid = box.querySelector('video'); } // 단어 전체를 보고 돌아왔을 때
    if (vid) {
      var nm = name(u.p), run = ++st.run, go = function () { try { vid.currentTime = 0; } catch (e) {} vid.playbackRate = slow ? .5 : 1; vid.muted = !!slow; vid.play().catch(function () {}); };
      go(); if (!slow) return;
      var b = au = new Audio('mouth/snd/' + nm + '.mp3' + V), hit = false; b.muted = true; b.play().then(function () { if (!hit) { b.pause(); b.currentTime = 0; } }).catch(function () {});
      (function w() { if (!st || run !== st.run || au !== b) return; if (vid.currentTime >= AT[nm] - .03) { hit = true; b.muted = false; b.currentTime = 0; b.play().catch(function () {}); return; } raf = requestAnimationFrame(w); })();
      return;
    }
    var cv = box.querySelector('canvas'), ctx = cv && cv.getContext('2d'), ft = ctx && track(u.p); // 영상이 없는 소리는 사람 사진을 이어서 보여 준다
    var tl = line(u.p), from = st.now || SH.rest, dur = (slow ? 2200 : 1200) + (u.p.length - 1) * 300, t0 = 0, rung = false, me = ++st.run, via = VIA[u.p.join(' ')];
    var a = au = via == null ? new Audio('mouth/snd/' + name(u.p) + '.mp3' + V) : null; if (a) { a.preload = 'auto'; }
    // 터지는 소리는 입이 열리는 순간에, 나머지는 입모양이 만들어진 뒤에 소리가 난다
    var lead = /^(shut|ridge|back)$/.test((PH[u.p[0]] || [''])[0]) && PH[u.p[0]].length > 2 ? tl[0][2] / tl.len : .2;
    if (a) { a.muted = true; a.play().then(function () { if (!rung) { a.pause(); a.currentTime = 0; } }).catch(function () {}); } // 누른 순간에 소리를 풀어 둔다 (아이폰)
    (function f(t) {
      if (!st || me !== st.run) return; if (!t0) t0 = t || performance.now(); var k = Math.max(0, ((t || t0) - t0) / dur), kk = Math.min(1, k);
      if (!rung && k >= lead) { rung = true; if (!a) st.opt.say(via || st.opt.text, slow); else { a.muted = false; a.currentTime = 0; a.play().catch(function () {}); } }
      var on = rung && k < 1.25 ? 1 : 0, p = u.p[Math.min(u.p.length - 1, Math.floor(kk * u.p.length))];
      if (ctx) { faces(ctx, ft, k < 1 ? k : 2, (k - 1) / .28); } else draw(at(tl, kk, from), on * (QUIET[p] || NASAL[p] || /[vðzʒbdɡ]/.test(p) ? .55 + .45 * Math.abs(Math.sin(t / 130)) : 0), on && !QUIET[p] ? .55 + .45 * Math.abs(Math.sin(t / 70)) : 0, NASAL[p]);
      if (k < 1.3) raf = requestAnimationFrame(f);
    })(performance.now());
  }
  // 소리들 → [그림 모양, 시작, 끝, 사람 사진] 차례표
  function track(ph) {
    var tl = [], t = 0; ph.forEach(function (p, n) {
      var q = PH[p] || ['ax', 4], z = VOWEL.test(p) ? 1.7 : 1, len = 0, k;
      if (q.length === 4 && q[2] === 'open' && n < ph.length - 1) q = [q[0], 1]; // 낱말 속에서는 다음 소리로 바로 이어진다
      for (k = 1; k < q.length; k += 2) len += q[k];
      for (k = 0; k < q.length; k += 2) { var d = q[k + 1] * z * 3 / len; tl.push([SH[q[k]], t, t + d, FACE[q[k]]]); t += d; }
    }); tl.len = t; return tl;
  }
  var CANVAS = '<canvas width="640" height="480" role="img" aria-label="사람 입모양"></canvas>';
  // 낱말 전체: 원어민 소리가 나가는 동안 입모양을 이어서 보여 준다
  function playWord() {
    halt(); var ph = [], me = ++st.run; st.units.forEach(function (u) { ph = ph.concat(u.p); });
    var cu = st.units[st.i], human = st.tab === 'clip' || !cu.p.length, ctx = null;
    if (human) { // 사람 입모양: 소리마다 사진을 부드럽게 바꿔 가며 한 낱말로 잇는다
      box.querySelector('.vw').innerHTML = CANVAS; ctx = box.querySelector('canvas').getContext('2d');
    }
    var tl = track(ph);
    var done = false, span = null, end = 0, talk = 0; st.opt.word().then(function () { done = true; });
    var w = st.opt.player && st.opt.player(); if (w && w.src) edges(w.src, function (x) { span = x; });
    (function f() {
      if (!st || me !== st.run) return; var a = st.opt.player(), d = a && a.duration, c = a ? a.currentTime : 0, ok = d && isFinite(d);
      var s0 = span ? span[0] : ok ? d * .14 : 0, s1 = span ? span[1] : ok ? d * .8 : 1, k = ok ? Math.max(0, Math.min(1, (c - s0 + .05) / Math.max(.1, s1 - s0 + .05))) : 0, on = ok && c >= s0 - .12;
      // 기기 음성으로 넘어갔을 때는 길이를 알 수 없으니 말하기 시작한 때부터 시간으로 맞춘다
      if (!on && !c && root.speechSynthesis && root.speechSynthesis.speaking) { talk = talk || performance.now(); k = Math.min(1, (performance.now() - talk) / (ph.length * 170)); on = true; }
      if (done && !end) end = performance.now();
      if (ctx) faces(ctx, tl, on && !end ? k : end ? 2 : -1, end ? (performance.now() - end) / 350 : 0); else draw(on ? at(tl, k) : SH.rest);
      if (!end || performance.now() - end < 360) raf = requestAnimationFrame(f); else if (!ctx) draw(SH.rest);
    })();
  }
  // 낱말 녹음 앞뒤의 조용한 부분을 빼고 진짜 소리가 나는 때를 찾는다 (입모양을 소리에 맞추려고)
  var EDGE = {}, AC = null;
  function edges(src, cb) {
    if (EDGE[src]) return cb(EDGE[src]); if (!root.fetch) return;
    try { AC = AC || new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(1, 1, 22050); } catch (e) { return; }
    fetch(src).then(function (r) { return r.ok ? r.arrayBuffer() : Promise.reject(); }).then(function (b) { return new Promise(function (y, n) { var q = AC.decodeAudioData(b, y, n); if (q && q.catch) q.catch(function () {}); }); }).then(function (b) {
      var x = b.getChannelData(0), n = Math.round(b.sampleRate * .01), e = [], mx = 0, i, j, v; for (i = 0; i + n <= x.length; i += n) { v = 0; for (j = i; j < i + n; j++) v += x[j] * x[j]; e.push(v); if (v > mx) mx = v; }
      var a = 0, z = e.length - 1; while (a < z && e[a] < mx * .002) a++; while (z > a && e[z] < mx * .002) z--; EDGE[src] = [a * .01, (z + 1) * .01]; cb(EDGE[src]);
    }).catch(function () {});
  }
  var sheet = null;
  function face(c, n, al) { var i = Math.max(0, FACES.indexOf(n)); c.globalAlpha = al; c.drawImage(sheet, (i % 4) * 480 + 20, Math.floor(i / 4) * 360 + 30, 440, 330, 0, 0, 640, 480); c.globalAlpha = 1; }
  function loadFaces() { if (!sheet) { sheet = new Image(); sheet.src = 'mouth/faces.jpg' + V; } return sheet.complete && sheet.naturalWidth; }
  function faces(c, tl, u, out) {
    if (!loadFaces()) return; var x = u * tl.len, i = 0, m = .9;
    if (u < 0) return face(c, 'm', 1);
    if (u > 1) { face(c, tl[tl.length - 1][3], 1); return face(c, 'm', Math.min(1, out)); }
    while (i < tl.length - 1 && x >= tl[i + 1][1]) i++;
    face(c, i ? tl[i - 1][3] : 'm', 1); face(c, tl[i][3], ease((x - tl[i][1]) / m));
  }
  function stage() {
    var u = st.units[st.i], clip = u.p.length > 0, vid = CLIPS[name(u.p)], wide = root.matchMedia('(min-width:740px)').matches;
    if (st.tab === 'clip' && !clip) st.tab = 'front';
    var tabs = (clip ? [['clip', '사람 입']] : []).concat(wide ? [['front', '앞모습 + 혀 자리']] : [['front', '앞모습'], ['side', '혀 자리']]);
    if (wide && st.tab === 'side') st.tab = 'front';
    var tb = box.querySelector('.tb'); tb.hidden = tabs.length < 2;
    tb.innerHTML = tabs.map(function (x) { return '<button type="button" data-t="' + x[0] + '" class="' + (x[0] === st.tab ? 'on' : '') + '">' + x[1] + '</button>'; }).join('');
    box.querySelector('.vw').innerHTML = st.tab === 'clip' ? !vid ? CANVAS : '<video playsinline preload="auto" src="mouth/clip/' + name(u.p) + '.mp4' + V + '"></video>' :
      (wide || st.tab === 'front' ? SVG('50 38 220 165', '앞에서 본 입모양', 'mf') : '') + (wide || st.tab === 'side' ? SVG('26 30 260 195', '옆에서 본 혀 자리', 'ms') : '');
    st.f = box.querySelector('.mf'); st.s = box.querySelector('.ms'); if (st.tab !== 'clip') draw(st.now || SH.rest);
  }
  function pick(i, quiet) {
    st.i = i; var u = st.units[i], tips = st.opt.tips || {}, k = u.p.join(' ');
    box.querySelector('.hd b').innerHTML = st.units.map(function (x, n) { return n === i ? '<i>' + esc(x.g) + '</i>' : esc(x.g); }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('.lf .sbub'), function (b, n) { b.classList.toggle('on', n === i); if (n === i) b.scrollIntoView({ block: 'nearest' }); });
    if (u.p.length) st.tab = 'clip';
    stage();
    var last = u.p[u.p.length - 1], nas = u.p.some(function (p) { return NASAL[p]; }), q = u.p.length && u.p.every(function (p) { return QUIET[p]; });
    box.querySelector('.fc').innerHTML = !u.p.length ? '<span>🤫 소리 없음</span>' : (q ? '<span class="ai">💨 바람 소리</span><span>목은 안 울려요</span>' : '<span class="vo">〰️ 목이 울려요</span>') + (nas ? '<span class="ai">👃 코로 소리 내요</span>' : '');
    var via = VIA[k]; if (u.p.length && via != null) box.querySelector('.fc').innerHTML += '<span>🔊 ' + esc(via || st.opt.text) + ' 로 들어요</span>';
    if (u.p.length && CLIPS[name(u.p)] !== 2) box.querySelector('.fc').innerHTML += '<span>AI로 만든 입모양</span>';
    box.querySelector('.tp').textContent = !u.p.length ? '이 글자는 써 있지만 소리 내지 않아요.' : MORE[k] || u.p.map(function (p) { return tips[p] || tips[p.replace('ɡ', 'g')] || ''; }).filter(Boolean).join(' → ') || '원어민 소리를 듣고 입모양을 따라 해 봐요.';
    box.querySelector('[data-a=one]').disabled = box.querySelector('[data-a=slow]').disabled = !u.p.length;
    if (!quiet) playUnit();
  }
  function close() { if (!box) return; halt(); st.run++; if (st.opt.stop) st.opt.stop(); document.removeEventListener('keydown', onKey); box.remove(); box = null; var b = st.back; st = null; document.body.style.overflow = ''; if (b && b.focus) b.focus(); }
  function onKey(e) { if (e.key === 'Escape') close(); }
  /* units: SoundSplit.split 결과 · opt: { text, say(낱말, 천천히), grades, tips, word(): Promise(낱말 듣기), player(): 지금 재생 중인 Audio, stop() } */
  function open(units, i, opt) {
    close(); css(); st = { units: units, i: i, opt: opt, tab: 'front', run: 0, now: SH.rest, back: document.activeElement };
    box = document.createElement('div'); box.className = 'mth'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '입모양 보기');
    box.innerHTML = '<div class="pan"><div class="hd"><b></b><button type="button" class="cl" aria-label="닫기">✕</button></div><div class="bd"><div class="lf">' + units.map(function (u, n) { return bubble(u, n, opt.grades && opt.grades[n]); }).join('') + '</div><div class="rt"><div class="tb"></div><div class="vw"></div><div class="fc"></div><p class="tp"></p></div></div>' +
      '<div class="ac"><button type="button" class="b3 sm" data-a="one">🔊 이 소리</button><button type="button" class="b3 soft sm" data-a="slow">🐢 천천히</button><button type="button" class="b3 gold sm" data-a="word">👄 단어 전체</button></div></div>';
    document.body.appendChild(box); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', onKey);
    box.onclick = function (e) {
      if (e.target === box || e.target.closest('.cl')) return close();
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.u) pick(+b.dataset.u); else if (b.dataset.t) { st.tab = b.dataset.t; stage(); playUnit(); }
      else if (b.dataset.a === 'one') playUnit(); else if (b.dataset.a === 'slow') playUnit(true); else if (b.dataset.a === 'word') playWord();
    };
    loadFaces(); pick(i); box.querySelector('.cl').focus({ preventScroll: true });
  }
  root.Mouth = { open: open, close: close, bubble: bubble, css: css, name: name, _SH: SH, _PH: PH, _CLIPS: CLIPS, _VIA: VIA, _front: front, _side: side };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Mouth;
})(typeof window !== 'undefined' ? window : globalThis);

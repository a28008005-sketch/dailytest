/* 웨일리 스피킹 — 내 캐릭터(학생증 사진) 만들기
 * 3D 캐릭터 그림(speak/char/*.webp) 위에 모자·안경·어깨 친구·배경을 얹는다.
 * 그림은 Cloudflare Workers AI(Leonardo Lucid Origin)로 만들고 배경을 지워 저장해 두었다.
 * 앱(index.html)과 결과지(report.html)가 같이 쓴다.
 * 가격(진주 🦪)은 워커(worker/hello-world.js AVATAR_PRICES)와 같아야 한다 — speak.test.mjs가 확인한다.
 */
(function (root) {
  var IMG = '../arcade/img/', CH = 'char/';

  /* 캐릭터마다 [눈 사이 중심 x, 눈 높이 y, 두 눈 간격, 머리 꼭대기 y] (그림 크기에 대한 비율) — 모자·안경 자리 */
  var ANCHOR = { b1: [0.502, 0.473, 0.24, 0.021], b2: [0.499, 0.461, 0.226, 0.088], b3: [0.499, 0.491, 0.203, 0.021], b4: [0.498, 0.49, 0.216, 0.085], b5: [0.5, 0.435, 0.21, 0.062], b6: [0.5, 0.44, 0.21, 0.101], g1: [0.5, 0.507, 0.194, 0.085], g2: [0.499, 0.457, 0.234, 0.104], g3: [0.5, 0.453, 0.234, 0.091], g4: [0.5, 0.406, 0.204, 0.09], g5: [0.5, 0.453, 0.227, 0.111], g6: [0.5, 0.458, 0.227, 0.099], g7: [0.498, 0.433, 0.182, 0.088], g8: [0.497, 0.447, 0.226, 0.085], whale: [0.5, 0.535, 0.19, 0.082], dino: [0.5, 0.49, 0.2, 0.087], shark: [0.5, 0.466, 0.21, 0.108], bunny: [0.5, 0.47, 0.2, 0.108], astro: [0.493, 0.401, 0.204, 0.119], pirate: [0.498, 0.498, 0.217, 0.068], hero: [0.495, 0.409, 0.207, 0.082], princess: [0.499, 0.452, 0.231, 0.06], chef: [0.506, 0.503, 0.141, 0.039], police: [0.502, 0.478, 0.198, 0.072] };
  // 이미 머리에 뭔가 쓰고 있는 의상은 모자를 얹지 않는다 / 가면·헬멧은 안경을 얹지 않는다
  var NO_HAT = { whale: 1, dino: 1, shark: 1, bunny: 1, astro: 1, pirate: 1, princess: 1, chef: 1, police: 1 };
  var NO_GLASSES = { hero: 1, astro: 1, b2: 1, g7: 1 };

  /* ── 부품 목록: [id, 이름, 가격(0=무료), 색 또는 그림 정보] ── */
  var PARTS = {
    char: { ko: '캐릭터', items: [['b1', '활짝 미소', 0], ['b2', '똑똑 안경', 0], ['b3', '삐죽머리', 0], ['b4', '곱슬머리', 0], ['b5', '씩씩 반창고', 0], ['b6', '윙크 바가지', 0],
      ['g1', '똥머리', 0], ['g2', '양갈래', 0], ['g3', '옆으로 묶기', 0], ['g4', '긴 생머리', 0], ['g5', '단발 고래핀', 0], ['g6', '양쪽 똥머리', 0], ['g7', '안경 단발', 0], ['g8', '짧은 머리', 0],
      ['whale', '고래 후드', 100], ['bunny', '토끼 옷', 90], ['chef', '꼬마 셰프', 80], ['police', '꼬마 경찰', 80], ['pirate', '해적 선장', 100], ['dino', '공룡 옷', 120], ['shark', '상어 옷', 120], ['hero', '슈퍼히어로', 120], ['princess', '공주님', 120], ['astro', '우주인', 150]] },
    // 모자: [id, 이름, 가격, [너비(눈 간격 배수), 기준('top'=머리 꼭대기 / 'eye'=눈), 아래끝 위치(눈 간격 배수), 옆으로, 기울기]]
    hat: { ko: '모자', items: [['none', '없음', 0], ['ribbon', '빨간 리본', 20, [1.35, 'top', 0.95, 0.95, 18]], ['party', '고깔모자', 30, [1.25, 'top', 0.45, 0.25, 12]], ['cat', '고양이 귀', 40, [2.9, 'top', 0.75, 0, 0]],
      ['flower', '꽃 왕관', 50, [2.7, 'top', 0.85, 0, 0]], ['poop', '똥 모자', 60, [1.9, 'top', 0.7, 0, 0]], ['crown', '왕관', 100, [2.1, 'top', 0.6, 0, 0]], ['whale', '고래 모자', 120, [2.6, 'top', 0.75, 0, 0]],
      ['sprout', '새싹 핀', 20, [0.95, 'top', 0.3, 0.15, 0]], ['beret', '빨간 베레모', 50, [2.55, 'top', 1.05, 0.12, -10]], ['cap', '고래 야구모자', 60, [2.6, 'top', 1.6, 0, 0]], ['bunny', '토끼 귀 머리띠', 70, [2.4, 'top', 0.7, 0, 0]]] },
    glasses: { ko: '안경', items: [['none', '없음', 0], ['cool', '멋쟁이 선글라스', 30, [2.25, 0]], ['heart', '하트 선글라스', 40, [2.35, 0.02]], ['star', '별 안경', 40, [2.6, 0.02]], ['goggle', '물안경', 40, [2.45, 0]], ['round', '동그란 금테 안경', 30, [2.3, 0]], ['groucho', '코주부 안경', 60, [2.35, 0.02, 0.717, 0.275]]] },
    pet: { ko: '어깨 친구', items: [['none', '없음', 0], ['crab', '꽃게', 70], ['octo', '문어', 90], ['turtle', '거북이', 90], ['seal', '물범', 110], ['whale', '미니 웨일리', 150]] },
    bg: { ko: '배경', items: [['sky', '하늘', 0, ['#bfe6ff', '#6fb8f2']], ['mint', '민트', 0, ['#d3f5e8', '#7fd6b4']], ['peach', '복숭아', 0, ['#ffe3d6', '#ffaa8f']], ['lemon', '레몬', 0, ['#fff6c9', '#ffd35c']], ['lavender', '라벤더', 0, ['#ece3ff', '#b59cf0']], ['navy', '남색', 0, ['#5d76b8', '#2d4378']],
      ['cloud', '구름 하늘', 0, 'img'], ['class', '우리 교실', 0, 'img'], ['sea', '바닷속', 30, 'img'], ['candy', '사탕나라', 40, 'img'], ['beach', '여름 해변', 40, 'img'], ['forest', '요정 숲', 40, 'img'], ['space', '반짝 우주', 50, 'img'], ['castle', '바닷속 성', 60, 'img']] },
  };
  var ORDER = ['char', 'hat', 'glasses', 'pet', 'bg'];
  var DEFAULT = { char: 'b1', hat: 'none', glasses: 'none', pet: 'none', bg: 'sky' };

  function item(part, id) { var l = PARTS[part].items; for (var i = 0; i < l.length; i++) if (l[i][0] === id) return l[i]; return l[0]; }
  function price(part, id) { return item(part, id)[2] || 0; }
  function key(part, id) { return part + ':' + id; }
  function prices() { var o = {}; Object.keys(PARTS).forEach(function (p) { PARTS[p].items.forEach(function (x) { if (x[2]) o[key(p, x[0])] = x[2]; }); }); return o; }
  function fix(look) { var o = {}; look = look || {}; Object.keys(DEFAULT).forEach(function (p) { o[p] = item(p, look[p] || DEFAULT[p])[0]; }); return o; }
  // 지금 캐릭터에 이 부품을 얹을 수 있나 (모자를 이미 쓴 의상 등)
  function blocked(look, part) { look = fix(look); return (part === 'hat' && !!NO_HAT[look.char]) || (part === 'glasses' && !!NO_GLASSES[look.char]); }
  function star(x, y, r, fill) { var p = []; for (var i = 0; i < 10; i++) { var a = Math.PI / 5 * i - Math.PI / 2, q = i % 2 ? r * 0.45 : r; p.push((x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1)); } return '<path d="M' + p.join(' L') + ' Z" fill="' + fill + '" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>'; }

  /* 캐릭터 그림 자리: 200×200 판에서 (12,20) 부터 176×176 — 위쪽에 모자 자리 */
  var KX = 12, KY = 20, KS = 176;
  function moodExtra(mood) {
    if (mood === 'cheer') return star(30, 46, 11, '#ffd45e') + star(170, 36, 8, '#ffd45e') + star(180, 72, 6, '#fff3b0');
    if (mood === 'oops') return '<path d="M156 58 C162 68 165 74 160 79 C155 83 149 78 151 72 Z" fill="#a8dcff" stroke="#fff" stroke-width="1.5"/>';
    if (mood === 'think') return '<circle cx="160" cy="54" r="5" fill="#fff"/><circle cx="174" cy="36" r="11" fill="#fff"/><text x="169.5" y="41.5" font-size="15" font-weight="900" fill="#3b4a6b" font-family="sans-serif">?</text>';
    if (mood === 'listen') return '<text x="160" y="50" font-size="22" font-family="sans-serif">🎵</text>';
    return '';
  }

  /* ── 그리기 ── */
  var uid = 0;
  function svg(look, opt) {
    look = fix(look); opt = opt || {}; var u = ++uid;
    var a = ANCHOR[look.char] || ANCHOR.b1, ex = KX + a[0] * KS, ey = KY + a[1] * KS, g = a[2] * KS, top = KY + a[3] * KS;
    var bi = item('bg', look.bg), bgFill;
    var defs = '<defs><clipPath id="c' + u + '"><circle cx="100" cy="104" r="94"/></clipPath>' +
      // 캐릭터는 배지 아래쪽에서 잘리고, 위로는 머리·모자가 튀어나와도 된다
      '<clipPath id="k' + u + '"><circle cx="100" cy="104" r="94"/><rect x="-20" y="-40" width="240" height="140"/></clipPath>';
    if (bi[3] === 'img') bgFill = '<image href="' + CH + 'bg-' + bi[0] + '.webp" x="6" y="10" width="188" height="188" preserveAspectRatio="xMidYMid slice" clip-path="url(#c' + u + ')"/>';
    else { defs += '<radialGradient id="g' + u + '" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="' + bi[3][0] + '"/><stop offset="1" stop-color="' + bi[3][1] + '"/></radialGradient>'; bgFill = '<circle cx="100" cy="104" r="94" fill="url(#g' + u + ')"/>'; }
    defs += '</defs>';
    var out = defs + bgFill + '<circle cx="100" cy="104" r="91" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>';
    out += '<image href="' + CH + 'kid-' + look.char + '.webp" x="' + KX + '" y="' + KY + '" width="' + KS + '" height="' + KS + '" clip-path="url(#k' + u + ')"/>';
    if (look.glasses !== 'none' && !NO_GLASSES[look.char]) {
      var gi = item('glasses', look.glasses)[3], gw = gi[0] * g, gh = gw * (gi[2] || 0.54);
      // [너비, 아래로, 높이 비율, 눈 높이(그림 위에서부터 비율)] — 코주부처럼 아래로 긴 안경은 눈 줄을 따로 맞춘다
      out += '<image href="' + CH + 'glasses-' + look.glasses + '.webp" x="' + (ex - gw / 2).toFixed(1) + '" y="' + (ey - gh * (gi[3] || 0.5) + gi[1] * g).toFixed(1) + '" width="' + gw.toFixed(1) + '" height="' + gh.toFixed(1) + '" preserveAspectRatio="xMidYMid meet"/>';
    }
    if (look.hat !== 'none' && !NO_HAT[look.char]) {
      var hi = item('hat', look.hat)[3], hw = hi[0] * g, hh = hw, cx = ex + hi[3] * g;
      var bottom = hi[1] === 'top' ? top + hi[2] * g : ey + hi[2] * g;
      out += '<image href="' + CH + 'hat-' + look.hat + '.webp" x="' + (cx - hw / 2).toFixed(1) + '" y="' + (bottom - hh).toFixed(1) + '" width="' + hw.toFixed(1) + '" height="' + hh.toFixed(1) + '" preserveAspectRatio="xMidYMax meet"' + (hi[4] ? ' transform="rotate(' + hi[4] + ' ' + cx.toFixed(1) + ' ' + (bottom - hh / 2).toFixed(1) + ')"' : '') + '/>';
    }
    if (look.pet !== 'none') {
      var f = { crab: 'crab_happy', octo: 'octo_happy', turtle: 'turtle_happy', seal: 'seal_happy', whale: 'whale_happy' }[look.pet];
      if (f) out += '<image href="' + IMG + f + '.webp" x="134" y="128" width="64" height="64"/>';
    }
    out += moodExtra(opt.mood);
    return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (opt.label || '내 캐릭터') + '"' + (opt.size ? ' width="' + opt.size + '" height="' + opt.size + '"' : '') + ' style="overflow:visible">' + out + '</svg>';
  }
  // 그림 파일을 미리 받아 두기 (꾸미기 화면이 깜빡이지 않게)
  function preload() {
    if (typeof Image === 'undefined') return;
    Object.keys(ANCHOR).forEach(function (k) { new Image().src = CH + 'kid-' + k + '.webp'; });
    PARTS.hat.items.concat(PARTS.glasses.items).forEach(function (x) { if (x[0] !== 'none') new Image().src = CH + (typeof x[3][1] === 'number' ? 'glasses-' : 'hat-') + x[0] + '.webp'; });
  }
  function random(owned) {
    owned = owned || []; var o = {};
    Object.keys(DEFAULT).forEach(function (p) {
      var ok = PARTS[p].items.filter(function (x) { return !x[2] || owned.indexOf(key(p, x[0])) >= 0; });
      o[p] = ok[Math.floor(Math.random() * ok.length)][0];
    });
    if (Math.random() < 0.4) o.hat = 'none'; if (Math.random() < 0.6) o.glasses = 'none'; if (Math.random() < 0.6) o.pet = 'none';
    return o;
  }

  // 영어 별명 뽑기 (재미있게)
  var NICK_A = ['Super', 'Captain', 'Little', 'Brave', 'Happy', 'Sleepy', 'Funny', 'Sparkly', 'Mighty', 'Bouncy', 'Silly', 'Cool', 'Tiny', 'Rocket', 'Jelly'];
  var NICK_B = ['Whale', 'Shrimp', 'Octopus', 'Pickle', 'Potato', 'Dolphin', 'Banana', 'Star', 'Pancake', 'Turtle', 'Crab', 'Dumpling', 'Bubble', 'Penguin', 'Noodle'];
  function nick() { return NICK_A[Math.floor(Math.random() * NICK_A.length)] + ' ' + NICK_B[Math.floor(Math.random() * NICK_B.length)]; }

  var A = { PARTS: PARTS, ORDER: ORDER, DEFAULT: DEFAULT, svg: svg, fix: fix, price: price, key: key, prices: prices, random: random, nick: nick, item: item, blocked: blocked, preload: preload };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.WhaleAvatar = A;
})(this);

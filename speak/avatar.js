/* 웨일리 스피킹 — 내 캐릭터(학생증 사진) 만들기
 * 부품을 겹쳐 그리는 SVG 아바타. 앱(index.html)과 결과지(report.html)가 같이 쓴다.
 * 가격(진주 🦪)은 워커(worker/hello-world.js AVATAR_PRICES)와 같아야 한다 — speak.test.mjs가 확인한다.
 */
(function (root) {
  var IMG = '../arcade/img/';
  var OL = '#2b2540'; // 외곽선
  function S(n) { return ' stroke="' + OL + '" stroke-width="' + (n || 3) + '" stroke-linejoin="round" stroke-linecap="round"'; }

  /* ── 부품 목록: [id, 이름, 가격(0=무료)] ── */
  var PARTS = {
    skin: { ko: '피부', items: [['s1', '하얀', 0, '#ffe3cc'], ['s2', '살구', 0, '#f8cfa6'], ['s3', '구릿빛', 0, '#e2ad7f'], ['s4', '갈색', 0, '#b97f55'], ['alien', '외계인', 40, '#9be37a'], ['smurf', '파랑', 40, '#8fc4ff']] },
    hair: { ko: '머리', items: [['short', '짧은 머리', 0], ['bob', '단발', 0], ['pig', '양갈래', 0], ['bun', '똥머리', 0], ['curly', '뽀글', 0], ['spiky', '삐죽', 0], ['bald', '머리카락 3개', 0], ['mohawk', '닭벼슬', 30], ['afro', '왕뽀글', 40]] },
    hc: { ko: '머리색', items: [['black', '검정', 0, '#2e2433'], ['brown', '갈색', 0, '#6b3f24'], ['choco', '밤색', 0, '#a8642f'], ['gold', '금발', 0, '#f2c14e'], ['pink', '분홍', 20, '#ff7eb6'], ['blue', '파랑', 20, '#4aa3ff'], ['green', '초록', 20, '#4fcf7a'], ['purple', '보라', 20, '#a77bff']] },
    eyes: { ko: '눈', items: [['dot', '동글', 0], ['happy', '웃는 눈', 0], ['wink', '윙크', 0], ['shock', '깜짝', 0], ['sleepy', '졸린 눈', 0], ['cry', '울보', 0], ['star', '반짝 별눈', 0], ['angry', '부글부글', 0], ['heart', '하트 눈', 30], ['spiral', '빙글빙글', 30], ['money', '진주 눈', 40]] },
    mouth: { ko: '입', items: [['smile', '미소', 0], ['grin', '활짝', 0], ['tongue', '메롱', 0], ['shout', '으아악', 0], ['wavy', '삐죽', 0], ['cat', '고양이 입', 0], ['drool', '침 질질', 0], ['teeth', '토끼 이빨', 25], ['kiss', '쪽', 25]] },
    cheek: { ko: '볼', items: [['pink', '발그레', 0], ['none', '없음', 0], ['freckle', '주근깨', 0], ['red', '홍당무', 15]] },
    outfit: { ko: '옷', items: [['uniform', '고래 교복', 0], ['hoodie', '노랑 후드', 0], ['tee', '고래 티', 0], ['pajama', '잠옷', 40], ['pirate', '해적 옷', 60], ['tux', '턱시도', 70], ['hero', '슈퍼히어로', 90], ['dino', '공룡 옷', 120]] },
    hat: { ko: '모자', items: [['none', '없음', 0], ['sprout', '새싹', 20], ['cat', '고양이 귀', 30], ['party', '고깔모자', 30], ['bunny', '토끼 귀', 40], ['chef', '요리사', 50], ['poop', '똥 모자', 50], ['pirate', '해적 모자', 60], ['crown', '왕관', 80], ['whale', '고래 모자', 100]] },
    glasses: { ko: '안경', items: [['none', '없음', 0], ['round', '동그란 안경', 20], ['goggle', '물안경', 40], ['sun', '선글라스', 40], ['star', '별 안경', 50], ['groucho', '코주부 안경', 70]] },
    face: { ko: '얼굴 꾸미기', items: [['none', '없음', 0], ['bandaid', '반창고', 15], ['snot', '콧물 풍선', 25], ['mustache', '콧수염', 30], ['sticker', '별 스티커', 20]] },
    pet: { ko: '친구', items: [['none', '없음', 0], ['crab', '꽃게', 70], ['octo', '문어', 90], ['turtle', '거북이', 90], ['seal', '물범', 110], ['whale', '미니 웨일리', 150]] },
    bg: { ko: '배경', items: [['green', '초록', 0, '#4cc38a'], ['sky', '하늘', 0, '#5cb8ff'], ['pink', '분홍', 0, '#ff8fc0'], ['yellow', '노랑', 0, '#ffd23f'], ['purple', '보라', 0, '#a98bff'], ['orange', '주황', 0, '#ff9a4d'], ['sea', '바닷속', 30], ['stars', '밤하늘', 30], ['rainbow', '무지개', 50]] },
  };
  var ORDER = ['hair', 'hc', 'eyes', 'mouth', 'cheek', 'skin', 'outfit', 'hat', 'glasses', 'face', 'pet', 'bg'];
  var DEFAULT = { skin: 's1', hair: 'short', hc: 'black', eyes: 'dot', mouth: 'smile', cheek: 'pink', outfit: 'uniform', hat: 'none', glasses: 'none', face: 'none', pet: 'none', bg: 'green' };

  function item(part, id) { var l = PARTS[part].items; for (var i = 0; i < l.length; i++) if (l[i][0] === id) return l[i]; return l[0]; }
  function val(part, id) { return item(part, id)[3]; }
  function price(part, id) { return item(part, id)[2] || 0; }
  function key(part, id) { return part + ':' + id; }
  function prices() { var o = {}; Object.keys(PARTS).forEach(function (p) { PARTS[p].items.forEach(function (x) { if (x[2]) o[key(p, x[0])] = x[2]; }); }); return o; }
  function fix(look) { var o = {}; look = look || {}; Object.keys(DEFAULT).forEach(function (p) { o[p] = item(p, look[p] || DEFAULT[p])[0]; }); return o; }
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; var f = function (c) { return Math.max(0, Math.min(255, Math.round(c * k))); }; return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }

  /* ── 배경 ── */
  function bgSvg(id, u) {
    if (id === 'sea') return '<defs><linearGradient id="sea' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fd6ff"/><stop offset="1" stop-color="#1f6fd1"/></linearGradient></defs><rect width="200" height="200" fill="url(#sea' + u + ')"/>' +
      [[30, 40, 7], [168, 60, 5], [150, 30, 9], [40, 150, 6], [178, 140, 4], [20, 95, 4]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="1.5"/>'; }).join('') +
      '<path d="M0 200 C10 170 20 175 22 200 M178 200 C182 168 194 170 200 200" fill="#4ad08a"/>';
    if (id === 'stars') return '<rect width="200" height="200" fill="#26205e"/>' + [[30, 30], [160, 40], [176, 110], [24, 120], [60, 175], [150, 170], [100, 16]].map(function (s, i) { var r = 4 + (i % 3) * 2.5, x = s[0], y = s[1]; return '<path d="M' + x + ' ' + (y - r) + ' L' + (x + r * .3) + ' ' + (y - r * .3) + ' L' + (x + r) + ' ' + y + ' L' + (x + r * .3) + ' ' + (y + r * .3) + ' L' + x + ' ' + (y + r) + ' L' + (x - r * .3) + ' ' + (y + r * .3) + ' L' + (x - r) + ' ' + y + ' L' + (x - r * .3) + ' ' + (y - r * .3) + ' Z" fill="#ffe46b"/>'; }).join('') + '<circle cx="170" cy="78" r="12" fill="#fff6c4"/><circle cx="176" cy="74" r="11" fill="#26205e"/>';
    if (id === 'rainbow') return '<rect width="200" height="200" fill="#bfe9ff"/>' + ['#ff5a5a', '#ffa53d', '#ffe14d', '#5cd16a', '#4aa3ff', '#9b6bff'].map(function (c, i) { return '<circle cx="100" cy="210" r="' + (150 - i * 14) + '" fill="none" stroke="' + c + '" stroke-width="14"/>'; }).join('') + '<circle cx="40" cy="44" r="14" fill="#fff"/><circle cx="56" cy="40" r="17" fill="#fff"/><circle cx="72" cy="46" r="12" fill="#fff"/>';
    return '<rect width="200" height="200" fill="' + val('bg', id) + '"/><circle cx="100" cy="100" r="96" fill="rgba(255,255,255,.12)"/>';
  }

  /* ── 옷 (몸) ── */
  var BODY = 'M28 204 C30 166 60 150 100 150 C140 150 170 166 172 204 Z';
  function outfitBack(id) {
    if (id === 'hero') return '<path d="M44 160 C20 180 18 200 18 204 L182 204 C182 200 180 180 156 160 Z" fill="#e8343a"' + S(3) + '/>';
    if (id === 'dino') return '<path d="M64 52 L58 34 L76 44 L82 24 L94 40 L104 20 L112 40 L124 26 L128 46 L144 38 L138 56" fill="#ffb02e"' + S(3) + '/>';
    return '';
  }
  function outfit(id, skin) {
    var neck = '<path d="M88 132 L88 156 L112 156 L112 132 Z" fill="' + shade(skin, 0.9) + '"' + S(2.5) + '/>';
    if (id === 'uniform') return neck + '<path d="' + BODY + '" fill="#26406e"' + S(3) + '/>' +
      '<path d="M84 150 L100 182 L116 150 Z" fill="#fff"' + S(2.5) + '/><path d="M96 158 L104 158 L106 186 L100 194 L94 186 Z" fill="#e8343a"' + S(2) + '/>' +
      '<path d="M84 150 L74 162 L92 176 Z M116 150 L126 162 L108 176 Z" fill="#33558f"' + S(2.5) + '/>' +
      '<circle cx="140" cy="182" r="8" fill="#ffd23f"' + S(2) + '/><path d="M135 182 q5 -5 10 0" fill="none" stroke="#2f7bff" stroke-width="2.5" stroke-linecap="round"/>';
    if (id === 'hoodie') return neck + '<path d="' + BODY + '" fill="#ffd23f"' + S(3) + '/><path d="M72 154 C80 172 120 172 128 154" fill="none"' + S(3) + '/><path d="M90 168 L88 190 M110 168 L112 190" ' + S(2.5) + '/><circle cx="88" cy="192" r="3" fill="#fff"' + S(2) + '/><circle cx="112" cy="192" r="3" fill="#fff"' + S(2) + '/><rect x="80" y="186" width="40" height="18" rx="6" fill="#f6c21e"' + S(2.5) + '/>';
    if (id === 'tee') return neck + '<path d="' + BODY + '" fill="#4aa3ff"' + S(3) + '/><path d="M86 152 Q100 164 114 152" fill="none"' + S(3) + '/>' +
      '<ellipse cx="100" cy="184" rx="16" ry="10" fill="#fff"' + S(2) + '/><path d="M114 182 l10 -6 l-2 8 l4 6 l-10 -3" fill="#fff"' + S(2) + '/><circle cx="94" cy="182" r="1.8" fill="' + OL + '"/>';
    if (id === 'pajama') return neck + '<path d="' + BODY + '" fill="#c9b8ff"' + S(3) + '/>' + [168, 180, 192].map(function (y) { return '<path d="M30 ' + y + ' L170 ' + y + '" stroke="#fff" stroke-width="5" opacity=".85" clip-path="url(#bd)"/>'; }).join('') + '<path d="M86 152 L100 168 L114 152" fill="#ffe9f2"' + S(2.5) + '/><circle cx="100" cy="180" r="3" fill="#fff"' + S(1.5) + '/><circle cx="100" cy="194" r="3" fill="#fff"' + S(1.5) + '/>';
    if (id === 'pirate') return neck + '<path d="' + BODY + '" fill="#fff"' + S(3) + '/>' + [164, 176, 188, 200].map(function (y) { return '<path d="M30 ' + y + ' L170 ' + y + '" stroke="#e8343a" stroke-width="6" clip-path="url(#bd)"/>'; }).join('') + '<path d="M40 204 C42 172 60 160 80 156 L86 204 Z M160 204 C158 172 140 160 120 156 L114 204 Z" fill="#3b2a1e"' + S(3) + '/><circle cx="124" cy="182" r="3" fill="#ffd23f"/>';
    if (id === 'tux') return neck + '<path d="' + BODY + '" fill="#23232b"' + S(3) + '/><path d="M84 150 L100 204 L116 150 Z" fill="#fff"' + S(2.5) + '/><path d="M86 156 L100 162 L86 168 Z M114 156 L100 162 L114 168 Z" fill="#e8343a"' + S(2) + '/><circle cx="100" cy="162" r="3" fill="#e8343a"' + S(1.5) + '/><circle cx="100" cy="180" r="2" fill="' + OL + '"/><circle cx="100" cy="192" r="2" fill="' + OL + '"/><path d="M132 176 l10 0" stroke="#fff" stroke-width="3"/>';
    if (id === 'hero') return neck + '<path d="' + BODY + '" fill="#2f6bff"' + S(3) + '/><path d="M100 164 L105 176 L118 176 L108 184 L112 197 L100 189 L88 197 L92 184 L82 176 L95 176 Z" fill="#ffd23f"' + S(2) + '/><path d="M60 156 Q100 170 140 156" fill="none" stroke="#e8343a" stroke-width="6"/>';
    if (id === 'dino') return neck + '<path d="' + BODY + '" fill="#5cd16a"' + S(3) + '/><path d="M76 160 C80 196 120 196 124 160" fill="#d9f7b4"' + S(2.5) + '/>' + [[48, 178], [150, 176], [62, 196]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#3fae4f"/>'; }).join('');
    return neck + '<path d="' + BODY + '" fill="#26406e"' + S(3) + '/>';
  }

  /* ── 머리카락 ── */
  function hairBack(id, c) {
    if (id === 'bob') return '<path d="M46 92 C42 44 76 30 100 30 C126 30 160 44 154 92 L156 136 C144 144 132 140 130 128 L70 128 C68 140 56 144 44 136 Z" fill="' + c + '"' + S(3) + '/>';
    if (id === 'pig') return '<circle cx="40" cy="112" r="18" fill="' + c + '"' + S(3) + '/><circle cx="160" cy="112" r="18" fill="' + c + '"' + S(3) + '/><circle cx="54" cy="100" r="5" fill="#ff5a8a"' + S(2) + '/><circle cx="146" cy="100" r="5" fill="#ff5a8a"' + S(2) + '/>';
    if (id === 'bun') return '<circle cx="100" cy="34" r="20" fill="' + c + '"' + S(3) + '/><path d="M90 30 q10 -8 20 0" fill="none" stroke="' + shade(c, 1.5) + '" stroke-width="2.5" stroke-linecap="round"/>';
    if (id === 'afro') return '<g fill="' + c + '"' + S(3) + '>' + [[100, 40, 34], [62, 56, 26], [138, 56, 26], [48, 90, 22], [152, 90, 22], [50, 120, 16], [150, 120, 16], [78, 34, 22], [122, 34, 22]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>'; }).join('') + '</g>';
    return '';
  }
  function hairFront(id, c) {
    var hi = '<path d="M74 52 q12 -8 24 -6" fill="none" stroke="' + shade(c, 1.6) + '" stroke-width="3" stroke-linecap="round" opacity=".7"/>';
    if (id === 'short') return '<path d="M52 96 C48 50 76 36 100 36 C128 36 154 50 148 96 C144 76 134 66 118 68 C108 60 92 66 80 64 C66 70 56 80 52 96 Z" fill="' + c + '"' + S(3) + '/>' + hi;
    if (id === 'bob' || id === 'pig' || id === 'bun') return '<path d="M52 90 C50 50 78 38 100 38 C124 38 150 50 148 90 C138 72 124 60 108 62 L100 72 L92 62 C76 62 62 72 52 90 Z" fill="' + c + '"' + S(3) + '/>' + hi;
    if (id === 'curly') return '<g fill="' + c + '"' + S(3) + '>' + [[62, 70, 14], [74, 54, 15], [92, 46, 15], [110, 46, 15], [128, 54, 15], [140, 70, 14], [100, 58, 12], [82, 64, 11], [120, 64, 11]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>'; }).join('') + '</g>';
    if (id === 'spiky') return '<path d="M52 94 L50 58 L64 66 L66 34 L82 54 L92 26 L104 50 L118 26 L124 54 L140 36 L138 66 L152 60 L148 94 C140 76 128 70 116 70 L84 70 C70 72 58 80 52 94 Z" fill="' + c + '"' + S(3) + '/>';
    if (id === 'bald') return '<path d="M92 46 C88 30 96 24 90 16 M100 46 C102 28 108 26 104 12 M108 46 C114 34 122 34 120 22" fill="none"' + S(3) + '/><ellipse cx="80" cy="60" rx="10" ry="5" fill="#fff" opacity=".5" transform="rotate(-25 80 60)"/>';
    if (id === 'mohawk') return '<path d="M84 60 C80 40 84 20 92 8 L96 26 L102 4 L108 26 L114 8 C122 22 122 44 116 60 Z" fill="' + c + '"' + S(3) + '/><path d="M58 80 q4 -14 14 -18 M142 80 q-4 -14 -14 -18" fill="none" stroke="' + shade(c, 0.8) + '" stroke-width="3" stroke-linecap="round" opacity=".5"/>';
    if (id === 'afro') return '<g fill="' + c + '"' + S(2.5) + '>' + [[64, 74, 10], [80, 64, 11], [100, 60, 12], [120, 64, 11], [136, 74, 10]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>'; }).join('') + '</g>';
    return '';
  }

  /* ── 눈 (왼 82, 오 118, y 98) ── */
  function eye(id, x, side) {
    var y = 98;
    if (id === 'dot') return '<ellipse cx="' + x + '" cy="' + y + '" rx="5.5" ry="7" fill="' + OL + '"/><circle cx="' + (x + 2) + '" cy="' + (y - 3) + '" r="2" fill="#fff"/>';
    if (id === 'happy') return '<path d="M' + (x - 7) + ' ' + (y + 2) + ' Q' + x + ' ' + (y - 8) + ' ' + (x + 7) + ' ' + (y + 2) + '" fill="none"' + S(3.5) + '/>';
    if (id === 'wink') return side ? '<path d="M' + (x - 7) + ' ' + (y + 2) + ' Q' + x + ' ' + (y - 8) + ' ' + (x + 7) + ' ' + (y + 2) + '" fill="none"' + S(3.5) + '/>' : eye('dot', x);
    if (id === 'shock') return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#fff"' + S(2.5) + '/><circle cx="' + x + '" cy="' + y + '" r="3" fill="' + OL + '"/>';
    if (id === 'sleepy') return '<path d="M' + (x - 8) + ' ' + y + ' L' + (x + 8) + ' ' + y + '"' + S(3.5) + '/><path d="M' + (x - 6) + ' ' + y + ' Q' + x + ' ' + (y + 6) + ' ' + (x + 6) + ' ' + y + '" fill="none"' + S(2) + '/>' + (side ? '<text x="' + (x + 18) + '" y="' + (y - 18) + '" font-size="14" font-weight="900" fill="#4aa3ff" font-family="sans-serif">z</text><text x="' + (x + 26) + '" y="' + (y - 30) + '" font-size="10" font-weight="900" fill="#4aa3ff" font-family="sans-serif">z</text>' : '');
    if (id === 'cry') return '<path d="M' + (x - 7) + ' ' + (y - 2) + ' Q' + x + ' ' + (y + 6) + ' ' + (x + 7) + ' ' + (y - 2) + '" fill="none"' + S(3.5) + '/><path d="M' + (x + (side ? 2 : -2)) + ' ' + (y + 4) + ' C' + (x + (side ? 8 : -8)) + ' ' + (y + 18) + ' ' + (x + (side ? 4 : -4)) + ' ' + (y + 34) + ' ' + (x + (side ? 6 : -6)) + ' ' + (y + 40) + '" fill="none" stroke="#5ab8ff" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
    if (id === 'star') return '<path d="M' + x + ' ' + (y - 10) + ' L' + (x + 3) + ' ' + (y - 3) + ' L' + (x + 10) + ' ' + (y - 2) + ' L' + (x + 4.5) + ' ' + (y + 3) + ' L' + (x + 6.5) + ' ' + (y + 10) + ' L' + x + ' ' + (y + 6) + ' L' + (x - 6.5) + ' ' + (y + 10) + ' L' + (x - 4.5) + ' ' + (y + 3) + ' L' + (x - 10) + ' ' + (y - 2) + ' L' + (x - 3) + ' ' + (y - 3) + ' Z" fill="#ffd23f"' + S(2) + '/>';
    if (id === 'angry') return eye('dot', x) + '<path d="M' + (x - 9) + ' ' + (y - (side ? 6 : 14)) + ' L' + (x + 9) + ' ' + (y - (side ? 14 : 6)) + '"' + S(4) + '/>';
    if (id === 'heart') return '<path d="M' + x + ' ' + (y + 8) + ' C' + (x - 14) + ' ' + (y - 2) + ' ' + (x - 8) + ' ' + (y - 13) + ' ' + x + ' ' + (y - 5) + ' C' + (x + 8) + ' ' + (y - 13) + ' ' + (x + 14) + ' ' + (y - 2) + ' ' + x + ' ' + (y + 8) + ' Z" fill="#ff3d6e"' + S(2) + '/>';
    if (id === 'spiral') return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#fff"' + S(2.5) + '/><path d="M' + x + ' ' + y + ' m0 0 a2 2 0 1 1 2 2 a4 4 0 1 1 -4 -4 a6 6 0 1 1 6 6" fill="none" stroke="' + OL + '" stroke-width="2"/>';
    if (id === 'money') return '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#fff"' + S(2.5) + '/><circle cx="' + x + '" cy="' + y + '" r="5" fill="#ffe2f0" stroke="#ff8fc0" stroke-width="2"/><circle cx="' + (x - 2) + '" cy="' + (y - 2) + '" r="1.6" fill="#fff"/>';
    return eye('dot', x);
  }
  function eyes(id) { return eye(id, 82, 0) + eye(id, 118, 1); }

  /* ── 입 (중심 100, 122) ── */
  function mouth(id) {
    if (id === 'smile') return '<path d="M90 120 Q100 130 110 120" fill="none"' + S(3.5) + '/>';
    if (id === 'grin') return '<path d="M86 118 Q100 118 114 118 Q112 136 100 136 Q88 136 86 118 Z" fill="#8c2335"' + S(3) + '/><path d="M92 130 Q100 124 108 130 Q104 135 100 135 Q95 135 92 130 Z" fill="#ff7c8f"/><path d="M88 119 L112 119 L111 123 L89 123 Z" fill="#fff"/>';
    if (id === 'tongue') return '<path d="M88 120 Q100 128 112 120" fill="none"' + S(3.5) + '/><path d="M100 124 L100 124 Q94 124 94 132 Q94 140 101 140 Q108 140 108 132 L108 123" fill="#ff7c8f"' + S(2.5) + '/><path d="M101 128 L101 134" stroke="#d9506a" stroke-width="2" stroke-linecap="round"/>';
    if (id === 'shout') return '<ellipse cx="100" cy="128" rx="11" ry="14" fill="#8c2335"' + S(3) + '/><ellipse cx="100" cy="135" rx="7" ry="5" fill="#ff7c8f"/><path d="M93 117 L107 117" stroke="#fff" stroke-width="3"/>';
    if (id === 'wavy') return '<path d="M86 124 L92 119 L98 125 L104 119 L110 125 L114 120" fill="none"' + S(3) + '/>';
    if (id === 'cat') return '<path d="M88 120 Q94 128 100 120 Q106 128 112 120" fill="none"' + S(3) + '/>';
    if (id === 'drool') return '<ellipse cx="100" cy="123" rx="6" ry="5" fill="#8c2335"' + S(2.5) + '/><path d="M104 127 C106 134 104 140 107 146 C110 150 114 146 110 138 Z" fill="#9fdcff" stroke="#4aa3ff" stroke-width="1.5"/>';
    if (id === 'teeth') return '<path d="M88 119 Q100 127 112 119" fill="none"' + S(3.5) + '/><rect x="93" y="122" width="7" height="9" rx="1.5" fill="#fff"' + S(2) + '/><rect x="100" y="122" width="7" height="9" rx="1.5" fill="#fff"' + S(2) + '/>';
    if (id === 'kiss') return '<path d="M98 116 C108 114 108 122 100 123 C108 124 108 132 98 130" fill="none" stroke="#e8343a" stroke-width="3.5" stroke-linecap="round"/><path d="M122 110 c-3 -4 -9 -1 -6 4 l6 6 l6 -6 c3 -5 -3 -8 -6 -4 z" fill="#ff3d6e"/>';
    return mouth('smile');
  }
  function cheek(id) {
    if (id === 'pink') return '<ellipse cx="70" cy="114" rx="8" ry="5" fill="#ff8fab" opacity=".55"/><ellipse cx="130" cy="114" rx="8" ry="5" fill="#ff8fab" opacity=".55"/>';
    if (id === 'red') return '<circle cx="70" cy="114" r="11" fill="#ff3d3d" opacity=".6"/><circle cx="130" cy="114" r="11" fill="#ff3d3d" opacity=".6"/><path d="M64 110 l4 4 M70 108 l4 4 M126 110 l4 4 M132 108 l4 4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
    if (id === 'freckle') return [[66, 110], [72, 115], [64, 117], [134, 110], [128, 115], [136, 117]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.8" fill="#b06a3c"/>'; }).join('');
    return '';
  }

  /* ── 얼굴 꾸미기 · 안경 · 모자 · 친구 ── */
  function faceItem(id) {
    if (id === 'bandaid') return '<g transform="rotate(-25 128 76)"><rect x="114" y="70" width="28" height="11" rx="5" fill="#ffcf9e"' + S(2) + '/><rect x="123" y="70" width="10" height="11" fill="#ffe1c2"/><circle cx="126" cy="74" r=".9" fill="#c98e62"/><circle cx="130" cy="77" r=".9" fill="#c98e62"/></g>';
    if (id === 'snot') return '<circle cx="106" cy="118" r="11" fill="rgba(170,225,255,.55)" stroke="#6cc4ff" stroke-width="2"/><circle cx="102" cy="114" r="3" fill="#fff"/>';
    if (id === 'mustache') return '<path d="M100 114 C92 106 78 108 74 118 C82 114 90 118 100 116 C110 118 118 114 126 118 C122 108 108 106 100 114 Z" fill="#3b2a1e"' + S(2) + '/>';
    if (id === 'sticker') return '<path d="M134 80 L137 87 L145 88 L139 93 L141 101 L134 97 L127 101 L129 93 L123 88 L131 87 Z" fill="#ffd23f"' + S(2) + '/>';
    return '';
  }
  function glasses(id) {
    if (id === 'round') return '<circle cx="82" cy="98" r="14" fill="rgba(255,255,255,.25)"' + S(3) + '/><circle cx="118" cy="98" r="14" fill="rgba(255,255,255,.25)"' + S(3) + '/><path d="M96 98 L104 98 M68 96 L54 92 M132 96 L146 92"' + S(3) + '/>';
    if (id === 'sun') return '<path d="M64 88 L98 88 L96 104 Q82 112 68 104 Z M102 88 L136 88 L132 104 Q118 112 104 104 Z" fill="#1d1d2a"' + S(3) + '/><path d="M98 92 L102 92 M64 90 L54 88 M136 90 L146 88"' + S(3) + '/><path d="M70 92 L78 92 M108 92 L116 92" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>';
    if (id === 'star') return [82, 118].map(function (x) { var y = 98; return '<path d="M' + x + ' ' + (y - 18) + ' L' + (x + 5) + ' ' + (y - 6) + ' L' + (x + 18) + ' ' + (y - 5) + ' L' + (x + 8) + ' ' + (y + 4) + ' L' + (x + 11) + ' ' + (y + 17) + ' L' + x + ' ' + (y + 10) + ' L' + (x - 11) + ' ' + (y + 17) + ' L' + (x - 8) + ' ' + (y + 4) + ' L' + (x - 18) + ' ' + (y - 5) + ' L' + (x - 5) + ' ' + (y - 6) + ' Z" fill="rgba(255,90,170,.35)" stroke="#ff4fa3" stroke-width="3.5" stroke-linejoin="round"/>'; }).join('') + '<path d="M96 98 L104 98" stroke="#ff4fa3" stroke-width="3.5"/>';
    if (id === 'goggle') return '<path d="M50 92 L150 92" stroke="#ff8a3d" stroke-width="7"/><ellipse cx="82" cy="98" rx="16" ry="13" fill="rgba(120,210,255,.45)" stroke="#ff8a3d" stroke-width="5"/><ellipse cx="118" cy="98" rx="16" ry="13" fill="rgba(120,210,255,.45)" stroke="#ff8a3d" stroke-width="5"/><path d="M74 92 l6 -3 M110 92 l6 -3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>';
    if (id === 'groucho') return '<path d="M70 82 Q82 74 94 82 M106 82 Q118 74 130 82" fill="none" stroke="#2b1d14" stroke-width="6" stroke-linecap="round"/><circle cx="82" cy="98" r="12" fill="rgba(255,255,255,.2)"' + S(3.5) + '/><circle cx="118" cy="98" r="12" fill="rgba(255,255,255,.2)"' + S(3.5) + '/><path d="M94 98 L106 98"' + S(3.5) + '/>' +
      '<path d="M100 98 C92 104 88 116 96 118 C100 120 106 120 108 116 C112 108 106 102 100 98 Z" fill="#ffb59c"' + S(2.5) + '/><path d="M100 120 C90 112 74 116 72 126 C82 122 92 126 100 122 C108 126 118 122 128 126 C126 116 110 112 100 120 Z" fill="#2b1d14"/>';
    return '';
  }
  function hat(id) {
    if (id === 'sprout') return '<path d="M100 48 C100 38 100 32 100 26" fill="none" stroke="#3fae4f" stroke-width="4" stroke-linecap="round"/><path d="M100 30 C88 16 74 22 76 30 C82 36 94 34 100 30 Z M100 28 C110 12 126 16 124 26 C118 32 106 32 100 28 Z" fill="#5cd16a"' + S(2.5) + '/>';
    if (id === 'cat') return '<path d="M54 70 L58 24 L88 46 Z M146 70 L142 24 L112 46 Z" fill="#4aa3ff"' + S(3) + '/><path d="M62 56 L64 36 L78 48 Z M138 56 L136 36 L122 48 Z" fill="#bfe1ff"/>';
    if (id === 'party') return '<path d="M76 50 L104 0 L130 46 Z" fill="#ff5aa8"' + S(3) + '/><path d="M86 32 L116 30 M80 42 L124 40" stroke="#ffe14d" stroke-width="5"/><circle cx="104" cy="2" r="7" fill="#ffe14d"' + S(2.5) + '/>';
    if (id === 'bunny') return '<path d="M76 50 C62 10 70 -6 80 0 C90 6 92 30 88 48 Z M124 50 C138 10 130 -6 120 0 C110 6 108 30 112 48 Z" fill="#fff"' + S(3) + '/><path d="M80 40 C74 18 76 8 80 8 C84 10 86 24 84 40 Z M120 40 C126 18 124 8 120 8 C116 10 114 24 116 40 Z" fill="#ffc0d6"/>';
    if (id === 'chef') return '<path d="M66 60 L134 60 L132 44 C150 40 148 10 126 16 C122 0 96 -2 92 12 C76 2 52 14 64 40 Z" fill="#fff"' + S(3) + '/><path d="M66 60 L134 60 L134 50 L66 50 Z" fill="#eef1f6"' + S(2.5) + '/>';
    if (id === 'poop') return '<path d="M62 58 C52 58 52 42 66 42 C62 30 74 24 84 28 C84 14 100 6 104 20 C110 8 128 16 120 30 C134 30 140 44 132 50 C146 52 146 64 132 64 L66 64 C56 64 54 60 62 58 Z" fill="#8a5a32"' + S(3) + '/><path d="M74 50 q20 6 46 -2 M80 38 q16 4 32 -2" fill="none" stroke="#6b4325" stroke-width="3" stroke-linecap="round"/><circle cx="90" cy="46" r="4" fill="#fff"/><circle cx="110" cy="46" r="4" fill="#fff"/><circle cx="91" cy="47" r="2" fill="' + OL + '"/><circle cx="111" cy="47" r="2" fill="' + OL + '"/><path d="M94 55 q6 4 12 0" fill="none"' + S(2) + '/>';
    if (id === 'pirate') return '<path d="M40 62 C50 40 70 28 100 28 C130 28 150 40 160 62 C140 56 120 54 100 54 C80 54 60 56 40 62 Z" fill="#23232b"' + S(3) + '/><path d="M60 52 C70 18 130 18 140 52" fill="#23232b"' + S(3) + '/><circle cx="100" cy="38" r="8" fill="#fff"/><path d="M95 46 l10 -6 M95 40 l10 6" stroke="#fff" stroke-width="2.5"/><circle cx="97" cy="37" r="1.5" fill="' + OL + '"/><circle cx="103" cy="37" r="1.5" fill="' + OL + '"/>';
    if (id === 'crown') return '<path d="M62 56 L60 18 L80 36 L100 10 L120 36 L140 18 L138 56 Z" fill="#ffd23f"' + S(3) + '/><circle cx="100" cy="40" r="6" fill="#ff3d6e"' + S(2) + '/><circle cx="76" cy="46" r="4" fill="#4aa3ff"' + S(1.5) + '/><circle cx="124" cy="46" r="4" fill="#5cd16a"' + S(1.5) + '/>';
    if (id === 'whale') return '<path d="M52 56 C52 22 86 12 108 16 C134 20 150 36 148 58 Z" fill="#3a8dff"' + S(3) + '/><path d="M64 56 C70 44 130 44 140 56" fill="#eaf4ff"' + S(2.5) + '/><path d="M146 40 C156 30 166 30 170 22 C170 34 164 40 156 44 C166 46 170 52 170 60 C162 54 154 52 146 52 Z" fill="#3a8dff"' + S(3) + '/><circle cx="76" cy="38" r="4" fill="' + OL + '"/><circle cx="77" cy="36.5" r="1.4" fill="#fff"/><ellipse cx="70" cy="46" rx="5" ry="3" fill="#ff8fab" opacity=".7"/>' +
      '<path d="M96 14 C94 4 88 0 84 2 M100 14 C100 2 104 -2 108 0" fill="none" stroke="#7fd0ff" stroke-width="4" stroke-linecap="round"/>';
    return '';
  }
  function pet(id) {
    if (!id || id === 'none') return '';
    var f = { crab: 'crab_happy', octo: 'octo_happy', turtle: 'turtle_happy', seal: 'seal_happy', whale: 'whale_happy' }[id];
    return f ? '<image href="' + IMG + f + '.webp" x="134" y="118" width="64" height="64"/>' : '';
  }

  /* ── 그리기 ── */
  var uid = 0;
  function svg(look, opt) {
    look = fix(look); opt = opt || {}; var u = ++uid;
    var skin = val('skin', look.skin), hc = val('hc', look.hc);
    var head = '<path d="M146 96 C146 132 126 148 100 148 C74 148 54 132 54 96 C54 62 74 44 100 44 C126 44 146 62 146 96 Z" fill="' + skin + '"' + S(3) + '/>';
    var ears = '<circle cx="54" cy="102" r="10" fill="' + skin + '"' + S(3) + '/><circle cx="146" cy="102" r="10" fill="' + skin + '"' + S(3) + '/><path d="M52 98 q3 4 0 8 M148 98 q-3 4 0 8" fill="none" stroke="' + shade(skin, 0.75) + '" stroke-width="2"/>';
    var nose = look.glasses === 'groucho' ? '' : '<path d="M98 108 Q100 112 103 108" fill="none" stroke="' + shade(skin, 0.6) + '" stroke-width="2.5" stroke-linecap="round"/>';
    var body = '<defs><clipPath id="bd"><path d="' + BODY + '"/></clipPath><clipPath id="c' + u + '"><circle cx="100" cy="100" r="100"/></clipPath></defs>';
    // 입체감: 피부·머리카락은 빛 받는 그라데이션, 옷·얼굴에 광택과 그림자
    var g3 = '<defs><radialGradient id="k' + u + '" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="' + shade(skin, 1.08) + '"/><stop offset=".55" stop-color="' + skin + '"/><stop offset="1" stop-color="' + shade(skin, 0.8) + '"/></radialGradient>' +
      '<radialGradient id="h' + u + '" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="' + shade(hc, 1.55) + '"/><stop offset=".45" stop-color="' + hc + '"/><stop offset="1" stop-color="' + shade(hc, 0.62) + '"/></radialGradient>' +
      '<linearGradient id="o' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>' +
      '<filter id="d' + u + '" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0b2a55" flood-opacity=".3"/></filter></defs>';
    var gloss = '<path d="' + BODY + '" fill="url(#o' + u + ')"/>';
    var shine = '<ellipse cx="80" cy="66" rx="16" ry="8" fill="#fff" opacity=".35" transform="rotate(-24 80 66)"/><path d="M60 118 C66 136 82 146 100 146" fill="none" stroke="' + shade(skin, 0.7) + '" stroke-width="5" stroke-linecap="round" opacity=".18"/>';
    var char = hairBack(look.hair, hc) + outfitBack(look.outfit) + outfit(look.outfit, skin) + gloss + ears + head + shine + cheek(look.cheek) + eyes(look.eyes) + nose + mouth(look.mouth) + faceItem(look.face) + hairFront(look.hair, hc) + glasses(look.glasses) + hat(look.hat);
    char = char.split('fill="' + skin + '"').join('fill="url(#k' + u + ')"').split('fill="' + hc + '"').join('fill="url(#h' + u + ')"');
    var inner = g3 + bgSvg(look.bg, u) + '<g filter="url(#d' + u + ')">' + char + '</g>' + pet(look.pet);
    var round = opt.square ? inner : '<g clip-path="url(#c' + u + ')">' + inner + '</g>';
    return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (opt.label || '내 캐릭터') + '"' + (opt.size ? ' width="' + opt.size + '" height="' + opt.size + '"' : '') + '>' + body.replace('id="bd"', 'id="bd' + u + '"').replace(/url\(#bd\)/g, 'url(#bd' + u + ')') + round.replace(/url\(#bd\)/g, 'url(#bd' + u + ')') + '</svg>';
  }
  function random(owned) {
    owned = owned || []; var o = {};
    Object.keys(DEFAULT).forEach(function (p) {
      var ok = PARTS[p].items.filter(function (x) { return !x[2] || owned.indexOf(key(p, x[0])) >= 0; });
      o[p] = ok[Math.floor(Math.random() * ok.length)][0];
    });
    if (Math.random() < 0.5) o.hat = 'none'; if (Math.random() < 0.6) o.glasses = 'none'; if (Math.random() < 0.6) o.face = 'none';
    return o;
  }

  // 영어 별명 뽑기 (재미있게)
  var NICK_A = ['Super', 'Captain', 'Little', 'Brave', 'Happy', 'Sleepy', 'Funny', 'Sparkly', 'Mighty', 'Bouncy', 'Silly', 'Cool', 'Tiny', 'Rocket', 'Jelly'];
  var NICK_B = ['Whale', 'Shrimp', 'Octopus', 'Pickle', 'Potato', 'Dolphin', 'Banana', 'Star', 'Pancake', 'Turtle', 'Crab', 'Dumpling', 'Bubble', 'Penguin', 'Noodle'];
  function nick() { return NICK_A[Math.floor(Math.random() * NICK_A.length)] + ' ' + NICK_B[Math.floor(Math.random() * NICK_B.length)]; }

  var A = { PARTS: PARTS, ORDER: ORDER, DEFAULT: DEFAULT, svg: svg, fix: fix, price: price, key: key, prices: prices, random: random, nick: nick, item: item };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.WhaleAvatar = A;
})(this);

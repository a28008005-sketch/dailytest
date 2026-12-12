/* 웨일리 스피킹 — 내 캐릭터(학생증 사진) 만들기
 * 동그란 배지 안의 꼬마 학생 그림(갈색 테두리·반짝 눈·발그레 볼·남색 고래 교복).
 * 부품을 겹쳐 그리는 SVG. 앱(index.html)과 결과지(report.html)가 같이 쓴다.
 * 가격(진주 🦪)은 워커(worker/hello-world.js AVATAR_PRICES)와 같아야 한다 — speak.test.mjs가 확인한다.
 */
(function (root) {
  var IMG = '../arcade/img/';
  var OL = '#5a4038';      // 외곽선 (부드러운 갈색)
  var INK = '#3d2a26';     // 눈동자
  var LIP = '#9b4a3e';     // 입선
  function S(n) { return ' stroke="' + OL + '" stroke-width="' + (n || 2.6) + '" stroke-linejoin="round" stroke-linecap="round"'; }
  var EX = [80, 120], EY = 100; // 눈 자리

  /* ── 부품 목록: [id, 이름, 가격(0=무료), 색] ── */
  var PARTS = {
    hair: { ko: '머리', items: [['short', '바람머리', 0], ['bob', '단발', 0], ['pig', '양갈래', 0], ['bun', '똥머리', 0], ['side', '옆으로 묶기', 0], ['long', '긴 생머리', 0], ['curly', '뽀글', 0], ['spiky', '삐죽', 0], ['bald', '머리카락 3개', 0], ['mohawk', '닭벼슬', 30], ['afro', '왕뽀글', 40]] },
    hc: { ko: '머리색', items: [['brown', '고동', 0, '#5c4740'], ['black', '검정', 0, '#3a302e'], ['choco', '밤색', 0, '#8a5a3c'], ['gold', '금발', 0, '#e3b552'], ['pink', '분홍', 20, '#f29bb9'], ['blue', '파랑', 20, '#6aa6e6'], ['green', '초록', 20, '#76c597'], ['purple', '보라', 20, '#a68ddd']] },
    eyes: { ko: '눈', items: [['sparkle', '반짝 눈', 0], ['dot', '초롱 눈', 0], ['happy', '웃는 눈', 0], ['wink', '윙크', 0], ['shock', '깜짝', 0], ['sleepy', '졸린 눈', 0], ['cry', '울보', 0], ['star', '별눈', 0], ['angry', '부글부글', 0], ['heart', '하트 눈', 30], ['spiral', '빙글빙글', 30], ['money', '진주 눈', 40]] },
    mouth: { ko: '입', items: [['smile', '미소', 0], ['grin', '활짝', 0], ['oh', '오!', 0], ['blow', '휘파람', 0], ['tongue', '메롱', 0], ['shout', '으아악', 0], ['wavy', '삐죽', 0], ['cat', '고양이 입', 0], ['drool', '침 질질', 0], ['teeth', '토끼 이빨', 25], ['kiss', '쪽', 25]] },
    acc: { ko: '머리핀', items: [['none', '없음', 0], ['scrunchie', '노랑 곱창끈', 0], ['whaleclip', '고래 핀', 0], ['ribbon', '리본', 15], ['flower', '꽃핀', 20], ['starpin', '별 핀', 20], ['heartpin', '하트 핀', 25]] },
    glasses: { ko: '안경', items: [['none', '없음', 0], ['round', '동그란 안경', 0], ['goggle', '물안경', 40], ['sun', '선글라스', 40], ['star', '별 안경', 50], ['groucho', '코주부 안경', 70]] },
    hat: { ko: '모자', items: [['none', '없음', 0], ['sprout', '새싹', 20], ['cat', '고양이 귀', 30], ['party', '고깔모자', 30], ['bunny', '토끼 귀', 40], ['chef', '요리사', 50], ['poop', '똥 모자', 50], ['pirate', '해적 모자', 60], ['crown', '왕관', 80], ['whale', '고래 후드', 100]] },
    outfit: { ko: '옷', items: [['uniform', '고래 교복', 0], ['hoodie', '노랑 후드', 0], ['tee', '고래 티', 0], ['pajama', '잠옷', 40], ['pirate', '해적 옷', 60], ['tux', '턱시도', 70], ['hero', '슈퍼히어로', 90], ['dino', '공룡 옷', 120]] },
    cheek: { ko: '볼', items: [['pink', '발그레', 0], ['none', '없음', 0], ['freckle', '주근깨', 0], ['red', '홍당무', 15]] },
    skin: { ko: '피부', items: [['s1', '하얀', 0, '#fde3d6'], ['s2', '살구', 0, '#f7cfb3'], ['s3', '구릿빛', 0, '#e6b48e'], ['s4', '갈색', 0, '#c28c66'], ['alien', '외계인', 40, '#bfe8a6'], ['smurf', '파랑', 40, '#a9d2ff']] },
    face: { ko: '얼굴 꾸미기', items: [['none', '없음', 0], ['bandaid', '반창고', 15], ['snot', '콧물 풍선', 25], ['mustache', '콧수염', 30], ['sticker', '별 스티커', 20]] },
    pet: { ko: '어깨 친구', items: [['none', '없음', 0], ['crab', '꽃게', 70], ['octo', '문어', 90], ['turtle', '거북이', 90], ['seal', '물범', 110], ['whale', '미니 웨일리', 150]] },
    bg: { ko: '배경', items: [['sky', '하늘', 0, '#8ecdf0'], ['navy', '남색', 0, '#40588a'], ['green', '민트', 0, '#97d8c3'], ['orange', '다홍', 0, '#f6957f'], ['yellow', '노랑', 0, '#f8dc79'], ['purple', '라벤더', 0, '#c2abe0'], ['pink', '분홍', 0, '#f7b5c7'], ['sea', '바닷속', 30], ['stars', '밤하늘', 30], ['rainbow', '무지개', 50]] },
  };
  var ORDER = ['hair', 'hc', 'eyes', 'mouth', 'acc', 'glasses', 'hat', 'outfit', 'cheek', 'skin', 'face', 'pet', 'bg'];
  var DEFAULT = { skin: 's1', hair: 'short', hc: 'brown', eyes: 'sparkle', mouth: 'smile', cheek: 'pink', outfit: 'uniform', hat: 'none', glasses: 'none', face: 'none', acc: 'none', pet: 'none', bg: 'sky' };

  function item(part, id) { var l = PARTS[part].items; for (var i = 0; i < l.length; i++) if (l[i][0] === id) return l[i]; return l[0]; }
  function val(part, id) { return item(part, id)[3]; }
  function price(part, id) { return item(part, id)[2] || 0; }
  function key(part, id) { return part + ':' + id; }
  function prices() { var o = {}; Object.keys(PARTS).forEach(function (p) { PARTS[p].items.forEach(function (x) { if (x[2]) o[key(p, x[0])] = x[2]; }); }); return o; }
  function fix(look) { var o = {}; look = look || {}; Object.keys(DEFAULT).forEach(function (p) { o[p] = item(p, look[p] || DEFAULT[p])[0]; }); return o; }
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; var f = function (c) { return Math.max(0, Math.min(255, Math.round(c * k))); }; return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
  function star(x, y, r, fill, sw) { var p = []; for (var i = 0; i < 10; i++) { var a = Math.PI / 5 * i - Math.PI / 2, q = i % 2 ? r * 0.45 : r; p.push((x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1)); } return '<path d="M' + p.join(' L') + ' Z" fill="' + fill + '"' + (sw ? S(sw) : '') + '/>'; }

  /* ── 배경: 동그란 배지 (가운데 100,112 · 반지름 86) ── */
  var CX = 100, CY = 112, CR = 86;
  function bgSvg(id, u) {
    var c = '<circle cx="' + CX + '" cy="' + CY + '" r="' + CR + '"';
    if (id === 'sea') return '<defs><linearGradient id="sea' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe0ff"/><stop offset="1" stop-color="#3b86d6"/></linearGradient></defs>' + c + ' fill="url(#sea' + u + ')"/>' +
      '<g clip-path="url(#ci' + u + ')">' + [[40, 70, 6], [160, 80, 4], [150, 50, 7], [42, 150, 5], [168, 140, 4]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="1.4"/>'; }).join('') + '<path d="M20 200 C26 170 34 172 36 200 M164 200 C168 168 180 170 182 200" fill="#5fd39a"/></g>';
    if (id === 'stars') return c + ' fill="#2c2a6b"/><g clip-path="url(#ci' + u + ')">' + [[44, 60], [160, 58], [170, 120], [30, 124], [60, 170], [146, 172], [100, 36]].map(function (s, i) { return star(s[0], s[1], 4 + (i % 3) * 2, '#ffe680'); }).join('') + '<circle cx="164" cy="90" r="10" fill="#fff6c4"/><circle cx="169" cy="86" r="9" fill="#2c2a6b"/></g>';
    if (id === 'rainbow') return c + ' fill="#d4f0ff"/><g clip-path="url(#ci' + u + ')">' + ['#ff8a8a', '#ffbe6b', '#ffe57a', '#8fdc95', '#7fbcf5', '#b79cf2'].map(function (col, i) { return '<circle cx="100" cy="214" r="' + (150 - i * 13) + '" fill="none" stroke="' + col + '" stroke-width="13"/>'; }).join('') + '</g>';
    return c + ' fill="' + val('bg', id) + '"/>';
  }
  function bgRing() { return '<circle cx="' + CX + '" cy="' + CY + '" r="' + (CR - 5) + '" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="3"/>'; }

  /* ── 옷 (몸은 배지 안에서만 보인다) ── */
  var BODY = 'M26 220 C30 174 62 152 100 150 C138 152 170 174 174 220 Z';
  function neck(skin) { return '<path d="M89 134 L89 156 L111 156 L111 134 Z" fill="' + shade(skin, 0.93) + '"' + S(2.2) + '/>'; }
  function outfitBack(id) {
    if (id === 'hero') return '<path d="M44 166 C22 184 20 204 20 214 L180 214 C180 204 178 184 156 166 Z" fill="#e8484d"' + S() + '/>';
    return '';
  }
  function outfit(id, skin, u) {
    var n = neck(skin), bd = ' clip-path="url(#bd' + u + ')"';
    if (id === 'uniform') return n + '<path d="' + BODY + '" fill="#34497a"' + S() + '/>' +
      '<path d="M84 152 L100 178 L116 152 Z" fill="#fff"' + S(2.2) + '/>' +
      '<path d="M95 157 L105 157 L103 164 L97 164 Z" fill="#cda341"' + S(2) + '/><path d="M97 164 L103 164 L107 196 L100 206 L93 196 Z" fill="#cda341"' + S(2) + '/>' +
      '<path d="M84 152 L72 168 L92 192 L98 176 Z M116 152 L128 168 L108 192 L102 176 Z" fill="#40588f"' + S(2.2) + '/>' +
      '<path d="M126 184 C126 179 132 177 137 179 C140 180 141 182 141 184 C141 188 136 189 131 189 C128 189 126 187 126 184 Z M141 183 L145 179 L145 186 Z" fill="#d9ad4a"/>';
    if (id === 'hoodie') return n + '<path d="' + BODY + '" fill="#ffd45e"' + S() + '/><path d="M72 156 C80 174 120 174 128 156" fill="none"' + S() + '/><path d="M90 170 L88 190 M110 170 L112 190"' + S(2.2) + '/><circle cx="88" cy="192" r="3" fill="#fff"' + S(1.8) + '/><circle cx="112" cy="192" r="3" fill="#fff"' + S(1.8) + '/>';
    if (id === 'tee') return n + '<path d="' + BODY + '" fill="#79b8f0"' + S() + '/><path d="M86 154 Q100 166 114 154" fill="none"' + S() + '/>' +
      '<ellipse cx="100" cy="184" rx="15" ry="9" fill="#fff"' + S(1.8) + '/><path d="M113 182 l9 -6 l-2 8 l4 6 l-9 -3" fill="#fff"' + S(1.8) + '/><circle cx="94" cy="182" r="1.8" fill="' + OL + '"/>';
    if (id === 'pajama') return n + '<path d="' + BODY + '" fill="#cdbcff"' + S() + '/>' + [168, 180, 192].map(function (y) { return '<path d="M20 ' + y + ' L180 ' + y + '" stroke="#fff" stroke-width="5" opacity=".85"' + bd + '/>'; }).join('') + '<path d="M86 154 L100 170 L114 154" fill="#ffe9f2"' + S(2.2) + '/><circle cx="100" cy="182" r="3" fill="#fff"' + S(1.5) + '/>';
    if (id === 'pirate') return n + '<path d="' + BODY + '" fill="#fff"' + S() + '/>' + [166, 178, 190].map(function (y) { return '<path d="M20 ' + y + ' L180 ' + y + '" stroke="#e8484d" stroke-width="6"' + bd + '/>'; }).join('') + '<path d="M36 214 C40 176 60 162 80 158 L86 214 Z M164 214 C160 176 140 162 120 158 L114 214 Z" fill="#4a3426"' + S() + '/>';
    if (id === 'tux') return n + '<path d="' + BODY + '" fill="#2a2a33"' + S() + '/><path d="M84 152 L100 206 L116 152 Z" fill="#fff"' + S(2.2) + '/><path d="M86 158 L100 164 L86 170 Z M114 158 L100 164 L114 170 Z" fill="#e8484d"' + S(1.8) + '/><circle cx="100" cy="164" r="3" fill="#e8484d"' + S(1.5) + '/>';
    if (id === 'hero') return n + '<path d="' + BODY + '" fill="#3f78f0"' + S() + '/>' + star(100, 182, 13, '#ffd45e', 1.8) + '<path d="M62 158 Q100 172 138 158" fill="none" stroke="#e8484d" stroke-width="6"/>';
    if (id === 'dino') return n + '<path d="' + BODY + '" fill="#6fd17a"' + S() + '/><path d="M76 162 C80 198 120 198 124 162" fill="#dcf7bc"' + S(2.2) + '/>' + [[48, 182], [152, 180], [62, 198]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#4cb85b"/>'; }).join('');
    return n + '<path d="' + BODY + '" fill="#34497a"' + S() + '/>';
  }

  /* ── 얼굴: 동글넓적한 얼굴 ── */
  var HEAD = 'M47 98 C47 64 70 48 100 48 C130 48 153 64 153 98 C153 128 131 144 100 144 C69 144 47 128 47 98 Z';
  function ears(skin) {
    return '<circle cx="48" cy="104" r="10" fill="' + skin + '"' + S() + '/><circle cx="152" cy="104" r="10" fill="' + skin + '"' + S() + '/>' +
      '<path d="M45 100 q4 4 0 9 M155 100 q-4 4 0 9" fill="none" stroke="' + shade(skin, 0.78) + '" stroke-width="2" stroke-linecap="round"/>';
  }

  /* ── 머리카락: 뒤(얼굴 뒤) / 앞(앞머리) ── */
  function hairBack(id, c) {
    if (id === 'bob') return '<path d="M38 146 C26 86 50 30 100 30 C150 30 174 86 162 146 C152 152 140 150 136 140 L64 140 C60 150 48 152 38 146 Z" fill="' + c + '"' + S() + '/>';
    if (id === 'long') return '<path d="M36 182 C24 92 48 28 100 28 C152 28 176 92 164 182 C152 188 142 182 138 172 L62 172 C58 182 48 188 36 182 Z" fill="' + c + '"' + S() + '/>';
    if (id === 'bun') return '<circle cx="100" cy="30" r="19" fill="' + c + '"' + S() + '/><path d="M90 24 q10 -7 20 0" fill="none" stroke="' + shade(c, 1.45) + '" stroke-width="2.4" stroke-linecap="round"/>';
    if (id === 'curly') return '<g fill="' + c + '"' + S() + '>' + [[58, 70, 18], [142, 70, 18], [50, 96, 14], [150, 96, 14], [72, 46, 20], [128, 46, 20], [100, 38, 22]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>'; }).join('') + '</g>';
    if (id === 'afro') return '<g fill="' + c + '"' + S() + '>' + [[100, 38, 34], [62, 56, 26], [138, 56, 26], [46, 92, 22], [154, 92, 22], [48, 122, 16], [152, 122, 16], [76, 30, 22], [124, 30, 22]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>'; }).join('') + '</g>';
    return '';
  }
  var BANGS = 'M47 98 C43 60 68 36 100 36 C132 36 157 60 153 98 C149 86 145 80 139 77 L136 68 C130 75 122 78 116 76 L112 61 C107 71 98 77 88 77 L86 65 C80 73 70 77 62 78 C56 84 50 90 47 98 Z';
  function hairFront(id, c) {
    var hi = '<path d="M72 50 q12 -8 26 -7" fill="none" stroke="' + shade(c, 1.5) + '" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>';
    var f = ' fill="' + c + '"' + S();
    if (id === 'short') return '<path d="M45 100 C39 60 60 32 100 30 C140 32 161 60 155 100 C151 88 147 80 141 76 C137 83 130 85 126 80 C122 72 116 68 110 70 C105 79 97 80 91 74 C85 69 79 72 75 78 C71 84 63 84 61 78 C55 84 49 92 45 100 Z"' + f + '/>' + hi;
    if (id === 'bun') return '<path d="M47 98 C43 60 68 38 100 38 C132 38 157 60 153 98 C147 78 133 66 113 64 C119 74 113 88 104 92 C102 78 96 70 86 68 C72 72 57 82 47 98 Z"' + f + '/>' + hi;
    if (id === 'pig') return '<path d="M52 110 C38 108 20 120 14 140 C28 144 46 136 56 124 Z M148 110 C162 108 180 120 186 140 C172 144 154 136 144 124 Z"' + f + '/>' +
      '<path d="M50 108 l6 10 M150 108 l-6 10" stroke="#f2c14e" stroke-width="6" stroke-linecap="round"/><path d="' + BANGS + '"' + f + '/>' + hi;
    if (id === 'side') return '<path d="M146 90 C168 96 176 124 166 152 C162 164 150 170 142 166 C152 150 154 126 144 108 Z"' + f + '/><circle cx="148" cy="94" r="5" fill="#f28fae"' + S(1.8) + '/><path d="' + BANGS + '"' + f + '/>' + hi;
    if (id === 'bob' || id === 'long') return '<path d="' + BANGS + '"' + f + '/>' + hi;
    if (id === 'curly') return '<g' + f + '>' + [[60, 76, 13], [74, 60, 14], [92, 54, 14], [110, 54, 14], [128, 60, 14], [142, 76, 13], [100, 66, 11], [82, 70, 10], [120, 70, 10]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>'; }).join('') + '</g>';
    if (id === 'spiky') return '<path d="M47 98 L44 60 L60 68 L62 36 L80 56 L90 28 L102 52 L118 28 L124 56 L142 38 L140 68 L156 62 L153 98 C145 80 131 74 117 74 L83 74 C69 76 55 84 47 98 Z"' + f + '/>';
    if (id === 'bald') return '<path d="M92 50 C88 34 96 28 90 18 M100 50 C102 32 108 30 104 14 M108 50 C114 38 122 38 120 26" fill="none"' + S() + '/><ellipse cx="78" cy="62" rx="10" ry="5" fill="#fff" opacity=".55" transform="rotate(-25 78 62)"/>';
    if (id === 'mohawk') return '<path d="M84 62 C80 42 84 22 92 10 L96 28 L102 6 L108 28 L114 10 C122 24 122 46 116 62 Z"' + f + '/>';
    if (id === 'afro') return '<g' + f + '>' + [[64, 74, 10], [80, 64, 11], [100, 60, 12], [120, 64, 11], [136, 74, 10]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '"/>'; }).join('') + '</g>';
    return '';
  }

  /* ── 머리핀 ── */
  function acc(id, hair) {
    if (id === 'scrunchie') {
      if (hair === 'bun') return '<ellipse cx="100" cy="46" rx="15" ry="6" fill="#f6cd4c"' + S(2.2) + '/><path d="M90 45 q3 3 6 0 q3 3 6 0 q3 3 6 0" fill="none" stroke="#d9a92a" stroke-width="1.6"/>';
      return '<ellipse cx="134" cy="56" rx="9" ry="7" fill="#f6cd4c"' + S(2.2) + ' transform="rotate(30 134 56)"/>';
    }
    if (id === 'whaleclip') return '<g transform="rotate(-20 136 58)"><path d="M122 60 C122 52 132 49 140 52 C144 54 146 57 146 60 C146 65 138 66 130 66 C125 66 122 64 122 60 Z" fill="#5cc0e8"' + S(2) + '/><path d="M146 59 L153 52 L152 63 Z" fill="#5cc0e8"' + S(2) + '/><circle cx="129" cy="58" r="1.6" fill="' + OL + '"/></g>';
    if (id === 'ribbon') return '<path d="M66 56 L52 46 L52 66 Z M66 56 L80 46 L80 66 Z" fill="#ff8fb3"' + S(2.2) + '/><circle cx="66" cy="56" r="5" fill="#ff6f9c"' + S(2) + '/>';
    if (id === 'flower') return '<g>' + [0, 72, 144, 216, 288].map(function (a) { var r = a * Math.PI / 180; return '<circle cx="' + (136 + Math.cos(r) * 7).toFixed(1) + '" cy="' + (56 + Math.sin(r) * 7).toFixed(1) + '" r="6" fill="#ffb3cf"' + S(1.8) + '/>'; }).join('') + '<circle cx="136" cy="56" r="4.5" fill="#ffd45e"' + S(1.8) + '/></g>';
    if (id === 'starpin') return star(136, 56, 11, '#ffd45e', 2);
    if (id === 'heartpin') return '<path d="M136 66 C124 58 126 46 136 52 C146 46 148 58 136 66 Z" fill="#ff5f86"' + S(2) + '/>';
    return '';
  }

  /* ── 눈 ── */
  function brow(x) { return '<path d="M' + (x - 7) + ' ' + (EY - 13) + ' Q' + x + ' ' + (EY - 17) + ' ' + (x + 7) + ' ' + (EY - 13) + '" fill="none" stroke="#9a7466" stroke-width="2" stroke-linecap="round"/>'; }
  function sparkle(x, side, lash) {
    var y = EY, o = side ? 1 : -1;
    return '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + INK + '"/>' +
      '<path d="M' + x + ' ' + (y - 5) + ' Q' + (x + 1) + ' ' + (y - 1) + ' ' + (x + 5) + ' ' + y + ' Q' + (x + 1) + ' ' + (y + 1) + ' ' + x + ' ' + (y + 5) + ' Q' + (x - 1) + ' ' + (y + 1) + ' ' + (x - 5) + ' ' + y + ' Q' + (x - 1) + ' ' + (y - 1) + ' ' + x + ' ' + (y - 5) + ' Z" fill="#fff"/>' +
      '<circle cx="' + (x + 4) + '" cy="' + (y + 4) + '" r="1.3" fill="#fff"/>' +
      (lash ? '<path d="M' + (x + o * 6) + ' ' + (y - 6) + ' L' + (x + o * 10) + ' ' + (y - 9) + ' M' + (x + o * 8) + ' ' + (y - 2) + ' L' + (x + o * 12) + ' ' + (y - 3) + '"' + S(2) + '/>' : '');
  }
  function arc(x, up) { return '<path d="M' + (x - 8) + ' ' + (EY + (up ? 2 : -2)) + ' Q' + x + ' ' + (EY + (up ? -8 : 6)) + ' ' + (x + 8) + ' ' + (EY + (up ? 2 : -2)) + '" fill="none"' + S(3) + '/>'; }
  function eye(id, x, side) {
    var y = EY;
    if (id === 'sparkle') return brow(x) + sparkle(x, side, true);
    if (id === 'dot') return brow(x) + sparkle(x, side, false);
    if (id === 'happy') return brow(x) + arc(x, true);
    if (id === 'wink') return brow(x) + (side ? '<path d="M' + (x - 7) + ' ' + (y - 6) + ' L' + (x + 6) + ' ' + y + ' L' + (x - 7) + ' ' + (y + 6) + '" fill="none"' + S(3) + '/>' : sparkle(x, side, true));
    if (id === 'shock') return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#fff"' + S() + '/><circle cx="' + x + '" cy="' + y + '" r="3.2" fill="' + INK + '"/>';
    if (id === 'sleepy') return '<path d="M' + (x - 8) + ' ' + y + ' L' + (x + 8) + ' ' + y + '"' + S(3) + '/><path d="M' + (x - 6) + ' ' + y + ' Q' + x + ' ' + (y + 6) + ' ' + (x + 6) + ' ' + y + '" fill="none"' + S(2) + '/>' + (side ? '<text x="' + (x + 18) + '" y="' + (y - 18) + '" font-size="14" font-weight="900" fill="#4aa3ff" font-family="sans-serif">z</text><text x="' + (x + 26) + '" y="' + (y - 28) + '" font-size="10" font-weight="900" fill="#4aa3ff" font-family="sans-serif">z</text>' : '');
    if (id === 'cry') return arc(x, false) + '<path d="M' + (x + (side ? 2 : -2)) + ' ' + (y + 4) + ' C' + (x + (side ? 8 : -8)) + ' ' + (y + 18) + ' ' + (x + (side ? 4 : -4)) + ' ' + (y + 32) + ' ' + (x + (side ? 6 : -6)) + ' ' + (y + 38) + '" fill="none" stroke="#6cc4ff" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
    if (id === 'star') return star(x, y, 10, '#ffd45e', 2);
    if (id === 'angry') return sparkle(x, side, false) + '<path d="M' + (x - 9) + ' ' + (y - (side ? 8 : 16)) + ' L' + (x + 9) + ' ' + (y - (side ? 16 : 8)) + '"' + S(3.5) + '/>';
    if (id === 'heart') return '<path d="M' + x + ' ' + (y + 8) + ' C' + (x - 14) + ' ' + (y - 2) + ' ' + (x - 8) + ' ' + (y - 13) + ' ' + x + ' ' + (y - 5) + ' C' + (x + 8) + ' ' + (y - 13) + ' ' + (x + 14) + ' ' + (y - 2) + ' ' + x + ' ' + (y + 8) + ' Z" fill="#ff5f86"' + S(2) + '/>';
    if (id === 'spiral') return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#fff"' + S() + '/><path d="M' + x + ' ' + y + ' a2 2 0 1 1 2 2 a4 4 0 1 1 -4 -4 a6 6 0 1 1 6 6" fill="none" stroke="' + INK + '" stroke-width="2"/>';
    if (id === 'money') return '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#fff"' + S() + '/><circle cx="' + x + '" cy="' + y + '" r="5" fill="#ffe2f0" stroke="#ff8fc0" stroke-width="2"/><circle cx="' + (x - 2) + '" cy="' + (y - 2) + '" r="1.6" fill="#fff"/>';
    return eye('sparkle', x, side);
  }
  function eyes(id) { return eye(id, EX[0], 0) + eye(id, EX[1], 1); }

  /* ── 입 (가운데 100, 124) ── */
  function mouth(id) {
    var L = ' fill="none" stroke="' + LIP + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
    if (id === 'smile') return '<path d="M90 122 Q100 131 110 122"' + L + '/>';
    if (id === 'grin') return '<path d="M86 120 Q100 122 114 120 Q112 138 100 138 Q88 138 86 120 Z" fill="#e06a5e"' + S(2.2) + '/><path d="M92 132 Q100 126 108 132 Q104 137 100 137 Q96 137 92 132 Z" fill="#ff9c93"/>';
    if (id === 'oh') return '<ellipse cx="100" cy="126" rx="4.5" ry="6" fill="#e06a5e"' + S(2) + '/><ellipse cx="100" cy="128.5" rx="2.4" ry="2.2" fill="#ff9c93"/>';
    if (id === 'blow') return '<circle cx="100" cy="126" r="4.5" fill="#e06a5e"' + S(2) + '/><path d="M111 119 l6 -2 M112 125 l7 0 M111 131 l6 2"' + S(1.8) + '/>';
    if (id === 'tongue') return '<path d="M88 121 Q100 129 112 121"' + L + '/><path d="M94 125 Q94 140 101 140 Q108 140 108 125 Z" fill="#ff8a95"' + S(2) + '/><path d="M101 129 L101 134" stroke="#d9506a" stroke-width="1.8" stroke-linecap="round"/>';
    if (id === 'shout') return '<ellipse cx="100" cy="129" rx="10" ry="13" fill="#9c3a3a"' + S(2.2) + '/><ellipse cx="100" cy="135" rx="6.5" ry="4.5" fill="#ff8a95"/><path d="M93 119 L107 119" stroke="#fff" stroke-width="3"/>';
    if (id === 'wavy') return '<path d="M86 126 L92 121 L98 127 L104 121 L110 127 L114 122"' + L + '/>';
    if (id === 'cat') return '<path d="M88 121 Q94 129 100 121 Q106 129 112 121"' + L + '/>';
    if (id === 'drool') return '<ellipse cx="100" cy="125" rx="6" ry="5" fill="#9c3a3a"' + S(2) + '/><path d="M104 129 C106 136 104 142 107 148 C110 152 114 148 110 140 Z" fill="#b8e6ff" stroke="#6cc4ff" stroke-width="1.5"/>';
    if (id === 'teeth') return '<path d="M88 121 Q100 129 112 121"' + L + '/><rect x="93" y="124" width="7" height="9" rx="1.5" fill="#fff"' + S(1.8) + '/><rect x="100" y="124" width="7" height="9" rx="1.5" fill="#fff"' + S(1.8) + '/>';
    if (id === 'kiss') return '<path d="M98 118 C108 116 108 124 100 125 C108 126 108 134 98 132" fill="none" stroke="#e8484d" stroke-width="3" stroke-linecap="round"/><path d="M124 112 c-3 -4 -9 -1 -6 4 l6 6 l6 -6 c3 -5 -3 -8 -6 -4 z" fill="#ff5f86"/>';
    return mouth('smile');
  }
  function nose(skin) { return '<circle cx="100" cy="112" r="3.3" fill="' + shade(skin, 0.95) + '" stroke="#8a6255" stroke-width="1.8"/>'; }
  function cheek(id) {
    if (id === 'pink') return '<ellipse cx="68" cy="118" rx="11" ry="8" fill="#f7a09c" opacity=".75"/><ellipse cx="132" cy="118" rx="11" ry="8" fill="#f7a09c" opacity=".75"/>';
    if (id === 'red') return '<circle cx="68" cy="118" r="12" fill="#ff5a5a" opacity=".6"/><circle cx="132" cy="118" r="12" fill="#ff5a5a" opacity=".6"/><path d="M62 114 l4 4 M68 112 l4 4 M128 114 l4 4 M134 112 l4 4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
    if (id === 'freckle') return [[64, 114], [70, 119], [62, 121], [136, 114], [130, 119], [138, 121]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.8" fill="#b9785a"/>'; }).join('');
    return '';
  }

  /* ── 얼굴 꾸미기 · 안경 · 모자 · 친구 ── */
  function faceItem(id) {
    if (id === 'bandaid') return '<g transform="rotate(-25 128 78)"><rect x="114" y="72" width="28" height="11" rx="5" fill="#ffcf9e"' + S(1.8) + '/><rect x="123" y="72" width="10" height="11" fill="#ffe1c2"/></g>';
    if (id === 'snot') return '<circle cx="106" cy="120" r="10" fill="rgba(170,225,255,.6)" stroke="#6cc4ff" stroke-width="2"/><circle cx="102" cy="116" r="2.6" fill="#fff"/>';
    if (id === 'mustache') return '<path d="M100 117 C92 109 78 111 74 121 C82 117 90 121 100 119 C110 121 118 117 126 121 C122 111 108 109 100 117 Z" fill="#4a3426"' + S(1.8) + '/>';
    if (id === 'sticker') return star(134, 84, 9, '#ffd45e', 1.8);
    return '';
  }
  function glasses(id) {
    var a = EX[0], b = EX[1], y = EY;
    if (id === 'round') return '<circle cx="' + a + '" cy="' + y + '" r="14" fill="rgba(255,255,255,.18)"' + S(2.4) + '/><circle cx="' + b + '" cy="' + y + '" r="14" fill="rgba(255,255,255,.18)"' + S(2.4) + '/><path d="M94 100 Q100 96 106 100 M66 98 L52 94 M134 98 L148 94" fill="none"' + S(2.4) + '/>';
    if (id === 'sun') return '<path d="M62 90 L96 90 L94 106 Q80 114 66 106 Z M104 90 L138 90 L134 106 Q120 114 106 106 Z" fill="#2a2a33"' + S() + '/><path d="M96 94 L104 94 M62 92 L50 90 M138 92 L150 90"' + S() + '/><path d="M68 94 L76 94 M110 94 L118 94" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>';
    if (id === 'star') return star(a, y, 19, 'rgba(255,212,94,.55)', 2.4) + star(b, y, 19, 'rgba(255,212,94,.55)', 2.4) + '<path d="M96 100 L104 100"' + S() + '/>';
    if (id === 'goggle') return '<path d="M46 94 L154 94" stroke="#ff9a4d" stroke-width="7"/><ellipse cx="' + a + '" cy="' + y + '" rx="16" ry="13" fill="rgba(120,210,255,.45)" stroke="#ff9a4d" stroke-width="5"/><ellipse cx="' + b + '" cy="' + y + '" rx="16" ry="13" fill="rgba(120,210,255,.45)" stroke="#ff9a4d" stroke-width="5"/>';
    if (id === 'groucho') return '<path d="M68 84 Q80 76 92 84 M108 84 Q120 76 132 84" fill="none" stroke="#3a2a20" stroke-width="6" stroke-linecap="round"/><circle cx="' + a + '" cy="' + y + '" r="12" fill="rgba(255,255,255,.2)"' + S(3) + '/><circle cx="' + b + '" cy="' + y + '" r="12" fill="rgba(255,255,255,.2)"' + S(3) + '/><path d="M92 100 L108 100"' + S(3) + '/>' +
      '<path d="M100 100 C92 106 88 118 96 120 C100 122 106 122 108 118 C112 110 106 104 100 100 Z" fill="#ffb59c"' + S(2.2) + '/><path d="M100 122 C90 114 74 118 72 128 C82 124 92 128 100 124 C108 128 118 124 128 128 C126 118 110 114 100 122 Z" fill="#3a2a20"/>';
    return '';
  }
  function hat(id) {
    if (id === 'sprout') return '<path d="M100 40 C100 32 100 26 100 20" fill="none" stroke="#4cb85b" stroke-width="4" stroke-linecap="round"/><path d="M100 24 C88 10 74 16 76 24 C82 30 94 28 100 24 Z M100 22 C110 6 126 10 124 20 C118 26 106 26 100 22 Z" fill="#6fd17a"' + S(2.2) + '/>';
    if (id === 'cat') return '<path d="M52 70 L56 22 L88 44 Z M148 70 L144 22 L112 44 Z" fill="#7fb6f0"' + S() + '/><path d="M60 56 L62 34 L78 46 Z M140 56 L138 34 L122 46 Z" fill="#d4e8ff"/>';
    if (id === 'party') return '<path d="M74 46 L102 4 L128 42 Z" fill="#ff7ab5"' + S() + '/><path d="M84 30 L114 28 M78 40 L122 38" stroke="#ffe57a" stroke-width="5"/><circle cx="102" cy="5" r="6" fill="#ffe57a"' + S(2.2) + '/>';
    if (id === 'bunny') return '<path d="M74 46 C60 10 68 -4 78 2 C88 8 90 28 86 44 Z M126 46 C140 10 132 -4 122 2 C112 8 110 28 114 44 Z" fill="#fff"' + S() + '/><path d="M78 36 C72 16 74 8 78 8 C82 10 84 22 82 36 Z M122 36 C128 16 126 8 122 8 C118 10 116 22 118 36 Z" fill="#ffc8dc"/>';
    if (id === 'chef') return '<path d="M64 56 L136 56 L134 40 C152 36 150 8 128 14 C124 0 98 -2 94 12 C78 2 54 12 66 36 Z" fill="#fff"' + S() + '/><path d="M64 56 L136 56 L136 46 L64 46 Z" fill="#eef1f6"' + S(2.2) + '/>';
    if (id === 'poop') return '<path d="M60 56 C50 56 50 40 64 40 C60 28 72 22 82 26 C82 12 98 4 102 18 C108 6 126 14 118 28 C132 28 138 42 130 48 C144 50 144 62 130 62 L64 62 C54 62 52 58 60 56 Z" fill="#9a6a40"' + S() + '/><path d="M72 48 q20 6 46 -2 M78 36 q16 4 32 -2" fill="none" stroke="#7a5030" stroke-width="3" stroke-linecap="round"/><circle cx="88" cy="44" r="4" fill="#fff"/><circle cx="112" cy="42" r="4" fill="#fff"/><circle cx="89" cy="45" r="2" fill="' + INK + '"/><circle cx="113" cy="43" r="2" fill="' + INK + '"/>';
    if (id === 'pirate') return '<path d="M38 60 C48 38 68 26 100 26 C132 26 152 38 162 60 C142 54 122 52 100 52 C78 52 58 54 38 60 Z" fill="#2a2a33"' + S() + '/><path d="M58 50 C68 16 132 16 142 50" fill="#2a2a33"' + S() + '/><circle cx="100" cy="36" r="8" fill="#fff"/><path d="M95 44 l10 -6 M95 38 l10 6" stroke="#fff" stroke-width="2.4"/>';
    if (id === 'crown') return '<path d="M60 52 L58 14 L80 32 L100 6 L120 32 L142 14 L140 52 Z" fill="#ffd45e"' + S() + '/><circle cx="100" cy="36" r="6" fill="#ff5f86"' + S(1.8) + '/><circle cx="76" cy="42" r="4" fill="#6aa6e6"' + S(1.5) + '/><circle cx="124" cy="42" r="4" fill="#6fd17a"' + S(1.5) + '/>';
    return '';
  }
  // 고래 후드: 얼굴을 감싸는 남색 후드 + 머리 위 꼬리 + 후드 눈·볼
  function hoodBack() {
    return '<path d="M100 30 C96 18 90 12 80 10 C88 4 96 6 100 14 C104 6 112 4 120 10 C110 12 104 18 100 30 Z" fill="#34497a"' + S() + '/>' +
      '<path d="M32 112 C28 58 60 28 100 28 C140 28 172 58 168 112 C168 140 152 156 132 160 L68 160 C48 156 32 140 32 112 Z" fill="#34497a"' + S() + '/>' +
      '<path d="M60 48 C72 38 88 34 100 34" fill="none" stroke="#5a74b0" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="58" cy="62" r="3.6" fill="#1e2a48"/><circle cx="142" cy="62" r="3.6" fill="#1e2a48"/><ellipse cx="48" cy="72" rx="8" ry="5" fill="#f7a09c" opacity=".8"/><ellipse cx="152" cy="72" rx="8" ry="5" fill="#f7a09c" opacity=".8"/>';
  }
  function pet(id) {
    if (!id || id === 'none') return '';
    var f = { crab: 'crab_happy', octo: 'octo_happy', turtle: 'turtle_happy', seal: 'seal_happy', whale: 'whale_happy' }[id];
    return f ? '<image href="' + IMG + f + '.webp" x="132" y="122" width="62" height="62"/>' : '';
  }

  /* ── 표정 (학습 화면에서 상황에 따라) ── */
  function moody(look, mood) {
    var l = Object.assign({}, look);
    if (mood === 'cheer') { l.eyes = 'happy'; l.mouth = 'grin'; }
    else if (mood === 'listen') { if (['smile', 'cat', 'wavy'].indexOf(l.mouth) >= 0) l.mouth = 'oh'; }
    else if (mood === 'oops') { if (l.mouth === 'smile' || l.mouth === 'grin') l.mouth = 'wavy'; }
    return l;
  }
  function moodExtra(mood) {
    if (mood === 'cheer') return star(34, 50, 9, '#ffd45e', 1.8) + star(168, 40, 7, '#ffd45e', 1.8) + star(176, 72, 5, '#fff3b0');
    if (mood === 'oops') return '<path d="M152 64 C157 72 159 77 155 81 C151 84 146 80 148 75 Z" fill="#a8dcff"' + S(1.6) + '/>';
    if (mood === 'think') return '<circle cx="160" cy="54" r="4" fill="#fff"' + S(1.6) + '/><circle cx="172" cy="38" r="8" fill="#fff"' + S(1.6) + '/><text x="168.5" y="42" font-size="11" font-weight="900" fill="' + OL + '" font-family="sans-serif">?</text>';
    return '';
  }

  /* ── 그리기 ── */
  var uid = 0;
  function svg(look, opt) {
    look = fix(look); opt = opt || {}; var u = ++uid;
    if (opt.mood) look = moody(look, opt.mood);
    var skin = val('skin', look.skin), hc = val('hc', look.hc), hood = look.hat === 'whale';
    var defs = '<defs><clipPath id="ci' + u + '"><circle cx="' + CX + '" cy="' + CY + '" r="' + CR + '"/></clipPath><clipPath id="bd' + u + '"><path d="' + BODY + '"/></clipPath><clipPath id="hd' + u + '"><path d="' + HEAD + '"/></clipPath></defs>';
    var body = '<g clip-path="url(#ci' + u + ')">' + outfitBack(look.outfit) + outfit(look.outfit, skin, u) + '</g>';
    var front = hairFront(look.hair, hc);
    if (hood) front = '<g clip-path="url(#hd' + u + ')">' + front + '</g>';
    var g = defs + bgSvg(look.bg, u) + bgRing() + (hood ? '' : hairBack(look.hair, hc)) + body + (hood ? hoodBack() : ears(skin)) +
      '<path d="' + HEAD + '" fill="' + skin + '"' + S() + '/>' +
      cheek(look.cheek) + eyes(look.eyes) + (look.glasses === 'groucho' ? '' : nose(skin)) + mouth(look.mouth) + faceItem(look.face) +
      front + (hood ? '' : acc(look.acc, look.hair)) + glasses(look.glasses) + hat(look.hat) + pet(look.pet) + moodExtra(opt.mood);
    return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (opt.label || '내 캐릭터') + '"' + (opt.size ? ' width="' + opt.size + '" height="' + opt.size + '"' : '') + '>' + g + '</svg>';
  }
  function random(owned) {
    owned = owned || []; var o = {};
    Object.keys(DEFAULT).forEach(function (p) {
      var ok = PARTS[p].items.filter(function (x) { return !x[2] || owned.indexOf(key(p, x[0])) >= 0; });
      o[p] = ok[Math.floor(Math.random() * ok.length)][0];
    });
    if (Math.random() < 0.5) o.hat = 'none'; if (Math.random() < 0.6) o.glasses = 'none'; if (Math.random() < 0.7) o.face = 'none'; if (Math.random() < 0.7) o.pet = 'none';
    if (Math.random() < 0.6) o.skin = 's1';
    return o;
  }

  // 영어 별명 뽑기 (재미있게)
  var NICK_A = ['Super', 'Captain', 'Little', 'Brave', 'Happy', 'Sleepy', 'Funny', 'Sparkly', 'Mighty', 'Bouncy', 'Silly', 'Cool', 'Tiny', 'Rocket', 'Jelly'];
  var NICK_B = ['Whale', 'Shrimp', 'Octopus', 'Pickle', 'Potato', 'Dolphin', 'Banana', 'Star', 'Pancake', 'Turtle', 'Crab', 'Dumpling', 'Bubble', 'Penguin', 'Noodle'];
  function nick() { return NICK_A[Math.floor(Math.random() * NICK_A.length)] + ' ' + NICK_B[Math.floor(Math.random() * NICK_B.length)]; }

  var A = { PARTS: PARTS, ORDER: ORDER, DEFAULT: DEFAULT, svg: svg, fix: fix, price: price, key: key, prices: prices, random: random, nick: nick, item: item };
  if (typeof module !== 'undefined' && module.exports) module.exports = A; else root.WhaleAvatar = A;
})(this);

/* ═══════════════════════════════════════════════════════════════════════
   웨일리 아일랜드 · 바다 탐험 (2027.1.1)
   · 바다 지도에 장소 10곳: 진주로 하나씩 열어요 (진주를 쓸 곳)
   · 장소마다 날마다 보물 상자 3개: 단어 문제를 맞혀야 열려요
     맞히면 블록 +6 · 진주 +2 · 보물 스티커 1장 / 틀리면 그 상자는 내일까지 잠기고 블록 -3
   · 보물 스티커 6장을 다 모으면 그 장소에서만 만나는 한정 친구가 와요
   · 내가 모은 친구들이 장소마다 나와서 놀아요 (누르면 배운 단어를 말해요)
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const PL = [
  { id: 'beach', name: '햇살 해변', cost: 0, fx: 'sun', x: 12, y: 70, st: [['🐚', '조개'], ['⭐', '불가사리'], ['🏖️', '파라솔'], ['🦀', '꽃게'], ['🌴', '야자수'], ['🍉', '수박']] },
  { id: 'reef', name: '산호 숲', cost: 40, fx: 'bubble', x: 27, y: 48, st: [['🐠', '열대어'], ['🐙', '문어'], ['🐡', '복어'], ['🦑', '오징어'], ['🐬', '돌고래'], ['🦈', '상어']] },
  { id: 'cloud', name: '구름 하늘섬', cost: 60, fx: 'cloud', x: 22, y: 20, st: [['☁️', '구름'], ['🌈', '무지개'], ['🎈', '풍선'], ['🕊️', '비둘기'], ['☀️', '해님'], ['🌤️', '맑은 하늘']] },
  { id: 'candy', name: '달콤 사탕섬', cost: 80, fx: 'sparkle', x: 42, y: 26, st: [['🍭', '막대사탕'], ['🍬', '사탕'], ['🧁', '컵케이크'], ['🍩', '도넛'], ['🍫', '초콜릿'], ['🍦', '아이스크림']] },
  { id: 'forest', name: '비밀의 숲', cost: 100, fx: 'leaf', x: 45, y: 62, st: [['🍄', '버섯'], ['🦋', '나비'], ['🌻', '해바라기'], ['🐿️', '다람쥐'], ['🌰', '도토리'], ['🍀', '네잎클로버']] },
  { id: 'castle', name: '바다 왕국 성', cost: 130, fx: 'bubble', x: 60, y: 40, st: [['👑', '왕관'], ['🏰', '성'], ['🗝️', '열쇠'], ['💎', '보석'], ['🛡️', '방패'], ['📜', '두루마리']] },
  { id: 'port', name: '가라앉은 옛 도시', cost: 160, fx: 'bubble', x: 64, y: 74, st: [['⚓', '닻'], ['🏺', '항아리'], ['🗿', '석상'], ['💰', '보물 주머니'], ['🧭', '나침반'], ['🔱', '삼지창']] },
  { id: 'lava', name: '불꽃 화산섬', cost: 190, fx: 'ember', x: 79, y: 56, st: [['🌋', '화산'], ['🔥', '불꽃'], ['💎', '용암 보석'], ['🦎', '도마뱀'], ['🔶', '호박석'], ['🌟', '불꽃별']] },
  { id: 'abyss', name: '심해 보물 동굴', cost: 230, fx: 'glow', x: 82, y: 24, st: [['🔮', '수정 구슬'], ['💠', '푸른 보석'], ['🏮', '등불'], ['🐚', '진주 조개'], ['👑', '해저 왕관'], ['🦑', '대왕오징어']] },
  { id: 'space', name: '별빛 우주 정거장', cost: 270, fx: 'star', x: 92, y: 74, st: [['🚀', '로켓'], ['🪐', '토성'], ['🌙', '달'], ['⭐', '별'], ['🛸', '비행접시'], ['☄️', '혜성']] },
];
const PLM = Object.fromEntries(PL.map((p) => [p.id, p]));
// 장소마다 보물 상자 자리 (화면 %), 친구들이 노는 자리
const CHEST = [[22, 70], [52, 80], [80, 66]];
const SPOT = [[14, 46], [34, 58], [62, 50], [86, 42], [44, 36], [72, 30]];
const RW = { blocks: 6, pearls: 2, miss: 3 };

const tday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function ex() {
  S.ex = S.ex || {}; const e = S.ex;
  e.un = e.un || { beach: 1 }; e.st = e.st || {}; e.got = e.got || {};
  if (e.dd !== tday()) { e.dd = tday(); e.op = {}; e.lk = {}; }
  e.op = e.op || {}; e.lk = e.lk || {};
  if (!e.buddy || !S.friends[e.buddy]) e.buddy = 'whale';
  return e;
}
const placeFriend = (pid) => FR.find((f) => f.place === pid);
function hashP(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PL[h % PL.length].id; }
// 그 장소에 나와 노는 친구들 (내가 모은 친구 중에서, 한정 친구는 자기 장소에)
function residents(pid) {
  const own = Object.keys(S.friends).filter((id) => FRM[id] && id !== ex().buddy);
  return own.filter((id) => (FRM[id].place ? FRM[id].place === pid : hashP(id) === pid)).slice(0, 6);
}

/* ── 문제: 지금 Day와 앞 4일의 단어 ── */
function wordPool() {
  const L = LV[S.lv] || LV[0]; const out = [];
  for (let d = Math.max(0, (S.day | 0) - 4); d <= (S.day | 0) && d < L.days.length; d++) for (const w of L.days[d][1] || []) if (w[0] && w[1]) out.push(w);
  if (out.length < 4) for (const d of L.days) { for (const w of d[1] || []) out.push(w); if (out.length > 40) break; }
  return out;
}
function makeQ() {
  const pool = wordPool(); const w = pick(pool); const kind = pick(['meaning', 'listen', 'reverse']);
  const key = kind === 'reverse' ? 0 : kind === 'listen' ? 0 : 1;
  const opts = [w[key]]; for (const x of shuffle(pool)) { if (opts.length >= 4) break; if (!opts.includes(x[key])) opts.push(x[key]); }
  return { w, kind, right: w[key], opts: shuffle(opts) };
}

/* ── 화면 ── */
const css = `
#world{padding:0!important}
#wmap{position:absolute;inset:0;overflow:hidden;background:radial-gradient(ellipse at 50% 120%,#0a5fa8,transparent 60%),linear-gradient(#5fd0ff,#1a8fd8 55%,#0b5ea8)}
#wmap .waves{position:absolute;inset:-20%;background:radial-gradient(circle at 20% 30%,rgba(255,255,255,.16) 0 2px,transparent 3px) 0 0/60px 60px,radial-gradient(circle at 70% 60%,rgba(255,255,255,.12) 0 2px,transparent 3px) 0 0/90px 90px;animation:wv 18s linear infinite}
@keyframes wv{to{transform:translate(60px,30px)}}
#wmap svg.route{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#wmap .wtitle{position:absolute;left:18px;top:12px;z-index:3;color:#fff;font-size:clamp(22px,3.4vh,32px);text-shadow:0 3px 0 rgba(6,40,67,.55)}
#wmap .wtitle small{display:block;font-size:clamp(13px,1.9vh,17px);opacity:.92}
.wp{position:absolute;z-index:2;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:4px;width:clamp(96px,13vw,150px)}
.wp .ring{position:relative;width:100%;aspect-ratio:1;border-radius:50%;background-size:cover;background-position:center;border:5px solid #fff;box-shadow:0 8px 0 rgba(6,40,67,.35),0 0 0 4px rgba(255,255,255,.35),inset 0 -10px 20px rgba(0,0,0,.25)}
.wp.open .ring{animation:wpb 3s ease-in-out infinite}
.wp:nth-child(odd).open .ring{animation-delay:-1.5s}
@keyframes wpb{50%{transform:translateY(-6px)}}
.wp.lock .ring{filter:grayscale(.85) brightness(.75)}
.wp .ring .lk{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:clamp(26px,4vh,40px)}
.wp .nm{background:rgba(255,255,255,.95);color:var(--navy);border-radius:14px;padding:3px 10px;font-size:clamp(13px,1.8vh,17px);white-space:nowrap;box-shadow:0 3px 0 rgba(6,40,67,.3)}
.wp .sub{font-size:clamp(11px,1.5vh,14px);color:#fff;text-shadow:0 2px 0 rgba(6,40,67,.6);white-space:nowrap}
.wp .badge{position:absolute;right:-4px;top:-4px;min-width:26px;height:26px;border-radius:13px;background:#ff4f7a;color:#fff;font-size:14px;display:flex;align-items:center;justify-content:center;padding:0 6px;box-shadow:0 3px 0 #b0224a}
.wp.next .ring{border-color:#ffd23f;box-shadow:0 0 0 6px rgba(255,210,63,.5),0 8px 0 rgba(6,40,67,.35)}
#wme{position:absolute;z-index:4;width:clamp(56px,7vw,84px);transform:translate(-50%,-110%);transition:left .8s ease-in-out,top .8s ease-in-out;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(0,0,0,.3))}
#wme img{width:100%;animation:bob 1.6s ease-in-out infinite}
#wplace{position:absolute;inset:0;display:none;overflow:hidden;background:#000}
#wplace.on{display:block}
#wplace .bg{position:absolute;inset:-4%;background-size:cover;background-position:center;animation:kb 26s ease-in-out infinite alternate}
@keyframes kb{to{transform:scale(1.07) translate(-1.5%,1%)}}
#wplace .bar{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(rgba(6,40,67,.55),transparent)}
#wplace .bar h2{margin:0;color:#fff;font-size:clamp(20px,3vh,28px);font-weight:400;text-shadow:0 3px 0 rgba(0,0,0,.35);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#wplace .bar .b3{padding:8px 14px;font-size:17px}
.stk{display:flex;gap:6px;padding:6px 10px;border-radius:18px;background:rgba(255,255,255,.9);box-shadow:0 4px 0 rgba(6,40,67,.3)}
.stk span{width:clamp(30px,4.4vh,40px);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:clamp(18px,2.8vh,24px);background:#e3eef8;filter:grayscale(1);opacity:.45}
.stk span.on{filter:none;opacity:1;background:linear-gradient(#fff7cf,#ffd75e);box-shadow:0 0 10px rgba(255,200,60,.8)}
.exfx{position:absolute;pointer-events:none;z-index:2}
.exfx.bubble{width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.7);background:rgba(255,255,255,.15);animation:exUp linear infinite}
.exfx.sparkle,.exfx.star{width:10px;height:10px;background:#fff;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:exTw ease-in-out infinite}
.exfx.leaf{width:16px;height:10px;border-radius:0 100% 0 100%;background:#7cc95a;animation:exFall linear infinite}
.exfx.ember{width:8px;height:8px;border-radius:50%;background:#ffb13b;box-shadow:0 0 10px #ff7a00;animation:exUp linear infinite}
.exfx.glow{width:12px;height:12px;border-radius:50%;background:#8fe6ff;box-shadow:0 0 14px #5fd0ff;animation:exTw ease-in-out infinite}
.exfx.cloud{width:90px;height:34px;border-radius:30px;background:rgba(255,255,255,.75);filter:blur(2px);animation:exSide linear infinite}
.exfx.sun{width:6px;height:6px;border-radius:50%;background:#fff6c8;box-shadow:0 0 8px #fff;animation:exTw ease-in-out infinite}
@keyframes exUp{from{transform:translateY(0)}to{transform:translateY(-110vh)}}
@keyframes exFall{from{transform:translateY(0) rotate(0)}to{transform:translateY(110vh) rotate(540deg)}}
@keyframes exTw{50%{transform:scale(1.8);opacity:.3}}
@keyframes exSide{from{transform:translateX(-20vw)}to{transform:translateX(120vw)}}
.exch{position:absolute;z-index:3;width:clamp(70px,9vw,110px);transform:translate(-50%,-50%);transition:transform .2s}
.exch img{width:100%;filter:drop-shadow(0 8px 6px rgba(0,0,0,.35))}
.exch.ready img{animation:chGlow 1.4s ease-in-out infinite}
@keyframes chGlow{50%{filter:drop-shadow(0 0 16px #ffe27a) drop-shadow(0 8px 6px rgba(0,0,0,.35));transform:translateY(-6px) rotate(-3deg)}}
.exch.opened{opacity:.55}.exch.opened::after{content:'✨';position:absolute;left:50%;top:-30%;transform:translateX(-50%);font-size:26px}
.exch.locked img{filter:grayscale(1) brightness(.6)}.exch.locked::after{content:'🔒 내일 다시';position:absolute;left:50%;top:100%;transform:translateX(-50%);white-space:nowrap;font-size:14px;color:#fff;background:rgba(6,40,67,.7);border-radius:10px;padding:2px 8px}
.exfr{position:absolute;z-index:3;width:clamp(64px,8vw,104px);transform:translate(-50%,-50%);animation:frFloat 4s ease-in-out infinite}
.exfr img{width:100%;filter:drop-shadow(0 6px 4px rgba(0,0,0,.3))}
@keyframes frFloat{50%{transform:translate(-50%,-58%) rotate(3deg)}}
.exsay{position:absolute;z-index:7;transform:translate(-50%,-120%);background:#fff;color:var(--navy);border-radius:16px;padding:6px 12px;font-size:18px;white-space:nowrap;box-shadow:0 4px 0 rgba(6,40,67,.3);pointer-events:none;animation:fadein .2s}
#exMe{position:absolute;z-index:4;width:clamp(80px,10vw,130px);transform:translate(-50%,-60%);transition:left .9s ease-in-out,top .9s ease-in-out;pointer-events:none}
#exMe img{width:100%;animation:bob 1.6s ease-in-out infinite;filter:drop-shadow(0 8px 6px rgba(0,0,0,.35))}
#exMe.flip{transform:translate(-50%,-60%) scaleX(-1)}
@media (max-width:640px){.tabs button{font-size:12px;letter-spacing:-.3px}.tabs button i{font-size:22px}}
#exQ{position:absolute;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(3,20,40,.55)}
#exQ.on{display:flex}
#exQ .panel{width:min(620px,92%);padding:20px 22px;text-align:center}
#exQ .qw{font-size:clamp(34px,6vh,56px);color:var(--navy);margin:8px 0 14px;word-break:keep-all}
#exQ .ops{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#exQ .ops button{padding:14px 10px;font-size:clamp(18px,2.8vh,24px);border-radius:18px;background:#fff;color:var(--navy);box-shadow:0 5px 0 #9cc8ea,0 0 0 2px #cfe6f7 inset}
#exQ .ops button.ok{background:#7de08a;color:#fff;box-shadow:0 5px 0 #2e9c42}
#exQ .ops button.no{background:#ff8a8a;color:#fff;box-shadow:0 5px 0 #c44}
#exQ .shake{animation:shake .4s}
#exBuddy .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:55vh;overflow:auto;padding:4px}
#exBuddy .grid button{background:#fff;border-radius:16px;padding:6px;box-shadow:0 3px 0 #cfe0ee}
#exBuddy .grid button.sel{box-shadow:0 0 0 3px #ffd23f,0 3px 0 #cfe0ee}
#exBuddy .grid img{width:100%;aspect-ratio:1;object-fit:contain}
#exBuddy .grid b{display:block;font-size:12px;color:var(--navy);line-height:1.2}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

function mount() {
  if ($('#world')) return;
  const sec = document.createElement('section'); sec.className = 'screen'; sec.id = 'world';
  sec.innerHTML = `<div id="wmap"><div class="waves"></div><svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
      <div class="wtitle">🧭 바다 탐험<small>진주로 새 장소를 열고, 단어를 맞혀 보물 상자를 열어요</small></div><div id="wme"><img alt=""></div></div>
    <div id="wplace"><div class="bg"></div><div class="bar"><button class="b3 blue" id="exBack">🗺️ 지도</button><h2 id="exName"></h2><div class="stk" id="exStk"></div><button class="b3 gold" id="exBud">짝꿍</button></div>
      <div id="exLayer"></div><div id="exMe"><img alt=""></div>
      <div id="exQ"><div class="panel"><div class="qtag" id="exQt">보물 상자 문제</div><div class="qw" id="exQw"></div><div class="ops" id="exOps"></div><div style="margin-top:10px;color:#4b6b88;font-size:15px">맞히면 보물 스티커! 틀리면 이 상자는 내일까지 잠겨요</div></div></div></div>`;
  const tabsAnchor = $('#dex'); tabsAnchor.parentNode.insertBefore(sec, tabsAnchor);
  const md = document.createElement('div'); md.className = 'modal'; md.id = 'exBuddy';
  md.innerHTML = `<div class="mbox panel" style="width:min(720px,100%)"><h2>탐험 짝꿍 고르기<button id="exBudX">✕</button></h2><div class="grid" id="exBudG"></div></div>`;
  document.body.appendChild(md);
  const tabs = $('#tabs'); if (tabs && !tabs.querySelector('[data-go="world"]')) { const b = document.createElement('button'); b.dataset.go = 'world'; b.innerHTML = '<i>🧭</i>탐험'; const isl = tabs.querySelector('[data-go="island"]'); tabs.insertBefore(b, isl ? isl.nextSibling : null); b.addEventListener('click', () => go('world')); }
  $('#exBack').onclick = () => { sfx('click'); closePlace(); };
  $('#exBud').onclick = openBuddy; $('#exBudX').onclick = () => $('#exBuddy').classList.remove('on');
  $('#wplace').addEventListener('click', onSceneTap);
}

/* ── 지도 ── */
let curPlace = null, qBusy = false;
function renderMap() {
  mount(); const e = ex(); $('#wplace').classList.remove('on'); curPlace = null;
  const m = $('#wmap'); m.querySelectorAll('.wp').forEach((x) => x.remove());
  // 길
  const pts = PL.map((p) => `${p.x},${p.y}`).join(' ');
  m.querySelector('svg.route').innerHTML = `<polyline points="${pts}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".6" stroke-dasharray="1.6 1.4" vector-effect="non-scaling-stroke" style="stroke-width:4px"/>`;
  const firstLocked = PL.find((p) => !e.un[p.id]);
  PL.forEach((p) => {
    const open = !!e.un[p.id], next = firstLocked && firstLocked.id === p.id;
    const have = (e.st[p.id] || []).length, left = open ? CHEST.length - (e.op[p.id] || []).length - (e.lk[p.id] || []).length : 0;
    const d = document.createElement('button'); d.className = 'wp ' + (open ? 'open' : 'lock') + (next ? ' next' : ''); d.style.left = p.x + '%'; d.style.top = p.y + '%';
    d.innerHTML = `<div class="ring" style="background-image:url('${A('island/img/ex_' + p.id + '.jpg')}')">${open ? (left > 0 ? `<span class="badge">🎁${left}</span>` : '') : `<span class="lk">${next ? '🔓' : '🔒'}</span>`}</div>
      <span class="nm">${esc(p.name)}</span><span class="sub">${open ? (e.got[p.id] ? '🏆 한정 친구 만남' : `스티커 ${have}/6`) : next ? `진주 ${p.cost}개로 열기` : '앞 장소를 먼저 열어요'}</span>`;
    d.onclick = () => tapPlace(p, open, next, d);
    m.appendChild(d);
  });
  const here = PLM[e.last] && e.un[e.last] ? PLM[e.last] : PL[0];
  const me = $('#wme'); me.querySelector('img').src = A(FRM[e.buddy].img); me.style.left = here.x + '%'; me.style.top = here.y + '%';
}
function tapPlace(p, open, next, el) {
  const e = ex();
  if (open) { sfx('click'); const me = $('#wme'); me.style.left = p.x + '%'; me.style.top = p.y + '%'; e.last = p.id; save(); setTimeout(() => openPlace(p.id), 750); return; }
  if (!next) { sfx('bonk'); toast('앞에 있는 장소를 먼저 열어야 갈 수 있어요'); return; }
  if (S.pearls < p.cost) { sfx('bonk'); toast(`<b>${esc(p.name)}</b>에 가려면 진주 ${p.cost}개가 필요해요. 진주 ${p.cost - S.pearls}개 더 모아요!`); return; }
  if (el.dataset.sure !== '1') { el.dataset.sure = '1'; sfx('click'); el.querySelector('.sub').textContent = `한 번 더 누르면 진주 ${p.cost}개로 열어요`; setTimeout(() => { if (el.isConnected) { el.dataset.sure = ''; renderMap(); } }, 3500); return; }
  S.pearls -= p.cost; e.un[p.id] = 1; e.last = p.id; save(); hud(); sfx('win'); bigmsg(`${p.name} 열림!`);
  rain(['#fff', '#ffd75e', '#7fd8ff', '#9cf58d'], 90); renderMap(); setTimeout(() => openPlace(p.id), 900);
}

/* ── 장소 ── */
function openPlace(pid) {
  const p = PLM[pid], e = ex(); if (!p || !e.un[pid]) return;
  curPlace = pid; const W = $('#wplace'); W.classList.add('on');
  W.querySelector('.bg').style.backgroundImage = `url('${A('island/img/ex_' + pid + '.jpg')}')`;
  $('#exName').textContent = p.name;
  renderStk(); const L = $('#exLayer'); L.innerHTML = '';
  // 장소 느낌 효과
  for (let i = 0; i < (p.fx === 'cloud' ? 5 : 18); i++) {
    const f = document.createElement('i'); f.className = 'exfx ' + p.fx;
    f.style.left = Math.random() * 100 + '%'; f.style.top = (p.fx === 'leaf' ? -10 : p.fx === 'cloud' ? 5 + Math.random() * 30 : p.fx === 'bubble' || p.fx === 'ember' ? 100 + Math.random() * 20 : Math.random() * 90) + '%';
    f.style.animationDuration = (p.fx === 'cloud' ? 30 + Math.random() * 30 : 4 + Math.random() * 6) + 's'; f.style.animationDelay = -Math.random() * 10 + 's';
    L.appendChild(f);
  }
  // 친구들
  residents(pid).forEach((id, k) => {
    const [x, y] = SPOT[k % SPOT.length], f = FRM[id]; const d = document.createElement('button'); d.className = 'exfr'; d.dataset.fid = id;
    d.style.left = x + '%'; d.style.top = y + '%'; d.style.animationDelay = -k * 0.7 + 's'; if (f.big) d.style.width = `clamp(${Math.round(64 * f.big)}px,${(8 * f.big).toFixed(1)}vw,${Math.round(104 * f.big)}px)`;
    d.innerHTML = `<img src="${A(f.img)}" alt="">`; L.appendChild(d);
  });
  // 보물 상자
  CHEST.forEach(([x, y], i) => {
    const d = document.createElement('button'); d.className = 'exch'; d.dataset.ci = i; d.style.left = x + '%'; d.style.top = y + '%';
    d.innerHTML = `<img src="${A('expedition/img/r4.webp')}" alt="">`; L.appendChild(d);
  });
  paintChests();
  // 장소마다 다른 배경 음악
  try { if (SND.music.isOn()) SND.music.play('ex_' + pid); } catch (er) {}
  const me = $('#exMe'); me.querySelector('img').src = A(FRM[e.buddy].img); me.style.transition = 'none'; me.style.left = '50%'; me.style.top = '60%'; void me.offsetWidth; me.style.transition = '';
}
function paintChests() {
  const e = ex(), pid = curPlace; $$('#exLayer .exch').forEach((d) => { const i = +d.dataset.ci; d.classList.toggle('opened', (e.op[pid] || []).includes(i)); d.classList.toggle('locked', (e.lk[pid] || []).includes(i)); d.classList.toggle('ready', !(e.op[pid] || []).includes(i) && !(e.lk[pid] || []).includes(i)); });
}
function renderStk() { const e = ex(), p = PLM[curPlace], have = e.st[curPlace] || []; $('#exStk').innerHTML = p.st.map((s, i) => `<span class="${have.includes(i) ? 'on' : ''}" title="${esc(s[1])}">${s[0]}</span>`).join(''); }
function closePlace() { $('#wplace').classList.remove('on'); $('#exQ').classList.remove('on'); qBusy = false; renderMap(); try { if (typeof playMusic === 'function') playMusic(); } catch (er) {} }
function moveMe(xp, yp) { const me = $('#exMe'); const was = parseFloat(me.style.left) || 50; me.classList.toggle('flip', xp > was); me.style.left = xp + '%'; me.style.top = yp + '%'; }
function onSceneTap(ev) {
  if (!curPlace || qBusy || ev.target.closest('.bar') || ev.target.closest('#exQ')) return;
  const W = $('#wplace').getBoundingClientRect(); const xp = ((ev.clientX - W.left) / W.width) * 100, yp = ((ev.clientY - W.top) / W.height) * 100;
  const fr = ev.target.closest('.exfr'), ch = ev.target.closest('.exch');
  if (fr) { moveMe(Math.max(6, parseFloat(fr.style.left) - 8), parseFloat(fr.style.top) + 6); friendSay(fr); return; }
  if (ch) { const i = +ch.dataset.ci; moveMe(parseFloat(ch.style.left) - 7, parseFloat(ch.style.top)); setTimeout(() => tapChest(i, ch), 650); return; }
  if (yp > 14) moveMe(Math.max(5, Math.min(95, xp)), Math.max(30, Math.min(88, yp)));
}
function friendSay(el) {
  const f = FRM[el.dataset.fid], o = S.friends[f.id]; $$('.exsay').forEach((x) => x.remove());
  const b = document.createElement('div'); b.className = 'exsay'; b.style.left = el.style.left; b.style.top = el.style.top;
  b.innerHTML = o && o.w ? `🔊 <b>${esc(o.w[0])}</b> · ${esc(o.w[1])}` : `안녕! 나는 ${esc(f.ko)}야`;
  $('#exLayer').appendChild(b); setTimeout(() => b.remove(), 2600); sfx('pop');
  if (o && o.w) say(o.w[0], o.w[2]);
}

/* ── 보물 상자 문제 ── */
function tapChest(i, el) {
  const e = ex(), pid = curPlace;
  if ((e.op[pid] || []).includes(i)) { toast('이 상자는 오늘 벌써 열었어요. 내일 또 와요!'); return; }
  if ((e.lk[pid] || []).includes(i)) { sfx('bonk'); toast('이 상자는 내일 다시 열 수 있어요'); return; }
  if (qBusy) return; qBusy = true;
  const q = makeQ(); const box = $('#exQ');
  $('#exQt').textContent = q.kind === 'listen' ? '🔊 소리를 듣고 맞는 단어를 골라요' : q.kind === 'reverse' ? '이 뜻의 영어 단어를 골라요' : '이 단어의 뜻을 골라요';
  $('#exQw').innerHTML = q.kind === 'listen' ? `<button class="b3 blue" id="exSay">🔊 다시 듣기</button>` : q.kind === 'reverse' ? esc(q.w[1]) : esc(q.w[0]);
  $('#exOps').innerHTML = q.opts.map((o) => `<button data-v="${esc(o)}">${esc(o)}</button>`).join('');
  box.classList.add('on');
  const speak = () => say(q.w[0], q.w[3]); if (q.kind !== 'reverse') setTimeout(speak, 250); const sb = $('#exSay'); if (sb) sb.onclick = (ev) => { ev.stopPropagation(); speak(); };
  let answered = false;
  $$('#exOps button').forEach((b) => b.onclick = (ev) => {
    ev.stopPropagation(); if (answered) return; answered = true;
    const ok = b.dataset.v === q.right;
    if (ok) {
      b.classList.add('ok'); sfx('ok'); say(q.w[0], q.w[3]);
      setTimeout(() => { box.classList.remove('on'); openChest(i, el, q.w); }, 700);
    } else {
      b.classList.add('no'); $$('#exOps button').forEach((x) => { if (x.dataset.v === q.right) x.classList.add('ok'); });
      $('#exQ .panel').classList.add('shake'); sfx('bad');
      (e.lk[pid] = e.lk[pid] || []).push(i); const lost = Math.min(S.blocks, RW.miss); S.blocks -= lost; save(); hud();
      setTimeout(() => { $('#exQ .panel').classList.remove('shake'); box.classList.remove('on'); qBusy = false; paintChests(); toast(`정답은 <b>${esc(q.right)}</b>예요. 이 상자는 내일까지 잠겨요${lost ? ` · 블록 -${lost}` : ''}`); }, 1500);
    }
  });
}
function openChest(i, el, w) {
  const e = ex(), pid = curPlace, p = PLM[pid];
  (e.op[pid] = e.op[pid] || []).push(i);
  S.blocks += RW.blocks; const pe = window.gainP ? gainP(RW.pearls) : 0;
  const have = e.st[pid] = e.st[pid] || []; const miss = p.st.map((_, k) => k).filter((k) => !have.includes(k));
  let got = null; if (miss.length) { got = pick(miss); have.push(got); }
  save(); hud(); paintChests(); renderStk(); sfx('catch');
  const r = el.getBoundingClientRect(); if (typeof burst === 'function') burst(r.left + r.width / 2, r.top + r.height / 2, ['#fff', '#ffd75e', '#ff9cc0', '#7fd8ff'], 40, 9);
  rain(['#fff', '#ffd75e', '#7fd8ff'], 40);
  toast(`🎁 상자를 열었어요! 블록 +${RW.blocks}${pe ? ` · 진주 +${pe}` : ''}${got != null ? ` · 보물 스티커 <b>${p.st[got][0]} ${esc(p.st[got][1])}</b>` : ''}`);
  if (got != null) bigmsg(`${p.st[got][0]} ${p.st[got][1]}!`);
  if (have.length >= 6 && !e.got[pid]) setTimeout(() => givePlaceFriend(pid, w), 1100); else qBusy = false;
}
async function givePlaceFriend(pid, w) {
  const e = ex(), f = placeFriend(pid); e.got[pid] = 1;
  if (f) {
    const had = S.friends[f.id]; if (had) { had.n++; had.st = Math.min(5, had.st + 1); } else S.friends[f.id] = { n: 1, st: 1, w: null };
    S.friends[f.id].w = [w[0], w[1], w[3] || ''];
    if (S.cards) { S.cards[f.id] = (S.cards[f.id] || 0) + 1; S.cardWord = S.cardWord || {}; S.cardWord[f.id] = [w[0], w[1]]; }
    save(); hud();
    if (window.legendFanfare) await window.legendFanfare(f); else bigmsg(f.ko);
    toast(`🏆 ${esc(PLM[pid].name)}의 보물 스티커를 다 모았어요! 한정 친구 <b>${esc(f.ko)}</b>가 찾아왔어요 · 도감과 카드 앨범에 들어갔어요`);
    openPlace(pid);
  }
  qBusy = false;
}

/* ── 짝꿍 ── */
function openBuddy(ev) {
  if (ev) ev.stopPropagation(); const e = ex();
  const own = Object.keys(S.friends).filter((id) => FRM[id]).sort((a, b) => FRM[b].r - FRM[a].r);
  $('#exBudG').innerHTML = own.map((id) => `<button class="${id === e.buddy ? 'sel' : ''}" data-id="${id}"><img src="${A(FRM[id].img)}" alt=""><b>${esc(FRM[id].ko)}</b></button>`).join('');
  $$('#exBudG button').forEach((b) => b.onclick = () => { e.buddy = b.dataset.id; save(); sfx('pop'); $('#exBuddy').classList.remove('on'); if (curPlace) { $('#exMe img').src = A(FRM[e.buddy].img); openPlace(curPlace); } else renderMap(); });
  $('#exBuddy').classList.add('on');
}

window.__worldRender = renderMap;
window.WEXPLORE = { cur: () => curPlace, PL, placeName: (id) => (PLM[id] ? PLM[id].name : ''), openPlace, renderMap, ex, makeQ, residents, _tapChest: tapChest };
try { mount(); } catch (e) {}
})();

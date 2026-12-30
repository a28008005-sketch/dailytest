/* ═══════════════════════════════════════════════════════════════════════
   몬스터 앨범 — 몬스터 잡기(웨일리보카)에서 아이가 모은 몬스터를
   한 마리도 빠짐없이, 잡았던 그 모습 그대로 책장 넘기듯 보관해요.
   · 기존 기록(학생 진도 swv.progress.<학생>.mon, 이 기기의 wmon.dex)을
     읽어 와서 섬의 저장(S.album)에 옮겨 담아요. 옮겨 담기만 하고
     원래 기록은 지우거나 바꾸지 않아요.
   · 몬스터 모습은 몬스터 잡기와 똑같은 규칙(단어마다 늘 같은 몬스터·색)으로 그려요.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';

/* ── 몬스터 잡기와 같은 모습 규칙 ── */
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const MONS = ['fire_pup', 'water_bun', 'leaf_ham', 'ice_cat', 'rock_bear', 'cloud_sheep', 'star_bat', 'candy_dragon', 'thunder_hog', 'flower_kit', 'jelly_pup', 'lava_lizard', 'moon_owl', 'mush_frog', 'crystal_fawn', 'rainbow_snail', 'ghost_mallow',
  'blue_wolf', 'thunder_eagle', 'crystal_dragon', 'lava_rhino', 'sea_serpent', 'ninja_panther', 'ice_fox', 'forest_stag', 'solar_lion',
  'storm_shark', 'mecha_beetle', 'phoenix', 'galaxy_dragon', 'thunder_tiger', 'rune_golem', 'wind_falcon', 'crow_knight', 'magma_turtle'];
const CUTE = MONS.slice(0, 17), COOL = MONS.slice(17);
const TINT = ['', '', '', 'hue-rotate(35deg)', 'hue-rotate(-35deg)'];
const MON_NAMES = { fire_pup: '파이로', water_bun: '퐁퐁', leaf_ham: '초롱', ice_cat: '프로스티', rock_bear: '록키', cloud_sheep: '뭉게', star_bat: '미르', candy_dragon: '캔디롱', thunder_hog: '스파키', flower_kit: '플로라', jelly_pup: '몽글', lava_lizard: '라바리', moon_owl: '루나', mush_frog: '머쉬', crystal_fawn: '루미', rainbow_snail: '레니', ghost_mallow: '부기',
  blue_wolf: '블루팡', thunder_eagle: '볼테온', crystal_dragon: '크리스타', lava_rhino: '볼카노', sea_serpent: '세렌', ninja_panther: '쉐도', ice_fox: '스노리', forest_stag: '엘크린', solar_lion: '레오솔', storm_shark: '썬더핀', mecha_beetle: '볼트', phoenix: '솔라피닉', galaxy_dragon: '갤럭시온', thunder_tiger: '라이가', rune_golem: '룬가드', wind_falcon: '윈디', crow_knight: '카락', magma_turtle: '마그모' };
function look(en, shiny) {
  en = String(en).toLowerCase();
  if (en === 'whaley') return { sp: 'whaley', src: A('arcade/img/whale_happy.webp'), tint: '', name: '웨일리' };
  const R = rng(hashStr(en)); const list = shiny ? COOL : CUTE; const sp = list[Math.floor(R() * list.length)];
  const tint = TINT[Math.floor(R() * TINT.length)];
  return { sp, src: A('game/mon/' + sp + '.webp'), tint, name: MON_NAMES[sp] || en };
}

/* ── 단어 찾기표: 단어 → 레벨·처음 나온 판 ── */
const LV = window.ISLAND_LEVELS || [];
const WORD = {};
LV.forEach((lv, li) => lv.days.forEach((d, di) => d[1].forEach((w) => {
  const k = String(w[0]).toLowerCase(); if (!WORD[k]) WORD[k] = { en: w[0], ko: w[1], aud: w[3], lv: lv.id, li, di, label: d[0] };
})));
const LVN = { phonics: 'Phonics', lv240: 'Level 240', lv520: 'Level 520', lv860: 'Level 860', lv1240: 'Level 1240', lv1680: 'Level 1680', etc: '그 밖의 몬스터' };
const LVC = { phonics: '#ff8fb1', lv240: '#ffc531', lv520: '#7ee08a', lv860: '#ff8a4c', lv1240: '#5cc6ff', lv1680: '#b28cff', etc: '#c9d6e2', c_sea: '#2fb6d8', c_mon: '#ff7a59', c_spent: '#9a7b4f' };
LVN.c_sea = '바다 친구 카드'; LVN.c_mon = '몬스터 카드'; LVN.c_spent = '마켓데이로 보낸 카드';
const W_ = () => window.WCARDS;
const haveN = (id) => (window.cardHave ? window.cardHave(id) : (S.cards && S.cards[id]) || 0);
function bookOf(w) { if (!w || w.di == null) return ''; const v = Math.floor(w.di / 20) + 1; const u = Math.floor((w.di % 20) / 5) + 1; return `${LVN[w.lv].replace('Level ', '')}-${v}권 Unit ${u}`; }

/* ── 기존 기록 옮겨 담기 ── */
function readLegacy() {
  const out = {};
  const add = (k, n, sh) => { const en = String(k).split('|')[0].toLowerCase(); if (!en) return; const o = out[en] || { n: 0, s: 0 }; out[en] = { n: Math.max(o.n, +n || 1), s: o.s || (sh ? 1 : 0) }; };
  let sid = '';
  try { const p = JSON.parse(localStorage.getItem('swv.profile') || 'null'); sid = p && p.studentId ? String(p.studentId) : ''; } catch (e) {}
  if (sid) {
    // 웨일리 보카에 로그인한 학생: 그 학생의 진도에 든 몬스터만 (태블릿을 같이 쓰는 친구 것과 섞이지 않게)
    try { const m = (JSON.parse(localStorage.getItem('swv.progress.' + sid) || '{}') || {}).mon || {}; for (const k in m) add(k, m[k] && m[k][0], m[k] && m[k][1]); } catch (e) {}
  } else {
    // 로그인 없이 이 기기에서 잡은 몬스터
    try { const d = JSON.parse(localStorage.getItem('wmon.dex') || 'null') || {}; for (const k in d) add(k, d[k] && d[k].n, d[k] && d[k].shiny); } catch (e) {}
  }
  return out;
}
function syncLegacy() {
  S.album = S.album || {};
  let added = 0;
  const old = readLegacy();
  for (const en in old) {
    const a = S.album[en];
    if (!a) { S.album[en] = { n: old[en].n, s: old[en].s, t: Date.now(), from: 'mon' }; added++; }
    else { a.n = Math.max(a.n, old[en].n); if (old[en].s) a.s = 1; }
  }
  if (added) save();
  return added;
}
// 시범판: 240-3권을 하는 아이가 그동안 모았을 몬스터를 예시로 넣어 둬요
function seedDemo() {
  if (S.albumSeeded) return; S.album = S.album || {};
  let a = 7; const r = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
  const pick = (lvId, from, to, every) => { const lv = LV.find((x) => x.id === lvId); if (!lv) return; for (let di = from; di < Math.min(to, lv.days.length); di += every) { const ws = lv.days[di][1]; const w = ws[Math.floor(r() * ws.length)]; if (!w) continue; const en = String(w[0]).toLowerCase(); if (S.album[en]) continue; S.album[en] = { n: 1 + Math.floor(r() * 4), s: r() < 0.28 ? 1 : 0, t: Date.now() - (to - di) * 864e5, from: 'mon' }; } };
  pick('phonics', 0, 120, 3); pick('lv240', 0, 40, 1); pick('lv240', 40, 47, 1);
  S.albumSeeded = 1; save();
}

/* ── 화면 ── */
const sec = document.createElement('section'); sec.className = 'screen'; sec.id = 'album';
sec.innerHTML = `<div class="ahead"><div class="aseg"><button class="on" data-go="album">📒 몬스터 앨범</button><button data-go="cards">🎴 몬스터 카드</button></div><p id="aSum"></p></div>
  <div class="astage" id="aStage"><div class="book" id="aBook"></div>
    <div class="aidx" id="aIdx"></div>
    <button class="anav prev" id="aPrev" aria-label="앞 장">‹</button><button class="anav next" id="aNext" aria-label="다음 장">›</button></div>
  <div class="afoot" id="aFoot"></div>`;
document.querySelector('main').appendChild(sec);
const md = document.createElement('div'); md.className = 'modal'; md.id = 'monModal'; md.innerHTML = '<div class="mbox panel amd" id="monBox"></div>'; document.body.appendChild(md);
md.addEventListener('click', (e) => { if (e.target === md) md.classList.remove('on'); });

const st = document.createElement('style');
st.textContent = `#album{flex-direction:column;gap:8px}
.ahead{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.ahead p{margin:0;font-size:16px;opacity:.95}
.aseg{display:inline-flex;background:rgba(6,40,67,.45);border-radius:16px;padding:4px;gap:4px}.aseg button{padding:8px 14px;border-radius:12px;font-size:17px;background:transparent}.aseg button.on{background:#fff;color:#0A3A63}
.astage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;perspective:2200px}
.book{position:relative;display:flex;height:100%;max-height:100%;aspect-ratio:var(--ar,1.42);max-width:calc(100% - 96px);border-radius:18px;padding:12px;background:linear-gradient(135deg,#1b6fb3,#0d4a85 60%,#0a3a6a);box-shadow:0 18px 40px rgba(0,0,0,.4),inset 0 0 0 3px rgba(255,255,255,.12)}
.book.one{--ar:.74}
.book::before{content:'';position:absolute;inset:5px;border-radius:14px;border:2px dashed rgba(255,214,94,.35);pointer-events:none}
.pg{position:relative;flex:1;min-width:0;border-radius:10px;background:linear-gradient(180deg,#fffdf7,#f6f0e2);color:#3b2f1c;overflow:hidden;display:flex;flex-direction:column;padding:12px 14px 10px}
.book:not(.one) .pg.l{border-radius:10px 2px 2px 10px;box-shadow:inset -18px 0 26px -18px rgba(70,50,20,.45)}
.book:not(.one) .pg.r{border-radius:2px 10px 10px 2px;box-shadow:inset 18px 0 26px -18px rgba(70,50,20,.45)}
.spine{flex:none;width:20px;position:relative;background:linear-gradient(90deg,#c9bfa8,#f3ecdc 45%,#c9bfa8)}
.spine i{position:absolute;left:50%;width:26px;height:12px;margin-left:-13px;border-radius:8px;background:linear-gradient(180deg,#fff,#a9b4bf 60%,#7c8792);box-shadow:0 2px 3px rgba(0,0,0,.35)}
.book.one .spine{display:none}
.ph{display:flex;align-items:center;gap:8px;font-size:15px;color:#6b5a3a;margin-bottom:6px}.ph b{font-weight:400;color:#fff;border-radius:10px;padding:2px 10px;font-size:15px;text-shadow:0 1px 0 rgba(0,0,0,.2)}
.pn{position:absolute;bottom:6px;font-size:13px;color:#a8977a}.pg.l .pn,.book.one .pn{left:14px}.pg.r .pn{right:14px}
.pockets{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:10px}
.book.one .pockets{grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(3,1fr)}
.pk{position:relative;border-radius:14px;padding:6px 4px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:0;background:linear-gradient(160deg,#e9f6ff,#cfe8fb);color:#0A3A63;box-shadow:inset 0 0 0 2px rgba(255,255,255,.9),0 3px 0 rgba(90,70,40,.18);overflow:hidden}
.pk::after{content:'';position:absolute;inset:0;background:linear-gradient(120deg,rgba(255,255,255,.55) 0 18%,transparent 34%,transparent 70%,rgba(255,255,255,.25) 82%,transparent);pointer-events:none}
.pk.sh{background:linear-gradient(160deg,#fff6cf,#ffd76a);box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #ffc531,0 3px 0 rgba(90,70,40,.2)}
.pk .mm{position:relative;flex:1 1 0;min-height:0;width:100%;overflow:hidden;display:flex;align-items:center;justify-content:center}
.pk .mm img{width:92%;height:100%;object-fit:contain;filter:var(--f) drop-shadow(0 4px 0 rgba(10,58,99,.15))}
.pk.sh .mm img{animation:abob 2.4s ease-in-out infinite}
.pk b{font-weight:400;font-size:clamp(13px,1.9vh,19px);line-height:1.1;margin-top:2px}
.pk small{font-size:clamp(11px,1.45vh,14px);opacity:.75;line-height:1.15;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px}
.pk .cnt{position:absolute;right:6px;top:5px;font-style:normal;font-size:13px;background:#0A3A63;color:#fff;border-radius:9px;padding:0 7px}
.pk .spk{position:absolute;left:6px;top:3px;font-size:16px;animation:twk 1.6s infinite}
.pk.empty{background:repeating-linear-gradient(135deg,#f1eadb 0 8px,#ebe2cf 8px 16px);box-shadow:inset 0 0 0 2px #e0d5bd;color:#b9a98a;font-size:30px}
.pk.empty::after{display:none}
.ic{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px}
.ic img{height:min(150px,26%);filter:drop-shadow(0 8px 0 rgba(0,0,0,.1));animation:abob 3s ease-in-out infinite}
.ic h2{margin:0;font-weight:400;font-size:clamp(22px,3.6vh,34px);color:#0A3A63}.ic p{margin:0;font-size:clamp(14px,2vh,18px);color:#6b5a3a;line-height:1.45}
.istat{display:flex;gap:10px}.istat div{background:#fff;border-radius:14px;padding:6px 14px;box-shadow:0 3px 0 rgba(90,70,40,.15)}.istat b{display:block;font-weight:400;font-size:26px;color:#0A3A63}.istat span{font-size:13px;color:#8a7650}
.ilv{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.ilv button{border-radius:12px;padding:6px 12px;font-size:15px;color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.25)}
.aidx{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:6px}
.aidx button{width:40px;border-radius:12px 4px 4px 12px;padding:8px 0;font-size:12px;line-height:1.1;color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.3);box-shadow:0 3px 6px rgba(0,0,0,.25)}
.aidx button.on{transform:translateX(-6px)}
.anav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:84px;border-radius:16px;background:rgba(255,255,255,.2);font-size:44px;line-height:1}
.anav.prev{left:2px}.anav.next{right:50px}.anav:disabled{opacity:.2}
.afoot{display:flex;justify-content:center;gap:6px;min-height:12px}.afoot i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.35)}.afoot i.on{background:#ffd75e;width:22px;border-radius:6px}
.leaf{position:absolute;top:12px;bottom:12px;transform-style:preserve-3d;z-index:4;pointer-events:none}
.leaf .fc{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex}
.leaf .fc>.pg{flex:1}
.leaf .bk{transform:rotateY(180deg)}
.leaf .sh2{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.25),transparent 40%);pointer-events:none}
.amd{width:min(560px,100%);text-align:center;color:#0A3A63}
.amd .big{height:min(260px,34vh);display:flex;align-items:center;justify-content:center;position:relative}
.amd .big img{max-height:100%;max-width:80%;filter:var(--f) drop-shadow(0 12px 0 rgba(10,58,99,.15));animation:abob 2.6s ease-in-out infinite}
.amd.sh .big::before{content:'';position:absolute;width:min(260px,34vh);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(255,215,94,.9),rgba(255,215,94,0) 70%);animation:pulse 2s infinite}
.amd h2{margin:6px 0 0;font-weight:400;font-size:34px}.amd .w{font-size:24px;margin:4px 0}.amd .w button{background:#5cc6ff;color:#fff;border-radius:12px;padding:4px 12px;font-size:20px;margin-left:6px}
.amd .chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:10px 0}.amd .chips span{background:#eef6ff;border-radius:12px;padding:5px 12px;font-size:16px}
.amd .note{font-size:15px;color:#5a6b7d;margin:6px 0 12px}
.pk.cpk{background:linear-gradient(160deg,#eef3ff,#d9e4ff)}.pk.cpk.SR{background:linear-gradient(160deg,#f4ecff,#dccbff)}.pk.cpk.UR,.pk.cpk.LR{background:linear-gradient(160deg,#fff6d8,#ffd98a);box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #ffc531,0 3px 0 rgba(90,70,40,.2)}.pk.cpk.SEC{background:linear-gradient(160deg,#2b2250,#6b4fd8);color:#ffe9a0}
.pk.cpk .mm img{width:auto;height:100%;max-width:92%;aspect-ratio:63/88;border-radius:6px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.25))}
.pk.cpk.used .mm img{filter:grayscale(.6) opacity(.55)}.pk.cpk.used .cnt{background:#9a7b4f;font-size:11px}
.splist{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px;overflow:hidden}.sprow{display:grid;grid-template-columns:1fr auto;gap:0 10px;background:#fff;border-radius:12px;padding:6px 12px;box-shadow:0 2px 0 rgba(90,70,40,.12);color:#3b2f1c}.sprow b{font-weight:400;font-size:16px}.sprow span{color:#e07a00;font-size:16px}.sprow small{grid-column:1/3;font-size:12px;color:#8a7650}
.sphelp{margin:6px 0 14px;font-size:13px;color:#8a7650;text-align:center}
@keyframes abob{50%{transform:translateY(-6px)}}@keyframes twk{50%{opacity:.35;transform:scale(.8)}}@keyframes pulse{50%{transform:scale(1.12);opacity:.7}}
@media (orientation:portrait){.anav.next{right:2px}.aidx{display:none}.book{max-width:calc(100% - 92px)}}`;
document.head.appendChild(st);

/* ── 장 만들기 ── */
let pages = [], at = 0, one = false, busy = false;
function entries() {
  const list = Object.keys(S.album || {}).map((en) => ({ en, a: S.album[en], w: WORD[en] }));
  list.sort((x, y) => (x.w ? x.w.li : 99) - (y.w ? y.w.li : 99) || (x.w ? x.w.di : 0) - (y.w ? y.w.di : 0) || x.en.localeCompare(y.en));
  return list;
}
function build() {
  const list = entries(); const per = 6;
  pages = [{ kind: 'intro' }];
  const groups = {};
  list.forEach((e) => { const g = e.w ? e.w.lv : 'etc'; (groups[g] = groups[g] || []).push(e); });
  const order = ['phonics', 'lv240', 'lv520', 'lv860', 'lv1240', 'lv1680', 'etc'];
  order.forEach((g) => { const arr = groups[g]; if (!arr) return; for (let i = 0; i < arr.length; i += per) pages.push({ kind: 'mon', lv: g, items: arr.slice(i, i + per), first: i === 0, total: arr.length }); });
  // 모은 카드 (캡슐 뽑기 바다 친구 · 몬스터 카드) — 모은 적 있는 카드는 다 써도 자리를 지켜요
  const W = W_();
  if (W) {
    const got = W.CARDS.filter((c) => S.cards && S.cards[c.id] > 0);
    const R = (c) => W.ORDER.indexOf(c.rar);
    [['c_sea', got.filter((c) => c.sea).sort((a, b) => R(b) - R(a) || a.no - b.no)], ['c_mon', got.filter((c) => !c.sea).sort((a, b) => R(b) - R(a) || a.no - b.no)]].forEach(([g, arr]) => {
      for (let i = 0; i < arr.length; i += per) pages.push({ kind: 'card', lv: g, items: arr.slice(i, i + per), first: i === 0, total: arr.length, of: W.CARDS.filter((c) => (g === 'c_sea' ? c.sea : !c.sea)).length });
    });
    const sp = (S.spent || []).slice().reverse();
    for (let i = 0; i < sp.length; i += 8) pages.push({ kind: 'spent', lv: 'c_spent', items: sp.slice(i, i + 8), first: i === 0, total: sp.length });
  }
  pages.push({ kind: 'end' });
  if (!one && pages.length % 2) pages.push({ kind: 'blank' });
  return list;
}
function pocket(e) {
  const L = look(e.en, e.a.s); const w = e.w;
  return `<button class="pk${e.a.s ? ' sh' : ''}" data-en="${e.en}">${e.a.s ? '<span class="spk">✨</span>' : ''}${e.a.n > 1 ? `<i class="cnt">×${e.a.n}</i>` : ''}<span class="mm" style="--f:${L.tint || 'none'}"><img src="${L.src}" alt="" draggable="false" loading="lazy"></span><b>${L.name}</b><small>${w ? w.en : e.en}${w ? ' · ' + w.ko : ''}</small></button>`;
}
function pageHTML(p, i, side) {
  const num = i > 0 ? `<span class="pn">${i}</span>` : '';
  if (!p) return `<div class="pg ${side}"></div>`;
  if (p.kind === 'intro') {
    const list = entries(); const shiny = list.filter((e) => e.a.s).length; const lvs = [...new Set(list.map((e) => e.w ? e.w.lv : 'etc'))];
    const name = (S.name || '').trim();
    return `<div class="pg ${side}"><div class="ic"><img src="${A('arcade/img/whale_happy.webp')}" alt=""><h2>${name ? name + '의 ' : '나의 '}몬스터 앨범</h2>
      <p>몬스터 잡기에서 모은 몬스터와 캡슐·카드 팩에서 모은 카드가<br>여기에 다 모여 있어요.</p>
      <div class="istat"><div><b>${list.length}</b><span>모은 몬스터</span></div><div><b>${shiny}</b><span>반짝 몬스터</span></div>${W_() ? `<div><b>${W_().CARDS.filter((c) => S.cards && S.cards[c.id] > 0).length}</b><span>모은 카드 종류</span></div><div><b>${W_().CARDS.reduce((a, c) => a + haveN(c.id) * W_().RAR[c.rar].val, 0)}</b><span>카드 마켓 달러</span></div>` : ''}</div>
      <div class="ilv">${lvs.concat(chapters()).map((g) => `<button data-jump="${g}" style="background:${LVC[g]}">${LVN[g]}</button>`).join('')}</div></div>${num}</div>`;
  }
  if (p.kind === 'end') return `<div class="pg ${side}"><div class="ic"><img src="${A('arcade/img/whale_wow.webp')}" alt=""><h2>다음 친구를 기다려요</h2><p>몬스터 잡기에서 새 단어를 맞히면<br>새 몬스터가 이 앨범에 바로 들어와요.<br>실수 없이 잡으면 반짝 몬스터로 변신해요!</p></div>${num}</div>`;
  if (p.kind === 'blank') return `<div class="pg ${side}">${num}</div>`;
  if (p.kind === 'card') {
    const W = W_();
    const pk = p.items.map((c) => { const n = haveN(c.id), v = W.RAR[c.rar].val; return `<button class="pk cpk ${c.rar}${n ? '' : ' used'}" data-card="${c.id}"><span class="mm"><img data-cid="${c.id}" alt="" draggable="false"></span><b>${c.name}</b><small>${W.RAR[c.rar].name} · ${v}달러${n > 1 ? ` · ${n}장` : ''}</small>${n ? '' : '<i class="cnt">마켓데이로 보냄</i>'}</button>`; }).join('') + Array.from({ length: 6 - p.items.length }, () => '<div class="pk empty">?</div>').join('');
    return `<div class="pg ${side}"><div class="ph"><b style="background:${LVC[p.lv]}">${LVN[p.lv]}</b>${p.first ? `${p.total} / ${p.of}종` : ''}</div><div class="pockets">${pk}</div>${num}</div>`;
  }
  if (p.kind === 'spent') {
    const W = W_();
    const rows = p.items.map((x) => { const c = W.BY[x.id]; return `<div class="sprow"><b>${c ? c.name : x.id}</b><span>${x.v}달러</span><small>${x.date} · ${x.serial}</small></div>`; }).join('');
    return `<div class="pg ${side}"><div class="ph"><b style="background:${LVC.c_spent}">${LVN.c_spent}</b>${p.first ? `${p.total}장 · ${(S.spent || []).reduce((a, x) => a + (x.v || 0), 0)}달러` : ''}</div><div class="splist">${rows}</div><p class="sphelp">인쇄한 카드를 마켓데이에 내면 적힌 달러만큼 쓸 수 있어요</p>${num}</div>`;
  }
  const pk = p.items.map(pocket).join('') + Array.from({ length: 6 - p.items.length }, () => '<div class="pk empty">?</div>').join('');
  return `<div class="pg ${side}"><div class="ph"><b style="background:${LVC[p.lv]}">${LVN[p.lv]}</b>${p.first ? `${p.total}마리` : ''}</div><div class="pockets">${pk}</div>${num}</div>`;
}
function chapters() { return ['c_sea', 'c_mon', 'c_spent'].filter((g) => pages.some((p) => p.lv === g && p.kind !== 'mon')); }
function fillThumbs(root) { if (!window.cardThumb) return; root.querySelectorAll('img[data-cid]').forEach((el) => { if (!el.getAttribute('src')) window.cardThumb(el.dataset.cid, (u) => (el.src = u)); }); }
function spine() { return `<div class="spine">${[14, 32, 50, 68, 86].map((t) => `<i style="top:calc(${t}% - 6px)"></i>`).join('')}</div>`; }
function viewHTML(k) {
  if (one) return pageHTML(pages[k], k, 'l');
  return pageHTML(pages[k * 2], k * 2, 'l') + spine() + pageHTML(pages[k * 2 + 1], k * 2 + 1, 'r');
}
function views() { return one ? pages.length : Math.ceil(pages.length / 2); }
function paint() {
  const B = $('#aBook'); B.classList.toggle('one', one); B.innerHTML = viewHTML(at);
  $('#aPrev').disabled = at <= 0; $('#aNext').disabled = at >= views() - 1;
  const n = views(); $('#aFoot').innerHTML = n <= 24 ? Array.from({ length: n }, (_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('') : `<span style="font-size:14px">${at + 1} / ${n}</span>`;
  const curLv = (() => { const ps = one ? [pages[at]] : [pages[at * 2], pages[at * 2 + 1]]; const m = ps.find((p) => p && p.lv); return m ? m.lv : null; })();
  fillThumbs(B);
  B.querySelectorAll('.pk[data-card]').forEach((b) => (b.onclick = () => { try { sfx('pop'); } catch (e) {} window.openCardDetail && window.openCardDetail(b.dataset.card); }));
  $$('#aIdx button').forEach((b) => b.classList.toggle('on', b.dataset.jump === curLv));
  B.querySelectorAll('.pk[data-en]').forEach((b) => (b.onclick = () => openMon(b.dataset.en)));
  B.querySelectorAll('[data-jump]').forEach((b) => (b.onclick = () => jump(b.dataset.jump)));
}
function viewOfPage(pi) { return one ? pi : Math.floor(pi / 2); }
function jump(g) { const pi = pages.findIndex((p) => p.lv === g); if (pi < 0) return; flipTo(viewOfPage(pi)); }

/* 책장 넘기기 */
function flipTo(k) {
  k = Math.max(0, Math.min(views() - 1, k)); if (k === at || busy) return;
  const dir = k > at ? 1 : -1; const B = $('#aBook');
  const leafOK = typeof Element !== 'undefined' && Element.prototype.animate && Math.abs(k - at) === 1;
  try { sfx('whoosh'); } catch (e) {}
  if (!leafOK) { at = k; paint(); return; }
  busy = true;
  const pad = 12, Wb = B.clientWidth, half = one ? Wb - pad * 2 : (Wb - pad * 2 - 20) / 2;
  const leaf = document.createElement('div'); leaf.className = 'leaf';
  let from, to, origin, frontHTML, backHTML, underHTML;
  if (one) {
    underHTML = viewHTML(dir > 0 ? k : at);
    frontHTML = dir > 0 ? pageHTML(pages[at], at, 'l') : pageHTML(pages[k], k, 'l');
    backHTML = '<div class="pg l"></div>';
    leaf.style.left = pad + 'px'; leaf.style.width = half + 'px'; origin = 'left center';
    from = dir > 0 ? 0 : -180; to = dir > 0 ? -180 : 0;
  } else if (dir > 0) {
    // 오른쪽 장이 왼쪽으로 넘어가요: 앞면 = 지금 오른쪽, 뒷면 = 다음 왼쪽
    underHTML = pageHTML(pages[at * 2], at * 2, 'l') + spine() + pageHTML(pages[k * 2 + 1], k * 2 + 1, 'r');
    frontHTML = pageHTML(pages[at * 2 + 1], at * 2 + 1, 'r'); backHTML = pageHTML(pages[k * 2], k * 2, 'l');
    leaf.style.left = (pad + half + 20) + 'px'; leaf.style.width = half + 'px'; origin = 'left center'; from = 0; to = -180;
  } else {
    underHTML = pageHTML(pages[k * 2], k * 2, 'l') + spine() + pageHTML(pages[at * 2 + 1], at * 2 + 1, 'r');
    frontHTML = pageHTML(pages[at * 2], at * 2, 'l'); backHTML = pageHTML(pages[k * 2 + 1], k * 2 + 1, 'r');
    leaf.style.left = pad + 'px'; leaf.style.width = half + 'px'; origin = 'right center'; from = 0; to = 180;
  }
  B.innerHTML = underHTML;
  leaf.style.transformOrigin = origin;
  leaf.innerHTML = `<div class="fc fr">${frontHTML}<span class="sh2"></span></div><div class="fc bk">${backHTML}<span class="sh2"></span></div>`;
  B.appendChild(leaf); fillThumbs(B);
  const anim = leaf.animate([{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${to}deg)` }], { duration: 620, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
  const done = () => { at = k; busy = false; paint(); };
  anim.onfinish = done; setTimeout(() => { if (busy) done(); }, 900);
}
$('#aPrev').onclick = () => flipTo(at - 1);
$('#aNext').onclick = () => flipTo(at + 1);
let sx = null;
$('#aStage').addEventListener('pointerdown', (e) => { sx = e.clientX; });
$('#aStage').addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) flipTo(at + (dx < 0 ? 1 : -1)); });
document.addEventListener('keydown', (e) => { if (!sec.classList.contains('on')) return; if (e.key === 'ArrowRight') flipTo(at + 1); if (e.key === 'ArrowLeft') flipTo(at - 1); });

/* 몬스터 자세히 */
function openMon(en) {
  const a = S.album[en]; if (!a) return; const L = look(en, a.s); const w = WORD[en];
  try { sfx('pop'); } catch (e) {}
  const card = window.WCARDS && window.WCARDS.BY[L.sp];
  const met = a.t ? new Date(a.t) : null;
  $('#monBox').className = 'mbox panel amd' + (a.s ? ' sh' : '');
  $('#monBox').innerHTML = `<div class="big" style="--f:${L.tint || 'none'}"><img src="${L.src}" alt=""></div>
    <h2>${a.s ? '✨ ' : ''}${L.name}${a.s ? ' ✨' : ''}</h2>
    <div class="w">${w ? w.en : en}${w ? ` · ${w.ko}` : ''}<button id="mSay">🔊 듣기</button></div>
    <div class="chips">${w ? `<span>📘 ${bookOf(w)}</span>` : ''}<span>🎯 ${a.n || 1}번 잡았어요</span>${a.s ? '<span>✨ 실수 없이 잡은 반짝 몬스터</span>' : ''}${met && a.from !== 'demo' ? `<span>📅 ${met.getMonth() + 1}월 ${met.getDate()}일에 앨범에 들어왔어요</span>` : ''}</div>
    ${card && S.cards && S.cards[L.sp] ? `<p class="note">카드 도감에도 ${card.name} 카드가 있어요!</p>` : '<p class="note">이 친구는 단어 하나를 맞힐 때마다 함께 자라요.</p>'}
    <button class="b3 blue" id="mClose" style="font-size:20px;padding:10px 26px">앨범으로</button>`;
  md.classList.add('on');
  $('#mSay').onclick = () => say(w ? w.en : en, w && w.aud);
  $('#mClose').onclick = () => md.classList.remove('on');
  say(w ? w.en : en, w && w.aud);
}

/* 그리기 */
function render() {
  if (CFG.legacy) { const n = syncLegacy(); if (n) toast(`몬스터 잡기에서 모은 몬스터 <b>${n}마리</b>를 앨범에 옮겨 담았어요`); }
  else seedDemo();
  const st = $('#aStage'); one = st.clientWidth < st.clientHeight * 1.15;
  const list = build();
  const shiny = list.filter((e) => e.a.s).length;
  const W = W_(); const ncard = W ? W.CARDS.filter((c) => S.cards && S.cards[c.id] > 0).length : 0;
  $('#aSum').innerHTML = (list.length || ncard) ? `몬스터 <b style="color:#ffd75e">${list.length}마리</b> · 반짝 ${shiny}마리 · 카드 <b style="color:#ffd75e">${ncard}종</b> · 모두 여기 보관돼요` : '아직 앨범이 비어 있어요. 몬스터 잡기와 캡슐 뽑기로 채워 봐요';
  const lvs = [...new Set(list.map((e) => e.w ? e.w.lv : 'etc'))].concat(chapters());
  const short = { phonics: '파닉스', etc: '기타', c_sea: '바다 카드', c_mon: '몬스터 카드', c_spent: '보낸 카드' };
  $('#aIdx').innerHTML = lvs.map((g) => `<button data-jump="${g}" style="background:${LVC[g]}">${short[g] || LVN[g].replace('Level ', '')}</button>`).join('');
  $$('#aIdx button').forEach((b) => (b.onclick = () => jump(b.dataset.jump)));
  at = Math.min(at, views() - 1);
  paint();
}
window.__albumRender = render;
window.WALBUM = { look, readLegacy, syncLegacy, flipTo, get pages() { return pages; }, get at() { return at; } };
addEventListener('resize', () => { if (sec.classList.contains('on')) render(); });

// 탭과 카드 화면에 앨범 길 내기
const tabCards = document.querySelector('.tabs button[data-go="cards"]') || document.querySelector('.tabs button[data-go="dex"]');
if (tabCards) { tabCards.dataset.go = 'album'; tabCards.innerHTML = '<i>📒</i>앨범'; }
sec.querySelectorAll('.aseg [data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go)));
const ch = document.querySelector('#cards .chead');
if (ch) { const seg = document.createElement('div'); seg.className = 'aseg'; seg.innerHTML = '<button data-go="album">📒 몬스터 앨범</button><button class="on" data-go="cards">🎴 몬스터 카드</button>'; ch.insertBefore(seg, ch.firstChild); seg.querySelectorAll('button').forEach((b) => (b.onclick = () => show(b.dataset.go))); }
// 몬스터 잡기에서 돌아오면 새로 잡은 몬스터가 앨범에 바로 들어오게
addEventListener('focus', () => { if (CFG.legacy && S) { const n = syncLegacy(); if (n && sec.classList.contains('on')) render(); } });
})();

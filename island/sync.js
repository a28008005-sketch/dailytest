/* ═══════════════════════════════════════════════════════════════════════
   웨일리 아일랜드 기록 지키기 — 학원 서버(원생관리 보카 진도)에 함께 저장해요.
   · 섬·바다 친구·카드·진주·판 점수를 학생 보카 진도(progress.island)에 넣어
     웨일리 보카와 같은 서버 칸에 저장해요. 그래서 태블릿이 바뀌어도 이어져요.
   · 기록은 덮어쓰지 않고 합쳐요: 친구·카드·점수는 더 많은 쪽을 남기고,
     서로 다른 태블릿에서 따로 모은 진주·블록은 더해요.
   · 이 태블릿에 남아 있는 다른 친구들의 섬 기록도 열 때마다 찾아서
     그 친구 서버 칸에 올려 둬요 (예전에 태블릿에만 남았던 기록 되살리기).
   · 무엇이든 바꾸기 전에 이 태블릿에 백업 사본을 먼저 남겨요.
   서버 칸의 다른 진도(보카 일차·단어)는 건드리지 않고 island 칸만 바꿔요.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const API = 'https://hello-world.a28008005.workers.dev';
const START = { pearls: 30, blocks: 40 }; // 처음 섬을 만들 때 받는 진주·블록 (따로 모은 기록을 합칠 때 두 번 세지 않게)
const PREFIX = 'whaley-island-v2.code-', BAK = 'whaley-island-bak.';
const rid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
const rdj = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const wrj = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const today = () => { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };

function isleScore(s) { let b = 0; (s.cells || []).forEach((c) => (b += (c || []).length)); const it = Object.values(s.items || {}); return b + it.filter((x) => x && x.d).length * 4 + it.filter((x) => x && x.f).length * 8; }
function ensureId(s) { if (!s.id) s.id = rid(); if (!Array.isArray(s.par)) s.par = []; return s; }
// 서버에 올리는 몫: 이 태블릿의 명예의 전당, 앨범(몬스터 잡기 기록에서 다시 만들어요), 화면 상태는 빼요
function strip(s) { const o = JSON.parse(JSON.stringify(s)); ['hall', 'album', 'view', 'bsel', 'teacher', 'albumSeeded', 'upAt', 'vocaAdv'].forEach((k) => delete o[k]); return o; }
function sizeOf(s) { const f = s.friends ? Object.keys(s.friends).length : 0, c = s.cards ? Object.values(s.cards).reduce((a, n) => a + (+n || 0), 0) : 0; return { f, c, p: s.pearls || 0 }; }

// 두 기록 합치기 — 무엇도 잃지 않게
function merge(a, b) {
  if (!a || typeof a !== 'object') return b; if (!b || typeof b !== 'object') return a;
  a = ensureId(JSON.parse(JSON.stringify(a))); b = ensureId(JSON.parse(JSON.stringify(b)));
  const newer = (b.savedAt || 0) > (a.savedAt || 0) ? b : a, older = newer === a ? b : a;
  const sameLine = newer.id === older.id || newer.par.includes(older.id) || older.par.includes(newer.id);
  const m = JSON.parse(JSON.stringify(newer));
  m.friends = m.friends || {};
  for (const k in older.friends || {}) { const o = older.friends[k], x = m.friends[k]; if (!o) continue; if (!x) m.friends[k] = o; else { x.n = Math.max(x.n || 0, o.n || 0); x.st = Math.max(x.st || 0, o.st || 0); if (!x.w && o.w) x.w = o.w; } }
  ['cards', 'printed', 'prog', 'boss', 'gbest'].forEach((f) => { m[f] = m[f] || {}; for (const k in older[f] || {}) m[f][k] = Math.max(+m[f][k] || 0, +older[f][k] || 0); });
  m.cardWord = Object.assign({}, older.cardWord || {}, m.cardWord || {});
  // 바다 탐험: 연 장소·보물 스티커·한정 친구는 합치고, 오늘 연 상자는 새 기록을 따라요
  if (older.ex || m.ex) { const a = m.ex || {}, o = older.ex || {}; const ex2 = Object.assign({}, o, a);
    ex2.un = Object.assign({}, o.un || {}, a.un || {}); ex2.got = Object.assign({}, o.got || {}, a.got || {});
    ex2.st = {}; for (const k of new Set([...Object.keys(o.st || {}), ...Object.keys(a.st || {})])) ex2.st[k] = [...new Set([...((o.st || {})[k] || []), ...((a.st || {})[k] || [])])];
    m.ex = ex2; }
  m.imported = Object.assign({}, older.imported || {}, m.imported || {});
  m.done = [...new Set([...(m.done || []), ...(older.done || [])])];
  const ser = new Set((m.spent || []).map((x) => x.serial)); m.spent = (m.spent || []).concat((older.spent || []).filter((x) => x && !ser.has(x.serial)));
  // 두 태블릿에서 같은 카드를 바꿨으면, 바꾼 장수는 마켓데이 카드 기록 수만큼이에요
  { const cnt = {}; (m.spent || []).forEach((x) => { if (x && x.id) cnt[x.id] = (cnt[x.id] || 0) + 1; }); m.printed = m.printed || {}; for (const k in cnt) m.printed[k] = Math.max(+m.printed[k] || 0, cnt[k]); }
  m.stats = m.stats || {}; for (const k in older.stats || {}) m.stats[k] = Math.max(m.stats[k] || 0, older.stats[k] || 0);
  const ord = (c) => (c ? c[0] * 100 + c[1] : -1);
  if (ord(older.cur) > ord(m.cur)) { m.cur = older.cur; m.lv = older.lv; m.day = older.day; }
  if (!sameLine) {
    // 서로 다른 태블릿에서 따로 쌓인 기록: 진주·블록·뽑은 횟수를 더해요 (처음 받은 몫은 한 번만)
    m.pearls = Math.max(0, (newer.pearls || 0) + (older.pearls || 0) - START.pearls);
    m.blocks = Math.max(0, (newer.blocks || 0) + (older.blocks || 0) - START.blocks);
    m.pulls = (newer.pulls || 0) + (older.pulls || 0);
    if (isleScore(older) > isleScore(newer)) { m.cells = older.cells; m.items = older.items; m.rot = older.rot; } // 더 많이 지은 섬을 남겨요
  }
  m.par = [...new Set([...(newer.par || []), ...(older.par || []), older.id])].filter((x) => x && x !== m.id).slice(-60);
  m.name = m.name || older.name;
  return m;
}

function backup(key, s) {
  if (!s) return;
  const k = BAK + key.replace('whaley-island-v2.', '') + '.' + today();
  if (localStorage.getItem(k)) return;
  wrj(k, s);
  // 학생마다 최근 3개만 남겨요
  const pre = BAK + key.replace('whaley-island-v2.', '') + '.'; const ks = [];
  for (let i = 0; i < localStorage.length; i++) { const x = localStorage.key(i); if (x && x.indexOf(pre) === 0) ks.push(x); }
  ks.sort().slice(0, -3).forEach((x) => { try { localStorage.removeItem(x); } catch (e) {} });
}

async function post(path, body) {
  const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json(); if (!d || !d.success) throw new Error((d && d.error) || path); return d;
}
// 서버 칸 읽기 → island만 합쳐서 → 다시 쓰기 (보카 진도의 다른 칸은 그대로)
async function pushIsland(code, local, adv) {
  const d = await post('/api/voca/login', { code });
  const prog = d.progress && typeof d.progress === 'object' ? d.progress : {};
  const merged = merge(prog.island, strip(local));
  // 섬 지도가 학생의 교재와 다른 교재로 되어 있으면 서버에 올리기 전에 바로잡아요
  // (이 태블릿의 보카 로그인 교재가 서버와 다르면 보카가 먼저 맞춰질 때까지 그대로 둬요)
  try { const mine = typeof PROFILE !== 'undefined' && PROFILE && String(PROFILE.studentId) === 'code-' + code; const li = (window.ISLAND_LEVELS || []).findIndex((l) => l.id === d.levelId);
    if (li >= 0 && window.fixLevelState && (!mine || PROFILE.levelId === d.levelId)) window.fixLevelState(merged, li, d.dayIdx || 0); } catch (e) {}
  prog.island = merged;
  let dayIdx = d.dayIdx || 0, moved = false;
  // 섬에서 충분히 공부해서 넘긴 진도: 같은 교재이고 서버 진도가 더 뒤일 때만 앞으로 옮겨요 (선생님이 바꾼 교재·진도는 그대로)
  if (adv && adv.lid && adv.lid === (d.levelId || '') && adv.to > dayIdx && adv.from <= dayIdx + 1) {
    prog.doneDays = Object.assign({}, prog.doneDays); for (let i = dayIdx; i < adv.to; i++) prog.doneDays[adv.lid + '|' + i] = 1;
    delete prog.partial; delete prog.reviewFrom;
    prog.lastAdvance = { date: (() => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); })(), from: adv.fromLabel || '', to: adv.label || '', steps: 1, src: 'island' };
    dayIdx = adv.to; prog.dayIdx = adv.to; prog._at = Date.now(); moved = true;
  }
  await post('/api/voca/save', { code, levelId: d.levelId || '', dayIdx, progress: prog });
  return { merged, server: d, moved, saved: { code, levelId: d.levelId || '', dayIdx, progress: prog } };
}

/* ── 지금 학생 ── */
const LEG = typeof CFG !== 'undefined' && CFG.legacy;
const CODE = (() => { try { return localStorage.getItem('swv.code') || ''; } catch (e) { return ''; } })();
const SIDNOW = typeof SID !== 'undefined' ? SID : '';
const myCode = SIDNOW.indexOf('code-') === 0 ? SIDNOW.slice(5) : (CODE && SIDNOW === 'code-' + CODE ? CODE : '');
const state = { pending: false, last: 0, timer: 0, ok: null, others: [], err: '' };

function applyMerged(m) {
  // 화면이 쓰는 S를 그대로 두고 안의 값만 바꿔요 (다른 모듈이 같은 S를 보고 있어서)
  const keep = { hall: S.hall, album: S.album, view: S.view, bsel: S.bsel, teacher: S.teacher, albumSeeded: S.albumSeeded };
  Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, m, keep);
  try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) {}
  try { hud(); if (typeof show === 'function' && typeof cur !== 'undefined' && !document.querySelector('#gm.on')) show(cur); } catch (e) {}
}
function same(a, b) { const f = (s) => JSON.stringify([s.friends, s.cards, s.pearls, s.blocks, s.prog, s.boss, s.done, s.cur, s.cells, s.items, s.printed, (s.spent || []).length]); return f(a) === f(b); }

async function syncNow() {
  if (!LEG || !myCode) return;
  if (state.pending) { state.again = true; return; }
  state.pending = true;
  try {
    ensureId(S);
    const adv = S.vocaAdv || null;
    const { merged, saved } = await pushIsland(myCode, S, adv); state.lastSrv = saved;
    if (adv && S.vocaAdv && S.vocaAdv.at === adv.at) delete S.vocaAdv; // 서버에 올렸으면 표시를 지워요
    if (!same(merged, S)) { backup(SKEY, JSON.parse(JSON.stringify(S))); applyMerged(Object.assign(merged, { savedAt: Math.max(merged.savedAt || 0, S.savedAt || 0) })); }
    // 보카가 들고 있는 진도 사본에도 island를 넣어 둬요 (보카가 저장할 때 같이 올라가게)
    // 서버의 보카 진도가 이 태블릿 것보다 새 것이면(다른 태블릿에서 공부함) 그것으로 바꿔 둬요 → 기존 게임들도 새 기록으로 이어서 해요
    const pk = 'swv.progress.' + SIDNOW, p = rdj(pk);
    if (saved && saved.progress && (!p || (+saved.progress._at || 0) > (+p._at || 0))) { const np = JSON.parse(JSON.stringify(saved.progress)); np.island = strip(S); wrj(pk, np); }
    else if (p) { p.island = strip(S); wrj(pk, p); }
    S.upAt = Date.now(); try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) {}
    state.ok = Date.now(); state.err = '';
  } catch (e) { state.err = String(e && e.message || e); }
  state.pending = false;
  if (state.again) { state.again = false; queue(); }
}
function queue() {
  if (!LEG || !myCode) return;
  clearTimeout(state.timer);
  const wait = Math.max(5000, 20000 - (Date.now() - state.last));
  state.timer = setTimeout(() => { state.last = Date.now(); syncNow(); }, wait);
}

/* ── 이 태블릿에 남은 다른 친구들의 섬 기록 올리기 ── */
async function rescueOthers() {
  const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(PREFIX) === 0 && k !== SKEY) keys.push(k); }
  const done = [];
  for (const k of keys) {
    const s = rdj(k); if (!s || typeof s !== 'object' || !s.cells) continue;
    if (s.upAt && (s.savedAt || 0) <= s.upAt) continue; // 이미 올렸어요
    const code = k.slice(PREFIX.length); if (!code) continue;
    try {
      backup(k, s); ensureId(s);
      await pushIsland(code, s);
      s.upAt = Date.now(); wrj(k, s); // 바꾸는 건 '올렸어요' 표시뿐이에요
      done.push({ name: s.name || code, ...sizeOf(s) });
    } catch (e) { state.err = String(e && e.message || e); }
    await new Promise((r) => setTimeout(r, 400));
  }
  state.others = done;
  return done;
}

/* ── 시작할 때 ── */
/* ── 나가기 전에 꼭 저장 ── */
const dirty = () => !!(S && (!S.upAt || (S.savedAt || 0) > S.upAt));
function flush(ms = 3500) { if (!LEG || !myCode || !dirty()) return Promise.resolve(); return Promise.race([syncNow(), new Promise((r) => setTimeout(r, ms))]); }
// 보카로 돌아가기·기존 게임으로 가기: 저장을 마치고(길어야 3.5초) 옮겨 가요
function flushThen(url) {
  if (!dirty() || !myCode) { location.href = url; return; }
  const ov = document.createElement('div'); ov.className = 'syncgate'; ov.innerHTML = '<div>☁️ 기록을 학원 서버에 저장하는 중이에요…</div>'; document.body.appendChild(ov);
  flush().then(() => { location.href = url; });
}
// 창을 그냥 닫을 때: 마지막으로 받은 서버 기록에 지금 섬을 합쳐서 한 번에 보내요 (keepalive)
function beaconSave() {
  try {
    if (!LEG || !myCode || !dirty() || !state.lastSrv) return;
    const sv = JSON.parse(JSON.stringify(state.lastSrv)); sv.progress.island = merge(sv.progress.island, strip(S));
    fetch(API + '/api/voca/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sv), keepalive: true }).catch(() => {});
  } catch (e) {}
}

async function boot() {
  if (!LEG) return;
  // 0) 서버 기록을 불러오는 동안은 잠깐 기다려요 (다른 태블릿에서 한 기록이 먼저 들어오게, 길어야 6초)
  let gate = null;
  if (myCode) { gate = document.createElement('div'); gate.className = 'syncgate'; gate.innerHTML = '<div>☁️ 내 기록을 불러오는 중이에요…</div>'; document.body.appendChild(gate); }
  const ungate = () => { if (gate) { gate.remove(); gate = null; } };
  setTimeout(() => { if (gate) { ungate(); if (typeof toast === 'function') toast('인터넷이 느려서 이 태블릿 기록으로 먼저 시작해요. 연결되면 자동으로 합쳐져요'); } }, 6000);
  // 1) 보카 로그인 때 받아 둔 서버 사본과 먼저 합쳐요 (인터넷이 늦어도 바로 보이게)
  if (myCode) {
    const p = rdj('swv.progress.' + SIDNOW);
    if (p && p.island && typeof p.island === 'object') {
      const m = merge(p.island, S);
      try { const li = (window.ISLAND_LEVELS || []).findIndex((l) => l.id === (PROFILE && PROFILE.levelId)); if (li >= 0 && window.fixLevelState) window.fixLevelState(m, li, +p.dayIdx || 0); } catch (e) {}
      if (!same(m, S)) { backup(SKEY, JSON.parse(JSON.stringify(S))); applyMerged(m); }
    }
    // 2) 서버와 합치기
    await syncNow();
    if (gate && state.err && typeof toast === 'function') toast('학원 서버에 연결하지 못해서 이 태블릿 기록으로 시작해요. 연결되면 자동으로 합쳐져요');
  }
  ungate();
  // 3) 다른 친구들 기록 구하기
  const r = await rescueOthers();
  if (r.length && typeof toast === 'function') toast(`이 태블릿에 남아 있던 친구 <b>${r.length}명</b>의 섬 기록을 학원 서버에 안전하게 올렸어요`);
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { beaconSave(); syncNow(); } });
addEventListener('pagehide', () => beaconSave());
// 오래 켜 두어도 1분마다 바뀐 기록이 있으면 저장해요
setInterval(() => { if (dirty() && !state.pending) syncNow(); }, 60000);

window.WISYNC = { flush, flushThen, dirty, merge, strip, queue, syncNow, now: () => { clearTimeout(state.timer); state.last = Date.now(); return syncNow(); }, rescueOthers, boot, state, isleScore, get code() { return myCode; } };
setTimeout(() => { boot().catch(() => {}); }, 300);
})();

/* ════════════════════════════════════════════════════════════════
   웨일리 아일랜드 — 유행 장르 학습게임 12종
   모든 게임은 고른 Day(또는 유닛)의 단어·문장으로 돌아가고, 맞힌 만큼 진주·블록을 줘요.
   index.html 의 공용 함수(LV, S, A, img, IMG, say, sfx, GS, shuffle, pick, rnd, esc, save, hud, show, toast,
   dIdx, bname, okWord, burst, rain, bigmsg)를 씁니다.
   ════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

/* ── 문제 만들기: Day 단어·문장에서 ── */
function QSrc(T) {
  const L = LV[T.li];
  const idxs = T.boss ? [1, 2, 3, 4, 5].map((d) => dIdx(T.vol, T.u, d)) : [T.i];
  const W = idxs.flatMap((i) => L.days[i][1]).filter((w) => w[0] && w[1]);
  const near = [];
  for (let k = -4; k <= 4; k++) { const d = L.days[idxs[0] + k]; if (d && k) near.push(...d[1].filter((w) => w[0] && w[1])); }
  const SS = idxs.flatMap((i) => L.days[i][2]).filter((s) => { const n = s[0].trim().split(/\s+/).length; return n >= 3 && n <= 8; });
  let bag = [], sbag = [], last = null;
  return {
    W, SS, L,
    next() { if (!bag.length) bag = shuffle(W); let w = bag.pop(); if (last && w[0] === last[0] && bag.length) { const x = bag.pop(); bag.unshift(w); w = x; } last = w; return w; },
    // w 와 겹치지 않는 다른 단어 n개 (영어 기준)
    others(w, n) { const seen = new Set([w[0].toLowerCase()]), out = []; for (const x of shuffle(W.concat(near))) { const k = x[0].toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(x); } if (out.length >= n) break; } while (out.length < n) out.push(pick(W)); return out; },
    spellWord() { for (let t = 0; t < 40; t++) { const w = this.next(); if (okWord(w[0]) && w[0].replace(/[^a-zA-Z]/g, '').length <= 8) return w; } return this.next(); },
    sentence() { if (!SS.length) return null; if (!sbag.length) sbag = shuffle(SS); return sbag.pop(); },
  };
}

/* ── 그리기 도우미 ── */
const F = (px) => `${Math.round(px)}px Jua, 'Apple SD Gothic Neo', sans-serif`;
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// 가운데 정렬 글자 상자. 상자의 너비를 돌려줘요.
function label(c, x, y, text, o = {}) {
  const sz = o.size || 22; c.font = F(sz); const tw = c.measureText(text).width; const pw = sz * 0.55, w = Math.max(o.minW || 0, tw + pw * 2), h = sz * 1.55;
  c.save(); if (o.alpha != null) c.globalAlpha = o.alpha;
  if (o.shadow !== false) { c.fillStyle = o.sh || 'rgba(0,0,0,.22)'; rr(c, x - w / 2, y - h / 2 + sz * 0.18, w, h, h / 2); c.fill(); }
  c.fillStyle = o.bg || '#fff'; rr(c, x - w / 2, y - h / 2, w, h, o.r != null ? o.r : h / 2); c.fill();
  if (o.stroke) { c.lineWidth = o.lw || 3; c.strokeStyle = o.stroke; c.stroke(); }
  c.fillStyle = o.fg || '#0A3A63'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + sz * 0.04);
  c.restore(); return w;
}
function bubble(c, x, y, r, col = '#7fd8ff', a = 1) {
  c.save(); c.globalAlpha = a;
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, col); g.addColorStop(1, shadeC(col, 0.7));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1.5, r * 0.06); c.beginPath(); c.arc(x, y, r * 0.82, -2.6, -1.7); c.stroke();
  c.restore();
}
function shadeC(hex, k) { if (hex[0] !== '#') return hex; const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function pic(c, p, x, y, h, o = {}) {
  const im = IMG[p] || img(p); if (!im || !im.complete || !im.naturalWidth) { bubble(c, x, y - h / 2, h * 0.4, '#5cc6ff'); return; }
  const w = (im.naturalWidth / im.naturalHeight) * h; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1); if (o.alpha != null) c.globalAlpha = o.alpha;
  c.drawImage(im, -w / 2, o.center ? -h / 2 : -h, w, h); c.restore();
}
function seaBg(c, W, H, t, top = '#7fdcff', bot = '#0b5fa8') {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.12; c.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) { const x = ((i * 0.23 + t * 0.01) % 1.2 - 0.1) * W; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W * 0.08, 0); c.lineTo(x + W * 0.25, H); c.lineTo(x + W * 0.12, H); c.closePath(); c.fill(); }
  c.restore();
  c.save(); c.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 18; i++) { const x = (i * 97.3) % W, y = H - (((t * 30 * (0.5 + (i % 5) * 0.2)) + i * 53) % (H + 40)); c.beginPath(); c.arc(x + Math.sin(t + i) * 6, y, 2 + (i % 4), 0, TAU); c.fill(); }
  c.restore();
}

/* ── 엔진 ── */
let G = null, raf = 0;
const ov = document.createElement('div');
ov.id = 'gm';
ov.innerHTML = `<canvas id="gmc"></canvas>
  <div class="gmtop"><button class="gmx" id="gmX" aria-label="나가기">✕</button>
    <div class="gmprompt" id="gmP"><button id="gmSay" aria-label="듣기">🔊</button><div><b id="gmPk"></b><small id="gmPs"></small></div></div>
    <div class="gmstat"><span id="gmLives"></span><span id="gmTime"></span><b id="gmScore">0</b></div></div>
  <div class="gmcombo" id="gmCombo"></div><div class="gmhint" id="gmHint"></div><div class="gmend" id="gmEnd"></div>`;
document.body.appendChild(ov);
const css = document.createElement('style');
css.textContent = `#gm{position:fixed;inset:0;z-index:58;display:none;background:#0b5fa8;touch-action:none}
#gm.on{display:block}#gmc{position:absolute;inset:0;width:100%;height:100%}
.gmtop{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none}
.gmtop>*{pointer-events:auto}
.gmx{width:48px;height:48px;border-radius:16px;background:rgba(6,40,67,.6);font-size:22px;color:#fff;flex:none}
.gmprompt{flex:1;display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;padding:6px 16px;border-radius:22px;background:rgba(255,255,255,.94);color:#0A3A63;box-shadow:0 5px 0 rgba(6,40,67,.3);max-width:720px;margin:0 auto}
.gmprompt button{width:44px;height:44px;border-radius:50%;font-size:22px;background:linear-gradient(#5cc6ff,#2a8fe6);flex:none;box-shadow:0 4px 0 #1a5fa8}
.gmprompt b{display:block;font-weight:400;font-size:clamp(22px,3.2vw,34px);line-height:1.1;text-align:center}
.gmprompt small{display:block;font-size:15px;color:#4b6b88;text-align:center}
.gmprompt.ok{animation:gmok .4s}.gmprompt.bad{animation:shake .4s;background:#ffe1e1}
@keyframes gmok{40%{transform:scale(1.06);background:#d9ffd3}}
.gmstat{display:flex;flex-direction:column;align-items:flex-end;gap:4px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35);flex:none;min-width:96px}
.gmstat b{font-weight:400;font-size:30px;line-height:1}.gmstat span{font-size:18px}
.gmcombo{position:absolute;right:16px;top:118px;color:#ffd75e;font-size:26px;text-shadow:0 3px 0 #b45b00;pointer-events:none}
.gmhint{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);color:#fff;font-size:17px;background:rgba(6,40,67,.55);padding:6px 14px;border-radius:14px;pointer-events:none;white-space:nowrap;transition:opacity .6s}
.gmend{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(3,15,35,.55)}
.gmend.on{display:flex}
.gmend .panel{width:min(520px,92%);padding:24px;text-align:center}
.gmend h2{margin:0;font-size:36px;font-weight:400;color:#0A3A63}
.gmend .big{font-size:56px;color:#ffb800;text-shadow:0 4px 0 #c47f00;margin:4px 0}
.gmend .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px}
@media (orientation:portrait){.gmtop{flex-wrap:wrap}.gmprompt{order:3;flex-basis:100%}.gmcombo{top:150px}}`;
document.head.appendChild(css);
const $g = (s) => ov.querySelector(s);
const cv = $g('#gmc'), cx = cv.getContext('2d');

function setPrompt(main, sub, w) {
  $g('#gmPk').textContent = main; $g('#gmPs').textContent = sub || '';
  $g('#gmSay').style.display = w ? '' : 'none'; $g('#gmSay').onclick = () => w && say(w[0], w[3]);
}
function flashPrompt(k) { const p = $g('#gmP'); p.classList.remove('ok', 'bad'); void p.offsetWidth; p.classList.add(k); }
function hudG() {
  $g('#gmScore').textContent = G.score;
  $g('#gmLives').textContent = G.lives < 50 ? '❤️'.repeat(Math.max(0, G.lives)) + '🤍'.repeat(Math.max(0, G.maxLives - G.lives)) : '';
  $g('#gmTime').textContent = G.time != null ? `⏱ ${Math.max(0, Math.ceil(G.time))}` : '';
  $g('#gmCombo').textContent = G.combo >= 3 ? `🔥 ${G.combo} 콤보` : '';
}
const api = {
  ask(w, mode) { // 새 문제
    G.cur = w; G.mode = mode || G.def.mode || 'ko';
    if (G.mode === 'listen') { setPrompt('소리를 듣고 찾아요', '🔊 버튼으로 다시 듣기', w); setTimeout(() => G && say(w[0], w[3]), 120); }
    else setPrompt(w[1], G.def.sub || '이 뜻의 영어를 찾아요', w);
  },
  good(x, y, o = {}) {
    G.ok++; G.n++; G.combo++; G.best = Math.max(G.best, G.combo);
    const p = Math.round((o.pts || 100) + Math.min(G.combo, 20) * 10); G.score += p;
    sfx('ok'); G.burst(x, y, ['#fff', '#ffd75e', '#9cf58d', '#7fd8ff'], 22); G.pop(x, y - 20, '+' + p, '#fff');
    if (G.combo === 5 || G.combo === 10 || G.combo === 20) { bigmsg(`${G.combo} 콤보!`); sfx('catch'); }
    if (o.say !== false && G.cur) say(G.cur[0], G.cur[3]);
    flashPrompt('ok'); hudG();
  },
  // 틀리면 점수가 깎여요: 아무거나 눌러서는 점수가 오르지 않게 (모든 게임의 원칙)
  bad(x, y, right, o = {}) {
    G.n++; G.miss++; G.combo = 0; if (!o.noLife) G.lives--; G.shake = 0.35; sfx('bad');
    const pen = o.penalty != null ? o.penalty : (G.def.penalty || 80); const lost = Math.min(G.score, pen); G.score -= lost;
    G.burst(x, y, ['#ff6b6b', '#ffb3b3', '#fff'], 14, 5); if (lost) G.pop(x, y + 10, '-' + lost, '#ff8a8a'); if (right) G.pop(x, y - 30, '정답: ' + right, '#ffe08a');
    // 짧은 시간에 연달아 틀리면 잠깐 멈춰요 (마구 누르기 막기)
    G.badT = (G.badT || []).filter((t) => G.t - t < 2.5); G.badT.push(G.t);
    if (G.badT.length >= 3 && !G.over) { G.lock = 1.6; G.badT = []; G.hint('천천히 보고 골라요! 마구 누르면 점수가 깎여요'); }
    flashPrompt('bad'); hudG(); if (G.lives <= 0) G.end();
  },
  burst(x, y, cols, n = 18, pw = 7) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = pw * (0.4 + Math.random()) * 60; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - pw * 20, life: 1, c: pick(cols), r: 3 + Math.random() * 5 }); } },
  pop(x, y, text, col) { G.texts.push({ x, y, text, col: col || '#fff', life: 1 }); },
  hint(t) { const h = $g('#gmHint'); h.textContent = t; h.style.opacity = 1; clearTimeout(h._t); h._t = setTimeout(() => (h.style.opacity = 0), 4200); },
  end() {
    if (G.over) return; G.over = true; const g = G;
    // 진주·블록·카드는 정확도에 따라: 70% 이상 다, 50% 이상 절반, 그 아래는 없음
    const accR = g.n ? g.ok / g.n : 0, kR = accR >= 0.7 ? 1 : accR >= 0.5 ? 0.5 : 0;
    // 진주는 게임 한 판에 많아야 25개 (하루 250개를 넘으면 30%만), 블록은 그대로
    const bl = Math.round(Math.min(40, g.ok) * kR);
    const pe = window.gainP ? window.gainP(Math.min(25, g.ok + Math.floor(g.score / 1000)), kR) : 0;
    S.blocks += bl; S.gbest = S.gbest || {}; const was = S.gbest[g.def.id] || 0; S.gbest[g.def.id] = Math.max(was, g.score);
    S.stats.ok += g.ok; S.stats.n += g.n;
    const ADVX = window.ISLAND_ADV; if (ADVX && g.T && !g.T.boss) ADVX.logPractice(g.T, g.ok, g.n);
    const advMsg = ADVX && g.T && !g.T.boss && accR >= 0.7 ? ADVX.tryAdvance(g.T) : '';
    const card = g.ok >= 5 && accR >= 0.7 && window.giveCard ? window.giveCard(1)[0] : null; save(); hud();
    const acc = g.n ? Math.round((g.ok / g.n) * 100) : 0;
    $g('#gmEnd').innerHTML = `<div class="panel"><h2>${g.score > was && g.score > 0 ? '🏆 최고 기록!' : '게임 끝!'}</h2><div class="big">${g.score}</div>
      <div style="color:#4b6b88;font-size:17px">${esc(g.def.name)} · 정답 ${g.ok}개 · 정확도 ${acc}% · 최고 콤보 ${g.best}${was ? ` · 이전 최고 ${was}` : ''}</div>
      <div class="gain"><div><svg viewBox="0 0 24 24"><use href="#iPearl"/></svg>+${pe} 진주</div><div><svg viewBox="0 0 24 24"><use href="#iBlock"/></svg>+${bl} 블록</div></div>
      ${card ? `<div class="goalmsg" style="background:#efe6ff;color:#4a2a9a">🎴 몬스터 카드 <b>${esc(card.c.name)}</b> (${WCARDS.RAR[card.c.rar].name}${card.isNew ? ', 새 카드' : ''})를 얻었어요!</div>` : `<div class="goalmsg">${accR < 0.5 ? '정확도가 50%보다 낮으면 진주를 받을 수 없어요. 천천히 맞혀 봐요!' : accR < 0.7 ? '정확도 70%를 넘기면 진주를 다 받고 몬스터 카드도 받아요' : '정답 5개 이상이면 몬스터 카드를 받아요'}</div>`}
      ${advMsg}
      <div class="row"><button class="b3 blue" id="gmAgain">다시 하기</button><button class="b3 gold" id="gmOther">다른 게임</button><button class="b3" id="gmOut">🗺️ 지도</button></div></div>`;
    $g('#gmEnd').classList.add('on'); sfx('win'); if (g.score > was && g.score > 0) rain(['#ffd75e', '#fff', '#7fd8ff'], 80);
    $g('#gmAgain').onclick = () => start(g.def.id, g.T); $g('#gmOther').onclick = () => { close(); openStage(g.T.li, g.T.stg || { vol: g.T.vol, u: g.T.u, d: g.T.d, i: g.T.i }); }; $g('#gmOut').onclick = () => { close(); S.view = [g.T.li, g.T.vol]; show('journey'); };
  },
};
function close() { cancelAnimationFrame(raf); G = null; ov.classList.remove('on'); $g('#gmEnd').classList.remove('on'); if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {} playMusic(); }
function size() { const d = devicePixelRatio || 1, W = innerWidth, H = innerHeight; if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d; } cx.setTransform(d, 0, 0, d, 0, 0); return [W, H]; }
function frame(ts) {
  if (!G) return; const dt = Math.min(0.05, (ts - (G.last || ts)) / 1000); G.last = ts;
  [G.W, G.H] = size(); step(G, dt, cx); raf = requestAnimationFrame(frame);
}
// 한 장면을 dt 만큼 움직이고 그려요 (시험할 때도 이 함수를 그대로 씁니다)
function step(g, dt, c) {
  if (g.lock > 0) g.lock -= dt;
  if (!g.over) { g.t += dt; if (g.time != null) { g.time -= dt; if (g.time <= 0) { g.time = 0; g.end(); } } g.def.update(g, dt); }
  c.save(); if (g.shake > 0) { g.shake -= dt; const k = g.shake * 18; c.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k); }
  g.def.draw(g, c);
  for (const p of g.parts) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4; c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
  g.parts = g.parts.filter((p) => p.life > 0);
  for (const s of g.texts) { s.y -= 50 * dt; s.life -= dt * 0.9; c.globalAlpha = Math.max(0, Math.min(1, s.life * 2)); c.font = F(28); c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(6,40,67,.8)'; c.strokeText(s.text, s.x, s.y); c.fillStyle = s.col; c.fillText(s.text, s.x, s.y); }
  g.texts = g.texts.filter((s) => s.life > 0); c.globalAlpha = 1; c.restore();
  if (g.time != null && Math.floor(g.time * 4) !== g._tq) { g._tq = Math.floor(g.time * 4); if (!g.headless) hudG(); }
}
function start(id, T) {
  const def = DEFS.find((d) => d.id === id); if (!def) return;
  cancelAnimationFrame(raf); $g('#gmEnd').classList.remove('on');
  const slow = LV[T.li].id === 'phonics' ? 0.72 : LV[T.li].id === 'lv240' ? 0.86 : 1;
  G = Object.assign({ def, T, Q: QSrc(T), t: 0, score: 0, ok: 0, n: 0, miss: 0, lock: 0, combo: 0, best: 0, lives: def.lives || 3, maxLives: def.lives || 3, time: def.time === undefined ? 75 : def.time,
    over: false, slow, parts: [], texts: [], shake: 0, ptr: { x: 0, y: 0, down: false }, W: innerWidth, H: innerHeight }, api);
  ov.classList.add('on'); [G.W, G.H] = size(); SND.music.stop(); [def.img, 'arcade/img/whale_swim.webp', 'arcade/img/whale_happy.webp', 'arcade/img/whale_sad.webp', 'arcade/img/whale_wow.webp', 'arcade/img/kidboat.webp', 'arcade/img/clown_happy.webp', 'arcade/img/bgLava.jpg', 'expedition/img/sub.webp'].forEach(img);
  def.init(G); hudG(); G.hint(def.how);
  raf = requestAnimationFrame(frame);
}
$g('#gmX').onclick = () => { if (!G) return; if (G.over) { close(); return; } G.end(); };

/* 입력: 탭, 끌기, 밀기(스와이프), 방향키 */
let down = null, trail = [];
cv.addEventListener('pointerdown', (e) => {
  if (!G || G.over) return; cv.setPointerCapture(e.pointerId);
  if (G.lock > 0) { down = null; return; } // 마구 누르다 잠깐 멈춘 동안
  const x = e.clientX, y = e.clientY; down = { x, y, t: performance.now() }; G.ptr = { x, y, down: true }; trail = [{ x, y, t: G.t }]; G.trail = trail;
  G.def.tap && G.def.tap(G, x, y);
});
cv.addEventListener('pointermove', (e) => { if (!G) return; G.ptr.x = e.clientX; G.ptr.y = e.clientY; if (down) { trail.push({ x: e.clientX, y: e.clientY, t: G.t }); if (trail.length > 14) trail.shift(); G.def.drag && G.def.drag(G, e.clientX, e.clientY); } });
cv.addEventListener('pointerup', (e) => {
  if (!G || !down) return; G.ptr.down = false; const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (Math.hypot(dx, dy) > 36 && G.def.swipe) G.def.swipe(G, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
  down = null; setTimeout(() => { trail = []; if (G) G.trail = []; }, 120);
});
addEventListener('keydown', (e) => {
  if (!G || G.over || !ov.classList.contains('on')) return;
  const k = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', ' ': 'SP', a: 'L', d: 'R', w: 'U', s: 'D' }[e.key];
  if (k) { e.preventDefault(); if (G.lock > 0) return; G.def.key && G.def.key(G, k); }
});

/* ════════════════ 게임 12종 ════════════════ */
const COLS = ['#ffd75e', '#9cf58d', '#ff9cbc', '#7fd8ff', '#c9a6ff', '#ffb36b'];
const DEFS = [

/* 1. 웨일리 대시 — 3갈래 러너 */
{ id: 'dash', name: '웨일리 대시', genre: '러너', img: 'arcade/img/whale_swim.webp', color: '#2a8fe6', how: '좌우로 밀거나 화면 왼쪽·오른쪽을 눌러 정답 문으로!',
  init(g) { g.lane = 1; g.px = 1; g.spd = 0.38 * g.slow; g.coins = []; g.newRow = () => { const w = g.Q.next(); g.ask(w); const o = shuffle([w, ...g.Q.others(w, 2)]); g.row = { z: 0, o, ans: o.indexOf(w), done: false }; }; g.newRow(); g.road = 0; },
  tap(g, x) { const t = x / g.W; g.lane = t < 0.36 ? 0 : t > 0.64 ? 2 : 1; sfx('jump'); },
  swipe(g, d) { if (d === 'L') g.lane = Math.max(0, g.lane - 1); if (d === 'R') g.lane = Math.min(2, g.lane + 1); },
  key(g, k) { this.swipe(g, k); sfx('jump'); },
  geo(g, z, lane) { const W = g.W, H = g.H, y0 = H * 0.24, y1 = H * 0.98, p = z * z * 0.7 + z * 0.3, s = 0.22 + 0.78 * p, rw = Math.min(W * 0.92, H * 1.25); return { x: W / 2 + (lane - 1) * (rw / 3) * s, y: y0 + (y1 - y0) * p, s, rw }; },
  update(g, dt) {
    g.px = lerp(g.px, g.lane, Math.min(1, dt * 14)); g.road += dt * g.spd * 4;
    const r = g.row; r.z += dt * g.spd;
    if (!r.done && r.z >= 0.86) { r.done = true; const p = this.geo(g, 0.86, g.lane); if (g.lane === r.ans) { g.good(p.x, p.y - 60); g.spd *= 1.035; } else g.bad(p.x, p.y - 60, r.o[r.ans][0]); }
    if (r.z > 1.05) g.newRow();
    if (Math.random() < dt * 1.2 && r.z > 0.15 && r.z < 0.6) g.coins.push({ z: 0, lane: rnd(3) });
    for (const cn of g.coins) { cn.z += dt * g.spd; if (!cn.got && cn.z > 0.84 && cn.z < 0.92 && Math.round(g.px) === cn.lane) { cn.got = true; g.score += 20; sfx('coin'); const p = this.geo(g, cn.z, cn.lane); g.burst(p.x, p.y - 30, ['#fff', '#e9e0ff'], 8, 4); } }
    g.coins = g.coins.filter((cn) => cn.z < 1.05 && !cn.got);
  },
  draw(g, c) {
    const { W, H } = g; const sky = c.createLinearGradient(0, 0, 0, H * 0.3); sky.addColorStop(0, '#8be6ff'); sky.addColorStop(1, '#3dbdf5'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1b8fd6'; c.fillRect(0, H * 0.24, W, H); // 바다
    for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(255,255,255,.25)'; const x = ((i * 0.17 + g.t * 0.02) % 1.1) * W; c.beginPath(); c.ellipse(x, H * 0.12 + (i % 3) * 18, 50, 14, 0, 0, TAU); c.fill(); }
    // 도로(모래길)
    const a = this.geo(g, 0, 1), b = this.geo(g, 1, 1);
    c.fillStyle = '#f7dd92'; c.beginPath(); c.moveTo(a.x - a.rw * a.s / 2, a.y); c.lineTo(a.x + a.rw * a.s / 2, a.y); c.lineTo(b.x + b.rw * b.s / 2, b.y); c.lineTo(b.x - b.rw * b.s / 2, b.y); c.closePath(); c.fill();
    for (let i = 0; i < 14; i++) { const z = ((i / 14 + g.road) % 1), z2 = Math.min(1, z + 0.03); for (const ln of [0.5, 1.5]) { const p = this.geo(g, z, ln), q = this.geo(g, z2, ln); c.strokeStyle = 'rgba(200,150,70,.55)'; c.lineWidth = 6 * p.s; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); } }
    for (let i = 0; i < 10; i++) { const z = ((i / 10 + g.road * 0.9) % 1); for (const sd of [-1, 1]) { const p = this.geo(g, z, 1 + sd * 1.9); c.fillStyle = i % 2 ? '#ff8fb1' : '#ffb36b'; c.beginPath(); c.ellipse(p.x, p.y, 22 * p.s, 12 * p.s, 0, 0, TAU); c.fill(); c.fillStyle = '#3fb34a'; c.fillRect(p.x - 3 * p.s, p.y - 40 * p.s, 6 * p.s, 40 * p.s); c.beginPath(); c.arc(p.x, p.y - 44 * p.s, 18 * p.s, 0, TAU); c.fill(); } }
    // 진주 동전
    for (const cn of g.coins) { const p = this.geo(g, cn.z, cn.lane); bubble(c, p.x, p.y - 26 * p.s, 14 * p.s, '#e9e0ff'); }
    // 정답 문 3개
    const r = g.row;
    for (let i = 0; i < 3; i++) { const p = this.geo(g, r.z, i), gw = (p.rw / 3) * p.s * 0.86, gh = 120 * p.s; const col = r.done ? (i === r.ans ? '#4fd65f' : '#ff7b7b') : COLS[i];
      c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(p.x - gw / 2, p.y - 4 * p.s, gw, 8 * p.s);
      c.strokeStyle = col; c.lineWidth = 10 * p.s; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x - gw / 2, p.y); c.lineTo(p.x - gw / 2, p.y - gh); c.quadraticCurveTo(p.x, p.y - gh - 30 * p.s, p.x + gw / 2, p.y - gh); c.lineTo(p.x + gw / 2, p.y); c.stroke();
      label(c, p.x, p.y - gh * 0.62, r.o[i][0], { size: Math.max(13, 30 * p.s), bg: '#fff', stroke: col, lw: 4 * p.s }); }
    // 웨일리
    const p = this.geo(g, 0.9, g.px); pic(c, 'arcade/img/whale_swim.webp', p.x, p.y + Math.sin(g.t * 9) * 4, 120 * p.s);
  } },

/* 2. 무한 계단 */
{ id: 'tower', name: '무한 계단', genre: '계단 오르기', img: 'arcade/img/whale_happy.webp', color: '#ff8a3d', time: null, lives: 3, penalty: 150, how: '정답 단어가 있는 쪽(왼쪽·오른쪽)을 눌러 한 칸씩 올라가요. 시간이 줄어들어요!',
  init(g) { g.steps = [{ x: 0 }]; g.k = 0; g.cam = 0; g.tl = 1; g.fall = 0; this.next(g); },
  next(g) { const w = g.Q.next(); g.ask(w); const dir = Math.random() < 0.5 ? -1 : 1; const last = g.steps[g.k].x; g.steps[g.k + 1] = { x: last + dir, w }; g.wrong = { x: last - dir, w: g.Q.others(w, 1)[0] }; },
  choose(g, dir) { if (g.fall > 0) return; const nx = g.steps[g.k + 1], ok = nx.x - g.steps[g.k].x === dir; const sx = g.W / 2 + dir * this.SW(g), sy = g.H * 0.6;
    if (ok) { g.k++; g.tl = Math.min(1, g.tl + 0.32); sfx('jump'); g.good(sx, sy - 40, { pts: 60 }); this.next(g); } else { g.fall = 0.6; g.bad(sx, sy - 40, nx.w[0]); this.next(g); } }, // 틀리면 같은 문제를 반대쪽으로 다시 찍어 맞히지 못하게 새 문제로
  SW(g) { return Math.min(g.W, g.H) * 0.12; },
  tap(g, x) { this.choose(g, x < g.W / 2 ? -1 : 1); }, key(g, k) { if (k === 'L') this.choose(g, -1); if (k === 'R') this.choose(g, 1); }, swipe(g, d) { this.key(g, d); },
  update(g, dt) { g.cam = lerp(g.cam, g.k, Math.min(1, dt * 10)); if (g.fall > 0) g.fall -= dt; const drain = (0.11 + Math.min(0.25, g.k * 0.004)) * g.slow; g.tl -= dt * drain; if (g.tl <= 0) { g.tl = 0.7; g.bad(g.W / 2, g.H * 0.5, g.steps[g.k + 1].w[0]); this.next(g); } },
  draw(g, c) {
    const { W, H } = g, SW = this.SW(g), SH = SW * 0.62; const sky = c.createLinearGradient(0, 0, 0, H); const hgt = Math.min(1, g.k / 80);
    sky.addColorStop(0, hgt > 0.5 ? '#2a1d6e' : '#6fd3ff'); sky.addColorStop(1, hgt > 0.5 ? '#6a3fd6' : '#bdf0ff'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { const y = ((i * 120 + g.cam * SH * 0.5) % (H + 100)) - 50; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse((i * 211) % W, y, 60, 18, 0, 0, TAU); c.fill(); }
    const baseX = W / 2 - (g.steps[g.k].x) * SW, baseY = H * 0.66 + g.cam * SH; // 카메라
    const blk = (x, y, top, side, txt, alpha = 1) => { c.globalAlpha = alpha; c.fillStyle = side; rr(c, x - SW / 2, y, SW, SH * 0.9, 8); c.fill(); c.fillStyle = top; rr(c, x - SW / 2, y - 6, SW, SH * 0.45, 8); c.fill(); if (txt) label(c, x, y - SH * 0.6, txt, { size: Math.max(14, SW * 0.24), stroke: '#0A3A63', lw: 2 }); c.globalAlpha = 1; };
    for (let i = Math.max(0, g.k - 6); i <= g.k; i++) { const s = g.steps[i]; blk(baseX + s.x * SW, baseY - i * SH, '#ffd75e', '#d99a1a'); }
    const nx = g.steps[g.k + 1]; if (nx) { blk(baseX + nx.x * SW, baseY - (g.k + 1) * SH, '#fff3c4', '#e0b44a', nx.w[0]); blk(baseX + g.wrong.x * SW, baseY - (g.k + 1) * SH, '#fff3c4', '#e0b44a', g.wrong.w[0]); }
    const me = g.steps[g.k]; const fy = g.fall > 0 ? (0.6 - g.fall) * 120 : 0;
    pic(c, g.fall > 0 ? 'arcade/img/whale_sad.webp' : 'arcade/img/whale_happy.webp', baseX + me.x * SW, baseY - g.k * SH - 4 + fy, SW * 1.25);
    // 시간 막대
    c.fillStyle = 'rgba(6,40,67,.55)'; rr(c, W * 0.2, H - 34, W * 0.6, 18, 9); c.fill(); c.fillStyle = g.tl < 0.3 ? '#ff5f5f' : '#9cf58d'; rr(c, W * 0.2, H - 34, W * 0.6 * g.tl, 18, 9); c.fill();
    label(c, W / 2, H * 0.9 - 40, `${g.k}층`, { size: 24, bg: 'rgba(6,40,67,.7)', fg: '#fff', shadow: false });
  } },

/* 3. 버블 슬래시 — 과일 썰기 장르 */
{ id: 'slash', name: '버블 슬래시', genre: '썰기', img: 'arcade/img/octo_wow.webp', color: '#ff5f93', how: '손가락으로 쓱! 정답 단어 버블만 베어요. 오답을 베면 하트가 줄어요',
  init(g) { g.bs = []; g.wave = 0.4; g.cuts = []; g.ask(g.Q.next()); },
  spawn(g) { const w = g.cur, list = shuffle([w, ...g.Q.others(w, 2 + (g.ok > 6 ? 1 : 0))]); list.forEach((x, i) => { const sx = g.W * (0.15 + Math.random() * 0.7); g.bs.push({ x: sx, y: g.H + 40, vx: (g.W / 2 - sx) * (0.2 + Math.random() * 0.4), vy: -(g.H * (1.05 + Math.random() * 0.25)) * 1.0, r: Math.min(g.W, g.H) * 0.085, w: x, ok: x === w, col: pick(COLS), delay: i * 0.25 }); }); },
  hit(g, b) { if (b.cut) return; b.cut = true; g.cuts.push({ x: b.x, y: b.y, r: b.r, col: b.col, vx: b.vx, vy: b.vy, life: 1 });
    if (b.ok) { g.good(b.x, b.y); g.bs.forEach((o) => (o.fade = true)); g.ask(g.Q.next()); g.wave = 0.7; } else g.bad(b.x, b.y, g.cur[0]); },
  tap(g, x, y) { for (const b of g.bs) if (!b.cut && b.delay <= 0 && Math.hypot(b.x - x, b.y - y) < b.r) { this.hit(g, b); break; } },
  drag(g) { const tr = g.trail; if (tr.length < 2) return; const a = tr[tr.length - 2], b2 = tr[tr.length - 1]; for (const b of g.bs) { if (b.cut || b.delay > 0) continue; const d = segDist(b.x, b.y, a.x, a.y, b2.x, b2.y); if (d < b.r) { sfx('whoosh'); this.hit(g, b); break; } } },
  update(g, dt) { g.wave -= dt; if (g.wave <= 0 && !g.bs.some((b) => !b.cut && !b.fade && b.y < g.H + 50)) { this.spawn(g); g.wave = 99; }
    for (const b of g.bs) { if (b.delay > 0) { b.delay -= dt; continue; } b.vy += g.H * 1.1 * dt * g.slow; b.x += b.vx * dt * g.slow; b.y += b.vy * dt * g.slow; }
    const before = g.bs.length; g.bs = g.bs.filter((b) => !(b.cut || b.y > g.H + 80 && b.vy > 0) && !(b.fade && b.y > g.H + 60)); if (g.bs.length !== before || !g.bs.length) { if (!g.bs.length) g.wave = Math.min(g.wave, 0.5); }
    if (g.bs.length && g.bs.every((b) => b.fade)) g.bs = g.bs.filter((b) => b.y < g.H + 60);
    for (const k of g.cuts) { k.life -= dt; k.vy += g.H * 1.2 * dt; k.y += k.vy * dt; } g.cuts = g.cuts.filter((k) => k.life > 0); },
  draw(g, c) { seaBg(c, g.W, g.H, g.t, '#ffb3d0', '#6a3fd6');
    for (const b of g.bs) { if (b.delay > 0) continue; bubble(c, b.x, b.y, b.r, b.col, b.fade ? 0.5 : 1); label(c, b.x, b.y, b.w[0], { size: Math.max(15, b.r * 0.42), bg: 'rgba(255,255,255,.92)', shadow: false }); }
    for (const k of g.cuts) { c.globalAlpha = k.life; for (const sd of [-1, 1]) { c.save(); c.translate(k.x + sd * (1 - k.life) * 60, k.y); c.rotate(sd * (1 - k.life) * 2); c.beginPath(); c.arc(0, 0, k.r, sd > 0 ? -Math.PI / 2 : Math.PI / 2, sd > 0 ? Math.PI / 2 : Math.PI * 1.5); c.fillStyle = k.col; c.fill(); c.restore(); } c.globalAlpha = 1; }
    const tr = g.trail || []; if (tr.length > 1) { c.lineCap = 'round'; for (let i = 1; i < tr.length; i++) { c.strokeStyle = `rgba(255,255,255,${i / tr.length})`; c.lineWidth = 3 + i * 1.2; c.beginPath(); c.moveTo(tr[i - 1].x, tr[i - 1].y); c.lineTo(tr[i].x, tr[i].y); c.stroke(); } }
  } },

/* 4. 샤크 서바이벌 — .io 키우기 */
{ id: 'shark', name: '샤크 서바이벌', genre: '.io 키우기', img: 'arcade/img/shark.webp', color: '#0b6fc2', time: 90, how: '손가락을 따라 헤엄쳐요. 정답 먹이를 먹으면 커지고, 큰 상어는 피해요!',
  init(g) { g.me = { x: g.W / 2, y: g.H * 0.6, r: 26, vx: 0, inv: 0 }; g.ptr.x = g.me.x; g.ptr.y = g.me.y; g.foe = { x: -100, y: g.H * 0.3, r: 60, a: 0 }; this.round(g); },
  round(g) { const w = g.Q.next(); g.ask(w); const list = [w, w, ...g.Q.others(w, 5)]; g.food = list.map((x) => this.place(g, x)); },
  place(g, w) { let x, y, t = 0; do { x = 60 + Math.random() * (g.W - 120); y = 150 + Math.random() * (g.H - 220); t++; } while (t < 20 && Math.hypot(x - g.me.x, y - g.me.y) < 160); return { x, y, w, ph: Math.random() * 6, r: Math.min(g.W, g.H) * 0.06 }; },
  key(g, k) { const d = 90; if (k === 'L') g.ptr.x = g.me.x - d; if (k === 'R') g.ptr.x = g.me.x + d; if (k === 'U') g.ptr.y = g.me.y - d; if (k === 'D') g.ptr.y = g.me.y + d; },
  update(g, dt) { const m = g.me; const dx = g.ptr.x - m.x, dy = g.ptr.y - m.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(d * 4, 340 * g.slow);
    m.vx = (dx / d) * sp; m.x = clamp(m.x + m.vx * dt, 20, g.W - 20); m.y = clamp(m.y + (dy / d) * sp * dt, 120, g.H - 20); m.inv -= dt;
    for (const f of g.food) { f.ph += dt; f.x += Math.sin(f.ph) * 10 * dt; f.y += Math.cos(f.ph * 0.8) * 8 * dt;
      if (Math.hypot(f.x - m.x, f.y - m.y) < m.r + f.r * 0.6) { if (f.w[0] === g.cur[0]) { m.r = Math.min(70, m.r + 4); g.good(f.x, f.y); this.round(g); return; } else { m.r = Math.max(20, m.r - 5); g.bad(f.x, f.y, g.cur[0]); Object.assign(f, this.place(g, f.w)); } } }
    const fo = g.foe; fo.a += dt; const tx = m.r > 55 ? -200 : m.x, ty = m.r > 55 ? g.H / 2 : m.y; const fd = Math.hypot(tx - fo.x, ty - fo.y) || 1, fs = (70 + g.t * 1.2) * g.slow;
    fo.x += ((tx - fo.x) / fd) * fs * dt; fo.y += ((ty - fo.y) / fd) * fs * dt; fo.vx = tx - fo.x;
    if (m.inv <= 0 && Math.hypot(fo.x - m.x, fo.y - m.y) < fo.r * 0.7 + m.r * 0.6) { m.inv = 1.8; m.r = Math.max(20, m.r - 6); g.bad(m.x, m.y, null); fo.x = Math.random() < 0.5 ? -120 : g.W + 120; fo.y = Math.random() * g.H; } },
  draw(g, c) { seaBg(c, g.W, g.H, g.t, '#2aa3e0', '#062843');
    for (const f of g.food) { bubble(c, f.x, f.y, f.r, '#9cf58d'); label(c, f.x, f.y, f.w[0], { size: Math.max(14, f.r * 0.45), bg: 'rgba(255,255,255,.92)', shadow: false }); }
    const fo = g.foe; pic(c, 'arcade/img/shark.webp', fo.x, fo.y, fo.r * 2.2, { center: true, flip: fo.vx < 0 }); c.fillStyle = 'rgba(255,60,60,.9)'; c.font = F(16); c.textAlign = 'center'; c.fillText('큰 상어!', fo.x, fo.y - fo.r * 1.2);
    const m = g.me; if (m.inv <= 0 || Math.floor(g.t * 10) % 2) pic(c, 'arcade/img/whale_swim.webp', m.x, m.y, m.r * 2.6, { center: true, flip: m.vx < 0 });
    c.fillStyle = 'rgba(6,40,67,.55)'; rr(c, 14, g.H - 44, 180, 30, 15); c.fill(); c.fillStyle = '#fff'; c.font = F(18); c.textAlign = 'left'; c.fillText(`크기 ${Math.round(m.r)}`, 28, g.H - 23);
  } },

/* 5. 바다 인베이더 — 슈팅 */
{ id: 'invaders', name: '바다 인베이더', genre: '슈팅', img: 'arcade/img/puffer.webp', color: '#3b2a9a', how: '내려오는 괴물 중 정답 괴물을 눌러 쏴요. 바닥에 닿으면 하트가 줄어요',
  init(g) { g.sx = g.W / 2; g.shots = []; g.booms = []; g.spd = 22; this.wave(g); },
  wave(g) { const w = g.Q.next(); g.ask(w); const list = shuffle([w, ...g.Q.others(w, 3)]); const arts = ['arcade/img/puffer.webp', 'arcade/img/jelly.webp', 'arcade/img/squid.webp', 'arcade/img/crab.webp'];
    g.en = list.map((x, i) => ({ x: g.W * (0.14 + i * 0.24), y: 130, w: x, art: arts[i], ph: Math.random() * 6, dead: 0 })); g.spd = (22 + g.ok * 1.6) * g.slow; },
  tap(g, x, y) { const e = g.en.find((o) => !o.dead && Math.hypot(o.x - x, o.y - y) < Math.min(g.W, g.H) * 0.09); if (!e) return; g.sx = e.x; sfx('whoosh'); g.shots.push({ x: e.x, y: g.H - 90, tx: e.x, ty: e.y, e, k: 0 }); },
  update(g, dt) { for (const e of g.en) { if (e.dead) { e.dead += dt; continue; } e.ph += dt; e.y += g.spd * dt; e.x += Math.sin(e.ph * 1.5) * 18 * dt; }
    if (g.en.some((e) => !e.dead && e.w[0] === g.cur[0] && e.y > g.H - 150)) { g.bad(g.W / 2, g.H - 160, g.cur[0]); this.wave(g); return; }
    for (const s of g.shots) { s.k += dt * 3.2; s.y = lerp(g.H - 90, s.e.y, s.k); s.x = lerp(s.x, s.e.x, s.k);
      if (s.k >= 1 && !s.hit) { s.hit = true; const e = s.e; if (e.w[0] === g.cur[0]) { e.dead = 0.01; g.booms.push({ x: e.x, y: e.y, t: 0 }); g.good(e.x, e.y); g.en.forEach((o) => { if (!o.dead) o.dead = 0.01; }); setTimeout(() => g && !g.over && this.wave(g), 500); } else { g.bad(e.x, e.y, g.cur[0]); g.spd *= 1.15; } } }
    g.shots = g.shots.filter((s) => !s.hit); for (const b of g.booms) b.t += dt; g.booms = g.booms.filter((b) => b.t < 0.6); },
  draw(g, c) { const { W, H } = g; c.fillStyle = '#0d0838'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { const x = (i * 137.5) % W, y = ((i * 71 + g.t * (20 + (i % 3) * 25)) % H); c.fillStyle = `rgba(255,255,255,${0.3 + (i % 3) * 0.25})`; c.fillRect(x, y, 2, 2); }
    c.strokeStyle = 'rgba(255,90,90,.45)'; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(0, H - 150); c.lineTo(W, H - 150); c.stroke(); c.setLineDash([]);
    const sz = Math.min(W, H) * 0.14;
    for (const e of g.en) { const a = e.dead ? Math.max(0, 1 - e.dead * 3) : 1; if (a <= 0) continue; pic(c, e.art, e.x, e.y, sz, { center: true, alpha: a }); label(c, e.x, e.y + sz * 0.62, e.w[0], { size: Math.max(15, sz * 0.2), alpha: a, bg: '#fff', stroke: '#ff5f93', lw: 2 }); }
    for (const s of g.shots) { c.fillStyle = '#ffd75e'; c.beginPath(); c.arc(s.x, s.y, 8, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,215,94,.4)'; c.beginPath(); c.arc(s.x, s.y + 14, 5, 0, TAU); c.fill(); }
    for (const b of g.booms) { c.fillStyle = `rgba(255,200,60,${1 - b.t / 0.6})`; c.beginPath(); c.arc(b.x, b.y, 20 + b.t * 160, 0, TAU); c.fill(); }
    pic(c, 'expedition/img/sub.webp', lerp(W / 2, g.sx, 0.6), H - 30, sz * 0.75);
  } },

/* 6. 산호성 디펜스 — 타워 디펜스 */
{ id: 'defense', name: '산호성 디펜스', genre: '타워 디펜스', img: 'arcade/img/seal_wow.webp', color: '#2fa36b', time: 90, lives: 5, mode: 'none', how: '괴물에 적힌 뜻을 보고, 아래 영어 단어를 눌러 막아요!',
  init(g) { g.en = []; g.spawn = 0.5; g.beams = []; g.btn = []; setPrompt('괴물이 산호성으로 와요!', '괴물에 적힌 뜻의 영어 단어를 눌러요', null); },
  path(g, d) { const { W, H } = g; const pts = [[-0.05, 0.32], [0.3, 0.32], [0.3, 0.62], [0.62, 0.62], [0.62, 0.4], [0.86, 0.4]]; const segs = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const a = [pts[i - 1][0] * W, pts[i - 1][1] * H], b = [pts[i][0] * W, pts[i][1] * H], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l }); tot += l; }
    if (d == null) return { segs, tot }; let r = d * tot; for (const s of segs) { if (r <= s.l) return [lerp(s.a[0], s.b[0], r / s.l), lerp(s.a[1], s.b[1], r / s.l)]; r -= s.l; } return [pts[5][0] * W, pts[5][1] * H]; },
  btns(g) { const alive = g.en.filter((e) => !e.dead).sort((a, b) => b.d - a.d); const ws = []; for (const e of alive) if (!ws.some((w) => w[0] === e.w[0])) ws.push(e.w); const pool = ws.slice(0, 2); const fill = g.Q.others(pool[0] || g.Q.W[0], 4).filter((x) => !pool.some((p) => p[0] === x[0]));
    g.btn = shuffle(pool.concat(fill).slice(0, 4)); },
  tap(g, x, y) { const bw = g.W / 4; if (y < g.H - 110) return; const i = Math.floor(x / bw), w = g.btn[i]; if (!w) return; if (g.cool > 0) return;
    const tgt = g.en.filter((e) => !e.dead && e.w[0] === w[0]).sort((a, b) => b.d - a.d)[0];
    if (tgt) { tgt.dead = 0.01; const [ex, ey] = this.path(g, tgt.d); g.beams.push({ x: ex, y: ey, t: 0 }); g.cur = tgt.w; g.good(ex, ey); } else { g.cur = null; g.cool = 0.5; g.bad(i * bw + bw / 2, g.H - 120, null); }
    this.btns(g); },
  update(g, dt) { if (g.cool > 0) g.cool -= dt; g.spawn -= dt; if (g.spawn <= 0) { const w = g.Q.next(); g.en.push({ d: 0, w, sp: (0.045 + g.t * 0.0006) * g.slow, art: pick(['arcade/img/jelly.webp', 'arcade/img/puffer.webp', 'arcade/img/squid.webp']) }); g.spawn = Math.max(1.6, 3.6 - g.t * 0.025) / g.slow; this.btns(g); }
    for (const e of g.en) { if (e.dead) { e.dead += dt; continue; } e.d += e.sp * dt; if (e.d >= 1) { e.dead = 0.01; const [x, y] = this.path(g, 1); g.cur = e.w; g.bad(x, y, e.w[0]); this.btns(g); } }
    g.en = g.en.filter((e) => !e.dead || e.dead < 0.4); for (const b of g.beams) b.t += dt; g.beams = g.beams.filter((b) => b.t < 0.35); if (!g.btn.length) this.btns(g); },
  draw(g, c) { const { W, H } = g; c.fillStyle = '#7fd8a8'; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,140,80,.25)'; c.beginPath(); c.arc((i * 173) % W, (i * 97) % H, 6 + (i % 5) * 3, 0, TAU); c.fill(); }
    const P = this.path(g); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#f7dd92'; c.lineWidth = Math.min(W, H) * 0.1; c.beginPath(); P.segs.forEach((s, i) => { if (!i) c.moveTo(...s.a); c.lineTo(...s.b); }); c.stroke();
    c.strokeStyle = 'rgba(200,150,70,.5)'; c.lineWidth = 3; c.setLineDash([12, 12]); c.beginPath(); P.segs.forEach((s, i) => { if (!i) c.moveTo(...s.a); c.lineTo(...s.b); }); c.stroke(); c.setLineDash([]);
    const [cx0, cy] = this.path(g, 1), ks = Math.min(1, W / 900), cx_ = Math.min(cx0, W - 104 * ks - 6); c.save(); c.translate(cx_, cy); c.scale(ks, ks);
    c.fillStyle = '#ff8fb1'; rr(c, -10, -90, 110, 120, 18); c.fill(); c.fillStyle = '#ffd75e'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(i * 36, -90); c.lineTo(18 + i * 36, -130); c.lineTo(36 + i * 36, -90); c.fill(); } label(c, 45, -30, '산호성', { size: 18 });
    pic(c, 'expedition/img/hero.webp', 45, 40, 80); c.restore();
    const sz = Math.min(W, H) * 0.1;
    for (const e of g.en) { const [x, y] = this.path(g, e.d), a = e.dead ? 1 - e.dead / 0.4 : 1; pic(c, e.art, x, y, sz, { center: true, alpha: a }); label(c, x, y - sz * 0.75, e.w[1], { size: Math.max(14, sz * 0.24), alpha: a, bg: '#fff3c4', stroke: '#d99a1a', lw: 2 }); }
    for (const b of g.beams) { c.strokeStyle = `rgba(120,230,255,${1 - b.t / 0.35})`; c.lineWidth = 8; c.beginPath(); c.moveTo(cx_ + 45 * ks, cy - 60 * ks); c.lineTo(b.x, b.y); c.stroke(); }
    const bw = W / 4; g.btn.forEach((w, i) => { c.fillStyle = ['#fff3c4', '#dbfbd5', '#ffe1ec', '#e1f6ff'][i]; rr(c, i * bw + 8, H - 100, bw - 16, 84, 20); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; rr(c, i * bw + 8, H - 24, bw - 16, 8, 4); c.fill(); c.fillStyle = '#0A3A63'; c.font = F(Math.min(30, bw * 0.15)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w[0], i * bw + bw / 2, H - 58); });
  } },

/* 7. 웨일리 비트 — 리듬 */
{ id: 'beat', name: '웨일리 비트', genre: '리듬', img: 'arcade/img/clown_happy.webp', color: '#c23a8f', time: 70, how: '정답 단어 노트가 선에 닿을 때 그 줄을 탁! 오답 노트는 그냥 보내요',
  init(g) { g.bpm = 100 * g.slow; g.notes = []; g.beat = 0; g.next = 1.2; g.hits = []; g.need = 3; g.ask(g.Q.next()); g.opts = shuffle([g.cur, ...g.Q.others(g.cur, 3)]); },
  lane(g, x) { return clamp(Math.floor((x - g.W * 0.1) / (g.W * 0.2)), 0, 3); },
  tap(g, x) { this.hit(g, this.lane(g, x)); }, key(g, k) { const m = { L: 0, D: 1, U: 2, R: 3 }; if (k in m) this.hit(g, m[k]); },
  hit(g, ln) { const ly = g.H * 0.78; const cand = g.notes.filter((n) => n.lane === ln && !n.done).sort((a, b) => Math.abs(a.y - ly) - Math.abs(b.y - ly))[0];
    const lx = g.W * 0.1 + ln * g.W * 0.2 + g.W * 0.1; g.hits.push({ x: lx, t: 0 });
    if (!cand || Math.abs(cand.y - ly) > g.H * 0.09) { g.bad(lx, ly - 30, null, { noLife: true, penalty: 40 }); return; }
    cand.done = true; if (cand.w[0] === g.cur[0]) { const perf = Math.abs(cand.y - ly) < g.H * 0.035; g.good(lx, ly - 30, { pts: perf ? 150 : 100, say: false }); g.pop(lx, ly - 70, perf ? 'PERFECT' : 'GOOD', perf ? '#ffd75e' : '#9cf58d'); this.tick(g, 1); if (--g.need <= 0) { say(g.cur[0], g.cur[3]); g.need = 3; g.ask(g.Q.next()); g.opts = shuffle([g.cur, ...g.Q.others(g.cur, 3)]); } }
    else g.bad(lx, ly - 30, g.cur[0]); },
  tick(g, k) { const ac = SND.ctx && SND.ctx(); if (!ac || g.headless) return; GS.t(k ? 880 : 70, ac.currentTime, k ? 0.12 : 0.18, k ? 'triangle' : 'sine', k ? 0.1 : 0.35, k ? 1320 : 40); },
  update(g, dt) { const spb = 60 / g.bpm; g.next -= dt; if (g.next <= 0) { g.next += spb; g.beat++; this.tick(g, 0); if (!g.headless && g.beat % 2 === 0) { const ac = SND.ctx && SND.ctx(); if (ac) GS.t(6000, ac.currentTime, 0.03, 'square', 0.02); }
      if (g.beat % 2 === 0 || Math.random() < 0.3) { const isAns = Math.random() < 0.5; const w = isAns ? g.cur : pick(g.opts.filter((o) => o[0] !== g.cur[0])); g.notes.push({ lane: rnd(4), y: -40, w }); } }
    const sp = (g.H * 0.78 + 40) / (spb * 4); for (const n of g.notes) { n.y += sp * dt; if (!n.done && n.y > g.H * 0.78 + g.H * 0.09) { n.done = true; if (n.w[0] === g.cur[0]) { g.combo = 0; g.pop(g.W * 0.2 + n.lane * g.W * 0.2, g.H * 0.74, 'MISS', '#ffb3b3'); } } }
    g.notes = g.notes.filter((n) => n.y < g.H + 60 && !(n.done && n.hitFade)); for (const h of g.hits) h.t += dt; g.hits = g.hits.filter((h) => h.t < 0.25); },
  draw(g, c) { const { W, H } = g; const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2b0a4a'); bg.addColorStop(1, '#7a1d6e'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const pulse = 1 - ((g.next / (60 / g.bpm)) % 1); for (let i = 0; i < 4; i++) { const x = W * 0.1 + i * W * 0.2; c.fillStyle = `rgba(255,255,255,${0.05 + (i % 2) * 0.03})`; c.fillRect(x + 4, 0, W * 0.2 - 8, H); }
    const ly = H * 0.78; c.fillStyle = `rgba(255,215,94,${0.5 + pulse * 0.5})`; c.fillRect(W * 0.1, ly - 4, W * 0.8, 8);
    for (const h of g.hits) { c.fillStyle = `rgba(255,255,255,${0.5 - h.t * 2})`; c.fillRect(h.x - W * 0.1 + 4, 0, W * 0.2 - 8, H); }
    for (const n of g.notes) { if (n.done && n.y > ly + 10) continue; const x = W * 0.1 + n.lane * W * 0.2 + W * 0.1; const col = ['#ff5f93', '#ffd75e', '#5cc6ff', '#9cf58d'][n.lane]; c.globalAlpha = n.done ? 0.25 : 1;
      c.fillStyle = col; rr(c, x - W * 0.085, n.y - 26, W * 0.17, 52, 16); c.fill(); c.fillStyle = '#fff'; rr(c, x - W * 0.085, n.y - 26, W * 0.17, 16, 10); c.globalAlpha *= 0.4; c.fill(); c.globalAlpha = n.done ? 0.25 : 1;
      c.fillStyle = '#2b0a4a'; c.font = F(Math.min(24, W * 0.03)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n.w[0], x, n.y + 2); c.globalAlpha = 1; }
    pic(c, 'arcade/img/clown_happy.webp', W * 0.05, H * 0.95 - pulse * 10, Math.min(110, H * 0.16));
    ['←', '↓', '↑', '→'].forEach((k, i) => { c.fillStyle = 'rgba(255,255,255,.35)'; c.font = F(18); c.textAlign = 'center'; c.fillText(k, W * 0.2 + i * W * 0.2, ly + 34); });
    c.fillStyle = '#ffd75e'; c.font = F(18); c.textAlign = 'center'; c.fillText(`이 뜻 노트를 ${g.need}번 더!`, W / 2, ly + 62);
  } },

/* 8. 플래피 웨일 */
{ id: 'flappy', name: '플래피 웨일', genre: '플래피', img: 'arcade/img/whale_wow.webp', color: '#36b4f5', how: '화면을 톡톡 눌러 헤엄쳐요. 정답이 적힌 구멍으로 지나가요!',
  init(g) { g.y = g.H / 2; g.vy = 0; g.cols = []; g.cd = 1; g.inv = 0; },
  tap(g) { g.vy = -g.H * 0.75; sfx('jump'); }, key(g, k) { if (k === 'SP' || k === 'U') this.tap(g); },
  update(g, dt) { g.vy += g.H * 1.9 * dt; g.y += g.vy * dt; if (g.y > g.H - 40) { g.y = g.H - 40; g.vy = -g.H * 0.5; } if (g.y < 130) { g.y = 130; g.vy = 0; } g.inv -= dt;
    g.cd -= dt; if (g.cd <= 0 && !g.cols.some((c2) => !c2.passed)) { const w = g.Q.next(); g.ask(w); const o = shuffle([w, g.Q.others(w, 1)[0]]); g.cols.push({ x: g.W + 60, o, ans: o.indexOf(w), passed: false }); g.cd = 0.6; }
    const sp = g.W * 0.24 * g.slow * (1 + Math.min(0.5, g.ok * 0.02)); const px = g.W * 0.25;
    for (const c2 of g.cols) { c2.x -= sp * dt; const gap = this.gaps(g); if (!c2.passed && c2.x < px) { c2.passed = true; const i = g.y < g.H * 0.5 + 40 ? 0 : 1; const inGap = Math.abs(g.y - gap[i]) < gap.h / 2;
        if (inGap && i === c2.ans) g.good(px, g.y); else { g.bad(px, g.y, c2.o[c2.ans][0]); g.inv = 1; } } }
    g.cols = g.cols.filter((c2) => c2.x > -100); },
  gaps(g) { const top = 130, bot = g.H - 20, h = (bot - top) * 0.3; const r = [top + (bot - top) * 0.27, top + (bot - top) * 0.73]; r.h = h; return r; },
  draw(g, c) { const { W, H } = g; seaBg(c, W, H, g.t, '#a8ecff', '#2a8fe6'); const gap = this.gaps(g), cw = Math.min(110, W * 0.1);
    for (const c2 of g.cols) { c.fillStyle = '#ff8fb1'; const segs = [[0, gap[0] - gap.h / 2], [gap[0] + gap.h / 2, gap[1] - gap.h / 2], [gap[1] + gap.h / 2, H]];
      for (const [a, b] of segs) { rr(c, c2.x - cw / 2, a, cw, b - a, 18); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, c2.x - cw / 2 + 8, a + 6, 12, Math.max(0, b - a - 12), 6); c.fill(); c.fillStyle = '#ff8fb1'; }
      for (let i = 0; i < 2; i++) label(c, c2.x, gap[i], c2.o[i][0], { size: Math.min(28, W * 0.028), bg: c2.passed ? (i === c2.ans ? '#b9ffb0' : '#ffd0d0') : '#fff', stroke: '#0A3A63', lw: 2 }); }
    const rot = clamp(g.vy / g.H, -0.5, 0.8); if (g.inv <= 0 || Math.floor(g.t * 10) % 2) pic(c, 'arcade/img/whale_wow.webp', W * 0.25, g.y, Math.min(90, H * 0.13), { center: true, rot }); } },

/* 9. 스펠링 스네이크 */
{ id: 'snake', name: '스펠링 스네이크', genre: '스네이크', img: 'arcade/img/crab_happy.webp', color: '#4f9e47', time: 90, mode: 'none', how: '밀거나 방향키로 방향을 바꿔요. 글자를 순서대로 먹어 단어를 완성해요',
  init(g) { const port = g.H > g.W; g.cols = port ? 11 : 18; g.rows = port ? 15 : 10; g.body = [[4, 4], [3, 4], [2, 4]]; g.dir = [1, 0]; g.nd = [1, 0]; g.acc = 0; this.word(g); },
  word(g) { const w = g.Q.spellWord(); g.cur = w; g.target = [...w[0]].filter((ch) => /[a-zA-Z]/.test(ch)).map((ch) => ch.toLowerCase()); g.pos = 0;
    setPrompt(w[1], this.prog(g), w); g.items = []; g.target.forEach((ch) => this.drop(g, ch)); 'zq'.split('').concat(shuffle('bdfgkmpvx'.split('')).slice(0, 2)).slice(0, 2).forEach((ch) => this.drop(g, ch, true)); },
  prog(g) { return g.target.map((ch, i) => (i < g.pos ? ch : '_')).join(' '); },
  drop(g, ch, decoy) { for (let t = 0; t < 99; t++) { const x = rnd(g.cols), y = rnd(g.rows); if (!g.body.some((b) => b[0] === x && b[1] === y) && !g.items.some((it) => it.x === x && it.y === y)) { g.items.push({ x, y, ch, decoy }); return; } } },
  turn(g, d) { const m = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[d]; if (!m) return; if (m[0] === -g.dir[0] && m[1] === -g.dir[1]) return; g.nd = m; },
  swipe(g, d) { this.turn(g, d); }, key(g, k) { this.turn(g, k); },
  tap(g, x, y) { const L = this.lay(g), h = g.body[0]; const hx = L.ox + (h[0] + 0.5) * L.cs, hy = L.oy + (h[1] + 0.5) * L.cs; const dx = x - hx, dy = y - hy; if (g.dir[0]) this.turn(g, dy < 0 ? 'U' : 'D'); else this.turn(g, dx < 0 ? 'L' : 'R'); },
  lay(g) { const cs = Math.min((g.W - 20) / g.cols, (g.H - 150) / g.rows); return { cs, ox: (g.W - cs * g.cols) / 2, oy: 130 + (g.H - 140 - cs * g.rows) / 2 }; },
  update(g, dt) { g.acc += dt; const st = 0.19 / g.slow; if (g.acc < st) return; g.acc -= st; g.dir = g.nd;
    const h = g.body[0]; const nx = (h[0] + g.dir[0] + g.cols) % g.cols, ny = (h[1] + g.dir[1] + g.rows) % g.rows;
    if (g.body.slice(0, -1).some((b) => b[0] === nx && b[1] === ny)) { g.body = g.body.slice(0, 3); g.bad(this.lay(g).ox + nx * this.lay(g).cs, this.lay(g).oy + ny * this.lay(g).cs, null); return; }
    g.body.unshift([nx, ny]); const it = g.items.find((i) => i.x === nx && i.y === ny); const L = this.lay(g), px = L.ox + (nx + 0.5) * L.cs, py = L.oy + (ny + 0.5) * L.cs;
    if (it) { g.items = g.items.filter((i) => i !== it);
      if (it.ch === g.target[g.pos]) { g.pos++; sfx('pop'); g.score += 30; g.burst(px, py, ['#fff', '#9cf58d'], 8, 4); $g('#gmPs').textContent = this.prog(g);
        if (g.pos >= g.target.length) { g.good(px, py, { pts: 120 + g.target.length * 15 }); this.word(g); } return; }
      g.body.pop(); if (g.body.length > 3) g.body.pop(); g.bad(px, py, g.target[g.pos]); this.drop(g, it.ch, it.decoy); return; }
    g.body.pop(); },
  draw(g, c) { const { W, H } = g; c.fillStyle = '#2f7d3a'; c.fillRect(0, 0, W, H); const L = this.lay(g);
    for (let y = 0; y < g.rows; y++) for (let x = 0; x < g.cols; x++) { c.fillStyle = (x + y) % 2 ? '#8fde84' : '#7fd473'; c.fillRect(L.ox + x * L.cs, L.oy + y * L.cs, L.cs, L.cs); }
    for (const it of g.items) { const x = L.ox + (it.x + 0.5) * L.cs, y = L.oy + (it.y + 0.5) * L.cs; bubble(c, x, y, L.cs * 0.46, it.ch === g.target[g.pos] ? '#ffd75e' : '#fff3c4'); c.fillStyle = '#0A3A63'; c.font = F(L.cs * 0.6); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.ch, x, y + 1); }
    g.body.forEach((b, i) => { const x = L.ox + (b[0] + 0.5) * L.cs, y = L.oy + (b[1] + 0.5) * L.cs; c.fillStyle = i ? (i % 2 ? '#5cc6ff' : '#3aa6f0') : '#2a8fe6'; c.beginPath(); c.arc(x, y, L.cs * (i ? 0.42 : 0.5), 0, TAU); c.fill(); });
    const h = g.body[0]; pic(c, 'arcade/img/whale.webp', L.ox + (h[0] + 0.5) * L.cs, L.oy + (h[1] + 0.5) * L.cs, L.cs * 1.3, { center: true, flip: g.dir[0] < 0 });
    label(c, W / 2, H - 22, this.prog(g), { size: 22, bg: 'rgba(6,40,67,.75)', fg: '#fff', shadow: false });
  } },

/* 10. 짝꿍 팡 */
{ id: 'pairs', name: '짝꿍 팡', genre: '짝 맞추기', img: 'arcade/img/star.webp', color: '#ff9a3d', time: 60, lives: 99, mode: 'none', how: '영어 카드와 뜻 카드를 차례로 눌러 짝을 맞춰요. 빠를수록 콤보!',
  init(g) { g.tiles = []; g.sel = null; const used = new Set(); for (let i = 0; i < 8; i++) this.addPair(g, used); g.tiles = shuffle(g.tiles); g.tiles.forEach((t, i) => { t.i = i; t.ax = t.i; }); setPrompt('짝꿍을 찾아 팡팡!', '영어와 뜻을 이어요', null); },
  addPair(g, used) { const onBoard = new Set(g.tiles.map((x) => x.w[0].toLowerCase())); const okW = (x) => !onBoard.has(x[0].toLowerCase()) && !g.tiles.some((y) => y.w[1] === x[1]);
    let w = null; for (let t = 0; t < 20 && !w; t++) { const c2 = g.Q.next(); if (okW(c2)) w = c2; } if (!w) w = g.Q.others(g.tiles[0] ? g.tiles[0].w : g.Q.W[0], 12).find(okW) || g.Q.next(); g.tiles.push({ w, en: true, pop: 0 }, { w, en: false, pop: 0 }); },
  lay(g) { const port = g.H > g.W, cols = port ? 4 : 4, rows = 4, gw = Math.min(g.W - 30, (g.H - 150) * (port ? 0.9 : 1.6)), gh = Math.min(g.H - 150, gw / (port ? 0.9 : 1.6)); return { cols, rows, x0: (g.W - gw) / 2, y0: 130 + (g.H - 140 - gh) / 2, cw: gw / cols, ch: gh / rows }; },
  tap(g, x, y) { const L = this.lay(g); const ci = Math.floor((x - L.x0) / L.cw), ri = Math.floor((y - L.y0) / L.ch); if (ci < 0 || ri < 0 || ci >= L.cols || ri >= L.rows) return; const t = g.tiles.find((q) => q.i === ri * L.cols + ci && !q.pop); if (!t) return;
    if (!g.sel) { g.sel = t; sfx('click'); return; } if (g.sel === t) { g.sel = null; return; }
    const a = g.sel; g.sel = null; const px = L.x0 + (ci + 0.5) * L.cw, py = L.y0 + (ri + 0.5) * L.ch;
    if (a.w[0] === t.w[0] && a.en !== t.en) { a.pop = t.pop = 0.01; g.cur = a.w; g.good(px, py, { pts: 80 }); g.time = Math.min(60, g.time + 1.5); setTimeout(() => this.refill(g, a, t), 350); }
    else { a.bad = t.bad = 0.4; g.time = Math.max(0, g.time - 2); g.bad(px, py, null, { noLife: true }); } },
  refill(g, a, b) { if (!g || g.over) return; const slots = [a.i, b.i]; g.tiles = g.tiles.filter((q) => q !== a && q !== b); this.addPair(g); const nw = g.tiles.slice(-2);
    const others = shuffle(g.tiles.filter((q) => !nw.includes(q))); const swap = others[0]; // 새 카드 하나는 다른 자리와 바꿔서 붙어 있지 않게
    nw[0].i = slots[0]; nw[1].i = swap ? swap.i : slots[1]; if (swap) swap.i = slots[1]; },
  update(g, dt) { for (const t of g.tiles) { if (t.pop) t.pop += dt; if (t.bad) t.bad = Math.max(0, t.bad - dt); t.ax = t.ax == null ? t.i : lerp(t.ax, t.i, Math.min(1, dt * 10)); } },
  draw(g, c) { const { W, H } = g; seaBg(c, W, H, g.t, '#ffe9a6', '#ff9a3d'); const L = this.lay(g);
    for (const t of g.tiles) { const ci = t.i % L.cols, ri = Math.floor(t.i / L.cols); const x = L.x0 + ci * L.cw + 6, y = L.y0 + ri * L.ch + 6, w = L.cw - 12, h = L.ch - 12; const s = t.pop ? Math.max(0, 1 - t.pop * 3) : 1; if (s <= 0) continue;
      c.save(); c.translate(x + w / 2 + (t.bad ? Math.sin(t.bad * 60) * 6 : 0), y + h / 2); c.scale(s, s);
      c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, -w / 2, -h / 2 + 6, w, h, 18); c.fill(); c.fillStyle = t.en ? '#e1f6ff' : '#fff3c4'; rr(c, -w / 2, -h / 2, w, h, 18); c.fill();
      if (g.sel === t) { c.lineWidth = 6; c.strokeStyle = '#ff5f93'; c.stroke(); }
      c.fillStyle = '#0A3A63'; c.textAlign = 'center'; c.textBaseline = 'middle'; const txt = t.en ? t.w[0] : t.w[1]; let fs = Math.min(h * 0.32, w * 0.2); c.font = F(fs); while (c.measureText(txt).width > w * 0.9 && fs > 11) { fs -= 1; c.font = F(fs); } c.fillText(txt, 0, 2);
      c.font = F(13); c.fillStyle = t.en ? '#2a8fe6' : '#c47f00'; c.fillText(t.en ? 'English' : '뜻', 0, -h / 2 + 14); c.restore(); } } },

/* 11. 단어 낚시 */
{ id: 'fish', name: '단어 낚시', genre: '낚시', img: 'arcade/img/kidboat.webp', color: '#1789d8', mode: 'listen', how: '소리를 듣고 그 단어를 단 물고기를 눌러 낚아요. 황금 물고기는 점수 3배!',
  init(g) { g.fish = []; g.hook = null; this.round(g); },
  round(g) { const w = g.Q.next(); g.ask(w, Math.random() < 0.5 ? 'listen' : 'ko'); const list = shuffle([w, ...g.Q.others(w, 4)]); const arts = ['arcade/img/clown.webp', 'arcade/img/puffer.webp', 'arcade/img/seahorse.webp', 'arcade/img/squid.webp', 'arcade/img/jelly.webp'];
    g.fish = list.map((x, i) => ({ x: Math.random() * g.W, y: g.H * (0.42 + i * 0.11), dir: Math.random() < 0.5 ? -1 : 1, sp: (50 + Math.random() * 60) * g.slow, w: x, art: arts[i], gold: x === w && Math.random() < 0.15 })); },
  tap(g, x, y) { if (g.hook) return; const sz = Math.min(g.W, g.H) * 0.1; const f = g.fish.find((o) => Math.abs(o.x - x) < sz && Math.abs(o.y - y) < sz * 0.8); if (!f) return; g.hook = { f, k: 0, x: f.x, up: false }; sfx('splash'); },
  update(g, dt) { for (const f of g.fish) { if (g.hook && g.hook.f === f && g.hook.k > 0.5) continue; f.x += f.dir * f.sp * dt; if (f.x < -60) f.dir = 1; if (f.x > g.W + 60) f.dir = -1; }
    const h = g.hook; if (h) { h.k += dt * 2.2; if (h.k >= 1 && !h.done) { h.done = true; const f = h.f; if (f.w[0] === g.cur[0]) { h.up = true; g.good(f.x, f.y, { pts: f.gold ? 300 : 100 }); if (f.gold) bigmsg('황금 물고기!'); } else { g.bad(f.x, f.y, g.cur[0]); f.dir *= -1; f.sp *= 2.5; } }
      if (h.k >= 1.8) { const ok = h.up; g.hook = null; if (ok) this.round(g); } } },
  draw(g, c) { const { W, H } = g; const sky = c.createLinearGradient(0, 0, 0, H * 0.32); sky.addColorStop(0, '#ffd8a8'); sky.addColorStop(1, '#9fe3ff'); c.fillStyle = sky; c.fillRect(0, 0, W, H * 0.32); seaBgPart(c, W, H, g.t);
    const bx = W * 0.5, by = H * 0.32; pic(c, 'arcade/img/kidboat.webp', bx, by + 18 + Math.sin(g.t * 2) * 4, Math.min(150, H * 0.2));
    const sz = Math.min(W, H) * 0.1; for (const f of g.fish) { pic(c, f.art, f.x, f.y, sz, { center: true, flip: f.dir < 0 }); if (f.gold) { c.fillStyle = 'rgba(255,215,64,.35)'; c.beginPath(); c.arc(f.x, f.y, sz * 0.7, 0, TAU); c.fill(); } label(c, f.x, f.y - sz * 0.62, f.w[0], { size: Math.max(14, sz * 0.22), bg: f.gold ? '#ffe27a' : '#fff' }); }
    const h = g.hook; const rodX = bx + 50, rodY = by - 40; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(rodX, rodY);
    if (h) { const k = Math.min(1, h.k), back = h.k > 1 ? (h.k - 1) / 0.8 : 0; const tx = lerp(rodX, h.f.x, k), ty = lerp(rodY, h.f.y, k) - (h.up ? back * (h.f.y - rodY) : back * (h.f.y - rodY)); c.lineTo(tx, ty); c.stroke(); if (h.up && back > 0) { h.f.x = tx; h.f.y = ty; } }
    else { c.lineTo(rodX + Math.sin(g.t) * 10, by + 30); c.stroke(); } } },

/* 12. 용암 점프 — 점프맵 */
{ id: 'obby', name: '용암 점프', genre: '점프맵', img: 'arcade/img/turtle_happy.webp', color: '#d94b1f', mode: 'none', how: '다음에 올 말(글자)이 적힌 발판을 눌러 점프! 틀리면 용암에 빠져요',
  init(g) { g.x = 0; g.cam = 0; g.jump = null; g.fallT = 0; this.task(g); },
  task(g) { const s = g.Q.sentence(); if (s && Math.random() < 0.85) { g.toks = s[0].trim().split(/\s+/); g.cur = [s[0], s[1], '', s[2]]; } else { const w = g.Q.spellWord(); g.toks = [...w[0]].filter((ch) => /[a-zA-Z]/.test(ch)).map((ch) => ch.toLowerCase()); g.cur = w; g.letters = true; }
    g.letters = !s || g.toks.join('') === g.cur[0].replace(/[^a-zA-Z]/g, '').toLowerCase(); g.p = 0; setPrompt(g.cur[1], this.prog(g), g.cur); this.plats(g); },
  prog(g) { return g.toks.map((t, i) => (i < g.p ? t : g.letters ? '_' : '___')).join(' '); },
  plats(g) { const right = g.toks[g.p]; const pool = g.letters ? shuffle('abcdefghijklmnoprstuwy'.split('').filter((x) => x !== right)) : shuffle(g.Q.SS.flatMap((s) => s[0].split(/\s+/)).concat(g.toks).filter((x) => x !== right)); const o = shuffle([right, pool[0], pool[1] || pool[0]]); g.pl = o.map((t, i) => ({ t, row: i, ok: t === right })); },
  lay(g) { const st = Math.min(g.W, g.H) * 0.28; return { st, rows: [g.H * 0.38, g.H * 0.56, g.H * 0.74], pw: st * 0.7 }; },
  tap(g, x, y) { if (g.jump || g.fallT > 0) return; const L = this.lay(g), nx = g.W * 0.25 + L.st; for (const p of g.pl) { const py = L.rows[p.row]; if (Math.abs(x - nx) < L.pw * 0.7 && Math.abs(y - py) < L.st * 0.35) { g.jump = { p, k: 0, fy: g.y || L.rows[1], ty: py }; sfx('jump'); return; } } },
  update(g, dt) { const L = this.lay(g); if (g.y == null) g.y = L.rows[1]; g.cam = lerp(g.cam, 0, dt * 8);
    if (g.jump) { g.jump.k += dt * 2.6; if (g.jump.k >= 1) { const p = g.jump.p; g.jump = null; const px = g.W * 0.25 + L.st;
        if (p.ok) { g.y = L.rows[p.row]; g.cam = L.st; g.p++; g.score += 40; sfx('pop'); g.burst(px, g.y, ['#fff', '#ffd75e'], 10, 4); $g('#gmPs').textContent = this.prog(g);
          if (g.p >= g.toks.length) { g.good(px, g.y - 40, { pts: 100 + g.toks.length * 20 }); this.task(g); } else this.plats(g); }
        else { g.fallT = 1; g.fallY = L.rows[p.row]; g.bad(px, g.fallY, p.ok ? null : g.toks[g.p]); p.broken = true; } } }
    if (g.fallT > 0) { g.fallT -= dt * 1.2; if (g.fallT <= 0) this.plats(g); } },
  draw(g, c) { const { W, H } = g; const im = IMG['arcade/img/bgLava.jpg'] || img('arcade/img/bgLava.jpg'); if (im && im.complete && im.naturalWidth) c.drawImage(im, 0, 0, W, H); else { c.fillStyle = '#3a0d0d'; c.fillRect(0, 0, W, H); }
    c.fillStyle = 'rgba(20,0,0,.35)'; c.fillRect(0, 0, W, H); const L = this.lay(g);
    const lava = c.createLinearGradient(0, H * 0.86, 0, H); lava.addColorStop(0, '#ff9a2e'); lava.addColorStop(1, '#d42a0f'); c.fillStyle = lava; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, H * 0.88 + Math.sin(x / 40 + g.t * 3) * 8); c.lineTo(W, H); c.fill();
    for (let i = 0; i < 6; i++) { const x = (i * 211 + g.t * 30) % W, k = (g.t * 0.7 + i * 0.37) % 1; c.fillStyle = `rgba(255,220,120,${1 - k})`; c.beginPath(); c.arc(x, H * 0.9 - k * 30, 6 * (1 - k) + 2, 0, TAU); c.fill(); }
    const meX = W * 0.25 - g.cam; const plat = (x, y, t, col, a = 1) => { c.globalAlpha = a; c.fillStyle = '#6b4a3a'; rr(c, x - L.pw / 2, y, L.pw, 22, 8); c.fill(); c.fillStyle = col; rr(c, x - L.pw / 2, y - 8, L.pw, 16, 8); c.fill(); if (t) label(c, x, y - 34, t, { size: Math.max(16, L.st * 0.15), bg: '#fff', stroke: '#d94b1f', lw: 2 }); c.globalAlpha = 1; };
    plat(meX, g.y, null, '#7fdc6f');
    if (g.pl) for (const p of g.pl) plat(W * 0.25 + L.st - g.cam, L.rows[p.row], p.t, p.broken ? '#ff7b7b' : '#ffd75e', p.broken ? Math.max(0, g.fallT) : 1);
    let wx = meX, wy = g.y; if (g.jump) { const j = g.jump, k = j.k; wx = lerp(meX, W * 0.25 + L.st - g.cam, k); wy = lerp(j.fy, j.ty, k) - Math.sin(k * Math.PI) * L.st * 0.5; }
    if (g.fallT > 0) { wx = W * 0.25 + L.st - g.cam; wy = g.fallY + (1 - g.fallT) * H * 0.4; }
    pic(c, g.fallT > 0 ? 'arcade/img/whale_sad.webp' : 'arcade/img/whale_happy.webp', wx, wy - 6, L.st * 0.45);
    label(c, W / 2, H - 30, this.prog(g), { size: Math.min(26, W * 0.03), bg: 'rgba(6,40,67,.8)', fg: '#fff', shadow: false });
  } },
];

function seaBgPart(c, W, H, t) { const g = c.createLinearGradient(0, H * 0.32, 0, H); g.addColorStop(0, '#36b4f5'); g.addColorStop(1, '#073f74'); c.fillStyle = g; c.fillRect(0, H * 0.32, W, H); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 16) c.lineTo(x, H * 0.32 + Math.sin(x / 30 + t * 2) * 4); c.stroke(); }
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1; const k = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1); return Math.hypot(px - (ax + k * dx), py - (ay + k * dy)); }

window.WGAMES = { list: DEFS, start, close, step, _G: () => G, QSrc };
})();

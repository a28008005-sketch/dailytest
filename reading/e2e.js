/* 화면 점검: node reading/e2e.js [스크린샷 폴더] */
const { chromium } = require('playwright'); const path = require('path'); const assert = require('assert');
const { DAYS, choicesOf, miniChoicesOf } = require('./content.js'); const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/^https?:/, (r) => r.abort()); /* 인터넷 글꼴 없이도 떠야 한다 */
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const url = 'file://' + path.join(__dirname, 'index.html');
  const shot = async (n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert(w <= 0, n + ' 가로 넘침 ' + w); if (out) await p.screenshot({ path: `${out}/${n}.png` }); };
  const a = (n) => p.click(`[data-a="${n}"]`), opt = async (i) => { await p.click(`.opts [data-i="${i}"]`); };
  const text = () => p.innerText('#view'), st = () => p.evaluate(() => JSON.parse(localStorage.getItem('gorae-reading-v1')));
  const right = (d, i) => choicesOf(d, i).indexOf(DAYS[d].qs[i].c[0]), wrongs = (d, i) => [0, 1, 2, 3].filter((x) => x !== right(d, i));
  const words = async () => { for (let i = 0; i < 5; i++) await p.click(`[data-a="open"][data-i="${i}"]`); };
  await p.goto(url); await shot('1-home'); assert(await p.isDisabled('.days li:nth-child(2) button'));
  await p.click('.go'); assert(await p.isDisabled('[data-a="toread"]')); await words(); await shot('2-words'); await a('toread'); await shot('3-read'); await a('toquiz');
  // 1번: 혼자 정답
  await opt(right(0, 0)); await a('check'); assert((await text()).includes('혼자 힘으로 풀었어요')); await shot('4-right'); await a('next');
  // 2번: 한 번 틀림 → 엉뚱한 문장 → 근거 → 정답
  await opt(wrongs(0, 1)[0]); await a('check'); assert(!(await p.$('[data-a="check"]')), '근거 전에는 다시 못 고름'); assert(!(await p.$('.opts .o')), '정답 노출');
  await p.click('.find [data-s="0"]'); assert.equal((await st()).cur.hints, 2); await a('ko'); await shot('5-evid');
  await p.reload(); await p.click('.go'); assert.equal((await st()).cur.phase, 'evid', '새로 열어도 이어서');
  await p.click('.find [data-s="3"]'); await shot('6-second'); await opt(right(0, 1)); await a('check'); await a('next');
  // 3번: 두 번 틀림 → 쉬운 문제 정답
  let w = wrongs(0, 2); await opt(w[0]); await a('check'); for (const s of [0, 1, 2]) await p.click(`.find [data-s="${s}"]`);
  assert((await st()).cur.phase === 'pick'); await opt(w[1]); await a('check'); assert((await text()).includes('쉬운 문제로')); assert(!(await text()).includes('flew high'), '정답 노출');
  await opt(miniChoicesOf(0, 2).indexOf(DAYS[0].qs[2].mini[2][0])); await a('mini'); await shot('7-mini'); await a('next');
  // 4번: 쉬운 문제도 두 번 틀림 → 선생님 표시
  w = wrongs(0, 3); await opt(w[0]); await a('check'); await p.click('.find [data-s="7"]'); await opt(w[1]); await a('check');
  for (const x of [0, 1, 2].filter((x) => miniChoicesOf(0, 3)[x] !== DAYS[0].qs[3].mini[2][0])) { await opt(x); await a('mini'); }
  assert.deepEqual((await st()).flags, ['0-3']); await a('next');
  await a('hint'); await opt(right(0, 4)); await a('check'); await a('next');
  let s = await st(); assert.deepEqual(s.days[0].res, ['solo', 'hint', 'later', 'later', 'hint']); await shot('8-done'); await p.click('#home');
  assert((await text()).includes('내일 열려요')); assert(await p.isDisabled('.days li:nth-child(2) button'));
  // 다음 날
  await p.evaluate(() => { const k = 'gorae-reading-v1', s = JSON.parse(localStorage.getItem(k)); s.days[0].doneAt = '2020-01-01'; s.review.forEach((r) => r.since = '2020-01-01'); localStorage.setItem(k, JSON.stringify(s)); });
  await p.reload(); await a('review'); await opt(right(0, 2)); await a('check'); await a('next');
  w = wrongs(0, 3); await opt(w[0]); await a('check'); await p.click('.find [data-s="7"]'); await opt(w[1]); await a('check'); await opt(miniChoicesOf(0, 3).indexOf(DAYS[0].qs[3].mini[2][0])); await a('mini'); await a('next');
  s = await st(); assert.equal(s.review.length, 0); assert.deepEqual(s.flags, ['0-3']); await p.click('#teacher'); await shot('9-teacher');
  // 7일 모두: 정답으로 끝까지
  await a('all'); await p.click('#home');
  for (let d = 1; d < 7; d++) { await p.click(`.days [data-d="${d}"]`); await words(); await a('toread'); await a('toquiz'); for (let i = 0; i < 5; i++) { await opt(right(d, i)); await a('check'); await a('next'); } assert((await text()).includes(`${d + 1}일차를 마쳤어요`)); await p.click('#home'); }
  assert((await text()).includes('7일 항해를 마쳤어요')); await shot('10-all');
  await p.click('#teacher'); await a('wipe'); await a('wipe'); assert.deepEqual((await st()).days, {});
  if (out) { await p.setViewportSize({ width: 1200, height: 800 }); await p.click('#home'); await shot('w1-home'); await p.emulateMedia({ colorScheme: 'dark' }); await p.click('.go'); await words(); await a('toread'); await a('toquiz'); await opt(wrongs(0, 0)[0]); await a('check'); await shot('w2-dark');
    await p.goto('file://' + path.join(__dirname, 'review.html')); await p.setViewportSize({ width: 390, height: 844 }); await shot('r'); }
  assert.deepEqual(errs, []); console.log('화면 점검 모두 통과'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

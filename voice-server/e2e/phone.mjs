// 실제 브라우저로: 체험 화면 → 휴대폰 채점기 내려받기 → 5개 읽기 → 서버 채점 없이 점수가 나오는지, 얼마나 빠른지
import { chromium } from 'playwright';
const [,, base, voice] = process.argv;
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + voice, '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ['microphone'] });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text().slice(0, 300)); }); p.on('requestfailed', r => console.log('reqfail:', r.url().slice(0, 120), r.failure() && r.failure().errorText));
let serverAssess = 0;
await p.route('https://hello-world.a28008005.workers.dev/**', r => {
  if (r.request().url().includes('/api/speak/assess')) { serverAssess++; return r.fulfill({ json: { success: false, error: 'server-should-not-be-used' } }); }
  return r.fulfill({ status: 404, body: '' });
});
await p.goto(base + '/speak/?sample=1');
// 채점기는 앱을 열 때가 아니라 '출발'을 누를 때 켜진다 (홈 화면을 가볍게)
await p.waitForFunction(() => { const b = document.querySelector('#bStart'); return b && !b.disabled && !document.querySelector('#vHome').hidden; }, null, { timeout: 30000 });
const t0 = Date.now();
await p.click('#bStart');
await p.waitForFunction(() => PS.ready || PS.failed, null, { timeout: 120000 });
console.log('phone scorer:', await p.textContent('#phoneNote'), 'in', Date.now() - t0, 'ms', '| err:', await p.evaluate(() => PS.err || ''));
if (!await p.evaluate(() => PS.ready)) { await b.close(); process.exit(1); }
for (let i = 0; i < 5; i++) {
  await p.waitForFunction(() => { const b = document.querySelector('#micBtn'); return b && !b.disabled && b.className === 'micbtn' && !document.querySelector('#vRead').hidden; }, null, { timeout: 30000 });
  await p.click('#micBtn');
  await p.waitForFunction(() => document.querySelector('#micBtn').className === 'micbtn' && !document.querySelector('#resBox').hidden, null, { timeout: 30000 });
  const s = Date.now();
  try { await p.waitForFunction(() => !/채점 중/.test(document.querySelector('#resMsg').textContent), null, { timeout: 60000 }); }
  catch (e) { console.log('TIMEOUT state', await p.evaluate(() => JSON.stringify({ ps: { ready: PS.ready, failed: PS.failed, err: PS.err, pending: Object.keys(PS.cb).length }, res: S && S.res.map(r => ({ t: r.tries, p: r.pending, last: r.last && { pending: r.last.pending, s: r.last.scores, no: r.last.noScore } })) }))); throw e; }
  const st = await p.evaluate(i => { const r = S.res[i]; return JSON.stringify({ last: r.last && { s: r.last.scores, w: (r.last.words || []).map(w => w.w + ':' + w.acc + ':' + w.err), no: r.last.noScore } }); }, i);
  console.log(`item ${i + 1}: ${await p.textContent('#rTarget')} -> shown "${await p.textContent('#resScore')}" (${Date.now() - s} ms after recording) ${st}`);
  await p.click('#bNext');
}
await p.waitForSelector('#vDone:not([hidden])', { timeout: 60000 });
console.log('done:', await p.textContent('#dBig'), '| server assess calls:', serverAssess, '| errors:', errs);
await b.close();
if (serverAssess) process.exit(1);

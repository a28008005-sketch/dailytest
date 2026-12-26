/* 설치 안내 점검: node reading/install-e2e.js [스크린샷 폴더] */
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'); const out = process.argv[2];
const T = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0].replace('/reading/', ''); f = path.join(__dirname, f || 'index.html'); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b); }); });
srv.listen(0, async () => { const url = `http://localhost:${srv.address().port}/reading/`; const b = await chromium.launch(); const and = devices['Pixel 7'], ip = devices['iPhone 14'];
  const see = async (name, dev, ua, must, ev) => { const { defaultBrowserType, ...d } = dev; const c = await b.newContext({ ...d, userAgent: d.userAgent + ua }); await c.route(/fonts\./, (r) => r.abort()); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url);
    if (ev) await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.asked = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
    const t = await p.innerText('#inst'); assert(t.includes(must), name + ': ' + t); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' 넘침'); if (out) await p.screenshot({ path: `${out}/i-${name}.png` });
    if (ev) { await p.click('[data-a="install"]'); await p.waitForSelector('text=설치했어요'); assert(await p.evaluate(() => window.asked)); }
    assert.deepEqual(errs, []); return [c, p]; };
  await see('android', and, '', '바로가기 설치하기', true); await see('android-menu', and, '', '홈 화면에 추가'); await see('iphone', ip, '', '공유 버튼'); await see('kakao', and, ' KAKAOTALK 11.0', '크롬으로 열기'); await see('kakao-ip', ip, ' KAKAOTALK 11.0', 'Safari로 열기'); await see('insta-ip', ip, ' Instagram 300', url);
  // 설치 조건과 인터넷 끊김
  const [c, p] = await see('offline', and, '', '홈 화면에 추가'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload();
  const cdp = await c.newCDPSession(p); const e = await cdp.send('Page.getInstallabilityErrors'); console.log('설치 조건 오류:', JSON.stringify(e.installabilityErrors)); const m = await cdp.send('Page.getAppManifest'); assert.deepEqual(m.errors, []);
  await c.setOffline(true); await p.reload(); assert((await p.innerText('#view')).includes('1일차'), '오프라인'); console.log('설치 안내 점검 모두 통과'); await b.close(); srv.close();
});
process.on('unhandledRejection', (e) => { console.error(e); process.exit(1); });

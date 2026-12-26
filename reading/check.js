/* 내용 점검: node reading/check.js — 빠진 칸, 근거 번호, 힌트에 정답이 그대로 들어갔는지 확인 */
const { DAYS, SPOTS, choicesOf, miniChoicesOf } = require('./content.js');
let bad = 0; const no = (m) => { bad++; console.log('✗ ' + m); };
const has = (t, a) => (' ' + t.toLowerCase().replace(/[^a-z ]/g, ' ') + ' ').replace(/ +/g, ' ').includes(' ' + a.toLowerCase().replace(/[^a-z ]/g, '').trim() + ' ');
const count = {}; let n = 0; const m = [0, 0, 0];
if (SPOTS.length !== 35) no('SPOTS 길이 ' + SPOTS.length);
DAYS.forEach((D, d) => {
  const s = D.text.flat(); if (D.words.length !== 5 || D.qs.length !== 5) no(`${d + 1}일 개수`);
  console.log(`\n${d + 1}일 ${D.title} — ${s.join(' ').split(/\s+/).length}단어`);
  D.qs.forEach((q, i) => { n++; const id = `${d + 1}-${i + 1}`;
    if (new Set(q.c).size !== 4 || q.h.length !== 3 || !q.why || q.mini.length !== 5 || new Set(q.mini[2]).size !== 3) no(id + ' 형식');
    q.ev.forEach((e) => { if (!s[e]) no(id + ' 근거 번호 ' + e); });
    q.h.forEach((h, k) => { if (h.length !== 2 || !h[0] || !h[1]) no(id + ' 힌트'); if (has(h[0] + ' ' + h[1], q.c[0])) no(`${id} 힌트${k + 1}에 정답 노출`); });
    if (has(q.mini[3], q.mini[2][0])) no(id + ' 쉬운 문제 힌트에 정답 노출');
    const at = choicesOf(d, i).indexOf(q.c[0]); count[at] = (count[at] || 0) + 1; m[miniChoicesOf(d, i).indexOf(q.mini[2][0])]++;
    console.log(`  ${id} [${q.s}] ${q.c[0]}  ← ${q.ev.map((e) => s[e]).join(' | ').slice(0, 150)}`);
  });
});
console.log('\n문제', n, '정답 자리', count, '쉬운 문제 자리', m, bad ? `문제 ${bad}건` : '이상 없음'); process.exit(bad ? 1 : 0);

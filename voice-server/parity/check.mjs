// 휴대폰 채점기(JS)가 서버 엔진(파이썬)과 같은 점수를 내는지 확인
import fs from 'node:fs';
import { createRequire } from 'node:module';
import * as ort from 'onnxruntime-web';
const require = createRequire(import.meta.url);
const WS = require('../../speak/whale-scorer.js');
ort.env.wasm.numThreads = 1;
const session = await ort.InferenceSession.create(fs.readFileSync(process.argv[2]), { executionProviders: ['wasm'] });
const j = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const sc = WS.create({ ort, session, vocab: j('../../speak/model/vocab.json'), scorer: j('../../speak/model/scorer.json'), lexicon: j('../../speak/model/lexicon-ipa.json') });
const exp = j('expected.json');
let worst = 0, bad = 0;
for (let k = 0; k < exp.length; k++) {
  const b = fs.readFileSync(`wav/${k}.wav`), dv = new DataView(b.buffer, b.byteOffset);
  let off = 12; while (b.toString('ascii', off, off + 4) !== 'data') off += 8 + dv.getUint32(off + 4, true);
  const n = Math.floor(Math.min(dv.getUint32(off + 4, true), b.length - off - 8) / 2), wave = new Float32Array(n);
  for (let i = 0; i < n; i++) wave[i] = dv.getInt16(off + 8 + i * 2, true) / 32768;
  const t = Date.now(); const r = await sc.assess(wave, exp[k].ref); const ms = Date.now() - t;
  const e = exp[k];
  const diffs = ['pron', 'accuracy', 'fluency', 'completeness', 'prosody'].map(d => Math.abs((r.scores?.[d] ?? -99) - e[d]));
  const wd = Math.max(0, ...e.words.map((w, i) => Math.abs((r.words?.[i]?.acc ?? -99) - w.acc)));
  const m = Math.max(...diffs, wd); worst = Math.max(worst, m); if (m > 3) bad++; // 휴대폰(WASM)과 서버(네이티브)의 INT8 계산 방식 차이로 1~2점은 달라질 수 있다
  console.log(`${e.said.padEnd(50)} ${ms}ms  py=${e.pron} js=${r.scores?.pron}  maxdiff=${m.toFixed(2)}`);
}
console.log('WORST_DIFF', worst.toFixed(2), 'BAD', bad);
if (bad) process.exit(1);

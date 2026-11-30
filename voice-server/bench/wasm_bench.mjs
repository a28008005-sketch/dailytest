// 휴대폰 브라우저와 같은 방식(onnxruntime-web WASM, 한 코어)으로 음소 모델 속도 재기
import fs from 'node:fs';
import * as ort from 'onnxruntime-web';
ort.env.wasm.numThreads = 1;
const model = fs.readFileSync(process.argv[2]);
const t0 = Date.now();
const sess = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
console.log('WASM load ms', Date.now() - t0);
for (const sec of [1, 2, 3, 5]) {
  const n = 16000 * sec, wave = new Float32Array(n);
  for (let i = 0; i < n; i++) wave[i] = Math.sin(i / 7) * 0.3 * Math.sin(i / 4000);
  const t = Date.now();
  const out = await sess.run({ wave: new ort.Tensor('float32', wave, [1, n]) });
  console.log(`WASM ${sec}s audio -> ${Date.now() - t} ms`, Object.values(out)[0].dims.join('x'));
}

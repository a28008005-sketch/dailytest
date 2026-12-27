/* 녹음 일꾼 — 화면이 버벅여도 마이크 소리를 빠뜨리지 않게 소리 전용 줄에서 모아 2048개씩 넘긴다 (index.html 의 Rec) */
registerProcessor('whale-rec', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; }
  process(inputs) {
    var x = inputs[0] && inputs[0][0]; if (!x) return true;
    for (var i = 0; i < x.length; i++) {
      this.b[this.n++] = x[i];
      if (this.n === 2048) { this.port.postMessage(this.b, [this.b.buffer]); this.b = new Float32Array(2048); this.n = 0; }
    }
    return true;
  }
});

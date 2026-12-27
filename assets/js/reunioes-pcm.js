// Converte o som do microfone para o formato da legenda ao vivo (16 kHz, 16 bits) e mede o volume.
class Pcm extends AudioWorkletProcessor {
  constructor() { super(); this.passo = sampleRate / 16000; this.pos = 0; this.soma = 0; this.n = 0; this.b = new Int16Array(1600); this.i = 0; this.pico = 0; }
  process(ins) {
    const c = ins[0]; if (!c || !c.length) return true;
    for (let k = 0; k < c[0].length; k++) {
      let v = 0; for (let q = 0; q < c.length; q++) v += c[q][k]; v /= c.length;
      const a = Math.abs(v); if (a > this.pico) this.pico = a;
      this.soma += v; this.n++; this.pos++;
      if (this.pos >= this.passo) { // média das amostras: evita chiado ao reduzir a taxa
        const m = Math.max(-1, Math.min(1, this.soma / this.n)); this.b[this.i++] = m * 32767; this.pos -= this.passo; this.soma = 0; this.n = 0;
        if (this.i === 1600) { this.port.postMessage({ pcm: this.b, nivel: this.pico }, [this.b.buffer]); this.b = new Int16Array(1600); this.i = 0; this.pico = 0; }
      }
    }
    return true;
  }
}
registerProcessor('pcm', Pcm);

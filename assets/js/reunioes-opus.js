// Compacta a voz em Opus, dentro de um arquivo Ogg, com o codificador do próprio navegador. Uma hora fica com uns 11 MB.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesOpus = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TAB = Array.from({ length: 256 }, (_, i) => { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; return r >>> 0; });
  const crc = b => { let c = 0; for (const x of b) c = ((c << 8) ^ TAB[((c >>> 24) ^ x) & 255]) >>> 0; return c; };
  function pagina(pacotes, gran, seq, tipo) {
    const lac = pacotes.flatMap(p => [...Array(Math.floor(p.length / 255)).fill(255), p.length % 255]), b = new Uint8Array(27 + lac.length + pacotes.reduce((s, p) => s + p.length, 0)), v = new DataView(b.buffer);
    b.set([79, 103, 103, 83, 0, tipo]); v.setBigUint64(6, BigInt(gran), true); v.setUint32(14, 1, true); v.setUint32(18, seq, true); b[26] = lac.length; b.set(lac, 27); let i = 27 + lac.length; for (const p of pacotes) { b.set(p, i); i += p.length; } v.setUint32(22, crc(b), true); return b;
  }
  // Cada pacote tem 20 ms, 960 amostras a 48 kHz. O começo tem 312 amostras de aquecimento
  function ogg(pacotes, amostras48) {
    const cab = new Uint8Array(19), v = new DataView(cab.buffer), txt = s => [...s].map(c => c.charCodeAt(0)); cab.set(txt('OpusHead')); cab[8] = 1; cab[9] = 1; v.setUint16(10, 312, true); v.setUint32(12, 16000, true);
    const tags = new Uint8Array(21); tags.set(txt('OpusTags')); new DataView(tags.buffer).setUint32(8, 5, true); tags.set(txt('Wang '), 12); const l = [pagina([cab], 0, 0, 2), pagina([tags], 0, 1, 0)];
    for (let i = 0; i < pacotes.length; i += 50) { const p = pacotes.slice(i, i + 50), fim = i + 50 >= pacotes.length; l.push(pagina(p, fim ? Math.min((i + p.length) * 960, amostras48 + 312) : (i + p.length) * 960, l.length, fim ? 4 : 0)); } return l;
  }
  const CONF = { codec: 'opus', sampleRate: 16000, numberOfChannels: 1, bitrate: 24000 };
  const pode = async () => { try { return typeof AudioEncoder === 'function' && (await AudioEncoder.isConfigSupported(CONF)).supported === true; } catch (e) { return false; } };
  // Recebe o WAV de 16 kHz que o app já corta em partes
  async function compacta(wav) {
    const a = new Int16Array((await wav.arrayBuffer()).slice(44)), pac = []; let ruim = null;
    const c = new AudioEncoder({ output: x => { const b = new Uint8Array(x.byteLength); x.copyTo(b); pac.push(b); }, error: e => { ruim = e; } }); c.configure(CONF);
    for (let i = 0; i < a.length && !ruim; i += 16000) { const s = a.slice(i, i + 16000), d = new AudioData({ format: 's16', sampleRate: 16000, numberOfFrames: s.length, numberOfChannels: 1, timestamp: Math.round(i / 16000 * 1e6), data: s }); c.encode(d); d.close(); while (c.encodeQueueSize > 20 && !ruim) await new Promise(ok => setTimeout(ok, 5)); }
    if (!ruim) await c.flush(); if (c.state !== 'closed') c.close(); if (ruim || !pac.length) throw new Error('compacta'); return new Blob(ogg(pac, a.length * 3), { type: 'audio/ogg' });
  }
  return { crc, pagina, ogg, pode, compacta };
});

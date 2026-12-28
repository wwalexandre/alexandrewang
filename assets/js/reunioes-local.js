// Transcrição sem internet: baixa o motor uma vez, confere, guarda no aparelho e conversa com o worker que ouve.
// O motor fica em /reunioes/motor/ (licença própria). Aqui não passa texto nem áudio para fora do aparelho.
(function () {
  'use strict';
  const GUARDA = 'motor-reunioes-1', PASTA = '/reunioes/motor/';
  const valida = b => { try { return WebAssembly.validate(new Uint8Array(b)); } catch (e) { return false; } }, INI = [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10];
  const simd = () => valida([...INI, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]), rapido = () => valida([...INI, 15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11]);
  const cabe = () => 'caches' in window && 'Worker' in window && 'DecompressionStream' in window && !!(window.crypto && crypto.subtle) && simd() && !(navigator.deviceMemory < 2); // aparelho com menos de 2 GB não aguenta gravar e transcrever junto
  const W = rapido() ? ['motor-rapido-02f5b68c.wasm', '02f5b68c069a71596817992adfdfeb1657e979b39fdb9463c48ecbef7acf1e1d', 881201] : ['motor-feaf674f.wasm', 'feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7', 885977];
  const ARQ = { wasm: W, voz: ['voz-4f4fd094.bin', '4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13', 1936861], idioma: ['idioma-40237963.bin', '40237963d6012b31ac8a62a3efe887f0a1a1a07ed6dd99bf0b3e48b739029876', 3877996], fala: ['fala-7f2dcfcf.bin', '7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20', 32201841] };
  const TOTAL = Object.values(ARQ).reduce((s, a) => s + a[2], 0), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let pronto = false, baixando = null, feito = 0, para = null;

  async function ve() {
    if (!cabe()) return false;
    try { const c = await caches.open(GUARDA); pronto = (await Promise.all(Object.values(ARQ).map(a => c.match(PASTA + a[0])))).every(Boolean); } catch (e) { pronto = false; } return pronto;
  }
  // Cada arquivo só entra se for exatamente o esperado. Se a rede cair, o que já entrou fica e a próxima vez segue dali
  async function pega(anda) {
    for (const k of await caches.keys()) if (k.startsWith('motor-reunioes-') && k !== GUARDA) await caches.delete(k);
    const c = await caches.open(GUARDA); feito = 0; para = new AbortController();
    for (const [nome, soma, tam] of Object.values(ARQ)) {
      const antes = feito; if (!await c.match(PASTA + nome)) {
        const r = await fetch(PASTA + nome, { signal: para.signal }); if (!r.ok) throw new Error('rede'); const l = r.body.getReader(), p = [];
        for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); feito += value.length; anda(Math.min(0.99, feito / TOTAL)); }
        const b = await new Blob(p).arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) !== soma) throw new Error('arquivo'); await c.put(PASTA + nome, new Response(b));
      }
      feito = antes + tam; anda(Math.min(0.99, feito / TOTAL));
    }
    if (!await ve()) throw new Error('disco');
  }
  function baixa(anda) {
    if (pronto) return Promise.resolve(true); if (!cabe()) return Promise.resolve(false);
    return baixando || (baixando = pega(anda || (() => {})).then(() => true).finally(() => { baixando = null; }));
  }
  // Só avisa a página: a escolha de gastar o pacote de dados é da pessoa
  const redePaga = () => { const c = navigator.connection; return !!c && (c.saveData === true || c.type === 'cellular'); };

  function abre({ texto, erro }) {
    const w = new Worker(PASTA + 'ouvinte.js'), espera = new Map(); let k = 0, morto = false;
    const acaba = () => { if (morto) return; morto = true; w.terminate(); espera.forEach(f => f()); espera.clear(); }, falha = e => { if (morto) return; acaba(); erro(e); };
    w.onerror = e => { e.preventDefault(); falha('motor'); };
    w.onmessage = ({ data: d }) => { if (d.erro) return falha(d.erro); if (d.fechou) { const f = espera.get(d.fechou); espera.delete(d.fechou); if (f) f(); } else if ('t' in d) texto(d.t, d.fim); };
    w.postMessage({ liga: { guarda: GUARDA, arquivos: Object.fromEntries(Object.entries(ARQ).map(([n, a]) => [n, PASTA + a[0]])) } });
    return { som(p) { if (!morto) w.postMessage({ som: p }); }, fecha: () => (morto ? Promise.resolve() : new Promise(ok => { espera.set(++k, ok); w.postMessage({ fecha: k }); })), acaba };
  }
  window.ReunioesLocal = { MB: Math.round(TOTAL / 1e6), cabe, tem: () => pronto, ve, baixa, para: () => para && para.abort(), baixando: () => (baixando ? feito / TOTAL : null), redePaga, abre };
  ve();
})();

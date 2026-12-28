// Transcrição no próprio aparelho, para quando não há internet. Roda num worker, para a tela não travar.
// SPDX-License-Identifier: GPL-3.0-or-later (esta pasta inteira; veja ORIGEM.md)
// O CSP desta pasta não libera rede nenhuma: o som entra pela página, e só o texto volta para ela.
(function (raiz) {
  const HZ = 16000, IDIOMAS = 'pt,en,es';

  // Liga o WebAssembly aos três modelos: fala, voz e idioma
  async function liga({ wasm, fala, voz, idioma }) {
    const { instance } = await WebAssembly.instantiate(wasm, { env: { now: () => performance.now() / 1000 } }), x = instance.exports;
    const mem = () => new Uint8Array(x.memory.buffer), poe = b => { const p = x.tinyasr_alloc(b.length); mem().set(b, p); return p; }, tira = (p, n) => x.tinyasr_dealloc(p, n);
    const le = p => { if (!p) return ''; const m = mem(); let f = p; while (m[f]) f++; return new TextDecoder().decode(m.slice(p, f)); };
    const texto = (s, f) => { const b = new TextEncoder().encode(s + '\0'), p = poe(b); try { return f(p); } finally { tira(p, b.length); } };
    const som = (a, f) => { const n = a.length * 4, p = x.tinyasr_alloc(n); new Float32Array(x.memory.buffer, p, a.length).set(a); try { return f(p); } finally { tira(p, n); } };
    const erro = x.tinyasr_alloc(512), pf = poe(fala), pv = poe(voz), pi = poe(idioma), M = x.tinyasr_load(pf, fala.length, pv, voz.length, erro, 512), L = x.tinylid_load(pi, idioma.length);
    if (!M || !L) throw new Error('motor: ' + (le(erro) || 'idioma')); x.tinylid_set_vad(L, pv, voz.length); tira(pf, fala.length); tira(pv, voz.length); tira(pi, idioma.length);
    const sai = x.tinyasr_alloc(32), prob = x.tinyasr_alloc(16);
    return {
      // Segundos de voz no trecho. Música, ruído e silêncio não contam
      voz: a => som(a, p => { const n = a.length * 4 + 16, o = x.tinyasr_alloc(n); try { return Number(x.tinylid_speech(L, p, a.length, o)) / HZ; } finally { tira(o, n); } }),
      idioma: a => som(a, p => texto(IDIOMAS, c => x.tinylid_detect(L, p, a.length, c, sai, 32, prob) === 1 ? { l: le(sai), p: new Float32Array(x.memory.buffer, prob, 1)[0] } : null)),
      escreve: (a, l, capricho) => texto(l, c => {
        const f = x.tinyasr_file_new(M, c, capricho ? 0 : 1, erro, 512); if (!f) throw new Error('motor: ' + le(erro));
        try { som(a, p => x.tinyasr_file_push(f, p, a.length)); x.tinyasr_file_finish(f); const w = []; for (let r; (r = x.tinyasr_file_next(f));) w.push(...JSON.parse(le(r))); return w; } finally { x.tinyasr_file_free(f); }
      })
    };
  }

  const frase = w => w.map(p => p.text).join(' ').replace(/\s+/g, ' ').trim();
  // Recebe o som aos poucos e devolve o texto: provisório enquanto a pessoa fala, final em cada pausa
  function ouvinte(m, texto, { passo = 0.4, quieto = 0.8, maximo = 11, relogio = () => performance.now() } = {}) {
    let b = new Float32Array(HZ * 40), n = 0, novo = 0, fala = false, l = 'pt', sabe = false, visto = 0, livre = 0, segue = false;
    const corta = k => { b.copyWithin(0, k, n); n -= k; };
    // Continuação de uma frase cortada no meio não começa com maiúscula
    const diz = (t, f) => { if (segue && /^\p{Lu}[\p{Ll}]*(?!\p{Lu})/u.test(t)) t = t[0].toLowerCase() + t.slice(1); texto(t, f); };
    const escuta = (a, fim) => { if (a.length >= HZ * 1.2 && (fim || !sabe || a.length < HZ * 3)) { const i = m.idioma(a); if (i && i.l !== l && i.p > (sabe ? 0.6 : 0.4)) l = i.l; if (i && i.p > 0.6) sabe = true; } return m.escreve(a, l, fim); };
    // Trocou de idioma no meio do trecho: acha o ponto (cada lado com 3 s ou mais, e certeza dos dois lados)
    function virada(a) {
      const N = HZ * 3; if (a.length < N * 2) return 0; const i = m.idioma(a.subarray(0, N)), f = m.idioma(a.subarray(a.length - N));
      if (!i || !f || i.l === f.l || i.p < 0.8 || f.p < 0.8) return 0; let x = N, y = a.length - N;
      while (y - x > HZ * 0.7) { const q = (x + y) >> 1, k = m.idioma(a.subarray(Math.max(0, q - HZ), q + HZ)); if (k && k.l === i.l) x = q; else y = q; }
      // Corta no ponto mais quieto ali perto, para não partir uma palavra
      let melhor = Infinity, onde = (x + y) >> 1; for (let q = Math.max(0, x - HZ * 0.6 | 0); q < Math.min(a.length - 1600, y + HZ * 0.6); q += 400) { let e = 0; for (let z = q; z < q + 1600; z += 4) e += a[z] * a[z]; if (e < melhor) { melhor = e; onde = q + 800; } }
      return onde;
    }
    const separa = () => { const k = virada(b.subarray(0, n)); if (!k) return; const a = b.slice(0, k), i = m.idioma(a), t = frase(m.escreve(a, i ? i.l : l, true)); if (t) diz(t, true); segue = false; corta(k); const f = m.idioma(b.subarray(0, n)); if (f) l = f.l; visto = 0; };
    const fecha = () => { separa(); const a = b.subarray(0, n), t = m.voz(a) ? frase(escuta(a, true)) : ''; diz(t, true); fala = segue = false; visto = 0; corta(Math.max(0, n - HZ * 0.3)); };
    // Fala sem pausa: fecha no maior respiro entre palavras perto do fim, para não partir uma no meio
    function parte() {
      const antes = n; separa(); if (n < antes) { visto = n; return; }
      const w = escuta(b.subarray(0, n), true); let k = 0, r = -1; for (let i = Math.ceil(w.length * 0.6); i < w.length - 1; i++) { const v = w[i].start - w[i - 1].end + (/[.?!]$/.test(w[i - 1].text) ? 1 : 0); if (v >= r) { r = v; k = i; } }
      if (k < 3) return fecha(); const t = frase(w.slice(0, k)); diz(t, true); segue = !/[.?!]$/.test(t); corta(Math.max(0, Math.floor((w[k - 1].end + w[k].start) / 2 * HZ))); visto = n;
    }
    function anda() {
      novo = 0; const ouve = m.voz(b.subarray(Math.max(0, n - HZ * quieto), n)) > 0;
      if (!fala) { if (!ouve) { if (n > HZ) corta(n - HZ); return; } fala = true; visto = n; }
      if (!ouve && n > HZ * quieto) return fecha(); if (n >= HZ * maximo) return parte();
      // Aparelho lento mostra o provisório menos vezes, para nunca ficar para trás
      if (n - visto >= HZ && relogio() >= livre) { const t = relogio(); diz(frase(escuta(b.subarray(0, n), false)), false); livre = relogio() + (relogio() - t) * 2.5; visto = n; }
    }
    return {
      som(a) { for (let i = 0; i < a.length;) { const k = Math.min(a.length - i, Math.round(HZ * passo) - novo); if (n + k > b.length) fecha(); b.set(a.subarray(i, i + k), n); n += k; novo += k; i += k; if (novo >= HZ * passo) anda(); } },
      // Encerrar, pausar ou a internet voltar: o que estava no ar vira texto final
      fecha() { if (fala || (n && m.voz(b.subarray(0, n)) > 0.3)) fecha(); n = novo = visto = 0; fala = segue = false; },
      idioma: () => l
    };
  }
  raiz.ReunioesOuvinte = { liga, ouvinte };
  if (typeof WorkerGlobalScope === 'undefined' || !(raiz instanceof WorkerGlobalScope)) return;

  const abre = async (c, u) => { const r = await c.match(u); if (!r) throw new Error('falta'); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };
  let o = null, vez = Promise.resolve();
  raiz.onmessage = ({ data: d }) => {
    vez = vez.then(async () => {
      if (d.liga) { const c = await caches.open(d.liga.guarda), a = d.liga.arquivos, m = await liga({ wasm: await (await c.match(a.wasm)).arrayBuffer(), fala: await abre(c, a.fala), voz: await abre(c, a.voz), idioma: await abre(c, a.idioma) }); o = ouvinte(m, (t, fim) => raiz.postMessage({ t, fim })); raiz.postMessage({ pronto: true }); }
      else if (d.som && o) { const f = new Float32Array(d.som.length); for (let i = 0; i < f.length; i++) f[i] = d.som[i] / 32768; o.som(f); }
      else if (d.fecha) { if (o) o.fecha(); raiz.postMessage({ fechou: d.fecha }); }
    }).catch(e => raiz.postMessage({ erro: String(e && e.message || e) }));
  };
})(typeof self === 'undefined' ? globalThis : self);

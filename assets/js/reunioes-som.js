// Áudio das reuniões: guardar uma cópia privada na nuvem por 25 dias e ouvir de qualquer aparelho.
// O aparelho que gravou tem a primeira cópia. A da nuvem fica num balde fechado, que só o dono logado abre.
(function () {
  'use strict';
  const BALDE = 'reunioes-audio', DIAS = 25, PRAZO = DIAS * 864e5, TETO = 8e8, MAX = 12e6, VEL = [1, 1.25, 1.5, 2];
  const EXT = { 'audio/webm': 'webm', 'audio/m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav' };
  const nome = (uid, p) => uid + '/' + p.r + '_' + p.n + '_' + Math.round(p.t0 * 10) + '.' + (EXT[p.mime] || 'webm');
  // Do nome do arquivo saem a reunião, a parte e o segundo em que ela começa
  const leNome = x => { const m = /^([0-9a-f-]{36})_(\d+)_(\d+)\.(webm|m4a|ogg|wav)$/.exec(x); return m ? { r: m[1], n: +m[2], t0: m[3] / 10, mime: Object.keys(EXT).find(k => EXT[k] === m[4]) } : null; };
  // O que sai para caber mais `falta` bytes: primeiro o vencido, depois o mais antigo. Nunca tira algo mais novo do que o que vai entrar
  function sobra(l, falta, agora, em) {
    const sai = l.filter(x => agora - x.em > PRAZO), fica = l.filter(x => !sai.includes(x)).sort((a, b) => a.em - b.em); let t = fica.reduce((s, x) => s + x.tam, 0);
    while (t + falta > TETO && fica.length && fica[0].em < em) { const x = fica.shift(); sai.push(x); t -= x.tam; } return { sai, cabe: t + falta <= TETO };
  }
  // Em qual parte está o segundo t
  const ondeEsta = (ps, t) => { let k = 0; ps.forEach((p, i) => { if (p.t0 <= t + 0.05) k = i; }); return k; };

  function monta({ h, bt, sb, dono, guarda, relogio, st, semNet, gravando }) {
    const balde = () => sb.storage.from(BALDE); let ocupado = false, eu = null;
    async function naNuvem() {
      if (semNet()) throw new Error('rede'); const { data, error } = await balde().list(dono(), { limit: 1000, sortBy: { column: 'created_at', order: 'asc' } }); if (error) throw new Error('nuvem');
      return (data || []).map(x => ({ ...leNome(x.name), arq: dono() + '/' + x.name, tam: +((x.metadata || {}).size || 0), em: Date.parse(x.created_at) })).filter(x => x.r);
    }
    const tira = async l => { if (!l.length) return; const { error } = await balde().remove(l.map(x => x.arq)); if (error) throw new Error('nuvem'); };
    // O que saiu da nuvem para dar espaço volta a contar só com a cópia do aparelho, e aí o aparelho não pode apagar a dele antes da hora
    const confere = async l => { for (const p of await guarda.partes()) if (p.nuvem === 1 && !l.some(x => x.arq === nome(dono(), p))) await guarda.parte({ ...p, nuvem: 'saiu' }); };
    // Sobe uma parte por vez, da mais nova para a mais velha, e só depois de ela virar texto. Se falhar, tenta na próxima abertura
    async function sobe() {
      if (ocupado || semNet() || !dono()) return; ocupado = true;
      try {
        let l = await naNuvem(); const velho = sobra(l, 0, Date.now(), 0).sai; await tira(velho); l = l.filter(x => !velho.includes(x)); await confere(l); await guarda.limpa().catch(() => {});
        for (const p of (await guarda.partes()).filter(x => x.estado === 'ok' && !x.nuvem && Date.now() - x.em < PRAZO).sort((a, b) => b.em - a.em)) {
          if (await gravando(p.r)) continue; const b = await guarda.audio(p), marca = v => guarda.parte({ ...p, nuvem: v }); if (!b) continue; if (b.size > MAX) { await marca('grande'); continue; }
          const s = sobra(l, b.size, Date.now(), p.em); if (!s.cabe) break; await tira(s.sai); l = l.filter(x => !s.sai.includes(x)); if (s.sai.length) await confere(l);
          const arq = nome(dono(), p), { error } = await balde().upload(arq, b, { contentType: p.mime, upsert: false }); if (error && !/exist|duplicate/i.test(error.message || '')) break;
          l.push({ arq, tam: b.size, em: Date.now() }); await marca(1); if (eu && eu.m.id === p.r) eu.nuvem = true, eu.diz();
        }
      } catch (e) { /* fica para a próxima vez: a cópia do aparelho continua */ } finally { ocupado = false; }
    }
    // Quanto a nuvem guarda agora, para a conta de Ajustes
    const tamanho = async () => (await naNuvem()).reduce((s, x) => s + x.tam, 0);
    async function apaga(r) { const l = (await naNuvem()).filter(x => x.r === r); await tira(l); }

    async function acha(m) {
      // Gravação juntada não tem áudio próprio: toca o das originais, cada um no seu lugar
      if (Array.isArray(m.juntou)) { const l = []; for (const j of m.juntou) l.push(...window.ReunioesVarias.partesDe(j, await acha({ id: j.id, falas: (m.falas || []).filter(f => f.n > j.n && f.n < j.n + 1000).map(f => ({ n: f.n - j.n })) }))); return l.sort((a, b) => a.t0 - b.t0); }
      const l = []; for (const p of await guarda.partes(m.id)) l.push({ n: p.n, t0: p.t0, mime: p.mime, em: p.em, fim: p.fim, tudo: p.tudo, nuvem: p.nuvem === 1 ? true : p.nuvem, le: () => guarda.audio(p) });
      const falta = !l.some(p => p.tudo) && ((m.falas || []).some(f => !l.some(p => p.n === f.n)) || !l.length);
      if (falta) try { for (const x of await naNuvem()) if (x.r === m.id && !l.some(p => p.n === x.n)) l.push({ n: x.n, t0: x.t0, mime: x.mime, em: x.em, nuvem: true, longe: true, le: async () => { const { data, error } = await balde().download(x.arq); if (error || !data) throw new Error('nuvem'); return new Blob([data], { type: x.mime }); } }); } catch (e) { /* fica o que há no aparelho */ }
      return l.sort((a, b) => a.t0 - b.t0);
    }
    function fecha() { if (!eu) return; eu.a.pause(); if (eu.a.src) URL.revokeObjectURL(eu.a.src); eu = null; }
    // Uma barra por reunião. A tela se redesenha à vontade: a barra é a mesma e o som não para
    function barra(m) {
      if (eu && eu.m.id === m.id) { eu.m = m; eu.tam(); return eu.no; } fecha();
      const a = new Audio(), s = eu = { m, a, ps: null, i: -1, vel: 0, puxa: false, nuvem: false }; let pedido = 0;
      const pl = bt('Ouvir', () => (a.paused ? vai(+ra.value, true) : a.pause()), 'rec'), ra = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: 0, 'aria-label': 'Posição na gravação', input: () => { s.puxa = true; hora(); }, change: () => { s.puxa = false; vai(+ra.value, !a.paused); } }), ho = h('span.hr'), nota = h('p.g'),
        ve = bt('1x', () => { s.vel = (s.vel + 1) % VEL.length; a.playbackRate = VEL[s.vel]; ve.textContent = String(VEL[s.vel]).replace('.', ',') + 'x'; }, 'q', { 'aria-label': 'Velocidade' }), ba = bt('Baixar o áudio', baixa, 'lk');
      const hora = () => { ho.textContent = relogio(+ra.value) + ' de ' + relogio(+ra.max); ra.setAttribute('aria-valuetext', relogio(+ra.value)); };
      s.tam = () => { const u = s.ps && s.ps[s.ps.length - 1]; ra.max = Math.max(1, s.m.duracao_s || 0, u ? u.fim || u.t0 + 1 : 0); hora(); };
      s.diz = () => { const l = s.ps || []; if (!l.length) return; const ate = new Date(Math.min(...l.map(p => p.em)) + PRAZO); nota.replaceChildren('Áudio guardado até ' + new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(ate) + (l.every(p => p.nuvem === true) || s.nuvem ? ', em todos os seus aparelhos. ' : (l.some(p => p.nuvem === 'grande' || p.nuvem === 'saiu' || p.nuvem === 'aparelho') ? ', só neste aparelho. ' : ', só neste aparelho por enquanto. ')), window.AppReunioes ? '' : ba); };
      const linha = t => { let u = null; document.querySelectorAll('.fala').forEach(x => { x.classList.remove('soa'); if (+x.dataset.t <= t + 0.3 && (!u || +x.dataset.t >= +u.dataset.t)) u = x; }); if (u && !a.paused) u.classList.add('soa'); };
      async function vai(t, toca) {
        if (!s.ps || !s.ps.length) return; const k = ondeEsta(s.ps, t), p = s.ps[k], v = ++pedido; ra.value = t; hora();
        try {
          if (k !== s.i) { a.pause(); if (p.longe) pl.textContent = 'Abrindo'; const b = await p.le(); if (v !== pedido || eu !== s) return; if (!b) throw new Error('vazio'); if (a.src) URL.revokeObjectURL(a.src); a.src = URL.createObjectURL(b); s.i = k; await new Promise((ok, ruim) => { a.onloadedmetadata = ok; a.onerror = () => ruim(new Error('formato')); }); a.playbackRate = VEL[s.vel]; }
          a.currentTime = Math.max(0, t - p.t0); if (toca) await a.play(); else pl.textContent = 'Ouvir';
        } catch (e) { if (e.name === 'AbortError' || eu !== s) return; pl.textContent = 'Ouvir'; st(semNet() ? 'Sem internet. Este áudio não está neste aparelho.' : 'Não consegui tocar este áudio.'); }
      }
      async function baixa() { for (const [i, p] of s.ps.entries()) try { const b = await p.le(), l = h('a', { href: URL.createObjectURL(b), download: s.m.titulo.replace(/[\\/:*?"<>|#^[\]]/g, '').slice(0, 80) + (s.ps.length > 1 ? ' parte ' + (i + 1) : '') + '.' + (EXT[p.mime] || 'webm') }); l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000); await new Promise(ok => setTimeout(ok, 400)); } catch (e) { st('Não consegui baixar. Confira a internet.'); return; } }
      a.onplay = () => { pl.textContent = 'Pausar'; }; a.onpause = () => { pl.textContent = 'Ouvir'; linha(-1); };
      a.ontimeupdate = () => { if (s.puxa || s.i < 0 || a.seeking) return; const t = s.ps[s.i].t0 + a.currentTime; ra.value = t; hora(); linha(t); };
      a.onended = () => { const x = s.ps[s.i + 1]; if (x) vai(x.t0 + 0.06, true); else { ra.value = 0; hora(); } };
      s.vai = vai; s.no = h('section.tocar', { 'aria-label': 'Ouvir a gravação', hidden: true }, h('div', null, pl, ra, ho, ve), nota);
      s.le = () => acha(s.m).then(l => { if (eu !== s) return; const antes = s.ps ? s.ps.length : 0; s.ps = l; s.no.hidden = !l.length; if (l.length !== antes) { s.tam(); s.diz(); } }).catch(() => {}); s.le(); return s.no;
    }
    // A partir de uma fala. Tocar de novo na mesma hora pausa
    function de(m, t) { if (!eu || eu.m.id !== m.id || !eu.ps || !eu.ps.length) return st('O áudio não está mais guardado. Ele fica ' + DIAS + ' dias.'); const p = eu.ps[eu.i], ja = p && !eu.a.paused && Math.abs(p.t0 + eu.a.currentTime - t) < 2; if (ja) eu.a.pause(); else eu.vai(Math.max(eu.ps[ondeEsta(eu.ps, t)].t0, t - 0.3), true); }
    return { tamanho, sobe, apaga, barra, de, fecha, rele: () => eu && eu.le() };
  }
  const tudo = { monta, nome, leNome, sobra, ondeEsta, DIAS, TETO }; if (typeof module === 'object' && module.exports) module.exports = tudo; else window.ReunioesSom = tudo;
})();

// Contas e textos de /reunioes, sem tela e sem rede. Testado em tests/reunioes.mjs.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesTexto = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const p2 = n => String(n).padStart(2, '0');
  const relogio = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600); return (h ? h + ':' + p2(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + p2(s % 60); };
  const simples = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cod = f => f.n + '-' + f.p;
  // Nome de cada código. Sem nome: Pessoa 1, 2... na ordem em que falaram. Em outra parte da gravação o serviço
  // recomeça a contagem, então o rótulo diz a parte em vez de fingir que é a mesma pessoa.
  function rotulos(m) {
    const o = {}, q = {}, partes = new Set((m.falas || []).map(f => f.n)).size;
    for (const f of m.falas || []) { const c = cod(f); if (o[c]) continue; q[f.n] = (q[f.n] || 0) + 1; o[c] = (m.nomes || {})[c] || 'Pessoa ' + q[f.n] + (partes > 1 ? ', parte ' + f.n : ''); }
    return o;
  }
  // Junta falas seguidas da mesma pessoa num parágrafo
  function paragrafos(m) {
    const r = rotulos(m), o = [];
    (m.falas || []).forEach((f, i) => { const u = o[o.length - 1], quem = r[cod(f)], c = u && u.l[u.l.length - 1]; if (u && u.quem === quem && f.t - (c.f.t + (c.f.d || 0)) < 20 && u.l.length < 8) u.l.push({ f, i }); else o.push({ quem, t: f.t, n: f.n, c: cod(f), l: [{ f, i }] }); });
    return o;
  }
  // Uma faixa por pessoa: onde falou e quanto do total
  function faixas(m) {
    const r = rotulos(m), o = {}; let tot = 0, fim = m.duracao_s || 0;
    for (const f of m.falas || []) { const q = r[cod(f)], d = Math.max(0.5, f.d || 0); (o[q] = o[q] || { quem: q, s: 0, l: [] }).l.push([f.t, d]); o[q].s += d; tot += d; fim = Math.max(fim, f.t + d); }
    return { fim: fim || 1, l: Object.values(o).map(x => ({ ...x, pct: Math.round(x.s / (tot || 1) * 100) })).sort((a, b) => b.s - a.s) };
  }
  // Troca as falas de uma parte, sem duplicar se ela for refeita. t0: segundo em que a parte começa
  const encaixa = (falas, n, t0, novas) => (falas || []).filter(f => f.n !== n).concat(novas.map(f => ({ ...f, n, t: Math.round((f.t + t0) * 10) / 10 }))).sort((a, b) => a.n - b.n || a.t - b.t);
  // Modelo de texto erra a hora: se passar do fim do áudio, encolhe tudo na mesma proporção
  function ajusta(falas, dur) { const u = Math.max(0, ...falas.map(f => f.t)); if (!(dur > 0) || u <= dur) return falas; const k = dur / (u + 1), r = x => Math.round(x * k * 10) / 10; return falas.map(f => ({ ...f, t: r(f.t), d: r(f.d || 0) })); }
  // Correções da segunda escuta. i: posição da fala dentro da parte. r guarda [antes, depois] para poder desfazer
  function troca(falas, n, trocas) {
    const pos = []; falas.forEach((f, i) => { if (f.n === n && !f.v) pos.push(i); }); const l = falas.slice();
    for (const { i, de, para } of trocas) { const f = l[pos[i]]; if (f && f.x.includes(de)) l[pos[i]] = { ...f, x: f.x.replace(de, () => para), r: (f.r || []).concat([[de, para]]) }; }
    return l;
  }
  const desfaz = (falas, i, k) => falas.map((f, j) => { if (j !== i) return f; const [de, para] = f.r[k], r = f.r.filter((_, q) => q !== k), o = { ...f, x: f.x.replace(para, () => de), r }; if (!r.length) delete o.r; return o; });
  const dataBR = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  function markdown(m) {
    const d = new Date(m.inicio), dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d), s = m.resumo || {}, o = ['---', 'tipo: reunião', 'data: ' + dia, 'fonte: Minhas reuniões', 'status: fechado', '---', '# ' + m.titulo, '', '- **Quando:** ' + new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }).format(d) + ', ' + Math.max(1, Math.round((m.duracao_s || 0) / 60)) + ' min', '- **Participantes:** ' + [...new Set(Object.values(rotulos(m)))].join(', ')];
    const sec = (t, l) => { if (l && l.length) o.push('', '## ' + t, ...l); };
    sec('Resumo', s.resumo && [s.resumo]); sec('O que foi falado', (s.pontos || []).map(x => '- **' + x.t + ':** ' + x.x)); sec('Decisões', (s.decisoes || []).map(x => '- ' + x));
    sec('Próximos passos (com data)', (s.acoes || []).map(a => '- [' + (a.feito ? 'x' : ' ') + '] ' + a.o + (a.quem ? ' (' + a.quem + ')' : '') + (a.ate ? ', até ' + dataBR(a.ate) : a.dito ? ', ' + a.dito : '')));
    sec('Ficou em aberto', (s.abertas || []).map(x => '- ' + x)); sec('Termos técnicos explicados', (s.termos || []).map(x => '- **' + x.t + ':** ' + x.x)); sec('Minhas notas', m.notas && [m.notas]);
    sec('Conversa', paragrafos(m).map(p => '**' + p.quem + '** (' + relogio(p.t) + '): ' + p.l.map(x => x.f.x).join(' ') + '\n'));
    return o.join('\n') + '\n';
  }
  // Abre o Google Agenda já preenchido. Quem salva é ele.
  function agenda(a, m) {
    const i = a.ate.replace(/-/g, ''), f = new Date(Date.parse(a.ate + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: a.o, dates: i + '/' + f, details: 'Combinado em: ' + m.titulo });
  }
  // Compromisso que está acontecendo ou começa em até 15 minutos
  const agora = (ev, dia, hora) => { const mi = h => +h.slice(0, 2) * 60 + +h.slice(3, 5), x = mi(hora); return (ev || []).filter(e => !e.dia && e.d === dia && mi(e.h) - 15 <= x && (e.f > dia || mi(e.a) > x)).sort((a, b) => Math.abs(mi(a.h) - x) - Math.abs(mi(b.h) - x))[0] || null; };
  // Áudio importado vira WAV de 16 kHz mono
  function wav(am) {
    const b = new DataView(new ArrayBuffer(44 + am.length * 2)), t = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    t(0, 'RIFF'); b.setUint32(4, 36 + am.length * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, am.length * 2, true);
    for (let i = 0; i < am.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, am[i])) * 32767, true);
    return b.buffer;
  }
  return { relogio, simples, cod, rotulos, paragrafos, faixas, encaixa, ajusta, troca, desfaz, markdown, agenda, agora, wav, dataBR };
});

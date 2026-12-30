// Documentos de /reunioes: ata, procedimento e avaliação. Contas puras, sem tela e sem rede; o servidor usa as mesmas.
// A IA lê a gravação em partes e devolve itens com o minuto. Quem monta o documento é este arquivo: nenhum item se perde no caminho,
// e o que a leitura deixou passar aparece no fim, com o minuto, para conferir. Testado em tests/reunioes_documento.mjs.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesDocumento = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const p2 = n => String(n).padStart(2, '0'), lista = v => (Array.isArray(v) ? v : []), LETRAS = 3200;
  const hora = s => { s = Math.max(0, Math.floor(s || 0)); return [s / 3600, s / 60 % 60, s % 60].map(x => p2(Math.floor(x))).join(':'); };
  const curta = s => { const h = hora(s); return h.startsWith('00:') ? h.slice(3).replace(/^0(\d)/, '$1') : h.replace(/^0/, ''); };
  const segundos = h => { const m = /^\s*(?:(\d{1,2}):)?(\d{1,3}):(\d{2})\s*$/.exec(String(h || '')); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : null; };
  const simples = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // O que cada item pode ser. A ordem é a do documento quando a IA não organiza
  const GRUPOS = ['topico', 'passo', 'decisao', 'acao', 'data', 'sistema', 'excecao', 'destaque', 'pergunta', 'duvida', 'numero', 'termo'];

  // ---------- Linhas e partes ----------
  // Junta falas curtas da mesma pessoa numa linha. É a linha que tem número: a IA diz de qual saiu cada item, e o código cobra as que sumirem
  function linhas(falas) {
    const o = []; for (const f of lista(falas)) { const x = String(f.x || '').trim(), u = o[o.length - 1]; if (!x) continue; if (u && u.n === f.n && u.p === f.p && u.x.length < 160 && u.x.length + x.length < 420 && f.t - u.fim < 6) { u.x += ' ' + x; u.fim = f.t + (f.d || 0); } else o.push({ n: f.n, p: f.p, t: f.t, fim: f.t + (f.d || 0), x }); }
    return o.map((l, i) => ({ ...l, l: i + 1 }));
  }
  // Partes curtas: com a conversa inteira de uma vez, a IA resume; com 3 mil letras, ela anota
  function partes(falas, max) {
    const l = [], m = max || LETRAS, ls = linhas(falas); let at = null;
    for (const f of ls) { const n = f.x.length; if (!at || (at.n && at.n + n > m)) { at = { linhas: [], n: 0 }; l.push(at); } at.linhas.push(f); at.n += n; }
    if (l.length > 1 && l[l.length - 1].n < m * 0.3) { const u = l.pop(); l[l.length - 1].linhas.push(...u.linhas); }
    return l.map((x, i) => ({ linhas: x.linhas, de: x.linhas[0].t, ate: l[i + 1] ? l[i + 1].linhas[0].t : Infinity, antes: i ? l[i - 1].linhas.slice(-2) : [] }));
  }

  // ---------- Conferência ----------
  // Sinais que não podem sumir: número, porcentagem, código de tela, sigla, endereço e nome (de pessoa, botão ou campo: maiúscula no meio da frase)
  const COMUM = new Set('OK EU NAO SIM TV PC CEO A E O AI IA OI AH EH EI'.split(' '));
  const NOMEC = new Set('deus nossa voce senhor senhora obrigado obrigada entao agora tipo okay yeah monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december portugues ingles espanhol english portuguese spanish brasil brazil'.split(' '));
  const limpaN = x => x.replace(/[.,:h]/g, '').replace(/^0+(?=\d)/, '');
  function sinais(t) {
    const s = new Set(), x = String(t || '');
    for (const m of x.match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|net|org|gov|br|io|edu)(?:\/[^\s,;]*)?/gi) || []) s.add('w' + simples(m).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/.]+$/, ''));
    for (const m of x.match(/(?<![\p{L}\d])\d+(?:[.,:]\d+)*\s?%?/gu) || []) { const n = limpaN(m.replace(/[\s%]/g, '')); if (n.length > 1 || /%/.test(m)) s.add('n' + n); }
    for (const m of x.match(/(?<![\p{L}\d&/])\p{Lu}[\p{Lu}\d&/]{1,11}(?![\p{L}\d])/gu) || []) { const c = simples(m).toUpperCase(); if (!COMUM.has(c) && !/^\d+$/.test(c)) s.add('s' + c); }
    for (const m of x.match(/(?<=[\p{Ll}\d,] )\p{Lu}\p{Ll}{2,}(?![\p{L}\d])/gu) || []) { const c = simples(m); if (!NOMEC.has(c)) s.add('p' + c); }
    return s;
  }
  const textoItem = i => [i.x, i.d, i.s, i.quem, i.ate, i.dito, i.v, i.un].filter(v => v != null && v !== '').join(' ');
  // Sinal que já está em algum item conta como presente, mesmo em outra parte da gravação
  function temSinal(itens) {
    const cru = ' ' + lista(itens).map(textoItem).join(' ') + ' ', si = sinais(cru), sm = simples(cru).toUpperCase(), nums = new Set((cru.match(/\d+(?:[.,:]\d+)*/g) || []).map(limpaN));
    return k => si.has(k) || (k[0] === 'n' ? nums.has(k.slice(1)) : k[0] === 's' ? sm.includes(k.slice(1)) : sm.includes(k.slice(1).toUpperCase()));
  }
  const palavras = t => (String(t || '').match(/\p{L}{2,}/gu) || []).length;
  // Linhas que ninguém explicou: não viraram item nem foram puladas de propósito, ou tinham número, código ou sigla que sumiu
  function falta(ls, itens, pulei) {
    const tem = temSinal(itens), usa = new Set(lista(itens).flatMap(i => lista(i.l))), pula = new Set(lista(pulei)), o = [];
    for (const f of lista(ls)) { const q = [...sinais(f.x)].filter(k => !tem(k)).map(k => k.slice(1)), solta = !usa.has(f.l) && !pula.has(f.l) && palavras(f.x) > 3; if (q.length || solta) o.push({ l: f.l, t: f.t, x: f.x, por: q.slice(0, 6), solta }); }
    return o;
  }

  // ---------- Itens ----------
  const chaveN = t => String(t).match(/\d+(?:[.,]\d+)*/g) || [];
  // Número na forma do Brasil: 1.234,5. Também aceita 1,234.5 quando não há dúvida
  function valor(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null; let s = String(v == null ? '' : v).replace(/[^\d.,-]/g, ''); if (!/\d/.test(s)) return null; const neg = /^-/.test(s); s = s.replace(/-/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); else s = s.replace(',', '.'); const n = parseFloat(s); return Number.isFinite(n) ? (neg ? -n : n) : null;
  }
  // Junta as listas das partes, em ordem de tempo e com número fixo
  function numera(ls) {
    // Sai o item igual a outro do mesmo tipo e o detalhe que só repete a frase
    const vi = new Set(), l = ls.flat().filter(i => { if (!i || !i.x) return false; const k = [i.g, simples(i.x).replace(/[^a-z0-9]/g, ''), i.ate || '', simples(i.d || ''), simples(i.quem || '')].join('|'); return !vi.has(k) && vi.add(k); }).map(i => { if (!i.d || i.g === 'numero') return i; const a = raiz(i.d), b = raiz(i.x), tem = temSinal([{ x: i.x }]); let q = 0; for (const w of a) if (b.has(w)) q++; const { d, ...s } = i; return a.size && q === a.size && [...sinais(d)].every(tem) ? s : i; });
    return l.map((i, k) => ({ i, k })).sort((a, b) => a.i.t - b.i.t || a.k - b.k).map(({ i }, n) => ({ ...i, n: n + 1 }));
  }
  const raiz = t => new Set((simples(t).match(/[a-z]{4,}|\d+/g) || []).map(w => w.slice(0, 6)));
  // A IA pode dizer que dois itens repetem. Só sai o que não traz nada de novo: nem número, nem sigla, nem palavra diferente
  function repetido(sai, fica) {
    if (!sai || !fica || sai.n === fica.n || sai.g !== fica.g) return false; const tem = temSinal([fica]); if ([...sinais(textoItem(sai))].some(k => !tem(k))) return false;
    const a = raiz(textoItem(sai)), b = raiz(textoItem(fica)); let q = 0; for (const w of a) if (b.has(w)) q++; return a.size > 0 && q / a.size >= 0.7;
  }

  // ---------- Montagem ----------
  // j: o que a IA organizou, só com números de item. Aqui cada item encontra lugar; o que ela esqueceu entra pelo tempo
  function organiza(itens, j, tipo) {
    j = j && typeof j === 'object' ? j : {}; const m = new Map(itens.map(i => [i.n, i])), fora = new Set();
    for (const g of lista(j.repetidos)) { const [f, ...s] = lista(g).map(Number); for (const x of s) if (!fora.has(f) && repetido(m.get(x), m.get(f))) fora.add(x); }
    const base = tipo === 'procedimento' ? ['passo'] : ['topico', 'passo', 'pergunta'], ok = i => i && base.includes(i.g) && !fora.has(i.n), usados = new Set(), sec = [];
    for (const s of lista(j.secoes)) { const l = lista(s && s.i).map(Number).filter(n => ok(m.get(n)) && !usados.has(n) && usados.add(n)); if (l.length) sec.push({ t: String((s && s.t) || '').trim().slice(0, 90) || 'Assunto', i: l }); }
    for (const i of itens) { if (!ok(i) || usados.has(i.n)) continue; usados.add(i.n); let alvo = null, d = Infinity; for (const s of sec) for (const n of s.i) { const x = Math.abs(m.get(n).t - i.t); if (x < d) { d = x; alvo = s; } } if (!alvo) { alvo = { t: tipo === 'procedimento' ? 'Passo a passo' : 'O que foi falado', i: [] }; sec.push(alvo); } alvo.i.push(i.n); }
    // Num procedimento a ordem que a IA deu vale (a pessoa às vezes explica fora de ordem); na ata, vale a ordem da conversa
    if (tipo !== 'procedimento') for (const s of sec) s.i.sort((a, b) => m.get(a).t - m.get(b).t);
    return { secoes: sec, fora: [...fora] };
  }
  // Gráfico só entra se todo valor está escrito no item que ele cita
  const FORMAS = ['barras', 'curva', 'cascata', 'radial', 'blocos'];
  function graficos(itens, l) {
    const m = new Map(itens.map(i => [i.n, i])), o = [], bate = (v, i) => i && !i.c && chaveN(textoItem(i)).some(x => Math.abs(Math.abs(valor(x)) - Math.abs(v)) < 1e-9);
    for (const g of lista(l)) {
      if (!g || !FORMAS.includes(g.f)) continue; const t = String(g.t || '').trim().slice(0, 110), un = String(g.un || '').trim().replace(/^(porcentage(m|ns)|por cento|percentual|percent)$/i, '%').slice(0, 14);
      if (g.f === 'blocos') { const p = lista(g.p).map(x => ({ r: String((x && x.r) || '').trim().slice(0, 60), i: +((x && x.i) || 0) })).filter(x => x.r && m.has(x.i)).slice(0, 8); if (p.length > 1 && t) o.push({ f: 'blocos', t, p }); continue; }
      const bruto = lista(g.p).map(x => ({ r: String((x && x.r) || '').trim().slice(0, 40), v: valor(x && x.v), i: +((x && x.i) || 0), k: x && x.k === 'total' ? 'total' : '' })), p = bruto.filter(x => x.r && x.v !== null && bate(x.v, m.get(x.i))).slice(0, 12);
      if (!t || p.length < bruto.length || p.length < 2 || new Set(p.map(x => simples(x.r))).size < p.length) continue; let f = g.f; p.forEach(x => { x.r = x.r.replace(/^\p{Ll}/u, c => c.toUpperCase()); });
      // Cascata precisa fechar: começo mais variações igual ao fim. Se não fecha, vira barras, que não prometem soma
      if (f === 'cascata' && p.length > 2 && !p.some(x => x.k) && Math.abs(p.slice(0, -1).reduce((s, x) => s + x.v, 0) - p[p.length - 1].v) < Math.max(0.05, Math.abs(p[p.length - 1].v) * 0.005)) p[0].k = p[p.length - 1].k = 'total';
      if (f === 'cascata') { let s = 0, certo = p.length > 2 && p[0].k === 'total' && p[p.length - 1].k === 'total'; if (certo) p.forEach((x, i) => { if (!i) s = x.v; else if (x.k === 'total') { if (Math.abs(s - x.v) > Math.max(0.05, Math.abs(x.v) * 0.005)) certo = false; } else s += x.v; }); if (!certo) { if (p.some(x => x.v < 0)) continue; f = 'barras'; } }
      if (f === 'radial' && (p.length < 3 || p.some(x => x.v < 0))) f = 'barras'; if (f === 'curva' && p.length < 3) f = 'barras';
      o.push({ f, t, un, p: p.map(({ r, v, i, k }) => ({ r, v, i, ...(f === 'cascata' && k ? { k } : {}) })) }); if (o.length > 4) break;
    }
    return o;
  }

  // Se a IA não desenhou, o código desenha: três ou mais valores com a mesma unidade e o mesmo começo de nome já são um gráfico
  const TEMPO = /^(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)|^\d{1,2}[ªº]|^(20)?\d\d$|semana \d|m[eê]s \d|trimestre|tentativa/i;
  function sozinhos(itens, ja) {
    const usados = new Set(lista(ja).flatMap(g => g.p.map(x => x.i))), gr = new Map();
    for (const i of itens) { if (i.g !== 'numero' || usados.has(i.n) || i.c) continue; const m = /^\s*(R\$|US\$|€)?\s*(-?\d+(?:[.,]\d+)*)\s*(%|por cento|[\p{L}]{1,14})?\s*$/u.exec(i.d || ''); if (!m) continue; const w = String(i.x).split(/\s+/); const un = m[1] || (m[3] === 'por cento' ? '%' : m[3] || '');
      for (let k = w.length - 1; k > 1; k--) { const a = w.slice(0, k).join(' '), q = simples(a).replace(/[,.:;]/g, '') + '|' + un; if (!gr.has(q)) gr.set(q, { t: a, un, p: [] }); gr.get(q).p.push({ r: w.slice(k).join(' '), v: valor(m[2]), i: i.n }); } }
    const o = []; for (const g of [...gr.values()].filter(x => x.p.length > 2).sort((a, b) => b.p.length - a.p.length || b.t.length - a.t.length)) { const p = g.p.filter(x => !usados.has(x.i)); if (p.length < 3 || p.length > 12 || new Set(p.map(x => simples(x.r))).size < p.length || p.some(x => x.v < 0)) continue; p.forEach(x => { usados.add(x.i); x.r = x.r.replace(/^(em|de|por|para|na|no|da|do) /i, '').replace(/^\p{Ll}/u, c => c.toUpperCase()).slice(0, 40); }); o.push({ f: p.every(x => TEMPO.test(x.r)) ? 'curva' : 'barras', t: g.t.replace(/[\s,:;-]+$/, '').replace(/ (em|de|por|para|na|no|da|do)$/i, ''), un: g.un, p }); }
    return o;
  }

  // ---------- Papel ----------
  // O mesmo papel serve para a tela, o PDF e o texto do Obsidian: uma lista de blocos
  const NOME = { ata: 'Ata de reunião', procedimento: 'Procedimento', avaliacao: 'Avaliação da conversa' };
  const fmt = o => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...o }), dataBR = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  const dura = s => (s < 60 ? 'menos de 1 min' : s < 3570 ? Math.round(s / 60) + ' min' : Math.floor(Math.round(s / 60) / 60) + 'h' + p2(Math.round(s / 60) % 60));
  function cabeca(m, tipo, titulo, pessoas) {
    const d = new Date(m.inicio), f = new Date(d.getTime() + (m.duracao_s || 0) * 1000), hh = x => fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(x), com = lista(pessoas).filter(x => !/^Pessoa \d/.test(x)), sem = lista(pessoas).length - com.length;
    return { k: 'capa', tipo: NOME[tipo], titulo: (titulo || m.titulo).replace(/^(procedimento|ata)( de reuni[aã]o)?( d[eao]s?| para)?\s*:?\s+(?=\S{3})/i, '').replace(/^\p{Ll}/u, c => c.toUpperCase()), campos: [['Data', fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d)], ['Horário', hh(d) + ' às ' + hh(f) + ', ' + dura(m.duracao_s || 0)], ['Participantes', com.concat(sem ? [sem === 1 ? '1 pessoa sem nome' : sem + ' pessoas sem nome'] : []).join(', ') || 'não identificados'], ['Gravação', m.titulo]] };
  }
  // fotos: { nome, s }. O print vai para o passo que estava sendo explicado; o resto vai para o fim
  function papel(m, doc, tipo, pessoas, fotos) {
    const d = doc[tipo] || {}, m2 = new Map(doc.itens.map(i => [i.n, i])), org = organiza(doc.itens, d, tipo), fora = new Set(org.fora), g = n => doc.itens.filter(i => i.g === n && !fora.has(i.n)), o = [cabeca(m, tipo, d.titulo, pessoas)];
    const h = (t, x) => { if (x && (!Array.isArray(x) || x.length)) o.push({ k: 'h', t }, ...(Array.isArray(x) ? x : [x])); }, li = l => l.map(i => ({ n: i.n, x: i.x, d: i.d || '', t: i.t, c: i.c })), ls = (l, tom) => l.length && { k: 'lista', tom: tom || '', l: li(l) };
    // Pergunta sugerida que a própria gravação já respondeu não entra
    const sabido = doc.itens.filter(i => ['data', 'sistema', 'acao', 'decisao', 'numero'].includes(i.g)).map(i => raiz(textoItem(i))), pq = lista(d.perguntar).filter(x => { const a = [...raiz(x)].filter(w => !/^(qual|quais|como|onde|quando|quem|sera|esta)$/.test(w)); return a.length && !sabido.some(s => a.every(w => s.has(w))); });
    const fp = new Map(), soltas = [], pas = tipo === 'procedimento' ? doc.itens.filter(i => i.g === 'passo' && !fora.has(i.n)).sort((a, b) => a.t - b.t) : []; for (const f of lista(fotos)) { const p = f.s == null ? null : pas.filter(i => i.t <= f.s + 5 && f.s - i.t < 180).pop(); if (p) fp.set(p.n, (fp.get(p.n) || []).concat(f.nome)); else soltas.push({ nome: f.nome, t: f.s, x: f.tit || '' }); }
    const passos = tipo === 'procedimento', g1 = graficos(doc.itens, d.graficos), gr = g1.concat(sozinhos(doc.itens, g1)).slice(0, 6).map(x => ({ k: 'graf', g: x }));
    if (d.objetivo) h('Objetivo', { k: 'p', x: d.objetivo }); if (d.resumo) h('Resumo', { k: 'p', x: d.resumo });
    const sis = g('sistema'), tSis = sis.length && { k: 'tabela', e: ['x', 'd'], cab: ['Sistema ou lugar', 'Como acessar'], larg: [0.36, 0.64], l: sis.map(i => ({ n: i.n, t: i.t, c: i.c, v: [i.x, i.d || 'Não foi dito'] })) };
    const ac = g('acao'), tAc = ac.length && { k: 'tabela', e: ['x', 'quem'], cab: ['O que fazer', 'Quem', 'Até quando'], larg: [0.56, 0.2, 0.24], l: ac.map(i => ({ n: i.n, t: i.t, c: i.c, v: [i.x, i.quem || 'Não foi dito', i.ate ? dataBR(i.ate) + (i.dito ? ' (' + i.dito + ')' : '') : i.dito || 'Não foi dito'] })) };
    const da = g('data'), tDa = da.length && { k: 'tabela', e: ['', 'x'], cab: ['Data', 'O que acontece'], larg: [0.3, 0.7], l: da.slice().sort((a, b) => (a.ate || '9') < (b.ate || '9') ? -1 : 1).map(i => ({ n: i.n, t: i.t, c: i.c, v: [i.ate ? dataBR(i.ate) + (i.dito ? ' (' + i.dito + ')' : '') : i.dito || 'Não foi dito', i.x] })) };
    const pg = passos ? g('pergunta') : [], qa = pg.length && { k: 'lista', tom: '', l: li(pg) }, noGraf = new Set(gr.flatMap(x => x.g.p.map(p => p.i))), num = g('numero').filter(i => /\d/.test(i.d || '') && !noGraf.has(i.n)), nSo = g('numero').filter(i => !/\d/.test(i.d || '')), tNum = num.length && { k: 'tabela', e: ['x', 'd'], cab: ['Indicador', 'Valor'], larg: [0.68, 0.32], l: num.map(i => ({ n: i.n, t: i.t, c: i.c, v: [i.x, i.d || ''] })) };
    if (passos) {
      h('Sistemas e acessos', tSis); if (org.secoes.length > 1) h('Caminho completo', { k: 'fluxo', p: org.secoes.map((s, i) => ({ r: s.t, d: s.i.length === 1 ? '1 passo' : s.i.length + ' passos', t: m2.get(s.i[0]).t })) });
      let q = 0; org.secoes.forEach((s, i) => { if (!i) o.push({ k: 'h', t: 'Passo a passo' }); o.push({ k: 'passos', t: org.secoes.length > 1 ? s.t : '', l: s.i.map(n => { const x = m2.get(n); return { n, num: ++q, x: x.x, d: x.d || '', s: x.s || '', t: x.t, c: x.c, f: fp.get(n) }; }) }); });
      h('Atenção', ls(g('destaque'), 'forte')); h('Exceções: quando sai diferente', ls(g('excecao'), 'alerta')); h('Em números', gr.concat(tNum || [], ls(nSo) || [])); h('Perguntas respondidas', qa); h('Datas', tDa); h('Próximos passos', tAc); h('Ficou combinado', ls(g('decisao'))); h('Também foi explicado', ls(g('topico'))); h('Ficou em aberto', ls(g('duvida'), 'alerta'));
    } else {
      h('Decisões', ls(g('decisao'), 'forte')); h('Próximos passos', tAc); h('Em números', gr.concat(tNum || [], ls(nSo) || [])); org.secoes.forEach((s, i) => { if (!i) o.push({ k: 'h', t: 'O que foi tratado' }); o.push({ k: 'lista', t: s.t, tom: '', l: li(s.i.map(n => m2.get(n))) }); });
      h('Pontos de atenção', ls(g('destaque').concat(g('excecao')).sort((a, b) => a.t - b.t), 'forte')); h('Ficou em aberto', ls(g('duvida'), 'alerta')); h('Datas', tDa); h('Sistemas e acessos', tSis);
    }
    h('O que perguntar na próxima vez', pq.length && { k: 'lista', tom: '', ia: 1, l: pq.map(x => ({ x })) }); h('Termos', ls(g('termo')));
    h(passos ? 'Outras telas' : 'Telas mostradas', soltas.length && { k: 'fotos', l: soltas }); const fal = lista(doc.faltam); h('Trechos para conferir', fal.length && { k: 'lista', tom: 'alerta', nota: 'A leitura automática não encaixou estas falas em nenhum item. Estão aqui para nada se perder.', l: fal.map(f => ({ x: f.x, t: f.t })) });
    return o;
  }
  // A avaliação vem da aba Melhorar, com a nota por critério
  function papelAvaliacao(m, a, pessoas) {
    const r = a.r, o = [cabeca(m, 'avaliacao', '', pessoas)], h = (t, x) => { if (x && (!Array.isArray(x) || x.length)) o.push({ k: 'h', t }, ...(Array.isArray(x) ? x : [x])); }, ls = (l, tom) => lista(l).length && { k: 'lista', tom: tom || '', l: l.map(x => (typeof x === 'string' ? { x } : x)) }, c = lista(r.criterios), N = { boa: 'Boa', media: 'Dá para melhorar', fraca: 'Treine esta' };
    if (r.nota != null) o.push({ k: 'nota', v: r.nota, x: 'Média dos critérios abaixo, dada pela IA. Serve para comparar uma conversa com a outra, não como nota oficial.' });
    if (c.length > 2) h('Nota por critério', [{ k: 'graf', g: { f: 'radial', t: 'De 0 a 10', un: '', max: 10, p: c.map(x => ({ r: x.c, v: x.n })) } }, { k: 'tabela', cab: ['Critério', 'Nota', 'Por quê'], larg: [0.26, 0.1, 0.64], l: c.map(x => ({ v: [x.c, String(x.n).replace('.', ','), x.porque] })) }]);
    h('Pontos positivos', ls(r.bom)); h('Pontos a melhorar', ls(r.treinar, 'forte')); h('Plano até a próxima', lista(r.plano).length && { k: 'passos', t: '', l: r.plano.map((x, i) => ({ num: i + 1, x, d: '', s: '' })) });
    h('Pergunta por pergunta', lista(r.perguntas).length && { k: 'lista', tom: '', l: r.perguntas.map(x => ({ x: x.p, d: [N[x.nota] + '. ' + x.porque, x.abre && 'Resposta melhor: ' + [x.abre, ...lista(x.l)].join(' ')].filter(Boolean).join('\n'), t: segundos(x.t) })) });
    h('Podem perguntar na próxima', lista(r.proximas).length && { k: 'lista', tom: '', ia: 1, l: r.proximas.map(x => ({ x })) }); h('Estude antes', ls(lista(r.estudar).map(x => ({ x: x.t, d: x.x })))); return o;
  }
  // Que documento combina: conta o que a leitura achou; antes de ler, vale a pasta e o título
  const entrevista = m => m.assunto === 'seletivo' || /^\s*(entrevista|interview)\b/i.test(m.titulo || '');
  function sugere(m, ent) { if (ent || entrevista(m)) return 'avaliacao'; return /\b(treinamento|training|aula|curso|academia|procedimento|passo a passo|tutorial|onboarding|capacita|how to|como fazer|plataforma|sistema)\b/i.test(m.titulo + ' ' + ((m.resumo || {}).resumo || '')) || m.assunto === 'estudos' ? 'procedimento' : 'ata'; }
  function markdown(p) {
    const o = [], mi = t => (Number.isFinite(t) ? ' (' + curta(t) + ')' : ''), ln = x => String(x).replace(/\n/g, ' ');
    for (const b of p) {
      if (b.k === 'capa') o.push('## ' + b.tipo + ': ' + b.titulo, ...b.campos.map(([r, v]) => '- **' + r + ':** ' + v)); else if (b.k === 'h') o.push('', '### ' + b.t); else if (b.k === 'p') o.push(b.x); else if (b.k === 'nota') o.push('', '**Nota ' + String(b.v).replace('.', ',') + ' de 10.** ' + b.x);
      else if (b.k === 'lista') { if (b.t) o.push('', '**' + b.t + '**'); o.push(...b.l.map(i => '- ' + ln(i.x) + (i.d ? ': ' + ln(i.d) : '') + mi(i.t))); } else if (b.k === 'passos') { if (b.t) o.push('', '**' + b.t + '**'); o.push(...b.l.map(i => i.num + '. ' + ln(i.x) + (i.s ? ' [' + i.s + ']' : '') + (i.d ? '. ' + ln(i.d) : '') + mi(i.t))); }
      else if (b.k === 'tabela') o.push('', '| ' + b.cab.join(' | ') + ' |', '|' + b.cab.map(() => '---').join('|') + '|', ...b.l.map(l => '| ' + l.v.map(x => ln(x).replace(/\|/g, '/')).join(' | ') + ' |')); else if (b.k === 'graf') o.push('', '**' + b.g.t + '**', ...b.g.p.map(x => '- ' + x.r + (x.v == null ? '' : ': ' + String(x.v).replace('.', ',') + (b.g.un ? ' ' + b.g.un : '')))); else if (b.k === 'fluxo') o.push(b.p.map((x, i) => (i + 1) + '. ' + x.r).join(' > '));
    }
    return o.join('\n') + '\n';
  }
  return { GRUPOS, NOME, sozinhos, linhas, partes, sinais, falta, numera, repetido, organiza, graficos, papel, papelAvaliacao, entrevista, sugere, markdown, hora, curta, segundos, valor, textoItem, simples, dura };
});

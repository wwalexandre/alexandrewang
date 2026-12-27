// Comando: entende um pedido escrito do jeito dele (link para guardar, criar, mudar de dia, marcar, tirar, guardar dinheiro,
// mudar um site) e devolve uma PROPOSTA. Nada muda sem o "sim". Também cuida da fila de pedidos dos sites.
// Documento fila_<número>: { t: pedido, u: link, site, st: novo|vendo|ver|ok|feito|nao, res: o que foi feito, at, em }.
// Arquivo público e sem dado pessoal: a lista de sites e as pastas vêm do banco.
(function (raiz) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, CT = node ? require('./central-tarefas.js') : raiz.CentralTarefas;
  const N = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), DIA = /^\d{4}-\d\d-\d\d$/, SEM = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'], SX = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const soma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), wd = d => new Date(d + 'T12:00:00Z').getUTCDay();
  const valido = d => DIA.test(d) && !isNaN(Date.parse(d + 'T12:00:00Z')) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d;
  const br = (d, h) => (d === h ? 'hoje' : d === soma(h, 1) ? 'amanhã' : SX[wd(d)] + ', ' + d.slice(8) + '/' + d.slice(5, 7));
  const semT = t => t.replace(/\s*\((?:\d+\s?h\s?\d*|\d+ min)\)\s*$/, ''), M1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  // Acha uma data no texto e devolve o resto sem ela
  function data(t, h) {
    const n = N(t), tira = m => (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(), pre = '(?:(?:para|pra|pro|em|no|na|ate) )?(?:o |a )?'; let m;
    if ((m = new RegExp('\\b' + pre + 'depois de amanha\\b').exec(n))) return { d: soma(h, 2), r: tira(m) };
    if ((m = new RegExp('\\b' + pre + 'amanha\\b').exec(n))) return { d: soma(h, 1), r: tira(m) };
    if ((m = new RegExp('\\b' + pre + 'hoje\\b').exec(n))) return { d: h, r: tira(m) };
    if ((m = new RegExp('\\b' + pre + '(?:semana que vem|proxima semana)\\b').exec(n))) return { d: soma(h, ((8 - wd(h)) % 7) || 7), r: tira(m) };
    if ((m = new RegExp('\\b' + pre + '(?:dia )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?\\b').exec(n))) { const p = x => String(x).padStart(2, '0'); let a = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : h.slice(0, 4), d = a + '-' + p(m[2]) + '-' + p(m[1]); if (!m[3] && d < h) d = (+a + 1) + d.slice(4); return valido(d) ? { d, r: tira(m) } : null; }
    if ((m = new RegExp('\\b' + pre + 'dia (\\d{1,2})\\b').exec(n))) { for (let i = 0, d = h; i < 62; i++, d = soma(d, 1)) if (+d.slice(8) === +m[1]) return { d, r: tira(m) }; return null; }
    if ((m = new RegExp('\\b' + pre + '(?:proxim[ao] )?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:[- ]feira)?(?: que vem)?\\b').exec(n))) return { d: soma(h, ((SEM.indexOf(m[1]) - wd(h) + 7) % 7) || 7), r: tira(m) };
    return null;
  }
  const VAZIO = new Set('para pra pro com sem que uma uns das dos nas nos por isso essa esse esta este atividade tarefa minha meu hoje amanha fazer aula'.split(' '));
  const pal = t => N(t).split(/[^a-z0-9]+/).filter(x => x.length > 2 && !VAZIO.has(x));
  const chave = x => (x.nova ? 'tn_' + x.id.slice(2) : 'ed_' + x.id), fora = (M, id) => !!(M[id] && (M[id].ok || M[id].skip));
  // Atividades abertas parecidas com o que ele escreveu, da mais parecida para a menos
  function acha(t, o) {
    const p = pal(t); if (!p.length) return [];
    const l = CT.todas(o.D, o.M).filter(x => !x.del && !x.livre && !fora(o.M, x.id) && x.d >= soma(o.hoje, -10)).map(x => { const q = pal(x.t), n = p.filter(a => q.some(b => b === a || (a.length > 4 && b.startsWith(a.slice(0, 5))))).length; return { x, n: n / p.length }; }).filter(y => y.n >= .5).sort((a, b) => b.n - a.n || (a.x.d < b.x.d ? -1 : 1));
    return l.filter(y => y.n === l[0].n).slice(0, 4).map(y => y.x);
  }
  // ---------- Mudanças possíveis. Cada uma vira { txt, docs: [[id, valor]] } ----------
  const F = {
    criar: (o, d, t, min) => { t = M1(String(t || '').trim().replace(/[.\s]+$/, '').slice(0, 150)); min = Math.min(480, parseInt(min, 10) || 0); if (!valido(d) || d < o.hoje || d > soma(o.hoje, 730) || t.length < 3) return null; const T = /\((?:\d+\s?h|\d+ min)/.test(t) || !min ? t : t + ' (' + (min < 60 ? min + ' min' : Math.floor(min / 60) + 'h' + (min % 60 ? String(min % 60).padStart(2, '0') : '')) + ')'; return { txt: 'Criar para ' + br(d, o.hoje) + ': ' + T, docs: [['tn_' + (Date.now() + Math.floor(Math.random() * 900)), { t: T, d, g: '', at: o.hoje }]] }; },
    mover: (o, id, d) => { const x = CT.todas(o.D, o.M).find(y => y.id === id && !y.del); if (!x || !valido(d) || d < o.hoje || d > soma(o.hoje, 730) || d === x.d) return null; const k = chave(x); return { txt: 'Passar para ' + br(d, o.hoje) + ': ' + semT(x.t), docs: [[k, { ...o.M[k], d: x.nova || d !== x.de ? d : undefined, mv: undefined, at: o.hoje }]] }; },
    feito: (o, id) => { const x = CT.todas(o.D, o.M).find(y => y.id === id && !y.del); return x && !fora(o.M, id) ? { txt: 'Marcar como feita: ' + semT(x.t), docs: [[id, { ok: true, at: o.hoje }]] } : null; },
    tirar: (o, id) => { const x = CT.todas(o.D, o.M).find(y => y.id === id && !y.del); return x && !fora(o.M, id) ? { txt: 'Tirar do plano: ' + semT(x.t), docs: [[id, { ok: false, skip: true, at: o.hoje }]] } : null; },
    objetivo: (o, mes, t) => { t = String(t || '').trim().slice(0, 120); const m = String(mes || '').padStart(2, '0'); return /^(0[1-9]|1[0-2])$/.test(m) && t.length > 2 ? { txt: 'Objetivo do mês ' + m + ' no Mural: ' + t, docs: [['mo_' + m, { t, at: o.hoje }]] } : null; },
    pedido: (o, site, t, u) => { t = String(t || '').trim().slice(0, 600); const s = sites(o.D).find(x => x.id === site) || sites(o.D)[0]; return t || u ? { txt: 'Pôr na fila de ' + s.n + ': ' + (t || u), fila: true, docs: [['fila_' + (Date.now() + Math.floor(Math.random() * 900)), { t, ...(u ? { u } : {}), site: s.id, st: 'novo', at: o.hoje }]] } : null; }
  };
  const sites = D => ((D && D.sites) || [{ id: 'central', n: 'Minha Central', re: 'central|calendario|mural' }]);
  const qualSite = (D, t) => { const n = N(t); return (sites(D).find(x => { try { return x.re && new RegExp(x.re).test(n); } catch (e) { return false; } }) || sites(D)[0]).id; };
  // Só aceita link comum da internet e tira o rastreio (utm, igsh)
  function limpa(u) { try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); if (!/^https?:$/.test(x.protocol) || x.username || !x.hostname.includes('.')) return ''; [...x.searchParams.keys()].forEach(k => { if (/^(utm_|igsh|fbclid|gclid|trk|rcm|si$)/i.test(k)) x.searchParams.delete(k); }); return x.href.slice(0, 400); } catch (e) { return ''; } }
  const conta = (o, txt, l) => { l = l.filter(Boolean); return l.length ? { p: txt, ops: l } : null; };
  // Texto dele -> proposta, sem IA. null quando não é um pedido claro.
  function le(q, o) {
    q = String(q).trim().replace(/^(?:(?:oi|ola|olá),? )?(?:kai[,:]? )?(?:por favor,? )?/i, ''); const n = N(q), h = o.hoje; let m;
    if ((m = /(?:https?:\/\/|www\.)\S+|\b(?:instagram|linkedin|youtube)\.com\/\S+/i.exec(q))) {
      const u = limpa(m[0].replace(/[),.;]+$/, '')); if (!u) return null; const t = q.replace(m[0], ' ').replace(/\s+/g, ' ').trim(), alvo = t ? qualSite(o.D, t) : /linkedin/.test(u) ? 'perfil' : 'central', S = sites(o.D), ord = [...S.filter(x => x.id === alvo), ...S.filter(x => x.id !== alvo)].slice(0, 5);
      return { p: 'Eu não abro o post daqui. Ele entra na fila, e a rotina diária abre, guarda a técnica no segundo cérebro e aplica. Em qual site?', ops: ord.map(s => ({ ...F.pedido(o, s.id, t, u), bot: s.n })) };
    }
    if (/\?\s*$/.test(q) || /^(como|onde|o que|qual|quando|por ?que|quanto|quem)\b/.test(n) || q.length > 600) return null;
    if ((m = /^(?:ja )?(?:fiz|terminei|acabei|conclui)\s+(.{4,})$/.exec(n)) || (m = /^(?:marca|marque|marcar)\s+(.{4,}?)\s+(?:como|de) feit[ao]\W*$/.exec(n))) return conta(o, 'Achei isto no plano:', acha(m[1], o).map(x => F.feito(o, x.id)));
    if ((m = /^(?:guardei|juntei|depositei)\s+(?:r\$ ?)?([\d.,]+)\s*(?:reais |real )?(?:para|pra|pro|no|na|em)\s+(?:o |a |cofre (?:de |da |do )?)?(.{3,})$/.exec(n))) { const CF = node ? null : raiz.CentralCofres, v = CF ? CF.num(m[1]) : 0, L = CF ? CF.lista(o.D, o.M).filter(c => pal(m[2]).some(p => pal(c.n).includes(p) || c.k.includes(p))) : []; return v ? conta(o, 'Confere?', L.slice(0, 3).map(c => { const { k, i, ...x } = c; return { txt: 'Somar R$ ' + v.toLocaleString('pt-BR') + ' em ' + c.n, docs: [[k, { ...x, tem: (x.tem || 0) + v, l: [...(x.l || []), { d: h, v }].slice(-200), at: h }]] }; })) : null; }
    const verbo = /^(?:mud|troc|melhor|coloc|p[oo]e|ponh|bot|tir|deix|arrum|consert|cri|faz|faca|refaz|aument|diminu|quero|queria|adicion|inclu)/.test(n), deSite = /\b(sites?|aplicativos?|app|tela|abas?|layout|design|visual|cores|cor|botao|botoes|letras?|animac\w*|transic\w*|fundo|menu)\b/.test(n);
    if (verbo && deSite) return conta(o, 'Isso muda o site, então vai para a fila. O que for pequeno a rotina aplica. O que for grande ela mostra antes.', [F.pedido(o, qualSite(o.D, q), q)]);
    if ((m = /^(?:mov[ae]r?|passa|passe|passar|mud[ae]r?|adi[ae]r?|jog[au]e?|empurr[ae]|remarc[ae]r?|remarque)\s+(.{3,})$/.exec(n))) { const d = data(q.slice(q.length - m[1].length), h); return d && conta(o, 'Achei isto no plano:', acha(d.r, o).map(x => F.mover(o, x.id, d.d))); }
    if ((m = /^(?:tir[ae]r?|apag[ae]r?|apague|remov[ae]r?|cancel[ae]r?|exclu[ia]r?|desist[io] d[eao])\s+(.{3,})$/.exec(n))) return conta(o, 'Achei isto no plano:', acha(m[1].replace(/\bdo (plano|calendario)\b/, ''), o).map(x => F.tirar(o, x.id)));
    if ((m = /^(?:cri[ae]r?|adicion[ae]r?|acrescent[ae]r?|coloc[ae]r?|coloque|poe|por|ponha|bot[ae]|inclu[ia]r?|anot[ae]r?|agend[ae]r?|marc[ae]r?|marque|me lembr[ae](?: de)?|lembr[ae]r?(?: de)?)\s+(.{3,})$/.exec(n))) {
      let r = q.slice(q.length - m[1].length); const d = data(r, h); if (d) r = d.r; let min = 0; r = r.replace(/\(?\b(?:de |por |em )?(\d{1,3})\s*(min(?:utos)?|h(?:oras?)?)\b\)?/i, (a, x, y) => { min = /^h/i.test(y) ? x * 60 : +x; return ' '; }); r = r.replace(/^(?:(?:a |uma )?(?:atividade|tarefa)(?: de|:)?\s+)/i, '').trim().replace(/^(?:de|para|pra)\s+/i, '').replace(/\b(?:no|ao) (?:plano|calend[áa]rio)\b/i, '').replace(/\s+/g, ' ').replace(/[\s,:]+$/, '').trim();
      if (r.length < 3) return null; if (d) return conta(o, 'Confere?', [F.criar(o, d.d, r, min)]);
      return conta(o, 'Para que dia?', [0, 1, 2].map(i => soma(h, i)).concat(soma(h, ((8 - wd(h)) % 7) || 7)).filter((x, i, l) => l.indexOf(x) === i).map(x => { const y = F.criar(o, x, r, min); return y && { ...y, bot: M1(br(x, h)) }; }));
    }
    return null;
  }
  // Linhas "tipo | valor | valor" que a IA sugeriu. Tudo passa pelas mesmas regras; o que não vale é descartado.
  const deIA = (l, o) => (Array.isArray(l) ? l : []).slice(0, 6).map(t => { const [f, ...a] = String(t).split('|').map(x => x.trim()); return Object.hasOwn(F, f) && f !== 'pedido' ? F[f](o, ...a) : f === 'pedido' ? F.pedido(o, a[0], a[1]) : null; }).filter(Boolean);
  // Como estava antes, para desfazer
  const antes = (docs, M, h) => docs.map(([k]) => [k, M[k] !== undefined ? M[k] : /^(tn_|fila_)/.test(k) ? { del: true, at: h } : k.startsWith('mo_') ? { t: '', at: h } : { ok: false, at: h }]);
  const fila = M => Object.entries(M).filter(([k, v]) => k.startsWith('fila_') && v && !v.del).map(([k, v]) => ({ k, ...v })).sort((a, b) => (a.k < b.k ? 1 : -1));
  // Texto pronto para levar a qualquer IA: diz onde está o código, as regras e o que entregar
  function paraIA(D, x) {
    const s = sites(D).find(y => y.id === x.site) || sites(D)[0];
    return ['Continue este pedido do site "' + s.n + '".', '', 'Pedido: ' + (x.t || 'aproveitar a ideia do link abaixo'), x.u && 'Link de inspiração: ' + x.u, x.res && 'O que já foi feito: ' + x.res, '', 'Endereço: ' + s.url, s.pasta && 'Pasta no computador: ' + s.pasta, s.repo && 'Código: ' + s.repo, 'Estilo deste site: ' + s.estilo, '', 'Antes de mexer:', '1. Leia o AGENTS.md da pasta do site e a nota "' + (s.nota || 'Biblioteca de animações - leia primeiro') + '" do meu segundo cérebro.', '2. Se houver link, olhe o post inteiro e diga qual parte vale trazer e por quê. Traga a organização e a ideia, sem copiar o desenho de quem fez.', '3. Não ponha dado pessoal, senha ou chave no código.', '4. Teste em 375 e 1280 de largura. Mostre o resultado antes de publicar.', '5. No fim, escreva o que mudou em 3 linhas simples, para eu registrar na fila.'].filter(x => x !== false && x != null && x !== undefined).join('\n');
  }
  // ---------- Tela ----------
  const NOM = { novo: 'Na fila', vendo: 'Em andamento', ver: 'Espera o seu sim', ok: 'Aprovado, vai ser aplicado', feito: 'Feito', nao: 'Recusado' };
  let onde = '', aviso = null;
  function tela(o) {
    const { h, bt, det, D, M, hoje, salva, varios, copia, url } = o, S = sites(D), L = fila(M), s = raiz.CentralCenas.s, nome = i => (S.find(x => x.id === i) || S[0]).n, ab = L.filter(x => !['feito', 'nao'].includes(x.st)), fim = L.filter(x => ['feito', 'nao'].includes(x.st));
    const item = x => h('li.st-' + x.st, null, h('div', null, h('b', null, x.t || 'Aproveitar a ideia deste post'), h('small', null, nome(x.site) + '. ' + (NOM[x.st] || 'Na fila') + (x.em ? ' em ' + x.em.slice(8, 10) + '/' + x.em.slice(5, 7) : '') + '.'), x.u && /^https?:/.test(x.u) && h('a', { href: x.u, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir o link'), x.res && h('p', null, x.res)),
      h('div.row', null, x.st === 'ver' && [bt('Pode aplicar', () => { const { k, ...v } = x; salva(k, { ...v, st: 'ok', at: hoje }); }, '', { id: 'fqs' + x.k }), bt('Não quero', () => { const { k, ...v } = x; salva(k, { ...v, st: 'nao', at: hoje }); }, 'q', { id: 'fqn' + x.k })], x.st !== 'feito' && x.st !== 'nao' && bt('Copiar para outra IA', e => copia(e.currentTarget, paraIA(D, x)), 'q', { id: 'fqc' + x.k }), bt('Tirar', () => { const { k, ...v } = x; aviso = k; salva(k, { ...v, del: true, at: hoje }); }, 'lk', { id: 'fqx' + x.k, 'aria-label': 'Tirar da fila: ' + (x.t || x.u) })));
    const n = i => ab.filter(x => x.site === i).length;
    // A Central no meio e cada site ligado a ela; o número é o de pedidos abertos
    const mapa = () => { const V = S.filter(x => x.id !== 'central'), W = 900, H = 330, g = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'cmapa', 'aria-hidden': 'true' }), P = V.map((x, i) => { const a = Math.PI * (1 + (i + .5) / V.length); return [x, W / 2 + Math.cos(a) * 385, H - 26 + Math.sin(a) * 262]; });
      g.append(...P.map(([x, a, b], i) => s('path', { d: 'M' + W / 2 + ' ' + (H - 40) + 'Q' + (W / 2 + (a - W / 2) * .35) + ' ' + b + ' ' + a + ' ' + b, class: 'cfio' + (n(x.id) ? ' vivo' : ''), style: '--c:' + x.cor + ';--i:' + i, pathLength: 100 })), ...P.flatMap(([x, a, b]) => [s('circle', { cx: a, cy: b, r: 25, fill: x.cor }), s('text', { x: a, y: b + 8, class: 'cnum' }, String(n(x.id) || '')), s('text', { x: a, y: b - 36, class: 'cnom' }, x.c || x.n)]), s('path', { d: 'M' + (W / 2 - 74) + ' ' + H + 'v-52h148v52z', class: 'cbase' }), s('text', { x: W / 2, y: H - 20, class: 'ccen' }, 'Central')); return g; };
    return h('div.cmd', null, h('h2', null, 'Seus sites, em um lugar só'),
      aviso && M[aviso] && M[aviso].del && h('p.fvolta', { role: 'status' }, 'Tirei da fila. ', bt('Desfazer', () => { const k = aviso, { del, ...v } = M[k]; aviso = null; salva(k, v); }, 'lk', { id: 'fqv' })),
      mapa(), h('div.cst', null, S.map(x => h('article', { style: '--c:' + x.cor }, h('h3', null, x.n), h('p', null, x.para), x.sit && h('p.g', null, x.sit), h('div.row', null, /^https:|^\//.test(x.url || '') && h('a.b', { href: x.url, ...(x.url[0] === '/' ? {} : { target: '_blank', rel: 'noopener' }) }, 'Abrir'), bt('Pedir mudança', () => { onde = x.id; const a = document.getElementById('cmS'), b = document.getElementById('cmT'); a.value = x.id; b.focus(); b.scrollIntoView({ block: 'center' }); }, 'q', { id: 'cmp' + x.id, 'data-u': 'Pedir mudança' }))))),
      h('h2', null, 'Pedir uma mudança'), h('p', null, 'Cole um link de post ou escreva o que quer mudar. O pedido fica guardado aqui até virar mudança.'),
      h('form', { id: 'fcmd' }, h('label', { for: 'cmT' }, 'O que você viu ou quer mudar'), h('textarea', { id: 'cmT', rows: 2, maxlength: 600, placeholder: 'Cole o link e diga o que gostou' }), h('div.row', null, h('label.fld', null, 'Em qual site ', h('select', { id: 'cmS' }, S.map(x => h('option', { value: x.id, selected: x.id === (onde || 'central') }, x.n)))), h('button', null, 'Pôr na fila'))),
      h('section', null, h('h2', null, 'Fila de pedidos'), ab.length ? h('ul.fq', null, ab.map(item)) : h('p', null, 'Nenhum pedido aberto.'), fim.length > 0 && det('fqf', 'Já resolvidos (' + fim.length + ')', h('ul.fq', null, fim.slice(0, 20).map(item))), h('p.g', null, D.filaNota || 'A rotina diária lê esta fila. Quer adiantar? Toque em "Copiar para outra IA" e cole no ChatGPT, no Gemini ou no Claude.')));
  }
  function envia(id, o) {
    if (id !== 'fcmd') return false; const c = o.$('cmT'), t = c.value.trim(); if (!t) { c.focus(); return true; }
    const m = /(?:https?:\/\/|www\.)\S+|\b(?:instagram|linkedin)\.com\/\S+/i.exec(t), u = m ? limpa(m[0]) : '', r = F.pedido(o, o.$('cmS').value, m && u ? t.replace(m[0], ' ').replace(/\s+/g, ' ').trim() : t, u); if (!r) return true; onde = o.$('cmS').value; c.value = ''; c.defaultValue = ''; o.salva(r.docs[0][0], r.docs[0][1]); return true;
  }
  const C = { le, deIA, data, acha, antes, fila, sites, paraIA, limpa, tela, envia };
  if (node) module.exports = C; else raiz.CentralComando = C;
})(typeof window === 'undefined' ? globalThis : window);

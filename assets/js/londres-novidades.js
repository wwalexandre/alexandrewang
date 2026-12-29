// Eventos e melhorias de Londres. O conteúdo chega por qualquer IA ou pelo robô do GitHub (londres_novidades) e fica no banco.
// A escolha do dono fica em lo_evd e lo_idd, separada do conteúdo: atualizar os eventos nunca apaga o que ele decidiu.
window.LondresNovidades = { cria(A) {
  'use strict';
  const { h, bt, fora, br, sem, dif, hj } = A, TP = { arte: 'Arte', musica: 'Música', teatro: 'Teatro', esporte: 'Esporte', mercado: 'Mercado', festa: 'Festa', cidade: 'Cidade', tecnologia: 'Dados e IA' };
  // Evento novo, ainda sem foto própria: a do lugar onde acontece. Sem lugar conhecido fica sem foto, nunca uma que não tem a ver
  const LUGAR = [[/British Museum/i, 'bri'], [/Tate/i, 'tat'], [/Globe/i, 'glo'], [/National Gallery/i, 'nat'], [/National Museum of Scotland/i, 'sco'], [/V&A/i, 'vam'], [/Royal Mile|Holyrood/i, 'roy']];
  const chave = e => A.bal(e.id).ft || (LUGAR.find(x => x[0].test(e.onde || '')) || [])[1];
  // Autor e licença das fotos que aparecem nos eventos (as licenças pedem o crédito junto)
  const creditos = l => h('details.cred', { id: 'dtCe' }, h('summary', null, 'De quem são as fotos'), h('ul', null, l.filter(e => A.cred(chave(e))).map(e => { const [autor, lic, pag] = A.cred(chave(e)); return h('li', null, e.nome + ': ' + autor + ', ', fora(pag, lic + ', Wikimedia Commons')); })));
  const TI = { recurso: 'Recurso novo', layout: 'Visual', conteudo: 'Conteúdo', processo: 'Jeito de trabalhar' }, VELHA = 14;
  let tipo = '';
  const M = () => A.M(), F = k => (M()[k] || {}).f || {}, poe = (k, id, v) => A.salva(k, { f: { ...F(k), [id]: v }, at: hj() });
  const nome = p => p ? (p === 'robo' ? 'robô' : p.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join(' ')) : '';
  // Só o que ainda dá para ver na viagem. Num link sem as datas, vale o período do próprio evento.
  const diasDe = e => !A.datas() ? [e.de] : A.dias().filter(d => d >= e.de && d <= (e.ate || e.de));
  const todos = () => ((M().lo_evn || {}).l || []).filter(e => e && !e.tirar && diasDe(e).length && (e.ate || e.de) >= hj());
  const dec = e => F('lo_evd')[e.id] || {}, diaDe = e => { const D = diasDe(e), v = dec(e).d; return D.includes(v) ? v : D.includes(e.dia) ? e.dia : D[0]; };
  const novos = () => todos().filter(e => !dec(e).v), quer = () => todos().filter(e => dec(e).v === 'quero');
  const ideias = () => ((M().lo_ide || {}).l || []).filter(Boolean), dIde = i => { const v = F('lo_idd')[i.id]; return v && v.st === i.st ? v.v : ''; }, abertas = () => ideias().filter(i => i.st !== 'feito' && !dIde(i));
  const buscas = () => Object.entries(F('lo_bus')).sort((a, b) => a[1] < b[1] ? 1 : -1), porIA = () => buscas().filter(x => x[0] !== 'robo')[0], parada = () => { const b = porIA(); return b ? dif(b[1], hj()) : null; };
  const quando = e => !e.ate || e.ate === e.de ? br(e.de) : 'até ' + br(e.ate);

  // Entra no roteiro do dia, no mesmo formato dos outros eventos
  const noDia = d => quer().filter(e => diaDe(e) === d).map(e => [d, e.hora || '', e.nome, e.texto, e.fonte]);

  function copia(txt, b) { const era = b.textContent, v = t => { b.textContent = t; setTimeout(() => { if (b.isConnected) b.textContent = era; }, 2500); }; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => v('Copiado'), () => v('Não copiou')); }
  const pedidos = l => { const p = (M().lo_ped || {}).l || []; return p.filter(x => l.includes(x.id)).map(x => h('p', null, bt(x.b, e => copia(x.t, e.currentTarget), 'q', { id: 'cp' + x.id }), h('span.g', null, ' ' + x.x))); };

  function cartao(e) {
    const D = diasDe(e), v = dec(e), id = e.id, ro = A.ro();
    // Foto do evento (lo_bal.ft)
    const b = A.bal(id), k = chave(e), img = k && A.foto(k, 'Foto: ' + e.nome);
    return h('li.nv' + (v.v ? '.' + v.v : ''), { id: 'ev-' + id }, h('div.nv-q', null, h('b', null, quando(e)), h('span', null, TP[e.tipo] || '')), h('div', null, img && h('div.nv-f', null, img), h('h3', null, e.nome), h('p.g', null, e.onde + (e.hora ? ', ' + e.hora : '')), h('p', null, e.texto), h('p', null, h('b', null, e.preco)), e.aviso && h('p.nv-a', null, e.aviso),
      (b.v || b.c) && h('ul.bal', null, b.v && h('li.pro', null, h('span.so', null, 'A favor: '), b.v), b.c && h('li.con', null, h('span.so', null, 'Contra: '), b.c)),
      !ro && (v.v === 'quero' ? h('p.nv-d', null, h('label', { for: 'dd' + id }, 'No roteiro em '), h('select', { id: 'dd' + id, change: x => poe('lo_evd', id, { ...v, d: x.target.value }) }, D.map(d => h('option', { value: d, selected: d === diaDe(e) }, br(d) + ', ' + sem(d)))), bt('Tirar do roteiro', () => poe('lo_evd', id, {}), 'lk', { id: 'ex' + id }))
        : v.v === 'nao' ? h('p', null, bt('Voltar para a lista', () => poe('lo_evd', id, {}), 'lk', { id: 'ex' + id }))
        : h('div.row', null, bt('Queremos ir', () => poe('lo_evd', id, { v: 'quero', d: diaDe(e), at: hj() }), 'p', { id: 'eq' + id, 'aria-label': 'Queremos ir: ' + e.nome }), bt('Não', () => poe('lo_evd', id, { v: 'nao', at: hj() }), 'q', { id: 'en' + id, 'aria-label': 'Não quero: ' + e.nome }))),
      !v.v && !ro && h('p.g', null, 'Cabe em ' + br(diaDe(e)) + ', ' + sem(diaDe(e)) + '.'), h('p.g', null, fora(e.fonte, 'Página oficial'), ' Conferido em ' + br(e.em) + (ro ? '' : ' por ' + nome(e.por)) + '.')));
  }
  const lista = l => h('ul.nvs', null, l.map(cartao)), ordem = (a, b) => (a.ate || a.de) < (b.ate || b.de) ? -1 : 1;

  function estado() {
    if (A.ro()) return null; const b = buscas(), n = parada();
    return h('section.nv-b', null, n !== null && n <= VELHA ? null : h('p.aviso', null, n === null ? 'Nenhuma IA procurou eventos ainda.' : 'Faz ' + n + ' dias que nenhuma IA procura evento novo. Copie o pedido e cole em qualquer uma.'),
      b.length > 0 && h('p.g', null, 'Última busca: ' + b.slice(0, 4).map(([p, d]) => nome(p) + ' em ' + br(d)).join(', ') + '.'), pedidos(['eventos']));
  }
  function eventos() {
    const cult = todos().filter(e => e.tipo !== 'tecnologia').sort(ordem), tec = todos().filter(e => e.tipo === 'tecnologia').sort(ordem), tem = {}; cult.forEach(e => { tem[e.tipo] = (tem[e.tipo] || 0) + 1; }); if (tipo && !tem[tipo]) tipo = '';
    const ve = l => l.filter(e => !tipo || e.tipo === tipo), n = ve(cult.filter(e => !dec(e).v)), q = ve(cult.filter(e => dec(e).v === 'quero')), x = cult.filter(e => dec(e).v === 'nao');
    if (A.ro()) return [h('section', null, lista(cult)), creditos(todos()), tec];
    return [estado(), Object.keys(tem).length > 1 && h('div.fil', { role: 'group', 'aria-label': 'Filtrar eventos' }, [['', 'Tudo', cult.length], ...Object.entries(tem).map(([k, v]) => [k, TP[k], v])].map(([k, t, v]) => bt(t + ' ' + v, () => { tipo = tipo === k ? '' : k; A.redesenha(); }, 'q', { id: 'et' + k, 'aria-pressed': String(tipo === k) }))),
      n.length > 0 && h('section', null, h('h2', null, n.length === 1 ? 'Falta decidir 1' : 'Falta decidir ' + n.length), lista(n)), q.length > 0 && h('section', null, h('h2', null, 'Vocês querem ir'), lista(q)),
      !n.length && !q.length && h('p', null, 'Nada para decidir agora.'), x.length > 0 && h('details', { id: 'dtX' }, h('summary', null, 'Os que você não quis, ' + x.length), lista(x)), creditos(todos()), tec];
  }
  const tec = l => l.length > 0 && lista(l);

  function ideia(i) {
    const v = dIde(i), id = i.id, r = x => poe('lo_idd', id, { v: x, st: i.st, at: hj() }), pr = i.st === 'previa';
    return h('li.nv', { id: 'id-' + id }, h('div.nv-q', null, h('b', null, i.st === 'feito' ? 'Feito' : pr ? 'Prévia' : v === 'sim' ? 'Aprovada' : v === 'nao' ? 'Recusada' : 'Ideia'), h('span', null, TI[i.tipo] || '')), h('div', null, h('h3', null, i.t), h('p', null, i.x),
      pr && /^https:\/\/[a-z0-9.-]+\.vercel\.app(\/|$)/.test(i.link || '') && h('p', null, fora(i.link, 'Ver como ficou', 'b')),
      i.st === 'feito' ? null : v ? h('p.g', null, (v === 'nao' ? 'Você disse não. ' : pr ? 'Você aprovou. A IA já pode publicar. ' : 'Você disse sim. A IA monta e volta com uma prévia. '), bt('Mudar', () => poe('lo_idd', id, {}), 'lk', { id: 'iu' + id })) : h('div.row', null, bt(pr ? 'Pode publicar' : 'Quero', () => r('sim'), 'p', { id: 'iq' + id, 'aria-label': (pr ? 'Pode publicar: ' : 'Quero: ') + i.t }), bt(pr ? 'Não gostei' : 'Não', () => r('nao'), 'q', { id: 'in' + id, 'aria-label': 'Não quero: ' + i.t })),
      h('p.g', null, 'Ideia de ' + nome(i.por) + ', ' + br(i.desde) + '.')));
  }
  function melhorias() {
    const l = ideias(), a = abertas(), and = l.filter(i => i.st !== 'feito' && dIde(i) === 'sim'), f = l.filter(i => i.st === 'feito'), n = l.filter(i => dIde(i) === 'nao' && i.st !== 'feito'), u = x => h('ul.nvs', null, x.map(ideia)), meus = Object.entries(M()).filter(([k, v]) => k.startsWith('fila_') && v && !v.del && v.site === 'londres' && v.st !== 'feito');
    return [h('section', null, h('h2', null, a.length ? 'Esperando o seu sim' : 'Nenhuma ideia esperando você'), a.length > 0 && u(a)), and.length > 0 && h('section', null, h('h2', null, 'Em andamento'), u(and)),
      h('section', null, h('h2', null, 'Pedir uma mudança'), h('form', { id: 'fpm' }, h('label', { for: 'pmT' }, 'O que deveria mudar neste site?'), h('textarea', { id: 'pmT', rows: 3, maxlength: 600 }), h('button', null, 'Pôr na fila')), h('p.g', null, 'Cai na mesma fila da Central. A próxima IA que abrir a fila lê e responde.'), meus.length > 0 && h('ul.gl', null, meus.map(([, v]) => h('li', null, h('span', null, v.t || v.u), h('b', null, v.st === 'ver' ? 'Tem proposta' : v.st === 'ok' ? 'Aprovado' : 'Na fila'))))),
      h('section', null, h('h2', null, 'Chamar qualquer IA'), h('p', null, 'Copie, cole e envie. Serve para o Muse, o ChatGPT, o Gemini ou outra que consiga escrever no seu GitHub.'), pedidos(['eventos', 'precos', 'ideias', 'visual'])),
      f.length > 0 && h('details', { id: 'dtF' }, h('summary', null, 'O que já ficou pronto, ' + f.length), u(f)), n.length > 0 && h('details', { id: 'dtN' }, h('summary', null, 'O que você recusou, ' + n.length), u(n))];
  }
  function aviso() { const n = novos().filter(e => e.tipo !== 'tecnologia').length, i = abertas().length, s = (q, a, b) => q + ' ' + (q === 1 ? a : b); return (n || i) && h('section.nv-h', null, h('h2', null, 'Chegou novidade'), h('div.row', null, n > 0 && bt(s(n, 'evento para decidir', 'eventos para decidir'), () => A.vai('eventos'), 'p', { id: 'nvE' }), i > 0 && bt(s(i, 'ideia de melhoria', 'ideias de melhoria'), () => A.vai('melhorias'), 'q', { id: 'nvI' }))); }
  // O que vai no link de acesso: só eventos, sem os recusados e sem as ideias. O dia escolhido só vai se o link mostra as datas
  const paraLink = datas => ({ lo_evn: { l: todos().filter(e => dec(e).v !== 'nao').map(({ por, dia, desde, ...e }) => e) }, lo_evd: { f: datas ? Object.fromEntries(quer().map(e => [e.id, { v: 'quero', d: diaDe(e) }])) : {} } });
  return { eventos, tec, melhorias, aviso, noDia, paraLink };
} };

// Atualizações da Central: de onde vem cada coisa, o que chegou e as versões dos sites.
// O conteúdo vem do documento privado `novidades`, escrito só pelas rotinas. A tela grava apenas `nv_visto`.
//   novidades: { f: [{ k, n, em, cada, lim, x }], l: [{ em: 'AAAA-MM-DDTHH:MM' (a hora é opcional), s: fonte, t, x, u, ir, site, v }] }
// Este arquivo é público: só o desenho e as regras moram aqui.
(raiz => {
  const node = typeof module !== 'undefined' && module.exports;
  const dias = (a, b) => Math.round((Date.parse(b.slice(0, 10) + 'T12:00') - Date.parse(a.slice(0, 10) + 'T12:00')) / 864e5);
  const lista = M => (((M || {}).novidades || {}).l || []).filter(x => x && x.t && /^\d{4}-\d\d-\d\d(T\d\d:\d\d|$)/.test(x.em || '')).slice().sort((a, b) => (a.em < b.em ? 1 : a.em > b.em ? -1 : 0));
  const visto = M => ((M || {}).nv_visto || {}).em || '';
  const novas = M => lista(M).filter(x => x.em > visto(M));
  // Uma fonte está em dia, atrasada (passou do limite de dias) ou nunca foi lida
  function fontes(M, hoje, vivo) {
    return (((M || {}).novidades || {}).f || []).map(x => {
      const ag = x.k === 'agenda' && vivo && vivo.n > 0, em = ag ? hoje : x.k === 'agenda' && M.agenda_copia ? M.agenda_copia.em : x.k === 'atlas' && M.atlas && M.atlas.em ? String(M.atlas.em).slice(0, 10) : x.em || '';
      if (x.k === 'agenda2' && vivo && vivo.n > 1) return { ...x, em: hoje, st: 'ok', vivo: true };
      const st = !em || !/^\d{4}-\d\d-\d\d/.test(em) ? 'nunca' : x.parada ? 'parada' : dias(em, hoje) > (x.lim || 2) ? 'atras' : 'ok';
      return { ...x, em, st, vivo: !!ag };
    });
  }
  const ST = { ok: 'Em dia', atras: 'Atrasada', parada: 'Precisa de você', nunca: 'Ainda não lida' };
  const ruins = (M, hoje, vivo) => fontes(M, hoje, vivo).filter(x => x.st === 'atras' || x.st === 'nunca');
  const quando = (em, hoje) => { const n = dias(em, hoje), h = em.slice(11, 16); return (n === 0 ? 'hoje' : n === 1 ? 'ontem' : em.slice(8, 10) + '/' + em.slice(5, 7)) + (h ? ', ' + h : ''); };
  const FN = { agenda: 'Agenda', linkedin: 'LinkedIn', instagram: 'Instagram', plano: 'Plano', atlas: 'Atlas', site: 'Site', radar: 'Concursos', fila: 'Seu pedido' };
  // A notinha da tela Hoje: uma linha, sempre no mesmo lugar
  function nota(o) {
    const { h, bt, M, hoje, vivo } = o; if (!M.novidades) return null;
    const n = novas(M), r = ruins(M, hoje, vivo), ab = (t, c) => bt(t, () => o.vai('novo'), c, { id: 'nvA', 'data-u': 'Ver atualizações' });
    if (n.length) return h('section.nvn', { 'aria-label': 'Atualizações' }, h('p', null, h('b', null, n.length === 1 ? '1 novidade: ' : n.length + ' novidades. '), n.length > 1 && 'A última: ', n[0].t), h('div.row', null, ab('Ver o que mudou', 'q'), bt('Já vi', () => o.salva('nv_visto', { em: n[0].em }), 'lk', { id: 'nvV' })), r.length > 0 && h('p.g', null, 'Atrasado: ' + r.map(x => x.n).join(', ') + '.'));
    return h('p.g.nvq', null, r.length ? 'Atrasado: ' + r.map(x => x.n).join(', ') + '. ' : 'Nada novo desde a sua última visita. ', ab('Ver atualizações', 'lk'));
  }
  function tela(o) {
    const { h, bt, det, D, M, hoje, vivo } = o;
    if (!M.novidades) return h('p', null, 'As rotinas ainda não escreveram nada aqui.');
    const S = o.sites(D), nome = i => (S.find(x => x.id === i) || {}).n || '', L = lista(M), v = o.antes == null ? visto(M) : o.antes, vs = L.filter(x => x.s === 'site'), ch = L.filter(x => x.s !== 'site');
    const item = x => h('li' + (x.em > v ? '.nova' : ''), null, h('p.nvq', null, h('b', null, FN[x.s] || 'Central'), ' ' + quando(x.em, hoje), x.em > v && h('span.nvt', null, 'Nova')), h('p', null, x.t), x.x && h('p.g', null, x.x), (x.u || x.ir) && h('p', null, /^https:\/\//.test(x.u || '') && h('a', { href: x.u, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir o link'), x.ir && o.TELAS.includes(x.ir) && bt('Ver na Central', () => o.vai(x.ir), 'lk')));
    const versoes = s => { const l = vs.filter(x => x.site === s.id); if (!l.length) return null; const [a, ...r] = l;
      const volta = x => bt('Pedir para voltar a esta', e => { o.pede(s.id, 'Voltar para a versão de ' + quando(x.em, '2000-01-01') + (x.v ? ' (' + x.v + ')' : '') + ': ' + x.t); e.currentTarget.replaceWith(h('span', { role: 'status' }, 'Pedido na fila. ', bt('Ver a fila', () => o.vai('projetos'), 'lk'))); }, 'lk', { 'data-u': 'Pedir versão antiga' });
      return h('article', { style: '--c:' + (s.cor || '#0e1828') }, h('h3', null, s.n), h('p', null, h('b', null, 'No ar desde ' + quando(a.em, hoje) + '. '), a.t), r.length > 0 && det('nvs_' + s.id, 'Versões anteriores (' + r.length + ')', h('ul.nvl', null, r.map(x => h('li', null, h('p', null, h('b', null, quando(x.em, hoje) + '. '), x.t), h('p', null, volta(x))))))); };
    return h('div.nv', null, h('h2', null, 'O que chegou'), ch.length ? [h('ul.nvl', null, ch.slice(0, 6).map(item)), ch.length > 6 && det('nvm', 'Mais antigas (' + (ch.length - 6) + ')', h('ul.nvl', null, ch.slice(6, 60).map(item)))] : h('p', null, 'Nada ainda. A primeira leitura escreve aqui.'),
      h('h2', null, 'De onde vem cada coisa'), h('ul.nvf', null, fontes(M, hoje, vivo).map(x => h('li.f-' + x.st, null, h('div', null, h('b', null, x.n), h('span', null, x.vivo ? 'Ao vivo' : ST[x.st])), h('p', null, x.vivo ? 'Lida sempre que você abre a Central.' : (x.em ? 'Última leitura: ' + quando(x.em, hoje) + '. ' : '') + (x.cada || '')), x.x && !x.vivo && h('p.g', null, x.x), (x.k === 'agenda' || x.k === 'agenda2') && !x.vivo && h('p', null, bt('Ligar ao vivo', o.irAg, 'lk', { id: 'nv_' + x.k }))))),
      h('h2', null, 'Versões dos sites'), h('p', null, 'Cada publicação fica guardada. Voltar a uma antiga não apaga o seu progresso, porque ele fica no banco.'), h('div.cst', null, S.map(versoes)));
  }
  const C = { lista, novas, visto, fontes, ruins, quando, nota, tela };
  if (node) module.exports = C; else raiz.CentralNovo = C;
})(typeof window === 'undefined' ? globalThis : window);

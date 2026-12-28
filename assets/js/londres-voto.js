// Voto de cada um em /londres. O dono vota logado; a outra pessoa, por um link que só deixa votar (votar_link, no banco).
// Um não vê o voto do outro antes de dar o seu, para ninguém escolher só para agradar.
(() => {
  'use strict';
  // eu: { id: 'quero'|'nao' }, outros: [{ nome, f }]. Só entra lugar em que pelo menos dois votaram, e um deles sou eu.
  function junta(lug, eu, outros) {
    const g = { todos: [], div: [], nenhum: [] };
    lug.forEach(x => { if (!eu[x.id]) return; const v = outros.filter(o => (o.f || {})[x.id]).map(o => ({ nome: o.nome, v: o.f[x.id] })); if (!v.length) return;
      const l = [{ nome: 'Você', v: eu[x.id] }, ...v], q = l.filter(y => y.v === 'quero').length; g[q === l.length ? 'todos' : q ? 'div' : 'nenhum'].push({ x, l }); });
    return g;
  }
  const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  const frase = l => { const q = l.filter(y => y.v === 'quero').map(y => y.nome), n = l.filter(y => y.v !== 'quero').map(y => y.nome.replace('Você', 'você')); return lista(q) + (q.length > 1 ? ' querem, ' : q[0] === 'Você' ? ' quer, ' : ' quer, ') + lista(n) + ' não.'; };
  // A: { h, bt, foto, br, todos, eu, outros, vota, preco, regiao, diaDe, foi, abre, ro, muda, links, tem }
  function cria(A) {
    const { h, bt } = A, pulados = new Set(); let ult = '', visto = '';
    const faltam = () => { const e = A.eu(), l = A.todos().filter(x => !A.foi(x) && !e[x.id]), n = l.filter(x => !pulados.has(x.id)); if (!n.length) pulados.clear(); return n.length ? n : l; };
    const da = (x, v) => { ult = x.id; pulados.delete(x.id); A.vota(x.id, v); const t = document.getElementById('vtq'); if (t) t.focus({ preventScroll: true }); };
    function cartao(x, i, n) {
      const novo = visto !== x.id; visto = x.id;
      return h('article.vt' + (novo ? '.vem' : ''), null, h('button.vt-f', { type: 'button', id: 'vtF', 'aria-label': 'Ver detalhes de ' + x.n, click: e => A.abre(x.id, e.currentTarget) }, A.foto(x.id, '') || h('span.sf', { 'aria-hidden': 'true' }, x.n[0]), h('span.sim', { 'aria-hidden': 'true' }, 'Quero ir'), h('span.nao', { 'aria-hidden': 'true' }, 'Não faço questão')),
        h('div.vt-c', null, h('p.g', null, [A.regiao(x), A.preco(x)].filter(Boolean).join('. ')), h('h2', null, x.n), h('p', null, x.x),
          h('div.vt-b', null, bt('Quero ir', () => da(x, 'quero'), 'p', { id: 'vtq', 'aria-label': 'Quero ir: ' + x.n }), bt('Não faço questão', () => da(x, 'nao'), 'q', { id: 'vtn', 'aria-label': 'Não faço questão: ' + x.n })),
          h('p.g.vt-m', null, 'Ou arraste a foto: direita quer dizer sim, esquerda quer dizer não.'), h('p.vt-r', null, h('span.g', null, n - i === 1 ? 'Último' : 'Faltam ' + (n - i)), n - i > 1 && bt('Pular', () => { pulados.add(x.id); A.muda(); }, 'lk', { id: 'vtp' }), ult && bt('Voltar um', () => { const u = ult; ult = ''; A.vota(u, ''); pulados.clear(); }, 'lk', { id: 'vtu' }))));
    }
    const linha = (r, tipo) => { const { x, l } = r, d = A.tem() ? A.diaDe(x) : ''; return h('li', null, h('button.bf', { type: 'button', id: 'fv' + x.id, 'aria-label': 'Ver detalhes de ' + x.n, click: e => A.abre(x.id, e.currentTarget) }, A.foto(x.id, '') || h('span.sf', { 'aria-hidden': 'true' }, x.n[0])),
      h('div', null, h('b', null, x.n), tipo === 'div' && h('p', null, frase(l)), A.tem() && h('p.g', null, d ? 'No roteiro em ' + A.br(d) : 'Ainda sem dia'),
        h('p', null, !A.ro() && tipo === 'todos' && !d && bt('Escolher o dia', e => A.abre(x.id, e.currentTarget), 'q', { id: 'vd' + x.id, 'aria-label': 'Escolher o dia de ' + x.n }), !A.ro() && tipo === 'nenhum' && d && bt('Tirar do roteiro', () => A.tira(x), 'q', { id: 'vx' + x.id, 'aria-label': 'Tirar do roteiro: ' + x.n }), bt('Mudar meu voto', () => A.vota(x.id, ''), 'lk', { id: 'vm' + x.id, 'aria-label': 'Mudar meu voto: ' + x.n })))); };
    const bloco = (t, l, tipo, x) => l.length > 0 && h('section', null, h('h2', null, t + ', ' + l.length), x && h('p.g', null, x), h('ul.vts', null, l.map(r => linha(r, tipo))));
    function tela() {
      const l = A.todos().filter(x => !A.foi(x)), e = A.eu(), n = l.length, i = l.filter(x => e[x.id]).length, f = faltam(), o = A.outros(), g = junta(l, e, o), nada = !g.todos.length && !g.div.length && !g.nenhum.length;
      const quem = o.map(y => { const q = l.filter(x => (y.f || {})[x.id]).length; return y.nome + (q ? ' já votou em ' + q + ' de ' + n : ' ainda não votou'); });
      return [h('div.vt-p', { role: 'img', 'aria-label': i + ' de ' + n + ' lugares votados' }, h('i', { style: '--w:' + (n ? i / n : 0) })), h('p', { role: 'status' }, i + ' de ' + n + ' votados por você. ' + quem.map(x => x + '. ').join('')),
        f.length ? cartao(f[0], i, n) : h('p.vt-ok', null, 'Você votou em tudo.'),
        !A.ro() && !o.length && h('div.vt-l', null, h('p', null, h('b', null, 'Falta a outra pessoa. '), 'Em Compartilhar, crie um link ou mude um que já existe e marque "Votar no que quer ver".'), bt('Ir para Compartilhar', A.links, 'q', { id: 'vtL' })),
        o.length > 0 && nada && i > 0 && h('p.g', null, 'O resultado aparece aqui quando vocês dois tiverem votado no mesmo lugar.'),
        bloco('Todos querem', g.todos, 'todos'), bloco('Para conversar', g.div, 'div', 'Um quer e o outro não.'), bloco('Ninguém faz questão', g.nenhum, 'nenhum', !A.ro() && 'Bom lugar para abrir espaço no roteiro.')];
    }
    return { tela };
  }
  const api = { cria, junta, frase };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.LondresVoto = api;
})();

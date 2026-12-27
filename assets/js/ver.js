// Página que a pessoa vê ao abrir um link da Central. Só leitura: tudo vem da cópia que o dono montou (abrir_link).
(() => {
  'use strict';
  const $ = i => document.getElementById(i), h = (t, p, ...c) => { const [g, ...k] = t.split('.'), n = document.createElement(g); if (k.length) n.className = k.join(' '); for (const a in p || {}) if (p[a] != null && p[a] !== false) n.setAttribute(a, p[a] === true ? '' : p[a]); n.append(...c.flat(9).filter(x => x != null && x !== false)); return n; };
  const W = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], dt = s => { const [a, b, c] = s.split('-'); return new Date(+a, b - 1, +c); }, br = s => s ? s.slice(8) + '/' + s.slice(5, 7) : '', dia = s => br(s) + ', ' + W[dt(s).getDay()], hr = x => x.replace(/^0(\d)/, '$1').replace(':00', 'h').replace(':', 'h');
  const sec = (t, ...c) => h('section', null, h('h2', null, t), ...c);
  const T = {
    metas: l => sec('Objetivos e metas', h('div.mts', null, l.map(g => { const p = g.ate > g.de ? Math.max(0, Math.min(1, (g.v - g.de) / (g.ate - g.de))) : 0; return h('article', null, h('h3', null, g.n), h('p', null, g.m), h('div.bar', { role: 'img', 'aria-label': g.v + g.u + ' de ' + g.ate + g.u }, h('i', { style: '--w:' + p })), h('p.g', null, g.v + g.u + ' de ' + g.ate + g.u), g.q.length > 0 && h('details', null, h('summary', null, 'Como, ao longo do ano'), h('ol', null, g.q.map(x => h('li', null, x))))); }))),
    mes: l => sec('O ano, mês a mês', h('ol.ms', null, l.map((x, i) => x && h('li', null, h('b', null, MS[i]), h('span', null, x))))),
    fases: l => sec('Fases', h('ul.ln', null, l.map(f => h('li', null, h('b', null, f[2]), h('span', null, f[3]), h('small', null, br(f[0]) + ' a ' + br(f[1])))))),
    datas: l => sec('Datas importantes', h('ul.ln', null, l.map(x => h('li', null, h('b', null, x[1]), h('small', null, dia(x[0])))))),
    projetos: l => sec('Sites e projetos', h('div.pj', null, l.map(x => h('a', { href: x.u, target: '_blank', rel: 'noopener', style: '--c:' + (/^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '#0e1828') }, h('b', null, x.n), h('span', null, x.p))))),
    concursos: l => sec('Concursos', h('ul.ln', null, l.map(x => h('li', null, h('b', null, x.n), h('span', null, x.c), h('small', null, [x.fecha && 'Inscrição até ' + br(x.fecha), x.prova && 'prova em ' + br(x.prova), x.o].filter(Boolean).join(', ')))))),
    cofres: l => sec('Quanto falta juntar', h('ul.ln', null, l.map(x => h('li', null, h('b', null, x.n), h('div.bar', { role: 'img', 'aria-label': x.p + ' por cento' }, h('i', { style: '--w:' + x.p / 100 })), h('small', null, x.p + '% juntado' + (x.ate ? ', prazo ' + br(x.ate) : '')))))),
    agenda: l => sec('Próximas duas semanas', h('p.g', null, 'Só os horários ocupados. O resto está livre para combinar.'), h('ul.ag', null, l.map(x => h('li' + (x.fora ? '.f' : x.oc.length || x.dia ? '' : '.l'), null, h('b', null, dia(x.d)), h('span', null, x.fora ? 'Fora ou de folga' : x.oc.length ? 'Ocupado: ' + x.oc.map(o => hr(o[0]) + ' a ' + hr(o[1])).join('; ') : x.dia ? 'Compromisso no dia' : 'Livre')))))
  };
  const fim = t => { $('boot').textContent = t; $('boot').className = 'fim'; }, k = window.Links.daUrl();
  if (!k) { fim('Esta página só abre com o link completo.'); return; }
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: false, autoRefreshToken: false } });
  window.Links.abre(sb, k).then(r => {
    if (!r || r.tipo !== 'central') return fim('Este link não está mais ativo. Peça outro a quem mandou.');
    const d = r.dados, s = Object.keys(T).filter(x => d[x] && d[x].length).map(x => T[x](d[x]));
    document.title = 'Alexandre Wang'; $('app').append(h('header', null, h('h1', null, 'Alexandre Wang'), h('p', null, 'Uma parte do meu plano, aberta para você.' + (r.em ? ' Atualizada em ' + new Date(r.em).toLocaleDateString('pt-BR') + '.' : ''))), ...(s.length ? s : [h('p', null, 'Ainda não há nada aqui.')])); $('boot').hidden = true; $('app').hidden = false;
  }, () => fim('Não consegui abrir. Confira a internet e tente de novo.'));
})();

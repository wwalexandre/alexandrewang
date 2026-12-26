// Modo apresentação: o portfólio contado sozinho, em cenas, como uma carga que passa por oito paradas.
// Os textos e as imagens saem da própria página, para o que o /admin corrige valer aqui também.
// Só os três resultados estão escritos aqui, iguais aos da Trajetória.
// Vídeo do Alexandre: ponha data-video="caminho.mp4" no botão .ap-abre e a cena dele entra sozinha.
// Depoimentos: <template id="ap-depoimentos"><blockquote>texto<cite>nome, cargo</cite></blockquote></template>.
// Sem vídeo ou depoimento, a cena não existe. Nada de lugar vazio nem de texto inventado.
(function apresentacao() {
  'use strict';
  const botao = document.querySelector('.ap-abre');
  if (!botao || typeof HTMLDialogElement !== 'function') return;
  const EN = document.documentElement.lang.startsWith('en');
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, n = document) => n.querySelector(s), $$ = (s, n = document) => [...n.querySelectorAll(s)];
  const txt = (s, n) => ($(s, n) ? $(s, n).textContent.trim() : '');
  const T = EN ? {
    rot: 'Presentation', pausa: 'Pause', toca: 'Play', ant: 'Previous', prox: 'Next', fecha: 'Close',
    rota: ['The route so far', 'From the lab bench to IBP.'],
    r1: ['Hypera Pharma', '70', '%', 'less time in operational analysis', 'Automated extraction and a materials dashboard replaced one SAP query per question.', 'Before', 'After'],
    r2: ['Sanofi', '156', 'k rows', 'from 5 business units in a single base', 'Built in Python, for the whole team to look at the same number.'],
    r3: ['Abbott', '30', '%+', 'less time collecting indicators', 'And an A3 project that won the Abbott Excellence Award.'],
    proj: ['Projects you can open and use', 'Tap one to see it working.'], conq: 'Recognition along the way',
    voz: 'In my own words', dep: 'Who worked with me', busco: 'What I am looking for', cv: 'Download resume', wa: 'Message on WhatsApp', site: 'Explore the site', de: 'of'
  } : {
    rot: 'Apresentação', pausa: 'Pausar', toca: 'Continuar', ant: 'Voltar', prox: 'Avançar', fecha: 'Fechar',
    rota: ['O caminho até aqui', 'Da bancada do laboratório ao IBP.'],
    r1: ['Hypera Pharma', '70', '%', 'menos tempo na análise operacional', 'A extração automatizada e o painel de materiais substituíram uma consulta ao SAP por pergunta.', 'Antes', 'Depois'],
    r2: ['Sanofi', '156', ' mil linhas', 'de 5 unidades de negócio em uma base só', 'Feita em Python, para o time inteiro olhar o mesmo número.'],
    r3: ['Abbott', '30', '%+', 'menos tempo para coletar indicadores', 'E um projeto A3 premiado no Abbott Excellence Award.'],
    proj: ['Projetos que você pode abrir e usar', 'Toque em um para ver funcionando.'], conq: 'Reconhecido pelo caminho',
    voz: 'Nas minhas palavras', dep: 'Quem trabalhou comigo', busco: 'O que eu busco', cv: 'Baixar currículo', wa: 'Chamar no WhatsApp', site: 'Ver o site', de: 'de'
  };
  const el = (tag, cls, ...k) => { const n = document.createElement(tag); if (cls) n.className = cls; if (tag === 'button') n.type = 'button'; k.flat().forEach(x => x && n.append(x)); return n; };
  const img = (o, cls) => { const i = el('img', cls); i.src = o.getAttribute('src'); i.alt = o.alt || ''; i.draggable = false; return i; };
  const atraso = (n, i, passo = 90) => { n.style.setProperty('--d', i * passo + 'ms'); return n; };
  const tit = s => el('h2', 'ap-t', s.split(' ').map((p, i) => el('span', 'ap-m', atraso(el('span', '', p + '\u00a0'), i, 70))));
  const numero = (v, un) => { const n = el('b', 'ap-n', el('span', '', v), el('small', '', un)); n.dataset.v = v; return n; };

  const resultado = (r, fig, cls) => ({ s: 5.5, cls, faz: () => [el('div', 'ap-tx', el('p', 'ap-e', r[0]), numero(r[1], r[2]), el('h2', 'ap-h', r[3]), el('p', 'ap-p', r[4])), fig()] });
  const barras = () => el('div', 'ap-fig ap-bar', [[T.r1[5], 'a'], [T.r1[6], 'd']].map(x => el('div', x[1], el('span', '', x[0]), el('i'))));
  const base = () => { const f = el('div', 'ap-fig ap-base'); for (let b = 0; b < 5; b++) for (let l = 0; l < 6; l++) { const i = el('i', 'b' + b); i.style.cssText = '--b:' + (b - 2) + ';--l:' + l + ';--g:' + ((b * 7 + l * 5) % 9 - 4) * 4 + 'deg'; f.append(atraso(i, b + l, 45)); } return f; };
  const relogio = () => { const f = el('div', 'ap-fig ap-rel'), n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'); s.setAttribute('viewBox', '0 0 200 200'); s.setAttribute('aria-hidden', 'true'); [['circle', { cx: 100, cy: 100, r: 84, class: 'f' }], ['circle', { cx: 100, cy: 100, r: 84, class: 'g', pathLength: 100 }], ['path', { d: 'M100 100V44', class: 'p' }], ['circle', { cx: 100, cy: 100, r: 7, class: 'c' }]].forEach(([t, a]) => { const e = document.createElementNS(n, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); s.append(e); }); f.append(s); return f; };

  function cenas() {
    const foto = $('.foto-frente'), emp = $$('.tl-co').map(c => { const cx = c.closest('.tl-head') || c.parentNode.parentNode; return { n: c.textContent.trim(), p: txt('.tl-period', cx), i: $('img', cx) }; }).sort((a, b) => (+(a.p.match(/\d{4}/) || [0])[0]) - (+(b.p.match(/\d{4}/) || [0])[0]));
    const pj = $$('.featured .feat').filter(x => !x.hidden).slice(0, 4), cq = $$('.ach-card').filter(x => !x.hidden), doc = cq.map(x => $('.ach-doc img', x)).filter(Boolean).slice(0, 5);
    const nums = $$('.ach-nums span').map(s => [txt('b', s), s.textContent.replace(txt('b', s), '').trim()]);
    const L = [
      { s: 4.5, cls: 'nome', faz: () => [el('div', 'ap-tx', tit(txt('.hero h1') || 'Alexandre Wang'), el('p', 'ap-p g', txt('.hero-role'))), foto && el('div', 'ap-foto', img(foto))] },
      { s: 7, cls: 'rota', faz: () => [el('div', 'ap-tx', tit(T.rota[0]), el('p', 'ap-p', T.rota[1])), el('ol', 'ap-rota', emp.map((e, i) => atraso(el('li', '', el('span', 'lg', e.i ? img(e.i) : el('em', '', e.n)), el('b', '', e.n), el('small', '', e.p)), i, 850)))] },
      resultado(T.r1, barras, 'r1'), resultado(T.r2, base, 'r2'), resultado(T.r3, relogio, 'r3'),
      { s: 6.5, cls: 'proj', faz: () => [el('div', 'ap-tx', tit(T.proj[0]), el('p', 'ap-p', T.proj[1])), el('div', 'ap-telas', pj.map((p, i) => { const a = el('a', '', img($('img', p)), el('b', '', txt('h3', p))); a.href = p.getAttribute('href'); a.style.setProperty('--n', i); return atraso(a, i, 260); }))] },
      { s: 5.5, cls: 'conq', faz: () => [el('div', 'ap-tx', tit(T.conq), el('div', 'ap-dois', nums.map(x => el('p', '', numero(x[0], ''), x[1])))), el('div', 'ap-pilha', doc.map((d, i) => { const c = img(d); c.style.setProperty('--g', [-9, 6, -3, 10, -5][i] + 'deg'); return atraso(c, i, 260); }))] }
    ];
    const tp = document.getElementById('ap-depoimentos'), falas = tp ? [...tp.content.querySelectorAll('blockquote')] : [];
    if (falas.length) L.push({ s: 4 + falas.length * 3, cls: 'dep', faz: () => [el('div', 'ap-tx', tit(T.dep)), el('div', 'ap-falas', falas.slice(0, 3).map((q, i) => atraso(q.cloneNode(true), i, 500)))] });
    if (botao.dataset.video) L.push({ s: 0, cls: 'voz', faz: () => { const v = el('video'); v.src = botao.dataset.video; v.playsInline = true; v.controls = true; v.addEventListener('ended', () => vai(at + 1)); return [el('div', 'ap-tx', tit(T.voz)), el('div', 'ap-video', v)]; } });
    L.push({ s: 0, cls: 'fim', faz: () => { const cv = el('button', 'btn btn-primary', T.cv), wa = $('.recrut-acoes .btn-wa'), w = el('a', 'btn btn-wa', T.wa), s = el('button', 'btn btn-ghost', T.site); cv.addEventListener('click', () => { fecha(); const o = $('.hero [data-cv]'); if (o) o.click(); }); if (wa) { w.href = wa.href; w.target = '_blank'; w.rel = 'noopener'; } s.addEventListener('click', () => fecha()); return [el('div', 'ap-tx', el('p', 'ap-e', T.busco), el('h2', 'ap-h', txt('.recrut dd')), el('div', 'btn-row', cv, wa && w, s))]; } });
    return L;
  }

  let D, palco, rota, bPausa, L = [], at = 0;
  const pausa = p => { D.classList.toggle('pausada', p); bPausa.setAttribute('aria-label', p ? T.toca : T.pausa); bPausa.classList.toggle('toca', p); const v = $('video', palco); if (v) p ? v.pause() : v.play().catch(() => {}); };
  const conta = n => { const v = +n.dataset.v, s = n.firstChild; if (parado || !v) return; const t0 = performance.now(), anda = t => { const k = Math.min(1, (t - t0) / 1300); s.textContent = String(Math.round(v * (1 - Math.pow(1 - k, 3)))); if (k < 1 && n.isConnected) requestAnimationFrame(anda); }; requestAnimationFrame(anda); };
  function vai(i) {
    if (i < 0 || i >= L.length) return;
    at = i; const c = L[i], n = el('section', 'ap-cena c-' + c.cls, c.faz()), velha = palco.lastElementChild;
    n.setAttribute('aria-label', (i + 1) + ' ' + T.de + ' ' + L.length);
    palco.append(n); $$('.ap-n', n).forEach(conta);
    if (velha) { velha.setAttribute('aria-hidden', 'true'); velha.inert = true; if (parado) velha.remove(); else { velha.classList.add('sai'); setTimeout(() => velha.remove(), 650); } }
    [...rota.children].forEach((x, j) => { x.className = j < i ? 'foi' : j === i ? 'agora' : ''; x.style.setProperty('--s', (L[j].s || 1) + 's'); x.setAttribute('aria-current', j === i ? 'step' : 'false'); });
    rota.classList.toggle('manual', !c.s);
    D.dataset.cena = c.cls; $('.ap-ant', D).disabled = i === 0; $('.ap-prox', D).disabled = i === L.length - 1; bPausa.hidden = !c.s || parado; pausa(false);
    if (window.umami && i === L.length - 1) window.umami.track('apresentacao-fim');
  }
  const fecha = () => D.close();
  function monta() {
    const b = (cls, rot, d, f) => { const x = el('button', cls); x.setAttribute('aria-label', rot); const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); x.append(s); x.addEventListener('click', f); return x; };
    palco = el('div', 'ap-palco'); palco.setAttribute('aria-live', 'polite');
    rota = el('div', 'ap-linha');
    bPausa = b('ap-pausa', T.pausa, 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', () => pausa(!D.classList.contains('pausada')));
    D = el('dialog', 'ap' + (parado ? ' quieta' : ''), palco, el('div', 'ap-barra', rota, el('div', 'ap-bts', b('ap-ant', T.ant, 'M15 5l-7 7 7 7', () => vai(at - 1)), bPausa, b('ap-prox', T.prox, 'M9 5l7 7-7 7', () => vai(at + 1)))), b('ap-x', T.fecha, 'M6 6l12 12M18 6L6 18', fecha));
    D.setAttribute('aria-label', T.rot);
    rota.addEventListener('animationend', e => { if (e.animationName === 'ap-anda' && L[at].s) vai(at + 1); });
    D.addEventListener('keydown', e => { if (e.target.closest('video')) return; if (e.key === 'ArrowRight') vai(at + 1); else if (e.key === 'ArrowLeft') vai(at - 1); else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); if (!bPausa.hidden) bPausa.click(); } });
    let x0 = null; palco.addEventListener('pointerdown', e => { x0 = e.clientX; });
    palco.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 60) vai(at + (d < 0 ? 1 : -1)); });
    D.addEventListener('close', () => { document.documentElement.classList.remove('ap-aberta'); palco.replaceChildren(); botao.focus({ preventScroll: true }); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && D.open && L[at].s) pausa(true); });
    document.body.append(D);
  }
  function abre() {
    if (!D) monta();
    L = cenas(); rota.replaceChildren(...L.map((c, i) => { const p = el('button', '', el('i')); p.setAttribute('aria-label', (i + 1) + ' ' + T.de + ' ' + L.length); p.addEventListener('click', () => vai(i)); return p; }));
    palco.replaceChildren(); document.documentElement.classList.add('ap-aberta'); D.showModal(); vai(0);
  }
  botao.hidden = false; botao.addEventListener('click', abre);
  // Endereço para mandar a alguém: alexandrewang.vercel.app/#apresentar
  if (location.hash === '#apresentar' || location.hash === '#tour') { history.replaceState(null, '', location.pathname + location.search); abre(); }
})();

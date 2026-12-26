// Modo apresentação: o portfólio contado sozinho, em cenas, em que cada cena abre a seguinte por um objeto da tela: foto, cartão, colunas, relógio, notebook e envelope.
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
  const numero = (v, un) => { const n = el('b', 'ap-n', el('span', '', v), el('small', '', un)); n.dataset.v = v; return n; };

  const foto = s => $(s) && img($(s));
  const barras = () => el('div', 'ap-fig ap-bar', [[T.r1[5], 'a'], [T.r1[6], 'd']].map(x => el('div', x[1], el('span', '', x[0]), el('i'))));
  const base = () => { const f = el('div', 'ap-fig ap-base'); for (let b = 0; b < 5; b++) for (let l = 0; l < 6; l++) { const i = el('i', 'b' + b); i.style.cssText = '--b:' + (b - 2) + ';--l:' + l + ';--g:' + ((b * 7 + l * 5) % 9 - 4) * 4 + 'deg'; f.append(atraso(i, b + l, 45)); } return f; };
  const relogio = () => { const f = el('div', 'ap-fig ap-rel'), n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'); s.setAttribute('viewBox', '0 0 200 200'); s.setAttribute('aria-hidden', 'true'); [['circle', { cx: 100, cy: 100, r: 84, class: 'f' }], ['circle', { cx: 100, cy: 100, r: 84, class: 'g', pathLength: 100 }], ['path', { d: 'M100 100V44', class: 'p' }], ['circle', { cx: 100, cy: 100, r: 7, class: 'c' }]].forEach(([t, a]) => { const e = document.createElementNS(n, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); s.append(e); }); f.append(s); return f; };
  // Tela dividida: o número de um lado, a foto do produto e a prova do outro
  const resultado = (r, fig, cls, im, entra) => ({ s: 5.5, cls, entra, faz: () => [el('div', 'ap-lado', el('div', 'ap-tx', el('p', 'ap-e', r[0]), numero(r[1], r[2]), el('h2', 'ap-h', r[3]), el('p', 'ap-p', r[4]))), el('div', 'ap-outro', el('div', 'ap-img', foto('img[src*="' + im + '"]')), el('div', 'ap-prova', fig()))] });

  // ---------- Movimento. Cada cena abre a seguinte por um objeto que já estava na tela ----------
  const SUAVE = 'cubic-bezier(.7,0,.2,1)', CHEGA = 'cubic-bezier(.16,.9,.25,1)';
  const an = (e, k, d, o) => e && e.animate(k, { duration: d, easing: SUAVE, fill: 'backwards', ...o });
  const cx = e => e.getBoundingClientRect(), meio = r => [r.left + r.width / 2, r.top + r.height / 2];
  const acaso = i => { const x = Math.sin(i * 91.7 + 3) * 1e4; return x - Math.floor(x); };
  const peca = (cls, ...k) => { const e = el('div', cls, ...k); e.setAttribute('aria-hidden', 'true'); D.append(e); soltas.push(e); return e; };
  const recorte = r => 'inset(' + [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map(v => Math.max(0, v) + 'px').join(' ') + ' round 10px)';

  const E = {
    // As fotos chegam espalhadas e montam o mosaico em volta do nome
    mosaico(n) { $$('.ap-mural img', n).forEach((e, i) => { const a = acaso(i) * 6.283, d = 60 + acaso(i + 40) * 50; an(e, [{ transform: 'translate(' + Math.cos(a) * d + 'vw,' + Math.sin(a) * d + 'vh) rotate(' + (acaso(i + 9) * 140 - 70) + 'deg) scale(1.500)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], 1500, { delay: i * 38, easing: CHEGA }); }); an($('.ap-foto img', n), [{ transform: 'scale(0)' }, { transform: 'scale(1.080)', offset: .7 }, { transform: 'none' }], 800, { delay: 650 }); },
    // O mosaico se desfaz, a foto dele vira o viajante e a câmera percorre as cinco empresas
    viagem(n, v) {
      const li = $$('.ap-rota li', n), ol = $('.ap-mapa', n), vj = $('.ap-viaja', n), P = cx(n), O = cx(ol), em = innerWidth < 821, z = em ? 1.1 : 2.3;
      if (v) $$('.ap-mural img', v).forEach((e, i) => { const r = cx(e), m = meio(r); an(e, [{ transform: 'none' }, { transform: 'translate(' + (m[0] - innerWidth / 2) * 1.8 + 'px,' + (m[1] - innerHeight / 2) * 1.8 + 'px) rotate(' + (acaso(i) * 80 - 40) + 'deg)' }], 750, { fill: 'both' }); });
      const pt = li.map(l => { const r = cx(l); return em ? [P.left + P.width / 2, r.top + r.height / 2] : [r.left + Math.min(r.width, 210) / 2, r.top + r.height / 2]; });
      const alvo = p => 'translate(' + (P.left + P.width / 2 - p[0]) * z + 'px,' + (P.top + P.height * .47 - p[1]) * z + 'px) scale(' + z + ')';
      ol.style.transformOrigin = (P.left + P.width / 2 - O.left) + 'px ' + (P.top + P.height * .47 - O.top) + 'px';
      const b = li.map(l => { const r = cx(l), o = cx(vj); return em ? [0, r.top + r.height / 2 - o.top - o.height / 2] : [r.left - o.left + 8 - o.width / 2, 0]; });
      const q = [], T0 = 6300, N = li.length; pt.forEach((p, i) => { q.push({ transform: alvo(p), offset: (i * .17 + (i ? .055 : 0)) }, { transform: alvo(p), offset: i * .17 + .115 }); }); q.push({ transform: 'none', offset: 1 });
      an(ol, q, T0, { easing: 'linear' }); $$('.ap-tx', n).forEach(e => an(e, [{ opacity: 0, transform: 'translateY(-30px)' }, { opacity: 1, transform: 'none' }], 500, { delay: T0 - 450 }));
      li.forEach((l, i) => an($('.pr', l), [{ transform: 'translateY(40px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { delay: i * T0 * .17 + 60, easing: CHEGA }));
      const qv = [];
      b.forEach((p, i) => { const s = 'translate(' + p[0] + 'px,' + p[1] + 'px)'; qv.push({ transform: s, offset: i * .17 + (i ? .055 : 0) }, { transform: s, offset: i * .17 + .115 }); }); qv.push({ transform: 'translate(' + b[N - 1][0] + 'px,' + b[N - 1][1] + 'px)', offset: 1 });
      vj.style.transform = qv[qv.length - 1].transform; an(vj, qv, T0, { easing: 'linear' });
    },
    // O cartão da empresa cresce e vira a tela
    cartao(n, v) { const c = v && $$('.ap-rota li', v).find(l => /Hypera/.test(l.textContent)), r = c ? cx($('.lg', c)) : { top: innerHeight * .4, bottom: innerHeight * .6, left: innerWidth * .4, right: innerWidth * .6 }; an(n, [{ clipPath: recorte(r) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], 850); an($('.ap-img img', n), [{ transform: 'scale(.35) rotate(-8deg)' }, { transform: 'none' }], 1100, { easing: CHEGA, delay: 200 }); },
    // As duas metades trocam em sentidos contrários
    metades(n) { const em = innerWidth < 821, a = em ? 'translateX(-101%)' : 'translateY(-101%)', b = em ? 'translateX(101%)' : 'translateY(101%)'; an($('.ap-lado', n), [{ transform: a }, { transform: 'none' }], 850); an($('.ap-outro', n), [{ transform: b }, { transform: 'none' }], 850); an($('.ap-img img', n), [{ transform: 'translateX(60%) rotate(10deg)' }, { transform: 'none' }], 900, { delay: 420, easing: CHEGA }); },
    // As cinco colunas da base crescem, fecham a tela e abrem na cena seguinte
    colunas(n, v) {
      const W = innerWidth / 5, B = v ? $$('.ap-base i', v) : [];
      for (let k = 0; k < 5; k++) { const p = peca('ap-col c' + k), a = B[k * 6] ? cx(B[k * 6]) : null, z = B[k * 6 + 5] ? cx(B[k * 6 + 5]) : null; p.style.left = k * W + 'px'; p.style.width = W + 1 + 'px';
        const ini = a ? 'translate(' + (a.left - k * W) + 'px,' + a.top + 'px) scale(' + a.width / W + ',' + (z.bottom - a.top) / innerHeight + ')' : 'translateY(100%)';
        an(p, [{ transform: ini, offset: 0 }, { transform: 'none', offset: .44, easing: 'linear' }, { transform: 'none', offset: .52, easing: SUAVE }, { transform: 'translateY(-101%)', offset: 1 }], 1350, { delay: k * 70, fill: 'both' }); }
      an(n, [{ opacity: 0 }, { opacity: 0, offset: .99 }, { opacity: 1 }], 860, { easing: 'linear' }); an($('.ap-img img', n), [{ transform: 'scale(.3)' }, { transform: 'none' }], 800, { delay: 1000, easing: CHEGA });
    },
    // O relógio abre como um diafragma; do outro lado, um notebook levanta a tampa e a câmera entra na tela
    notebook(n, v) {
      const m = v && $('.ap-rel svg', v) ? meio(cx($('.ap-rel svg', v))) : [innerWidth / 2, innerHeight / 2], R = Math.hypot(innerWidth, innerHeight), iris = peca('ap-iris');
      iris.style.left = m[0] - 50 + 'px'; iris.style.top = m[1] - 50 + 'px'; an(iris, [{ transform: 'scale(0)' }, { transform: 'scale(' + R / 46 + ')' }], 750, { fill: 'both' });
      const tampa = el('div', 'ap-tampa', el('i')), nb = el('div', 'ap-nb', tampa, el('div', 'ap-teclado')), c = peca('ap-mesa', nb);
      an(c, [{ opacity: 0 }, { opacity: 1 }], 200, { delay: 420, easing: 'linear' }); an(iris, [{ opacity: 1 }, { opacity: 0 }], 160, { delay: 1960, fill: 'forwards', easing: 'linear' });
      an(tampa, [{ transform: 'rotateX(-92deg)' }, { transform: 'rotateX(0)' }], 700, { delay: 480, fill: 'both', easing: CHEGA });
      const r = $('i', tampa), z = Math.max(innerWidth / r.offsetWidth, innerHeight / r.offsetHeight) * 1.12; nb.style.transformOrigin = '50% ' + (r.offsetTop + r.offsetHeight / 2) + 'px';
      an(nb, [{ transform: 'none' }, { transform: 'translateY(' + (innerHeight / 2 - (nb.offsetTop + r.offsetTop + r.offsetHeight / 2)) + 'px) scale(' + z + ')' }], 800, { delay: 1180, fill: 'both' });
      an(c, [{ opacity: 1 }, { opacity: 0 }], 160, { delay: 1960, fill: 'forwards', easing: 'linear' });
      an(n, [{ opacity: 0 }, { opacity: 0, offset: .99 }, { opacity: 1 }], 800, { easing: 'linear' });
      $$('.ap-telas a', n).forEach((e, i) => { const s = 'translate(' + [-60, 55, -45, 60][i] + 'vw,' + [-50, -45, 60, 55][i] + 'vh) rotate(' + [-22, 18, 16, -20][i] + 'deg)'; an(e, [{ transform: s }, { transform: 'none' }], 950, { delay: 1900 + i * 130, easing: CHEGA }); });
      an($('.ap-tx', n), [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], 500, { delay: 2300 });
    },
    // Cada janela vira de costas e volta como certificado
    vira(n, v) {
      const J = v ? $$('.ap-telas a', v) : []; if (v) an($('.ap-tx', v), [{ opacity: 1 }, { opacity: 0 }], 220, { fill: 'both', easing: 'linear' }); an($('.ap-tx', n), [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], 480, { delay: 380 });
      $$('.ap-pilha img', n).forEach((e, i) => { const g = getComputedStyle(e).transform, r = cx(e), o = J[i % (J.length || 1)] ? cx(J[i % J.length]) : r, a = meio(o), b = meio(r), fim = g === 'none' ? '' : g; an(e, [{ transform: 'translate(' + (a[0] - b[0]) + 'px,' + (a[1] - b[1]) + 'px) perspective(900px) rotateY(180deg) scale(' + Math.min(2, o.width / r.width) + ')', opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1, offset: .32 }, { transform: 'translate(0px,0px) perspective(900px) rotateY(0deg) scale(1) ' + fim, opacity: 1 }], 1150, { delay: i * 90 }); });
      J.forEach((e, i) => an(e, [{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(90deg)' }], 380, { delay: i * 90, fill: 'both' })); an(n, [{ backgroundColor: 'transparent' }, { backgroundColor: getComputedStyle(n).backgroundColor }], 900);
    },
    // Os certificados entram no envelope e sai a carta com o que ele busca
    carta(n, v) {
      const env = $('.ap-env', n), f = meio(cx(env)); if (v) $$('.ap-pilha img', v).forEach((e, i) => { const m = meio(cx(e)); an(e, [{ transform: getComputedStyle(e).transform }, { transform: 'translate(' + (f[0] - m[0]) + 'px,' + (f[1] - m[1]) + 'px) scale(.18) rotate(' + i * 25 + 'deg)' }], 700, { delay: i * 60, fill: 'both' }); });
      an(n, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], 700, { delay: 420 });
      an($('.ap-carta', n), [{ transform: 'translateY(' + (f[1] - cx($('.ap-carta', n)).top) + 'px) scale(.72,.3)' }, { transform: 'translateY(0) scale(.92)', offset: .7 }, { transform: 'none' }], 1300, { delay: 950 });
    },
    passa(n) { an(n, [{ transform: 'translateX(100%)' }, { transform: 'none' }], 600); },
    volta(n) { an(n, [{ transform: 'translateX(-100%)' }, { transform: 'none' }], 500); }
  };

  function cenas() {
    const emp = $$('.tl-co').map(c => { const x = c.closest('.tl-head') || c.parentNode.parentNode, it = c.closest('[data-item],.tl-item,article') || x.parentNode; return { n: c.textContent.trim(), p: txt('.tl-period', x), i: $('img', x), f: $('img[src*="/produtos/"]', it) }; }).sort((a, b) => (+(a.p.match(/\d{4}/) || [0])[0]) - (+(b.p.match(/\d{4}/) || [0])[0]));
    const pj = $$('.featured .feat').filter(x => !x.hidden).slice(0, 4), cq = $$('.ach-card').filter(x => !x.hidden), doc = cq.map(x => $('.ach-doc img', x)).filter(Boolean).slice(0, 5);
    const nums = $$('.ach-nums span').map(s => [txt('b', s), s.textContent.replace(txt('b', s), '').trim()]);
    const prod = $$('img[src*="/produtos/"]'), prev = $$('.featured .feat img'), M = []; for (let i = 0; M.length < 24 && (prod[i] || prev[i]); i++) { if (prod[i]) M.push(prod[i]); if (prev[i]) M.push(prev[i]); }
    const mural = () => { const m = el('div', 'ap-mural', M.map(o => { const i = img(o); i.alt = ''; return i; })); m.setAttribute('aria-hidden', 'true'); return m; };
    const L = [
      { s: 5, cls: 'nome', entra: E.mosaico, faz: () => [mural(), el('div', 'ap-centro', el('div', 'ap-foto', foto('.foto-frente')), el('div', 'ap-tx', el('h2', 'ap-t', txt('.hero h1') || 'Alexandre Wang'), el('p', 'ap-p g', txt('.hero-role'))))] },
      { s: 8.5, cls: 'rota', entra: E.viagem, faz: () => { const vj = foto('.foto-frente'); vj.className = 'ap-viaja'; vj.alt = ''; return [el('div', 'ap-tx', el('h2', 'ap-t', T.rota[0]), el('p', 'ap-p', T.rota[1])), el('div', 'ap-mapa', el('ol', 'ap-rota', emp.map(e => el('li', '', el('span', 'pr', e.f ? img(e.f) : null), el('span', 'lg', e.i ? img(e.i) : el('em', '', e.n)), el('b', '', e.n), el('small', '', e.p)))), vj)]; } },
      resultado(T.r1, barras, 'r1', 'hypera-buscopan', E.cartao), resultado(T.r2, base, 'r2', 'sanofi-injetaveis', E.metades), resultado(T.r3, relogio, 'r3', 'abbott-epic-max', E.colunas),
      { s: 8, cls: 'proj', entra: E.notebook, faz: () => [el('div', 'ap-tx', el('h2', 'ap-t', T.proj[0]), el('p', 'ap-p', T.proj[1])), el('div', 'ap-telas', pj.map(p => { const a = el('a', '', el('span', 'ap-jan', el('i'), el('i'), el('i')), img($('img', p)), el('b', '', txt('h3', p))); a.href = p.getAttribute('href'); return a; }))] },
      { s: 6, cls: 'conq', entra: E.vira, faz: () => [el('div', 'ap-tx', el('h2', 'ap-t', T.conq), el('div', 'ap-dois', nums.map(x => el('p', '', numero(x[0], ''), x[1])))), el('div', 'ap-pilha', doc.map((d, i) => { const c = img(d); c.style.setProperty('--n', i); c.style.setProperty('--g', [-10, 5, -3, 9, -6][i] + 'deg'); return c; }))] }
    ];
    const tp = document.getElementById('ap-depoimentos'), falas = tp ? [...tp.content.querySelectorAll('blockquote')] : [];
    if (falas.length) L.push({ s: 4 + falas.length * 3, cls: 'dep', entra: E.passa, faz: () => [el('div', 'ap-tx', el('h2', 'ap-t', T.dep)), el('div', 'ap-falas', falas.slice(0, 3).map(q => q.cloneNode(true)))] });
    if (botao.dataset.video) L.push({ s: 0, cls: 'voz', entra: E.passa, faz: () => { const v = el('video'); v.src = botao.dataset.video; v.playsInline = true; v.controls = true; v.addEventListener('ended', () => vai(at + 1)); return [el('div', 'ap-tx', el('h2', 'ap-t', T.voz)), el('div', 'ap-video', v)]; } });
    L.push({ s: 0, cls: 'fim', entra: E.carta, faz: () => { const cv = el('button', 'btn btn-primary', T.cv), wa = $('.recrut-acoes .btn-wa'), w = el('a', 'btn btn-wa', T.wa), s = el('button', 'btn ap-ver', T.site); cv.addEventListener('click', () => { fecha(); const o = $('.hero [data-cv]'); if (o) o.click(); }); if (wa) { w.href = wa.href; w.target = '_blank'; w.rel = 'noopener'; } s.addEventListener('click', () => fecha()); const ev = c => { const e = el('div', c); e.setAttribute('aria-hidden', 'true'); return e; }; return [ev('ap-env'), el('div', 'ap-carta', el('p', 'ap-e', T.busco), el('h2', 'ap-h', txt('.recrut dd')), el('div', 'btn-row', cv, wa && w, s)), ev('ap-aba')]; } });
    return L;
  }

  let D, palco, rota, bPausa, L = [], at = 0, soltas = [], hora = 0;
  // Pausa tudo o que está em movimento, não só a barra
  const pausa = p => { D.classList.toggle('pausada', p); D.getAnimations({ subtree: true }).forEach(a => { if (p ? a.playState === 'running' : a.playState === 'paused') p ? a.pause() : a.play(); }); bPausa.setAttribute('aria-label', p ? T.toca : T.pausa); bPausa.classList.toggle('toca', p); const v = $('video', palco); if (v) p ? v.pause() : v.play().catch(() => {}); };
  const conta = n => { const v = +n.dataset.v, s = n.firstChild; if (parado || !v) return; s.textContent = '0'; const t0 = performance.now() + 450, anda = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1300)); s.textContent = String(Math.round(v * (1 - Math.pow(1 - k, 3)))); if (k < 1 && n.isConnected) requestAnimationFrame(anda); }; requestAnimationFrame(anda); };
  const limpa = () => { clearTimeout(hora); soltas.forEach(x => x.remove()); soltas = []; if (palco) [...palco.children].slice(0, -1).forEach(x => x.remove()); };
  function vai(i) {
    if (i < 0 || i >= L.length) return;
    limpa(); if (D.classList.contains('pausada')) D.classList.remove('pausada');
    const antes = at, c = L[i], n = el('section', 'ap-cena c-' + c.cls, c.faz()), velha = palco.lastElementChild; at = i;
    n.setAttribute('aria-label', (i + 1) + ' ' + T.de + ' ' + L.length); palco.append(n);
    if (velha) { velha.setAttribute('aria-hidden', 'true'); velha.inert = true; }
    if (parado) { if (velha) velha.remove(); } else { velha && velha.getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch (e) { a.cancel(); } }); i < antes ? E.volta(n) : (i === antes + 1 || !velha ? c.entra : E.passa)(n, velha); $$('.ap-n', n).forEach(conta); hora = setTimeout(limpa, 2300); }
    [...rota.children].forEach((x, j) => { x.className = j < i ? 'foi' : ''; x.style.setProperty('--s', (L[j].s || 1) + 's'); x.setAttribute('aria-current', j === i ? 'step' : 'false'); }); void rota.offsetWidth; rota.children[i].className = 'agora';
    rota.classList.toggle('manual', !c.s);
    D.dataset.cena = c.cls; $('.ap-ant', D).disabled = i === 0; $('.ap-prox', D).disabled = i === L.length - 1; bPausa.hidden = !c.s || parado; bPausa.classList.remove('toca'); bPausa.setAttribute('aria-label', T.pausa); const vd = $('video', n); if (vd) vd.play().catch(() => {});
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
    rota.addEventListener('animationend', e => { if (e.animationName === 'ap-anda' && L[at].s && e.target.parentNode === rota.children[at]) vai(at + 1); });
    D.addEventListener('keydown', e => { if (e.target.closest('video')) return; if (e.key === 'ArrowRight') vai(at + 1); else if (e.key === 'ArrowLeft') vai(at - 1); else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); if (!bPausa.hidden) bPausa.click(); } });
    let x0 = null; palco.addEventListener('pointerdown', e => { x0 = e.clientX; });
    palco.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 60) vai(at + (d < 0 ? 1 : -1)); });
    D.addEventListener('close', () => { document.documentElement.classList.remove('ap-aberta'); limpa(); palco.replaceChildren(); botao.focus({ preventScroll: true }); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && D.open && L[at].s) pausa(true); });
    document.body.append(D);
  }
  function abre() {
    if (!D) monta();
    L = cenas(); rota.replaceChildren(...L.map((c, i) => { const p = el('button', '', el('i')); p.setAttribute('aria-label', (i + 1) + ' ' + T.de + ' ' + L.length); p.addEventListener('click', () => vai(i)); return p; }));
    limpa(); palco.replaceChildren(); at = 0; document.documentElement.classList.add('ap-aberta'); D.showModal();
    // Espera as fotos do mosaico, no máximo 1,2 s, para a abertura não começar vazia
    const pre = $$('img[src*="/produtos/"], .featured .feat img').map(o => { const i = new Image(); i.src = o.getAttribute('src'); return i.decode().catch(() => {}); });
    parado ? vai(0) : Promise.race([Promise.all(pre), new Promise(r => setTimeout(r, 1200))]).then(() => D.open && vai(0));
  }
  botao.hidden = false; botao.addEventListener('click', abre);
  // Endereço para mandar a alguém: alexandrewang.vercel.app/#apresentar
  if (location.hash === '#apresentar' || location.hash === '#tour') { history.replaceState(null, '', location.pathname + location.search); abre(); }
})();

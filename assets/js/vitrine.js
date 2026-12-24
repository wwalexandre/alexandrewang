// Cada parte com um jeito próprio: Conquistas é uma vitrine em profundidade e, em Projetos,
// a imagem tocada cresce e vira janela. Outros projetos são faixas (descricoes, em main.js).
// Os cartões do HTML continuam sendo a fonte: daqui saem textos e imagens, inclusive o que o /admin
// esconde ou corrige ao vivo. Sem JavaScript, na impressão e no modo de edição, aparecem os cartões.
(function vitrines() {
  try { if (sessionStorage.getItem('editar') === '1') return; } catch (e) {}
  const EN = document.documentElement.lang.startsWith('en');
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = EN
    ? { abrir: 'Open', fechar: 'Close', ant: 'Previous', prox: 'Next' }
    : { abrir: 'Abrir', fechar: 'Fechar', ant: 'Anterior', prox: 'Próximo' };
  const el = (tag, classe, texto) => {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    if (tag === 'button') n.type = 'button';
    return n;
  };
  const q = (n, s) => n.querySelector(s);
  const txt = (n, s) => (q(n, s) ? q(n, s).textContent.trim() : '');

  const visiveis = sel => [...document.querySelectorAll(sel)].filter(c => !c.hidden);
  const projetos = () => visiveis('.featured .feat').map(c => ({
    titulo: txt(c, 'h3'), meta: txt(c, '.proj-co'), img: q(c, 'img'), textos: [...c.querySelectorAll('.feat-body > p')],
    link: c.getAttribute('href'), rotulo: txt(c, '.more') || T.abrir, evento: c.dataset.umamiEventProjeto,
  }));
  const conquistas = () => visiveis('.ach-card').map(c => ({
    titulo: txt(c, 'h3'), meta: [txt(c, '.ach-org'), txt(c, '.ach-date')].filter(Boolean).join(', '), img: q(c, '.ach-doc img'),
    icone: q(c, '.ach-ico svg'), textos: [...c.querySelectorAll('p')], doc: true,
    link: q(c, '.ach-link') && q(c, '.ach-link').getAttribute('href'), rotulo: txt(c, '.ach-link'),
  }));

  const figura = it => {
    const f = el('span', 'vt-fig');
    if (it.img) {
      const i = el('img');
      i.src = it.img.getAttribute('src'); i.alt = it.img.alt; i.draggable = false; i.loading = 'lazy';
      f.append(i);
    } else {
      f.classList.add('sem');
      if (it.icone) f.append(it.icone.cloneNode(true));
      f.append(el('b', '', it.titulo));
    }
    return f;
  };
  const link = it => {
    if (!it.link) return null;
    const a = el('a', 'vt-link', it.rotulo);
    a.href = it.link;
    if (it.evento) { a.dataset.umamiEvent = 'abrir-projeto'; a.dataset.umamiEventProjeto = it.evento; }
    if (/^https?:/.test(it.link)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  const descricao = it => {
    const d = el('div', 'vt-desc');
    d.append(el('h3', '', it.titulo), el('span', 'vt-meta', it.meta), ...it.textos.map(p => p.cloneNode(true)));
    return d;
  };

  // janela: a imagem cresce a partir de onde foi tocada
  const dlg = el('dialog', 'vt-dlg');
  document.body.append(dlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  const janela = (it, origem) => {
    const de = origem.getBoundingClientRect();
    const x = el('button', 'vt-x', '×'), f = figura(it), d = descricao(it), a = link(it);
    x.setAttribute('aria-label', T.fechar);
    x.addEventListener('click', () => dlg.close());
    if (a) d.append(a);
    dlg.classList.toggle('doc', !!it.doc);
    dlg.replaceChildren(x, f, d);
    dlg.setAttribute('aria-label', it.titulo);
    dlg.showModal();
    dlg.scrollTop = 0;
    if (parado) return;
    const mover = () => {
      const p = f.getBoundingClientRect();
      f.animate([{ transformOrigin: '0 0', transform: `translate(${de.left - p.left}px, ${de.top - p.top}px) scale(${de.width / p.width}, ${de.height / p.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      d.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 130, fill: 'backwards', easing: 'ease-out' });
    };
    const im = q(f, 'img');
    if (im) im.decode().then(mover, mover); else mover();
  };

  const vitrine = itens => {
    const raiz = el('div', 'vt-cf'), trilho = el('div', 'vt-trilho'), texto = el('div', 'vt-texto'), nav = el('div', 'vt-nav');
    const cartoes = itens.map((it, i) => {
      const b = el('button', 'vt-item');
      b.append(figura(it));
      b.setAttribute('aria-label', it.titulo);
      b.addEventListener('click', () => (i === ativo ? janela(it, b.firstChild) : ir(i)));
      trilho.append(b);
      return b;
    });
    let ativo = -1, raf = 0;
    const ir = i => {
      const c = cartoes[Math.max(0, Math.min(itens.length - 1, i))];
      trilho.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - trilho.clientWidth / 2, behavior: parado ? 'auto' : 'smooth' });
    };
    const conta = el('span', 'vt-conta');
    const ler = () => {
      raf = 0;
      const meio = trilho.scrollLeft + trilho.clientWidth / 2;
      let perto = 0, menor = Infinity;
      cartoes.forEach((c, i) => {
        const d = (c.offsetLeft + c.offsetWidth / 2 - meio) / c.offsetWidth, k = Math.max(-1, Math.min(1, d));
        if (Math.abs(d) < menor) { menor = Math.abs(d); perto = i; }
        c.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
        c.firstChild.style.transform = parado ? '' : `translateX(${-k * 14}%) rotateY(${-k * 42}deg) scale(${1 - Math.abs(k) * 0.14})`;
        c.firstChild.style.filter = `brightness(${1 - Math.abs(k) * 0.35})`;
      });
      if (perto === ativo) return;
      ativo = perto;
      const it = itens[ativo], a = link(it), d = descricao(it);
      if (a) d.append(a);
      texto.replaceChildren(d);
      conta.textContent = `${ativo + 1} / ${itens.length}`;
    };
    trilho.addEventListener('scroll', () => { raf = raf || requestAnimationFrame(ler); }, { passive: true });
    [[T.ant, '‹', -1], [T.prox, '›', 1]].forEach(([n, s, p]) => {
      const b = el('button', 'vt-seta', s);
      b.setAttribute('aria-label', n);
      b.addEventListener('click', () => ir(ativo + p));
      nav.append(b);
    });
    nav.insertBefore(conta, nav.lastChild);
    raiz.append(trilho, nav, texto);
    new ResizeObserver(ler).observe(trilho);
    return raiz;
  };

  const mosaico = itens => {
    const raiz = el('div', 'vt-mos');
    itens.forEach(it => {
      const b = el('button', 'vt-peca');
      b.append(figura(it), el('span', 'vt-nome', it.titulo));
      b.addEventListener('click', () => janela(it, b.firstChild));
      raiz.append(b);
    });
    return raiz;
  };

  [['.featured', projetos, mosaico], ['.ach', conquistas, vitrine]].forEach(([sel, ler, montar]) => {
    const velho = document.querySelector(sel);
    if (!velho || !ler().length) return;
    const caixa = el('div', 'vt' + (sel === '.ach' ? ' vt-escuro' : ''));
    caixa.setAttribute('data-sem-edicao', '');
    const mostrar = () => {
      const itens = ler();
      caixa.replaceChildren(...(itens.length ? [montar(itens)] : []));
    };
    velho.classList.add('vt-velho');
    velho.after(caixa);
    mostrar();
    // o /admin escondeu um cartão ou corrigiu um texto: refaz a partir dos cartões
    let espera = 0;
    new MutationObserver(() => { clearTimeout(espera); espera = setTimeout(mostrar, 60); })
      .observe(velho, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
  });
})();

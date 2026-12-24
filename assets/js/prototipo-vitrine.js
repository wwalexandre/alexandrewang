// PROTÓTIPO, apagar depois da escolha. Três formas de mostrar Projetos e Conquistas na página real:
// ?ver=1 vitrine 3D (Originkit, Coverflow), ?ver=2 imagem que vira janela (21st.dev, Morphing Dialog),
// ?ver=3 faixas que abrem (21st.dev, Expanding Cards). Sem ?ver= a página fica como está.
(function prototipo() {
  const ver = new URLSearchParams(location.search).get('ver');
  if (!['1', '2', '3'].includes(ver)) return;
  const EN = document.documentElement.lang.startsWith('en');
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = EN
    ? { nomes: ['3D showcase', 'Image opens', 'Strips'], abrir: 'Open', ampliar: 'See full image', fechar: 'Close', ant: 'Previous', prox: 'Next' }
    : { nomes: ['Vitrine 3D', 'Imagem que abre', 'Faixas'], abrir: 'Abrir', ampliar: 'Ver inteiro', fechar: 'Fechar', ant: 'Anterior', prox: 'Próximo' };
  const el = (tag, classe, texto) => {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    if (tag === 'button') n.type = 'button';
    return n;
  };
  const q = (n, s) => n.querySelector(s);
  const txt = (n, s) => (q(n, s) ? q(n, s).textContent.trim() : '');

  const projetos = [...document.querySelectorAll('.featured .feat')].map(c => ({
    titulo: txt(c, 'h3'), meta: txt(c, '.proj-co'), img: q(c, 'img'), textos: [...c.querySelectorAll('.feat-body > p')],
    link: c.getAttribute('href') || (q(c, 'a[href]') || { getAttribute() {} }).getAttribute('href'), rotulo: txt(c, '.more') || T.abrir,
  }));
  const conquistas = [...document.querySelectorAll('.ach-card')].map(c => ({
    titulo: txt(c, 'h3'), meta: [txt(c, '.ach-org'), txt(c, '.ach-date')].filter(Boolean).join(', '), img: q(c, '.ach-doc img'),
    icone: q(c, '.ach-ico svg'), textos: [...c.querySelectorAll('p')], doc: true,
    link: q(c, '.ach-link') && q(c, '.ach-link').getAttribute('href'), rotulo: txt(c, '.ach-link'),
  }));

  const figura = it => {
    const f = el('span', 'pv-fig');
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
    const a = el('a', 'pv-link', it.rotulo);
    a.href = it.link;
    if (/^https?:/.test(it.link)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  const descricao = it => {
    const d = el('div', 'pv-desc');
    d.append(el('h3', '', it.titulo), el('span', 'pv-meta', it.meta), ...it.textos.map(p => p.cloneNode(true)));
    return d;
  };

  // janela: a imagem cresce a partir de onde foi tocada
  const dlg = el('dialog', 'pv-dlg');
  document.body.append(dlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  const janela = (it, origem) => {
    const de = origem.getBoundingClientRect();
    const x = el('button', 'pv-x', '×'), f = figura(it), d = descricao(it), a = link(it);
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
    const raiz = el('div', 'pv-cf'), trilho = el('div', 'pv-trilho'), texto = el('div', 'pv-texto'), nav = el('div', 'pv-nav');
    const cartoes = itens.map((it, i) => {
      const b = el('button', 'pv-item');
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
    const conta = el('span', 'pv-conta');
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
      const b = el('button', 'pv-seta', s);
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
    const raiz = el('div', 'pv-mos');
    itens.forEach(it => {
      const b = el('button', 'pv-peca');
      b.append(figura(it), el('span', 'pv-nome', it.titulo));
      b.addEventListener('click', () => janela(it, b.firstChild));
      raiz.append(b);
    });
    return raiz;
  };

  const faixas = itens => {
    const raiz = el('div', 'pv-faixas');
    const abrir = f => [...raiz.children].forEach(n => {
      n.classList.toggle('on', n === f);
      q(n, '.pv-aba').setAttribute('aria-expanded', String(n === f));
      q(n, '.pv-dentro').inert = n !== f;
    });
    itens.forEach(it => {
      const f = el('div', 'pv-faixa'), aba = el('button', 'pv-aba'), dentro = el('div', 'pv-dentro'), a = link(it);
      aba.append(el('span', '', it.titulo));
      const mais = el('button', 'pv-mais', T.ampliar);
      mais.addEventListener('click', () => janela(it, f));
      dentro.append(descricao(it), ...[a, mais].filter(Boolean));
      f.append(figura(it), aba, dentro);
      aba.addEventListener('click', () => abrir(f));
      raiz.append(f);
    });
    abrir(raiz.firstChild);
    return raiz;
  };

  const montar = { 1: vitrine, 2: mosaico, 3: faixas }[ver];
  const css = el('link');
  css.rel = 'stylesheet';
  css.href = 'assets/css/prototipo-vitrine.css';
  css.addEventListener('load', () => {
    [['.featured', projetos], ['[data-carousel]', conquistas]].forEach(([s, itens]) => {
      const velho = document.querySelector(s), novo = montar(itens);
      if (s !== '.featured') novo.classList.add('pv-escuro');
      velho.after(novo);
      velho.style.display = 'none';
    });
  });
  document.head.append(css);

  const barra = el('div', 'pv-barra');
  T.nomes.forEach((n, i) => {
    const a = el('a', String(i + 1) === ver ? 'on' : '', `${i + 1}. ${n}`);
    a.href = `?ver=${i + 1}#` + (EN ? 'projects' : 'projetos');
    barra.append(a);
  });
  document.body.append(barra);
  document.body.classList.add('pv');
})();

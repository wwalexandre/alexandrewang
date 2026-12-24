// Avatar guia: mascote original (caixinha de óculos) no canto da tela, que é o botão do assistente.
// Vira o rosto para o cursor (no celular, para o último toque), pisca e comenta cada
// seção. O efeito de profundidade vem de camadas que se deslocam em velocidades diferentes.
// Carregado pelo balao.js: enquanto o avatar está na tela, o botão "Pergunte" fica escondido.
// Todo o texto é fixo deste arquivo; nada vem do visitante.
(function () {
  if (window.__avatarGuia) return;
  window.__avatarGuia = true;

  const en = document.documentElement.lang.startsWith('en');
  const T = en ? {
    abrir: 'Ask the AI assistant about Alexandre',
    esconder: 'Hide the avatar',
    selo: 'Ask me',
    ola: 'Hi! I am Alexandre’s helper. Click me and ask.',
    secoes: {
      experience: 'Three ways to read it. I explain them there.',
      achievements: 'Awards and certificates. Click one to see it.',
      projects: 'Dashboards and automations. The demos work.',
      publications: 'Videos and articles about supply chain.',
      contact: 'Liked it? Talk to Alexandre here.'
    }
  } : {
    abrir: 'Perguntar ao assistente com IA sobre o Alexandre',
    esconder: 'Esconder o avatar',
    selo: 'Pergunte',
    ola: 'Oi! Sou o ajudante do Alexandre. Clique em mim e pergunte.',
    secoes: {
      trajetoria: 'Dá para ler de três jeitos. Eu explico ali.',
      conquistas: 'Prêmios e certificados. Clique para ver cada um.',
      projetos: 'Dashboards e automações. As demos funcionam.',
      publicacoes: 'Vídeos e artigos sobre supply chain.',
      contato: 'Gostou? Fale com o Alexandre aqui.'
    }
  };



  // guia da Trajetória: o mascote vai até a opção apontada e explica o que ela mostra
  (function guiaTrajetoria() {
    const grupo = document.querySelector('.traj-ctrl .seg');
    const nota = document.querySelector('.traj-nota');
    if (!grupo || !nota) return;
    const G = en ? {
      inicio: 'Not sure which one? Point at or tap each option and I explain.',
      topicos: 'Bullets: a short summary of each job. Best for a quick read.',
      star: 'STAR: like in an interview. The problem, what was done and what changed.',
      chaves: 'Keywords: only tools and topics. Best to check the match with a job.'
    } : {
      inicio: 'Não sabe qual escolher? Aponte ou toque em cada opção que eu explico.',
      topicos: 'Tópicos: o resumo de cada trabalho. Bom para ler rápido.',
      star: 'STAR: como numa entrevista. O problema, o que foi feito e o que mudou.',
      chaves: 'Palavras-chave: só ferramentas e temas. Bom para ver se bate com a vaga.'
    };
    const boneco = document.createElement('span');
    boneco.className = 'guia-boneco';
    boneco.innerHTML = Mascotes.svg(); // conteúdo fixo do mascotes.js
    const texto = document.createElement('span');
    texto.className = 'guia-balao';
    texto.textContent = G.inicio;
    nota.textContent = '';
    nota.classList.add('traj-guia');
    nota.setAttribute('aria-live', 'polite');
    nota.append(boneco, texto);

    const botoes = [...grupo.querySelectorAll('[data-modo]')];
    const marcado = () => botoes.find(b => b.getAttribute('aria-pressed') === 'true') || botoes[0];
    function ir(b) {
      const base = nota.getBoundingClientRect(), r = b.getBoundingClientRect();
      nota.style.setProperty('--x', Math.round(r.left - base.left + r.width / 2) + 'px');
    }
    function explicar(b) {
      ir(b);
      texto.textContent = G[b.dataset.modo];
      boneco.classList.remove('pula'); void boneco.offsetWidth; boneco.classList.add('pula');
    }
    botoes.forEach(b => ['pointerenter', 'focus', 'click'].forEach(ev => b.addEventListener(ev, () => explicar(b))));
    ir(marcado());
    // enquanto o seletor está na tela, o mascote sai do canto e vem para cá
    if ('IntersectionObserver' in window) new IntersectionObserver(es => {
      const aqui = es[0].isIntersecting;
      const canto = document.querySelector('.avatar-guia .avatar-btn');
      if (aqui && canto && !document.body.classList.contains('guia-ativo') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const de = canto.getBoundingClientRect(), para = boneco.getBoundingClientRect();
        boneco.animate([
          { transform: `translate(${de.left + de.width / 2 - para.left - para.width / 2}px, ${de.top + de.height / 2 - para.top - para.height / 2}px) scale(${de.width / para.width})` },
          { transform: 'none' }
        ], { duration: 900, easing: 'cubic-bezier(.3, 1.2, .5, 1)' });
      }
      document.body.classList.toggle('guia-ativo', aqui);
    }, { threshold: .9 }).observe(nota);
    if ('ResizeObserver' in window) new ResizeObserver(() => ir(marcado())).observe(grupo);
  })();

  try { if (sessionStorage.getItem('avatarOculto') === '1') return; } catch (e) { /* sem storage */ }

  const raiz = document.createElement('div');
  raiz.className = 'avatar-guia';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'avatar-btn';
  btn.setAttribute('aria-label', T.abrir);
  btn.innerHTML = Mascotes.svg(); // conteúdo fixo do mascotes.js
  const selo = document.createElement('span');
  selo.className = 'avatar-selo';
  selo.textContent = T.selo;
  btn.appendChild(selo);
  const fala = document.createElement('p');
  fala.className = 'avatar-fala';
  fala.setAttribute('role', 'status');
  fala.setAttribute('aria-live', 'polite');
  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'avatar-x';
  fechar.setAttribute('aria-label', T.esconder);
  fechar.textContent = '×';
  raiz.append(fala, btn, fechar);
  document.body.appendChild(raiz);
  document.body.classList.add('tem-avatar');

  // no celular, o mascote sai da frente enquanto os atalhos em órbita passam pelo canto dele
  const orbita = document.querySelector('.orbita') && document.querySelector('.hero-photo');
  if (orbita && 'IntersectionObserver' in window) {
    let vigia = null;
    const vigiar = () => {
      if (vigia) vigia.disconnect();
      vigia = new IntersectionObserver(es => {
        document.body.classList.toggle('orbita-no-canto', es[es.length - 1].isIntersecting);
      }, { rootMargin: '-' + Math.max(0, innerHeight - 120) + 'px 0px 0px 0px' });
      vigia.observe(orbita);
    };
    vigiar();
    addEventListener('resize', vigiar);
  }

  let camadas, cabeca, olhos;
  function pecas() {
    const q = s => btn.querySelector(s);
    camadas = [['.av-corpo', 2, 0], ['.av-tras', -4, -3], ['.av-orelhas', -2, 0], ['.av-rosto', 3, 3],
      ['.av-feicoes', 8, 6], ['.av-pupilas', 4, 3], ['.av-franja', 7, 5]].map(([s, fx, fy]) => [q(s), fx, fy]);
    cabeca = q('.av-cabeca');
    olhos = q('.av-olhos');
  }
  pecas();
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // alvo (-1 a 1) e posição atual, suavizada
  let ax = 0, ay = 0, x = 0, y = 0, loop = 0, parado = 0;
  function desenhar() {
    camadas.forEach(([el, fx, fy]) => { el.setAttribute('transform', `translate(${(x * fx).toFixed(2)} ${(y * fy).toFixed(2)})`); });
    cabeca.setAttribute('transform', `rotate(${(x * 6).toFixed(2)} 100 160)`);
  }
  function passo() {
    x += (ax - x) * 0.14; y += (ay - y) * 0.14;
    desenhar();
    if (Math.abs(ax - x) > 0.002 || Math.abs(ay - y) > 0.002) loop = requestAnimationFrame(passo);
    else loop = 0;
  }
  function mirar(cx, cy) {
    const r = btn.getBoundingClientRect();
    const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    const lim = Math.max(240, Math.min(innerWidth, innerHeight) * 0.6);
    ax = Math.max(-1, Math.min(1, (cx - ox) / lim));
    ay = Math.max(-1, Math.min(1, (cy - oy) / lim));
    if (calmo) { x = ax; y = ay; desenhar(); return; }
    if (!loop) loop = requestAnimationFrame(passo);
    clearTimeout(parado);
    parado = setTimeout(() => { ax = 0; ay = 0; if (!loop) loop = requestAnimationFrame(passo); }, 5000);
  }
  addEventListener('pointermove', e => mirar(e.clientX, e.clientY), { passive: true });
  addEventListener('pointerdown', e => mirar(e.clientX, e.clientY), { passive: true });

  // piscar de vez em quando
  if (!calmo) {
    (function piscar() {
      setTimeout(() => {
        if (!document.hidden) { olhos.classList.add('pisca'); setTimeout(() => olhos.classList.remove('pisca'), 140); }
        piscar();
      }, 2800 + Math.random() * 3500);
    })();
  }

  // fala: uma frase por seção, mostrada uma vez quando a seção aparece
  let some = 0;
  function dizer(txt) {
    fala.textContent = txt;
    raiz.classList.add('falando');
    clearTimeout(some);
    some = setTimeout(() => raiz.classList.remove('falando'), 5200);
  }
  // outras partes da página (como o mapa 3D) podem fazer o mascote falar
  window.AvatarGuia = { dizer };
  const C = window.ContextoSite;
  setTimeout(() => dizer((C && C.fala()) || T.ola), 1200);
  // em projeto ou publicação: um convite quando o visitante passa da metade da página
  if (C && C.meio()) {
    let avisou = false;
    addEventListener('scroll', () => {
      if (avisou || scrollY + innerHeight < document.documentElement.scrollHeight * 0.55) return;
      avisou = true;
      dizer(C.meio());
    }, { passive: true });
  }
  const ditas = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting || ditas.has(e.target.id)) return;
      ditas.add(e.target.id);
      dizer(C && C.secoes[e.target.id] ? C.secoes[e.target.id].fala : T.secoes[e.target.id]);
    }), { rootMargin: '-45% 0px -45% 0px' }); // a seção cruza o meio da tela
    Object.keys(T.secoes).forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  btn.addEventListener('click', () => {
    const b = document.querySelector('.balao-botao');
    if (b) b.click(); else location.href = en ? 'assistente-en.html' : 'assistente.html';
  });
  // sem o avatar, o botão "Pergunte" volta
  fechar.addEventListener('click', () => {
    raiz.remove();
    document.body.classList.remove('tem-avatar');
    try { sessionStorage.setItem('avatarOculto', '1'); } catch (e) { /* sem storage */ }
  });
})();

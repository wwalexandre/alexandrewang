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

  // mascote original: uma caixinha (supply chain) com os óculos do Alexandre,
  // uma cápsula na cabeça (farmácia) e um gráfico de barras na barriga (dados)
  const SVG = `
<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <ellipse cx="100" cy="186" rx="56" ry="8" fill="#06101C" opacity=".35"/>
  <g class="av-corpo">
    <rect x="66" y="160" width="22" height="26" rx="10" fill="#B4590D"/>
    <rect x="112" y="160" width="22" height="26" rx="10" fill="#B4590D"/>
  </g>
  <g class="av-cabeca">
    <g class="av-orelhas">
      <rect x="18" y="110" width="30" height="19" rx="9.5" fill="#D96F14" transform="rotate(24 33 120)"/>
      <rect x="152" y="110" width="30" height="19" rx="9.5" fill="#D96F14" transform="rotate(-24 167 120)"/>
    </g>
    <g class="av-tras"></g>
    <g class="av-rosto">
      <rect x="36" y="48" width="128" height="124" rx="30" fill="#F59A38"/>
      <path d="M36 80 V78 C36 61 49 48 66 48 H134 C151 48 164 61 164 78 V80 Z" fill="#FFB866"/>
      <rect x="88" y="48" width="24" height="32" fill="#FFD9A8"/>
    </g>
    <g class="av-feicoes">
      <g class="av-olhos">
        <g class="av-pupilas">
          <ellipse cx="74" cy="104" rx="7.5" ry="10" fill="#0F1C2C"/><ellipse cx="126" cy="104" rx="7.5" ry="10" fill="#0F1C2C"/>
          <circle cx="76.5" cy="100" r="3" fill="#fff"/><circle cx="128.5" cy="100" r="3" fill="#fff"/>
        </g>
      </g>
      <g fill="none" stroke="#0F1C2C" stroke-width="5" stroke-linejoin="round">
        <rect x="55" y="88" width="38" height="32" rx="9"/><rect x="107" y="88" width="38" height="32" rx="9"/>
        <path d="M93 99 Q100 94 107 99 M55 98 L40 94 M145 98 L160 94" stroke-linecap="round"/>
      </g>
      <path d="M88 129 Q100 140 112 129" stroke="#0F1C2C" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="58" cy="132" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/><ellipse cx="142" cy="132" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/>
      <rect x="86" y="154" width="7" height="9" rx="2" fill="#fff"/><rect x="96.5" y="149" width="7" height="14" rx="2" fill="#fff"/><rect x="107" y="144" width="7" height="19" rx="2" fill="#fff"/>
    </g>
    <g class="av-franja">
      <g class="av-capsula" transform="rotate(32 100 34)">
        <rect x="87" y="12" width="26" height="48" rx="13" fill="#fff"/>
        <path d="M87 36 V25 C87 18 93 12 100 12 C107 12 113 18 113 25 V36 Z" fill="#2FD3B5"/>
        <path d="M94 22 V30" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
      </g>
    </g>
  </g>
</svg>`;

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
    boneco.innerHTML = SVG; // conteúdo fixo deste arquivo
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
  btn.innerHTML = SVG; // conteúdo fixo deste arquivo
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

  const q = s => btn.querySelector(s);
  const camadas = [
    [q('.av-corpo'), 2, 0],
    [q('.av-tras'), -4, -3],
    [q('.av-orelhas'), -2, 0],
    [q('.av-rosto'), 3, 3],
    [q('.av-feicoes'), 8, 6],
    [q('.av-pupilas'), 4, 3],
    [q('.av-franja'), 7, 5]
  ];
  const cabeca = q('.av-cabeca');
  const olhos = q('.av-olhos');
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
  setTimeout(() => dizer(T.ola), 1200);
  const ditas = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting || ditas.has(e.target.id)) return;
      ditas.add(e.target.id);
      dizer(T.secoes[e.target.id]);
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

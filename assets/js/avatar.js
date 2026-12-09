// Avatar guia: um Alexandre em desenho (SVG) no canto da tela que vira o rosto
// para o cursor do mouse (no celular, para o último toque) e comenta cada seção.
// O efeito de 3D vem de camadas que se deslocam em velocidades diferentes:
// cabelo de trás, orelhas, rosto, óculos e franja. Clicar abre o assistente.
// Todo o texto é fixo deste arquivo; nada vem do visitante.
(function () {
  if (window.__avatarGuia) return;
  window.__avatarGuia = true;
  try { if (sessionStorage.getItem('avatarOculto') === '1') return; } catch (e) { /* sem storage */ }

  const en = document.documentElement.lang.startsWith('en');
  const T = en ? {
    abrir: 'Ask the AI assistant about Alexandre',
    esconder: 'Hide the avatar',
    ola: 'Hi, I am Alexandre. Click the blocks in the network to explore.',
    secoes: {
      experience: 'My path: Sanofi, Hering, Hypera, Abbott and FUNED.',
      achievements: 'Awards and certificates. Click one to see it.',
      projects: 'Dashboards and automations. The demos work.',
      publications: 'Videos and articles about supply chain.',
      contact: 'Liked it? Talk to me here.'
    },
    dica: 'Click me to ask anything.'
  } : {
    abrir: 'Perguntar ao assistente com IA sobre o Alexandre',
    esconder: 'Esconder o avatar',
    ola: 'Oi, eu sou o Alexandre. Clique nos blocos da rede para navegar.',
    secoes: {
      trajetoria: 'Minha trajetória: Sanofi, Hering, Hypera, Abbott e FUNED.',
      conquistas: 'Prêmios e certificados. Clique para ver cada um.',
      projetos: 'Dashboards e automações. As demos funcionam.',
      publicacoes: 'Vídeos e artigos sobre supply chain.',
      contato: 'Gostou? Me chama aqui.'
    },
    dica: 'Clique em mim para perguntar.'
  };

  const SVG = `
<svg viewBox="0 0 200 210" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="av-pele" cx="42%" cy="38%" r="70%">
      <stop offset="0" stop-color="#F6D7B8"/><stop offset=".65" stop-color="#EBC29C"/><stop offset="1" stop-color="#D9A982"/>
    </radialGradient>
    <radialGradient id="av-cabelo" cx="40%" cy="25%" r="80%">
      <stop offset="0" stop-color="#3A3F4A"/><stop offset=".5" stop-color="#1C1F26"/><stop offset="1" stop-color="#0E1014"/>
    </radialGradient>
    <linearGradient id="av-camisa" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#343A44"/><stop offset="1" stop-color="#1A1E24"/>
    </linearGradient>
  </defs>
  <g class="av-corpo">
    <rect x="84" y="138" width="32" height="34" rx="10" fill="#D7A57D"/>
    <path d="M22 210 C26 176 56 158 100 158 C144 158 174 176 178 210 Z" fill="url(#av-camisa)"/>
    <path d="M78 160 L100 186 L92 160 Z M122 160 L100 186 L108 160 Z" fill="#3F4651"/>
    <path d="M100 172 V206" stroke="#14171C" stroke-width="2"/>
    <circle cx="100" cy="184" r="2.4" fill="#596270"/><circle cx="100" cy="198" r="2.4" fill="#596270"/>
  </g>
  <g class="av-cabeca">
    <g class="av-tras"><ellipse cx="100" cy="74" rx="57" ry="50" fill="url(#av-cabelo)"/></g>
    <g class="av-orelhas">
      <ellipse cx="49" cy="100" rx="9" ry="14" fill="#E2B38C"/><ellipse cx="151" cy="100" rx="9" ry="14" fill="#E2B38C"/>
      <ellipse cx="50" cy="101" rx="4" ry="7" fill="#C99470"/><ellipse cx="150" cy="101" rx="4" ry="7" fill="#C99470"/>
    </g>
    <g class="av-rosto">
      <path d="M50 92 C50 56 72 40 100 40 C128 40 150 56 150 92 C150 128 128 152 100 152 C72 152 50 128 50 92 Z" fill="url(#av-pele)"/>
    </g>
    <g class="av-feicoes">
      <ellipse cx="70" cy="124" rx="9" ry="5" fill="#E9967A" opacity=".28"/><ellipse cx="130" cy="124" rx="9" ry="5" fill="#E9967A" opacity=".28"/>
      <path d="M66 80 Q78 74 92 79" stroke="#1C1F26" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M108 79 Q122 74 134 80" stroke="#1C1F26" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <g class="av-olhos">
        <ellipse cx="80" cy="99" rx="7.5" ry="5.5" fill="#fff"/><ellipse cx="120" cy="99" rx="7.5" ry="5.5" fill="#fff"/>
        <g class="av-pupilas"><circle cx="80" cy="99" r="3.6" fill="#22252B"/><circle cx="120" cy="99" r="3.6" fill="#22252B"/>
        <circle cx="81.4" cy="97.6" r="1.1" fill="#fff"/><circle cx="121.4" cy="97.6" r="1.1" fill="#fff"/></g>
        <path d="M72 103 Q80 99 88 103 M112 103 Q120 99 128 103" stroke="#D9A982" stroke-width="2" fill="none"/>
      </g>
      <g fill="rgba(255,255,255,.1)" stroke="#16181D" stroke-width="3.6">
        <rect x="61" y="88" width="37" height="23" rx="6"/><rect x="102" y="88" width="37" height="23" rx="6"/>
      </g>
      <path d="M98 95 Q100 92 102 95 M61 94 L50 92 M139 94 L150 92" stroke="#16181D" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M100 108 Q96 118 99 120 Q102 121 104 119" stroke="#C48E68" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M82 128 Q100 146 118 128 Q100 134 82 128 Z" fill="#fff" stroke="#9B4E3B" stroke-width="2.6" stroke-linejoin="round"/>
    </g>
    <g class="av-franja">
      <path d="M46 92 C40 52 70 28 104 30 C138 30 162 52 154 92 C150 76 144 66 134 60 C128 70 114 62 106 54 C100 64 82 66 70 60 C60 66 52 76 46 92 Z" fill="url(#av-cabelo)"/>
      <path d="M78 42 C94 34 118 34 134 44" stroke="#4A505C" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>
    </g>
  </g>
</svg>`;

  const raiz = document.createElement('div');
  raiz.className = 'avatar-guia';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'avatar-btn';
  btn.setAttribute('aria-label', T.abrir);
  btn.innerHTML = SVG; // conteúdo fixo deste arquivo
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

  const q = s => btn.querySelector(s);
  const camadas = [
    [q('.av-corpo'), 2, 1],
    [q('.av-tras'), -3, -2],
    [q('.av-orelhas'), -1, 0],
    [q('.av-rosto'), 3, 3],
    [q('.av-feicoes'), 9, 7],
    [q('.av-pupilas'), 2.6, 1.8],
    [q('.av-franja'), 6, 4]
  ];
  const cabeca = q('.av-cabeca');
  const olhos = q('.av-olhos');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // alvo (-1 a 1) e posição atual, suavizada
  let ax = 0, ay = 0, x = 0, y = 0, loop = 0, parado = 0;
  function desenhar() {
    camadas.forEach(([el, fx, fy]) => { el.setAttribute('transform', `translate(${(x * fx).toFixed(2)} ${(y * fy).toFixed(2)})`); });
    cabeca.setAttribute('transform', `rotate(${(x * 6).toFixed(2)} 100 150)`);
  }
  function passo() {
    x += (ax - x) * 0.14; y += (ay - y) * 0.14;
    desenhar();
    if (Math.abs(ax - x) > 0.002 || Math.abs(ay - y) > 0.002) loop = requestAnimationFrame(passo);
    else loop = 0;
  }
  function mirar(cx, cy) {
    const r = btn.getBoundingClientRect();
    const ox = r.left + r.width / 2, oy = r.top + r.height * 0.45;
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
  btn.addEventListener('mouseenter', () => { if (!raiz.classList.contains('falando')) dizer(T.dica); });

  btn.addEventListener('click', () => {
    const b = document.querySelector('.balao-botao');
    if (b) b.click(); else location.href = en ? 'assistente-en.html' : 'assistente.html';
  });
  fechar.addEventListener('click', () => {
    raiz.remove();
    try { sessionStorage.setItem('avatarOculto', '1'); } catch (e) { /* sem storage */ }
  });
})();

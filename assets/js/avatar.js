// Avatar guia: um Alexandre em desenho fofo, no canto da tela, que é o botão do assistente.
// Vira o rosto para o cursor (no celular, para o último toque), pisca, acena e comenta cada
// seção. O efeito de profundidade vem de camadas que se deslocam em velocidades diferentes.
// Carregado pelo balao.js: enquanto o avatar está na tela, o botão "Pergunte" fica escondido.
// Todo o texto é fixo deste arquivo; nada vem do visitante.
(function () {
  if (window.__avatarGuia) return;
  window.__avatarGuia = true;
  try { if (sessionStorage.getItem('avatarOculto') === '1') return; } catch (e) { /* sem storage */ }

  const en = document.documentElement.lang.startsWith('en');
  const T = en ? {
    abrir: 'Ask the AI assistant about Alexandre',
    esconder: 'Hide the avatar',
    selo: 'Ask me',
    ola: 'Hi! I am Alexandre. Click me and ask anything.',
    secoes: {
      experience: 'My path: Sanofi, Hering, Hypera, Abbott and FUNED.',
      achievements: 'Awards and certificates. Click one to see it.',
      projects: 'Dashboards and automations. The demos work.',
      publications: 'Videos and articles about supply chain.',
      contact: 'Liked it? Talk to me here.'
    }
  } : {
    abrir: 'Perguntar ao assistente com IA sobre o Alexandre',
    esconder: 'Esconder o avatar',
    selo: 'Pergunte',
    ola: 'Oi! Eu sou o Alexandre. Clique em mim e pergunte o que quiser.',
    secoes: {
      trajetoria: 'Minha trajetória: Sanofi, Hering, Hypera, Abbott e FUNED.',
      conquistas: 'Prêmios e certificados. Clique para ver cada um.',
      projetos: 'Dashboards e automações. As demos funcionam.',
      publicacoes: 'Vídeos e artigos sobre supply chain.',
      contato: 'Gostou? Me chama aqui.'
    }
  };

  const SVG = `
<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="av-fundo" cx="35%" cy="28%" r="85%">
      <stop offset="0" stop-color="#FFD9A0"/><stop offset=".55" stop-color="#FFA845"/><stop offset="1" stop-color="#EE7F1B"/>
    </radialGradient>
    <radialGradient id="av-pele" cx="42%" cy="36%" r="72%">
      <stop offset="0" stop-color="#FFE6CF"/><stop offset=".7" stop-color="#F8CFAA"/><stop offset="1" stop-color="#EBB48A"/>
    </radialGradient>
    <radialGradient id="av-cabelo" cx="38%" cy="22%" r="85%">
      <stop offset="0" stop-color="#4A4F60"/><stop offset=".45" stop-color="#232633"/><stop offset="1" stop-color="#12141C"/>
    </radialGradient>
    <clipPath id="av-circulo"><circle cx="100" cy="100" r="96"/></clipPath>
  </defs>
  <circle cx="100" cy="100" r="96" fill="url(#av-fundo)"/>
  <g clip-path="url(#av-circulo)">
    <g class="av-corpo">
      <path d="M48 204 C50 164 70 150 100 150 C130 150 150 164 152 204 Z" fill="#1B2A41"/>
      <path d="M82 153 L100 168 L90 176 Z M118 153 L100 168 L110 176 Z" fill="#fff"/>
    </g>
    <g class="av-cabeca">
      <g class="av-tras"><path d="M34 98 C28 44 66 18 104 20 C148 22 176 52 168 104 C166 128 156 138 150 142 L50 140 C40 132 35 118 34 98 Z" fill="url(#av-cabelo)"/></g>
      <g class="av-orelhas">
        <circle cx="43" cy="108" r="12" fill="#F3C29B"/><circle cx="157" cy="108" r="12" fill="#F3C29B"/>
        <circle cx="44" cy="109" r="5" fill="#E3A57C"/><circle cx="156" cy="109" r="5" fill="#E3A57C"/>
      </g>
      <g class="av-rosto">
        <path d="M44 94 C44 55 70 42 100 42 C130 42 156 55 156 94 C156 136 132 158 100 158 C68 158 44 136 44 94 Z" fill="url(#av-pele)"/>
      </g>
      <g class="av-feicoes">
        <ellipse cx="62" cy="128" rx="12" ry="7.5" fill="#FF7D7D" opacity=".42"/><ellipse cx="138" cy="128" rx="12" ry="7.5" fill="#FF7D7D" opacity=".42"/>
        <g class="av-olhos">
          <ellipse cx="74" cy="106" rx="11" ry="13.5" fill="#1B1D27"/><ellipse cx="126" cy="106" rx="11" ry="13.5" fill="#1B1D27"/>
          <g class="av-pupilas">
            <circle cx="78" cy="100" r="4.6" fill="#fff"/><circle cx="130" cy="100" r="4.6" fill="#fff"/>
            <circle cx="70.5" cy="112" r="2.2" fill="#fff"/><circle cx="122.5" cy="112" r="2.2" fill="#fff"/>
          </g>
        </g>
        <g fill="rgba(255,255,255,.12)" stroke="#2B2F3D" stroke-width="4">
          <circle cx="74" cy="106" r="21"/><circle cx="126" cy="106" r="21"/>
        </g>
        <path d="M95 103 Q100 99 105 103 M53 103 L45 101 M147 103 L155 101" stroke="#2B2F3D" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M86 134 Q100 154 114 134 Z" fill="#7A2E33" stroke="#7A2E33" stroke-width="3" stroke-linejoin="round"/>
        <path d="M92 144 Q100 139 108 144 Q100 150 92 144 Z" fill="#FF8B8B"/>
      </g>
      <g class="av-franja">
        <path d="M40 96 C34 52 68 26 104 28 C142 28 170 50 160 98 C154 82 148 74 140 70 C132 80 116 74 108 62 C98 76 76 82 62 74 C50 78 44 86 40 96 Z" fill="url(#av-cabelo)"/>
        <path d="M98 30 C96 14 112 8 124 14 C112 16 108 22 110 30 Z" fill="#232633"/>
        <path d="M68 46 C84 36 108 34 126 42" stroke="#6A7186" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>
      </g>
    </g>
    <g class="av-mao">
      <path d="M150 204 C150 180 156 170 166 164 L180 172 C176 186 174 196 174 204 Z" fill="#1B2A41"/>
      <path d="M160 168 C152 156 154 140 162 138 C164 130 172 130 174 136 C180 132 186 138 184 144 C190 146 188 154 184 156 C184 166 178 174 170 174 Z" fill="#F8CFAA" stroke="#E3A57C" stroke-width="2"/>
    </g>
  </g>
  <circle cx="100" cy="100" r="96" fill="none" stroke="#fff" stroke-width="7"/>
</svg>`;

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
    [q('.av-feicoes'), 11, 9],
    [q('.av-pupilas'), 2.6, 2],
    [q('.av-franja'), 7, 5]
  ];
  const cabeca = q('.av-cabeca');
  const olhos = q('.av-olhos');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // alvo (-1 a 1) e posição atual, suavizada
  let ax = 0, ay = 0, x = 0, y = 0, loop = 0, parado = 0;
  function desenhar() {
    camadas.forEach(([el, fx, fy]) => { el.setAttribute('transform', `translate(${(x * fx).toFixed(2)} ${(y * fy).toFixed(2)})`); });
    cabeca.setAttribute('transform', `rotate(${(x * 7).toFixed(2)} 100 150)`);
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

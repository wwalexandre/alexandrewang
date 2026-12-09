// Topo vivo: uma rede de supply chain em 3D atrás da foto do hero.
// Fábrica, centros de distribuição e lojas como blocos num plano inclinado, ligados por rotas,
// com caixas andando pelas rotas. Gira devagar e inclina um pouco com o mouse.
// Canvas puro com perspectiva calculada aqui, sem biblioteca 3D (a regra de segurança do site
// só aceita scripts do próprio domínio). Para quem pede menos movimento, desenha um quadro só.
// Pausa fora da tela e com a aba em segundo plano. Depende de main.js (REDUCE).
// Cada bloco é um atalho: com o mouse em cima mostra o nome, e o clique solta uma onda no chão
// e leva para a parte do site (Projetos, Trajetória, Sanofi, Hering, Publicações, Conquistas, Contato).
(function topoVivo() {
  const hero = document.querySelector('.hero');
  const foto = hero && hero.querySelector('.hero-photo');
  if (!hero || !foto || !window.HTMLCanvasElement) return;

  const tela = document.createElement('canvas');
  tela.className = 'topo-vivo';
  tela.setAttribute('aria-hidden', 'true');
  hero.insertBefore(tela, hero.firstChild);
  const ctx = tela.getContext('2d');
  if (!ctx) return;

  // ---------- cena (unidades do mundo: o anel externo fica perto de raio 1)
  // tipo: f = fábrica, cd = centro de distribuição, l = loja. w = largura, h = altura do bloco
  const NOS = [
    { id: 'f', x: -0.15, z: -0.95, w: 0.2, h: 0.2 },
    { id: 'cd1', x: -0.98, z: 0.05, w: 0.14, h: 0.1 },
    { id: 'cd2', x: 0.98, z: -0.2, w: 0.14, h: 0.1 },
    { id: 'l1', x: -0.6, z: 0.85, w: 0.08, h: 0.055 },
    { id: 'l2', x: -1.15, z: 0.75, w: 0.08, h: 0.055 },
    { id: 'l3', x: 0.3, z: 0.98, w: 0.08, h: 0.055 },
    { id: 'l4', x: 1.05, z: 0.55, w: 0.08, h: 0.055 }
  ];
  const no = id => NOS.find(n => n.id === id);
  const EN = document.documentElement.lang.startsWith('en');
  const DESTINOS = {
    f: [EN ? 'Projects' : 'Projetos', EN ? '#projects' : '#projetos'],
    cd1: [EN ? 'Experience' : 'Trajetória', EN ? '#experience' : '#trajetoria'],
    cd2: [EN ? 'Publications' : 'Publicações', EN ? '#publications' : '#publicacoes'],
    l1: ['Sanofi', '[data-item="sanofi"]'],
    l2: ['Hering', '[data-item="hering"]'],
    l3: [EN ? 'Achievements' : 'Conquistas', EN ? '#achievements' : '#conquistas'],
    l4: [EN ? 'Contact' : 'Contato', EN ? '#contact' : '#contato']
  };
  NOS.forEach(n => { [n.nome, n.alvo] = DESTINOS[n.id]; n.tela = null; });
  let sobre = null;          // bloco com o mouse em cima
  const ONDAS = [];          // ondas no chão: { n, t } com t de 0 a 1
  const ROTAS = [['f', 'cd1'], ['f', 'cd2'], ['cd1', 'l1'], ['cd1', 'l2'], ['cd2', 'l3'], ['cd2', 'l4']]
    .map(([a, b]) => ({ a: no(a), b: no(b) }));
  // caixas: em que rota estão, onde começam e a velocidade (fração da rota por segundo)
  const CAIXAS = [];
  ROTAS.forEach((r, i) => {
    CAIXAS.push({ r, t: (i * 0.37) % 1, v: 0.16 + (i % 3) * 0.03 });
    CAIXAS.push({ r, t: (i * 0.37 + 0.5) % 1, v: 0.16 + (i % 3) * 0.03 });
  });

  const LARANJA = '240,138,36';
  let W = 0, H = 0, DPR = 1, cx = 0, cy = 0, esc = 100, movel = false;
  let giro = 0.5, alvoX = 0, alvoY = 0, mx = 0, my = 0;
  let rodando = false, visivel = true, ultimo = 0, quadro = 0;

  // ---------- projeção: gira em torno do eixo vertical, inclina e aplica perspectiva
  const INCLINA = 0.92;     // radianos de inclinação da câmera (0 = de lado, 1,57 = de cima)
  const DIST = 6;           // distância da câmera, em raios do mundo
  let cosY = 1, sinY = 0, cosX = 1, sinX = 0;
  const preparar = (yaw, pitch) => { cosY = Math.cos(yaw); sinY = Math.sin(yaw); cosX = Math.cos(pitch); sinX = Math.sin(pitch); };
  const proj = (x, y, z) => {
    const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY;          // giro
    const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;        // inclinação
    const p = DIST / (DIST + z2);
    return [cx + x1 * esc * p, cy - y2 * esc * p, z2];
  };

  const medir = () => {
    const rh = hero.getBoundingClientRect(), rf = foto.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = rh.width; H = rh.height;
    tela.width = Math.round(W * DPR); tela.height = Math.round(H * DPR);
    tela.style.width = W + 'px'; tela.style.height = H + 'px';
    cx = rf.left - rh.left + rf.width / 2;
    cy = rf.top - rh.top + rf.height / 2 + rf.height * 0.06;
    movel = W < 900;
    // a rede passa um pouco da foto para os lados; no celular fica mais contida
    esc = rf.width * (movel ? 0.66 : 0.74);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };

  // ---------- desenho
  const poligono = (pts, preencher, traco, larg) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (preencher) { ctx.fillStyle = preencher; ctx.fill(); }
    if (traco) { ctx.strokeStyle = traco; ctx.lineWidth = larg || 1; ctx.stroke(); }
  };

  // um bloco é uma caixa com 5 faces visíveis possíveis (sem o fundo); as faces são desenhadas da mais
  // distante para a mais próxima, o que basta para um bloco convexo
  const bloco = (x, z, w, h, cor, topo, contorno, forca = 0.13) => {
    const s = w / 2;
    const c = [
      proj(x - s, 0, z - s), proj(x + s, 0, z - s), proj(x + s, 0, z + s), proj(x - s, 0, z + s),
      proj(x - s, h, z - s), proj(x + s, h, z - s), proj(x + s, h, z + s), proj(x - s, h, z + s)
    ];
    const faces = [
      { i: [0, 1, 5, 4], tom: 0.55 }, { i: [1, 2, 6, 5], tom: 0.75 },
      { i: [2, 3, 7, 6], tom: 0.6 }, { i: [3, 0, 4, 7], tom: 0.85 },
      { i: [4, 5, 6, 7], tom: 1, topo: true }
    ].map(f => ({ ...f, z: f.i.reduce((a, k) => a + c[k][2], 0) / 4 }))
      .sort((a, b) => b.z - a.z);
    faces.forEach(f => {
      const pts = f.i.map(k => c[k]);
      poligono(pts, f.topo ? topo : `rgba(${cor},${(forca * f.tom).toFixed(3)})`, contorno, 1);
    });
    return c;
  };

  const desenhar = dt => {
    ctx.clearRect(0, 0, W, H);
    mx += (alvoX - mx) * 0.06; my += (alvoY - my) * 0.06;
    preparar(giro + mx * 0.35, INCLINA + my * 0.08);

    // chão: pontos de uma grade que somem perto da borda, sem quina quadrada
    const PASSO = 0.3, LIM = 1.5;
    for (let gx = -LIM; gx <= LIM + 1e-6; gx += PASSO) {
      for (let gz = -LIM; gz <= LIM + 1e-6; gz += PASSO) {
        const d = Math.hypot(gx, gz);
        if (d > LIM) continue;
        const p = proj(gx, 0, gz);
        const a = 0.28 * (1 - d / LIM);
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2);
      }
    }
    // anel externo, como a borda de um mapa
    ctx.beginPath();
    for (let k = 0; k <= 64; k++) {
      const ang = (k / 64) * Math.PI * 2, p = proj(Math.cos(ang) * 1.32, 0, Math.sin(ang) * 1.32);
      if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; ctx.stroke();

    // rotas no chão
    ROTAS.forEach(r => {
      const a = proj(r.a.x, 0, r.a.z), b = proj(r.b.x, 0, r.b.z);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.strokeStyle = `rgba(${LARANJA},.42)`; ctx.lineWidth = 1.3;
      ctx.setLineDash([5, 6]); ctx.lineDashOffset = -quadro * 0.4; ctx.stroke(); ctx.setLineDash([]);
    });

    // ondas do clique, círculos no chão que crescem e somem
    for (let i = ONDAS.length - 1; i >= 0; i--) {
      const o = ONDAS[i];
      if (dt) o.t += dt / 0.9;
      if (o.t >= 1) { ONDAS.splice(i, 1); continue; }
      for (let k = 0; k < 3; k++) {
        const t = o.t - k * 0.18;
        if (t <= 0) continue;
        const raio = 0.06 + t * 0.55;
        ctx.beginPath();
        for (let j = 0; j <= 40; j++) {
          const ang = (j / 40) * Math.PI * 2, p = proj(o.n.x + Math.cos(ang) * raio, 0, o.n.z + Math.sin(ang) * raio);
          if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        }
        ctx.strokeStyle = `rgba(${LARANJA},${(0.7 * (1 - t)).toFixed(3)})`; ctx.lineWidth = 1.6; ctx.stroke();
      }
    }

    // blocos e caixas juntos, do mais distante ao mais próximo
    const itens = [];
    NOS.forEach(n => itens.push({ z: proj(n.x, 0, n.z)[2], n }));
    CAIXAS.forEach(c => {
      if (dt) c.t = (c.t + c.v * dt) % 1;
      const t = c.t, x = c.r.a.x + (c.r.b.x - c.r.a.x) * t, z = c.r.a.z + (c.r.b.z - c.r.a.z) * t;
      // some e aparece nas pontas, como se carregasse e descarregasse
      const alfa = Math.min(1, t / 0.12, (1 - t) / 0.12);
      itens.push({ z: proj(x, 0, z)[2], cx: x, cz: z, alfa });
    });
    itens.sort((a, b) => b.z - a.z).forEach(it => {
      if (it.n) {
        const f = it.n.id === 'f', ativo = it.n === sobre;
        const c = bloco(it.n.x, it.n.z, it.n.w, it.n.h, '255,255,255',
          ativo ? `rgba(${LARANJA},.9)` : f ? `rgba(${LARANJA},.5)` : 'rgba(255,255,255,.2)',
          ativo || f ? `rgba(${LARANJA},.95)` : 'rgba(255,255,255,.32)');
        // área de clique: o retângulo que envolve o bloco na tela, com folga
        const xs = c.map(q => q[0]), ys = c.map(q => q[1]);
        it.n.tela = { x0: Math.min(...xs) - 10, x1: Math.max(...xs) + 10, y0: Math.min(...ys) - 10, y1: Math.max(...ys) + 10, topo: Math.min(...ys), meio: (Math.min(...xs) + Math.max(...xs)) / 2 };
      } else if (it.alfa > 0.02) {
        ctx.globalAlpha = it.alfa;
        bloco(it.cx, it.cz, 0.038, 0.032, LARANJA, `rgba(${LARANJA},1)`, `rgba(${LARANJA},1)`, 0.8);
        ctx.globalAlpha = 1;
      }
    });

    // nome do bloco com o mouse em cima
    if (sobre && sobre.tela) {
      const txt = sobre.nome, t = sobre.tela;
      ctx.font = '600 13px Barlow, system-ui, sans-serif';
      const lw = ctx.measureText(txt).width + 20, lh = 26;
      const lx = Math.max(4, Math.min(W - lw - 4, t.meio - lw / 2)), ly = Math.max(4, t.topo - lh - 8);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, ly, lw, lh, 13); else ctx.rect(lx, ly, lw, lh);
      ctx.fillStyle = `rgba(${LARANJA},1)`; ctx.fill();
      ctx.fillStyle = '#0F1C2C'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.fillText(txt, lx + lw / 2, ly + lh / 2 + 1);
      ctx.textAlign = 'start';
    }
  };

  // ---------- laço: só roda com o topo na tela, a aba aberta e sem pedido de menos movimento
  const laco = agora => {
    if (!rodando) return;
    const dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 0;
    ultimo = agora; quadro++;
    giro += dt * 0.07;
    desenhar(dt);
    requestAnimationFrame(laco);
  };
  const ligar = () => {
    const pode = visivel && !document.hidden && !(window.REDUCE && REDUCE.matches);
    if (pode && !rodando) { rodando = true; ultimo = 0; requestAnimationFrame(laco); }
    if (!pode) { rodando = false; desenhar(0); }
  };

  medir(); desenhar(0);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(e => { visivel = e[0].isIntersecting; ligar(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', ligar);
  if (window.REDUCE && REDUCE.addEventListener) REDUCE.addEventListener('change', ligar);
  let pendente = 0;
  const remedir = () => { cancelAnimationFrame(pendente); pendente = requestAnimationFrame(() => { medir(); desenhar(0); }); };
  if ('ResizeObserver' in window) new ResizeObserver(remedir).observe(hero); else addEventListener('resize', remedir);
  // a foto entra com uma animação; mede de novo quando ela termina de subir
  foto.addEventListener('animationend', remedir, { once: true });
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    alvoX = (e.clientX - r.left) / r.width * 2 - 1;
    alvoY = (e.clientY - r.top) / r.height * 2 - 1;
  });
  hero.addEventListener('pointerleave', () => { alvoX = 0; alvoY = 0; marcar(null); });

  // ---------- blocos como atalhos
  const achar = e => {
    // ignora o que está em cima da rede: textos, botões, links e a foto
    if (e.target.closest('a, button, .hero-photo, h1, p, .status')) return null;
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let melhor = null, dist = Infinity;
    NOS.forEach(n => {
      const t = n.tela;
      if (!t || x < t.x0 || x > t.x1 || y < t.y0 || y > t.y1) return;
      const d = Math.hypot(x - t.meio, y - (t.y0 + t.y1) / 2);
      if (d < dist) { dist = d; melhor = n; }
    });
    return melhor;
  };
  const marcar = n => {
    if (n === sobre) return;
    sobre = n;
    hero.style.cursor = n ? 'pointer' : '';
    if (!rodando) desenhar(0);
  };
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') marcar(achar(e)); });
  hero.addEventListener('click', e => {
    const n = achar(e);
    if (!n) return;
    marcar(n);
    const destino = document.querySelector(n.alvo);
    if (!destino) return;
    const calmo = window.REDUCE && REDUCE.matches;
    if (!calmo) ONDAS.push({ n, t: 0 });
    setTimeout(() => destino.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' }), calmo ? 0 : 450);
  });
  ligar();
})();

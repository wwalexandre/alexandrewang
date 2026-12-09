// Topo vivo: um mapa em 3D atrás da foto do hero, com os atalhos do site.
// Cada ponto do mapa é um ícone em pé sobre o chão que diz o que tem ali (Projetos, Trajetória,
// Sanofi, Hering, Publicações, Conquistas, Contato), com o nome em cima. Pontos de luz andam
// pelas rotas. O mapa gira devagar e inclina um pouco com o mouse. Mouse em cima destaca o ícone;
// o clique solta ondas no chão e rola até a parte do site.
// Canvas puro com perspectiva calculada aqui, sem biblioteca 3D (a regra de segurança do site
// só aceita scripts do próprio domínio). Para quem pede menos movimento, desenha um quadro só.
// Pausa fora da tela e com a aba em segundo plano. Depende de main.js (REDUCE).
(function topoVivo() {
  const hero = document.querySelector('.hero');
  const foto = hero && hero.querySelector('.hero-photo');
  if (!hero || !foto || !window.HTMLCanvasElement || !window.Path2D) return;

  const tela = document.createElement('canvas');
  tela.className = 'topo-vivo';
  tela.setAttribute('aria-hidden', 'true');
  hero.insertBefore(tela, hero.firstChild);
  const ctx = tela.getContext('2d');
  if (!ctx) return;

  const EN = document.documentElement.lang.startsWith('en');

  // ícones de traço, desenhados numa grade de 24 por 24
  const ICONES = {
    grafico: 'M4 20V11M10 20V5M16 20v-6M2 20h20',
    maleta: 'M3 8h18v12H3zM8 8V5h8v3M3 13h18',
    video: 'M3 5h18v14H3zM10 9l5 3-5 3z',
    predio: 'M4 21V8l8-5 8 5v13M9 21v-5h6v5M8 10h1M15 10h1M8 13h1M15 13h1',
    loja: 'M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6',
    trofeu: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 21h6M10 17h4v4',
    envelope: 'M3 6h18v12H3zM3 7l9 6 9-6'
  };
  Object.keys(ICONES).forEach(k => { ICONES[k] = new Path2D(ICONES[k]); });

  // ---------- cena (unidades do mundo: o anel externo fica perto de raio 1)
  const NOS = [
    { id: 'proj', x: -0.15, z: -0.95, grande: true, icone: 'grafico', nome: EN ? 'Projects' : 'Projetos', alvo: EN ? '#projects' : '#projetos' },
    { id: 'traj', x: -0.98, z: 0.05, icone: 'maleta', nome: EN ? 'Experience' : 'Trajetória', alvo: EN ? '#experience' : '#trajetoria' },
    { id: 'pub', x: 0.98, z: -0.2, icone: 'video', nome: EN ? 'Publications' : 'Publicações', alvo: EN ? '#publications' : '#publicacoes' },
    { id: 'sanofi', x: -0.6, z: 0.85, icone: 'predio', nome: 'Sanofi', alvo: '[data-item="sanofi"]' },
    { id: 'hering', x: -1.15, z: 0.75, icone: 'loja', nome: 'Hering', alvo: '[data-item="hering"]' },
    { id: 'conq', x: 0.3, z: 0.98, icone: 'trofeu', nome: EN ? 'Achievements' : 'Conquistas', alvo: EN ? '#achievements' : '#conquistas' },
    { id: 'cont', x: 1.05, z: 0.55, icone: 'envelope', nome: EN ? 'Contact' : 'Contato', alvo: EN ? '#contact' : '#contato' }
  ];
  NOS.forEach(n => { n.tela = null; });
  const no = id => NOS.find(n => n.id === id);
  const ROTAS = [['proj', 'traj'], ['proj', 'pub'], ['traj', 'sanofi'], ['traj', 'hering'], ['pub', 'conq'], ['pub', 'cont']]
    .map(([a, b]) => ({ a: no(a), b: no(b) }));
  // pontos de luz: em que rota estão, onde começam e a velocidade (fração da rota por segundo)
  const LUZES = [];
  ROTAS.forEach((r, i) => {
    LUZES.push({ r, t: (i * 0.37) % 1, v: 0.16 + (i % 3) * 0.03 });
    LUZES.push({ r, t: (i * 0.37 + 0.5) % 1, v: 0.16 + (i % 3) * 0.03 });
  });

  const LARANJA = '240,138,36';
  const NAVY = '#0F1C2C';
  let W = 0, H = 0, DPR = 1, cx = 0, cy = 0, esc = 100, movel = false;
  let giro = 0.5, alvoX = 0, alvoY = 0, mx = 0, my = 0;
  let rodando = false, visivel = true, ultimo = 0, quadro = 0;
  let sobre = null;          // ícone com o mouse em cima
  const ONDAS = [];          // ondas no chão: { n, t } com t de 0 a 1

  // ---------- projeção: gira em torno do eixo vertical, inclina e aplica perspectiva
  const INCLINA = 0.92;     // radianos de inclinação da câmera (0 = de lado, 1,57 = de cima)
  const DIST = 6;           // distância da câmera, em raios do mundo
  let cosY = 1, sinY = 0, cosX = 1, sinX = 0;
  const preparar = (yaw, pitch) => { cosY = Math.cos(yaw); sinY = Math.sin(yaw); cosX = Math.cos(pitch); sinX = Math.sin(pitch); };
  const proj = (x, y, z) => {
    const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY;          // giro
    const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;        // inclinação
    const p = DIST / (DIST + z2);
    return [cx + x1 * esc * p, cy - y2 * esc * p, z2, p];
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
    esc = rf.width * (movel ? 0.66 : 0.74);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };

  // círculo deitado no chão (elipse em perspectiva)
  const anelChao = (x, z, raio, passos) => {
    ctx.beginPath();
    for (let j = 0; j <= passos; j++) {
      const ang = (j / passos) * Math.PI * 2, p = proj(x + Math.cos(ang) * raio, 0, z + Math.sin(ang) * raio);
      if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
    }
  };

  // um ponto do mapa: base no chão, haste e um disco em pé virado para a câmera com o ícone
  const marco = n => {
    const ativo = n === sobre;
    const ALT = n.grande ? 0.3 : 0.24;
    const base = proj(n.x, 0, n.z), topo = proj(n.x, ALT, n.z);
    const r = (n.grande ? 27 : 22) * topo[3] * (movel ? 0.85 : 1) * (ativo ? 1.12 : 1);

    // base: anel no chão
    anelChao(n.x, n.z, 0.07, 28);
    ctx.fillStyle = ativo ? `rgba(${LARANJA},.28)` : 'rgba(255,255,255,.07)'; ctx.fill();
    ctx.strokeStyle = ativo ? `rgba(${LARANJA},.9)` : 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.stroke();
    // haste
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(topo[0], topo[1] + r);
    ctx.strokeStyle = ativo ? `rgba(${LARANJA},.9)` : 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.2; ctx.stroke();
    // disco
    ctx.beginPath(); ctx.arc(topo[0], topo[1], r, 0, Math.PI * 2);
    ctx.fillStyle = ativo || n.grande ? `rgba(${LARANJA},1)` : 'rgba(22,40,61,.92)';
    ctx.fill();
    ctx.strokeStyle = ativo || n.grande ? 'rgba(255,255,255,.9)' : `rgba(${LARANJA},.85)`;
    ctx.lineWidth = 1.6; ctx.stroke();
    // ícone, com traço de cerca de 1,8 px na tela
    const k = (r * 1.15) / 24;
    ctx.save();
    ctx.translate(topo[0] - 12 * k, topo[1] - 12 * k); ctx.scale(k, k);
    ctx.strokeStyle = ativo || n.grande ? NAVY : '#fff';
    ctx.lineWidth = 1.8 / k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(ICONES[n.icone]);
    ctx.restore();
    // nome em cima do disco, longe da base no chão
    ctx.font = `${ativo ? 700 : 600} ${ativo ? 13 : 12}px Barlow, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const ty = Math.max(4, topo[1] - r - 21);
    if (ativo) {
      const lw = ctx.measureText(n.nome).width + 16;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(topo[0] - lw / 2, ty - 3, lw, 21, 10); else ctx.rect(topo[0] - lw / 2, ty - 3, lw, 21);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.fillStyle = NAVY;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.72)';
    }
    ctx.fillText(n.nome, topo[0], ty + 1);
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    // área de clique: o disco com folga
    n.tela = { x: topo[0], y: topo[1], r: r + 8 };
  };

  // ---------- desenho
  const desenhar = dt => {
    ctx.clearRect(0, 0, W, H);
    mx += (alvoX - mx) * 0.06; my += (alvoY - my) * 0.06;
    preparar(giro + mx * 0.35, INCLINA + my * 0.08);

    // chão: pontos de uma grade que somem perto da borda
    const PASSO = 0.3, LIM = 1.5;
    for (let gx = -LIM; gx <= LIM + 1e-6; gx += PASSO) {
      for (let gz = -LIM; gz <= LIM + 1e-6; gz += PASSO) {
        const d = Math.hypot(gx, gz);
        if (d > LIM) continue;
        const p = proj(gx, 0, gz);
        ctx.fillStyle = `rgba(255,255,255,${(0.28 * (1 - d / LIM)).toFixed(3)})`;
        ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2);
      }
    }
    // anel externo, como a borda de um mapa
    anelChao(0, 0, 1.32, 64);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; ctx.stroke();

    // rotas no chão
    ROTAS.forEach(r => {
      const a = proj(r.a.x, 0, r.a.z), b = proj(r.b.x, 0, r.b.z);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.strokeStyle = `rgba(${LARANJA},.42)`; ctx.lineWidth = 1.3;
      ctx.setLineDash([5, 6]); ctx.lineDashOffset = -quadro * 0.4; ctx.stroke(); ctx.setLineDash([]);
    });

    // pontos de luz andando pelas rotas
    LUZES.forEach(l => {
      if (dt) l.t = (l.t + l.v * dt) % 1;
      const t = l.t, p = proj(l.r.a.x + (l.r.b.x - l.r.a.x) * t, 0, l.r.a.z + (l.r.b.z - l.r.a.z) * t);
      const alfa = Math.min(1, t / 0.12, (1 - t) / 0.12);
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 9);
      g.addColorStop(0, `rgba(${LARANJA},${(0.9 * alfa).toFixed(3)})`);
      g.addColorStop(1, `rgba(${LARANJA},0)`);
      ctx.fillStyle = g; ctx.fillRect(p[0] - 9, p[1] - 9, 18, 18);
      ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,235,210,${alfa.toFixed(3)})`; ctx.fill();
    });

    // ondas do clique
    for (let i = ONDAS.length - 1; i >= 0; i--) {
      const o = ONDAS[i];
      if (dt) o.t += dt / 0.9;
      if (o.t >= 1) { ONDAS.splice(i, 1); continue; }
      for (let k = 0; k < 3; k++) {
        const t = o.t - k * 0.18;
        if (t <= 0) continue;
        anelChao(o.n.x, o.n.z, 0.08 + t * 0.55, 40);
        ctx.strokeStyle = `rgba(${LARANJA},${(0.7 * (1 - t)).toFixed(3)})`; ctx.lineWidth = 1.6; ctx.stroke();
      }
    }

    // marcos, do mais distante ao mais próximo
    NOS.map(n => ({ n, z: proj(n.x, 0, n.z)[2] }))
      .sort((a, b) => b.z - a.z)
      .forEach(it => marco(it.n));
  };

  // ---------- laço: só roda com o topo na tela, a aba aberta e sem pedido de menos movimento
  const laco = agora => {
    if (!rodando) return;
    const dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 0;
    ultimo = agora; quadro++;
    giro += dt * 0.07 * (sobre ? 0.2 : 1); // quase para com o mouse num ícone, para facilitar o clique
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
  foto.addEventListener('animationend', remedir, { once: true });
  // a fonte do site pode chegar depois do primeiro quadro
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => desenhar(0));

  // ---------- ícones como atalhos
  const achar = e => {
    // ignora o que está em cima do mapa: textos, botões, links e a foto
    if (e.target.closest('a, button, .hero-photo, h1, p, .status')) return null;
    const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let melhor = null, dist = Infinity;
    NOS.forEach(n => {
      const t = n.tela;
      if (!t) return;
      const d = Math.hypot(x - t.x, y - t.y);
      if (d <= t.r && d < dist) { dist = d; melhor = n; }
    });
    return melhor;
  };
  const marcar = n => {
    if (n === sobre) return;
    sobre = n;
    hero.style.cursor = n ? 'pointer' : '';
    if (!rodando) desenhar(0);
  };
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    alvoX = (e.clientX - r.left) / r.width * 2 - 1;
    alvoY = (e.clientY - r.top) / r.height * 2 - 1;
    marcar(achar(e));
  });
  hero.addEventListener('pointerleave', () => { alvoX = 0; alvoY = 0; marcar(null); });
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

// Contém trechos modificados do Archify (archify/modules/code-analysis/overlay/client/atlas.js, commit bca5338), Copyright (c) 2026 tt-a1i,
// sob a Apache License 2.0: assets/js/vendor/licencas/archify-Apache-2.0.txt e archify-NOTICE.txt.
// Mudanças: dados de BI no lugar de código, textos em português e inglês, cores, painéis e interação.
// Atlas de BI, vista 01 Atlas 2D. Adaptado do Atlas do Archify (archify/modules/code-analysis/overlay/client/atlas.js,
// Apache-2.0): setores em anel, ticks por item, barras radiais, curvas agrupadas pelo centro,
// setor que abre ao clicar e a imagem que nasce do centro. Aqui: área = setor, item = tick,
// barra = volume de dados do item, curva = ligação.
(function () {
  const A = window.APP; if (!A) return;
  const N = A.N, L = A.L, P = A.P;
  const root = document.getElementById('ab-v-atlas');
  const base = document.createElement('canvas'), over = document.createElement('canvas');
  over.className = 'ab-over'; root.append(base, over);
  const callout = document.createElement('div'); callout.className = 'ab-callout'; callout.hidden = true; root.append(callout);
  const maxPal = Math.max(...N.map((n) => n[A.PAL]));
  const barT = N.map((n) => Math.log(1 + n[A.PAL]) / Math.log(1 + maxPal));
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONTE = '600 11px ui-monospace, "Cascadia Code", Consolas, monospace';
  let W = 1, H = 1, dpr = 1, geo = null, alvo = null, de = null, tAnim = 0, tRevela = 0, chave = '', visto = false, raf = 0, hover = -1, hoverPasta = -1, ligado = false;

  // ---------------------------------------------------------------- geometria
  function calcular() {
    const vis = P.map((_, p) => !A.state.ocultas.has(p) && A.porPasta[p].length > 0);
    const aberta = A.state.pasta !== -1 && vis[A.state.pasta] ? A.state.pasta : -1;
    const peso = P.map((_, p) => (vis[p] ? Math.pow(A.porPasta[p].length, 0.62) : 0));
    const outros = peso.reduce((s, v, p) => s + (p === aberta ? 0 : v), 0);
    if (aberta !== -1) peso[aberta] = Math.max(peso[aberta] * 2.4, outros * 0.66);
    const nvis = vis.filter(Boolean).length, gap = nvis > 1 ? 0.03 : 0;
    const total = peso.reduce((s, v) => s + v, 0) || 1, livre = 2 * Math.PI - gap * nvis;
    const ang = new Float64Array(N.length).fill(NaN), fspan = new Float64Array(N.length), span = P.map(() => null);
    let a = -Math.PI / 2 + gap / 2;
    P.forEach((_, p) => {
      if (!vis[p]) return;
      const s = livre * peso[p] / total, lista = A.porPasta[p], passo = s / lista.length;
      lista.forEach((i, k) => { ang[i] = a + passo * (k + 0.5); fspan[i] = passo; });
      span[p] = [a, a + s]; a += s + gap;
    });
    const { esq, dir } = A.margens(W);
    const larg = Math.max(260, W - esq - dir), cx = W - esq - dir > 260 ? esq + larg / 2 : W / 2, cy = H / 2 + 4;
    const R = Math.max(60, Math.min(larg * (W < 760 ? 0.19 : 0.25), (H - 140) * 0.29));
    return { ang, fspan, span, cx, cy, R, aberta, ew: P.map((_, p) => (p === aberta ? 1 : 0)) };
  }
  function atualizar(forcar) {
    const novo = calcular();
    const k = A.state.ocultas.size + ':' + [...A.state.ocultas].join(',') + ':' + W + ':' + H;
    if (geo && k === chave && !reduz && !forcar) { de = geo; alvo = novo; tAnim = performance.now(); }
    else { geo = alvo = novo; de = null; tAnim = 0; }
    chave = k; pedir();
  }
  function interpolar(now) {
    if (!tAnim || !de) { geo = alvo; return false; }
    const p = Math.min(1, (now - tAnim) / 650), e = p * p * (3 - 2 * p), m = (x, y) => x + (y - x) * e;
    geo = Object.assign({}, alvo, {
      ang: Float64Array.from(alvo.ang, (v, i) => m(de.ang[i], v)),
      fspan: Float64Array.from(alvo.fspan, (v, i) => m(de.fspan[i], v)),
      span: alvo.span.map((s, p) => (s && de.span[p] ? [m(de.span[p][0], s[0]), m(de.span[p][1], s[1])] : s)),
      ew: alvo.ew.map((v, p) => m(de.ew[p], v)),
      cx: m(de.cx, alvo.cx), cy: m(de.cy, alvo.cy), R: m(de.R, alvo.R),
    });
    if (p >= 1) { geo = alvo; tAnim = 0; return false; }
    return true;
  }
  const pt = (a, r) => [geo.cx + r * Math.cos(a), geo.cy + r * Math.sin(a)];
  const meio = (p) => (geo.span[p][0] + geo.span[p][1]) / 2;
  const arcoR = (p) => geo.R * 1.47 + geo.R * 0.1 * geo.ew[p];
  const escalaBarra = (p) => 1 + 0.5 * geo.ew[p];
  const barra = (i) => geo.R * 0.34 * (0.07 + 0.93 * barT[i]) * escalaBarra(N[i][A.PASTA]);
  // Um link é uma cúbica agrupada pelo ângulo do meio das duas pastas perto do centro;
  // dentro da mesma pasta, fica perto da borda (como no Archify).
  function pontos(a, b) {
    const ma = N[a][A.PASTA], mb = N[b][A.PASTA], r = geo.R * 0.985;
    const p0 = pt(geo.ang[a], r), p3 = pt(geo.ang[b], r);
    if (ma === mb) return [p0, pt(geo.ang[a], geo.R * 0.78), pt(geo.ang[b], geo.R * 0.78), p3];
    return [p0, pt(meio(ma), geo.R * 0.4), pt(meio(mb), geo.R * 0.4), p3];
  }
  function curva(ctx, a, b) { const c = pontos(a, b); ctx.moveTo(c[0][0], c[0][1]); ctx.bezierCurveTo(c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]); }
  function ao(c, u) { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u; return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]]; }

  // ------------------------------------------------------------------ desenho
  function pintar(now) {
    const ctx = base.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const rev = tRevela ? Math.min(1, (now - tRevela) / 1300) : 1, er = 1 - Math.pow(1 - rev, 3);
    if (rev < 1) { ctx.save(); ctx.beginPath(); ctx.arc(geo.cx, geo.cy, Math.max(1, er * Math.hypot(W, H) / 2), 0, 2 * Math.PI); ctx.clip(); ctx.globalAlpha = 0.25 + 0.75 * er; }
    const acesas = A.acesas(), aberta = geo.aberta, sel = A.state.sel;
    const apagar = !!acesas || aberta !== -1;
    const vis = (i) => !Number.isNaN(geo.ang[i]);
    // anéis guia
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(148,163,184,0.075)';
    [0.4, 0.78, 1.0, 1.42].forEach((f) => { ctx.beginPath(); ctx.arc(geo.cx, geo.cy, geo.R * f, 0, 2 * Math.PI); ctx.stroke(); });
    ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.arc(geo.cx, geo.cy, geo.R * 1.72, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    // links, um caminho por pasta de origem
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const porOrigem = P.map(() => ({ fraco: [], dentro: [], aceso: [], entra: [] }));
    L.forEach(([a, b]) => {
      if (!vis(a) || !vis(b)) return;
      const g = porOrigem[N[a][A.PASTA]];
      if (!apagar) return (N[a][A.PASTA] === N[b][A.PASTA] ? g.dentro : g.fraco).push([a, b]);
      if (sel !== -1) return (a === sel || b === sel ? g.aceso : g.fraco).push([a, b]);
      if (acesas) return (acesas.has(a) && acesas.has(b) ? g.aceso : g.fraco).push([a, b]);
      if (N[a][A.PASTA] === aberta) return g.aceso.push([a, b]);
      if (N[b][A.PASTA] === aberta) return g.entra.push([a, b]);
      g.fraco.push([a, b]);
    });
    const alfaBase = Math.min(0.3, 9 / Math.sqrt(L.length + 1) * 0.6);
    porOrigem.forEach((g, p) => {
      if (g.fraco.length) { ctx.beginPath(); g.fraco.forEach(([a, b]) => curva(ctx, a, b)); ctx.strokeStyle = A.rgba(A.cor(p), apagar ? 0.025 : alfaBase); ctx.lineWidth = 0.7; ctx.stroke(); }
      if (g.dentro.length) { ctx.beginPath(); g.dentro.forEach(([a, b]) => curva(ctx, a, b)); ctx.strokeStyle = A.rgba(A.cor(p), alfaBase * 0.35); ctx.lineWidth = 0.6; ctx.stroke(); }
      if (g.aceso.length) { ctx.beginPath(); g.aceso.forEach(([a, b]) => curva(ctx, a, b)); ctx.strokeStyle = A.rgba(A.cor(p), Math.min(0.8, 0.12 + 6 / Math.sqrt(g.aceso.length + 4))); ctx.lineWidth = 1.1; ctx.stroke(); }
      if (g.entra.length) { ctx.beginPath(); g.entra.forEach(([a, b]) => curva(ctx, a, b)); ctx.strokeStyle = `rgba(226,232,240,${Math.min(0.3, 2.2 / Math.sqrt(g.entra.length + 4))})`; ctx.lineWidth = 0.8; ctx.stroke(); }
    });
    ctx.globalCompositeOperation = 'source-over';
    // ticks: uma nota cada
    const acende = (i) => !apagar || (acesas ? acesas.has(i) : N[i][A.PASTA] === aberta);
    N.forEach((n, i) => {
      if (!vis(i)) return;
      const a = geo.ang[i], p0 = pt(a, geo.R), p1 = pt(a, geo.R * 1.035);
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
      ctx.strokeStyle = i === sel ? '#ffffff' : A.rgba(A.cor(n[A.PASTA]), acende(i) ? 0.95 : 0.18); ctx.lineWidth = i === sel ? 2.6 : 1.2; ctx.stroke();
    });
    // barras radiais: comprimento = palavras (escala log); âmbar = recente; cor cheia = muito citada
    const pontosHub = [];
    N.forEach((n, i) => {
      if (!vis(i)) return;
      const p = n[A.PASTA], a = geo.ang[i], r0 = geo.R * 1.06, len = barra(i) * er;
      const p0 = pt(a, r0), p1 = pt(a, r0 + len);
      const recente = A.dias[i] === 0, hub = n[A.ENT] >= 5;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
      const on = acende(i) || i === sel;
      ctx.strokeStyle = recente ? '#fbbf24' : hub ? A.cor(p) : A.rgba(A.cor(p), 0.42);
      ctx.globalAlpha = on ? (recente || hub ? 1 : 0.85) : 0.13;
      ctx.lineWidth = Math.max(0.8, Math.min(3.2 + 2 * geo.ew[p], geo.fspan[i] * r0 * 0.55));
      ctx.stroke(); ctx.globalAlpha = 1;
      if (n[A.ENT] >= 8) pontosHub.push([p1, A.cor(p), on, n[A.ENT]]);
    });
    pontosHub.forEach(([q, c, on, k]) => { ctx.globalAlpha = on ? 1 : 0.2; ctx.beginPath(); ctx.arc(q[0], q[1], 2 + Math.min(3, k / 6), 0, 2 * Math.PI); ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 8; ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1; });
    // arcos das pastas e rótulos
    ctx.font = FONTE; ctx.textBaseline = 'middle';
    const rotulos = [];
    P.forEach((nome, p) => {
      if (!geo.span[p]) return;
      const on = !apagar || p === aberta || (acesas && A.porPasta[p].some((i) => acesas.has(i)));
      const r = arcoR(p), w = geo.ew[p];
      ctx.save();
      if (w > 0.01) { ctx.shadowColor = A.cor(p); ctx.shadowBlur = 22 * w; }
      ctx.beginPath(); ctx.arc(geo.cx, geo.cy, r, geo.span[p][0], Math.max(geo.span[p][1], geo.span[p][0] + 0.004));
      ctx.strokeStyle = A.rgba(A.cor(p), on ? 1 : 0.28); ctx.lineWidth = 2 + 4 * w + (p === hoverPasta ? 2 : 0); ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
      // subpastas da pasta aberta: arcos finos alternados logo dentro do arco
      if (w > 0.5) {
        let ini = 0; const lista = A.porPasta[p];
        for (let k = 1; k <= lista.length; k += 1) {
          if (k === lista.length || N[lista[k]][A.SUB] !== N[lista[ini]][A.SUB]) {
            const a0 = geo.ang[lista[ini]] - geo.fspan[lista[ini]] / 2, a1 = geo.ang[lista[k - 1]] + geo.fspan[lista[k - 1]] / 2;
            ctx.beginPath(); ctx.arc(geo.cx, geo.cy, r - 9, a0 + 0.003, a1 - 0.003); ctx.strokeStyle = A.rgba(A.cor(p), 0.35 + 0.3 * ((ini / 1) % 2)); ctx.lineWidth = 2; ctx.stroke();
            ini = k;
          }
        }
      }
      const largura = (geo.span[p][1] - geo.span[p][0]) * r;
      if (largura < 16 && p !== aberta && p !== hoverPasta) return;
      if (p === aberta && geo.ew[p] >= 0.98 && A.state.sel === -1) return; // a chamada já mostra o nome
      const a = meio(p), c = Math.cos(a), s = Math.sin(a), q = pt(a, r + 16 + 4 * w);
      const tw = ctx.measureText(nome.toLowerCase()).width, al = c > 0.2 ? 'left' : c < -0.2 ? 'right' : 'center';
      const ty = q[1] + (Math.abs(c) <= 0.2 ? (s > 0 ? 6 : -6) : 0), tx = al === 'left' ? q[0] : al === 'right' ? q[0] - tw : q[0] - tw / 2;
      rotulos.push({ p, nome: nome.toLowerCase(), al, x: q[0], y: ty, box: [tx - 3, ty - 8, tx + tw + 3, ty + 8], on, prio: p === aberta || p === hoverPasta ? 1e9 : A.porPasta[p].length });
    });
    const ocupados = [];
    rotulos.sort((a, b) => b.prio - a.prio).forEach((t) => {
      if (ocupados.some((b) => !(t.box[2] < b[0] || t.box[0] > b[2] || t.box[3] < b[1] || t.box[1] > b[3]))) return;
      ocupados.push(t.box); ctx.textAlign = t.al; ctx.fillStyle = t.on ? '#cbd5e1' : 'rgba(148,163,184,0.35)'; ctx.fillText(t.nome, t.x, t.y);
    });
    if (rev < 1) ctx.restore();
    desenharChamada();
    return rev < 1;
  }
  // A chamada do setor aberto, como o "SECTOR EXPANDED" do Archify.
  function desenharChamada() {
    const p = geo.aberta;
    if (p === -1 || geo.ew[p] < 0.98 || A.state.sel !== -1) { callout.hidden = true; return; }
    const lista = A.porPasta[p], maxLinks = Math.max(...lista.map((i) => A.grau[i]));
    const subs = new Set(lista.map((i) => N[i][A.SUB]).filter(Boolean)).size;
    callout.innerHTML = A.tr(`<b style="color:${A.cor(p)}">ÁREA EXPANDIDA · ${lista.length} ITENS · MAX ${maxLinks} LIGAÇÕES</b><span>Abre o setor sem apertar as outras áreas${subs ? ` · ${subs} subáreas` : ''}</span><strong>${A.esc(P[p].toLowerCase())}</strong>`, `<b style="color:${A.cor(p)}">SECTOR EXPANDED · ${lista.length} ITEMS · MAX ${maxLinks} LINKS</b><span>Opens the sector without squeezing the other areas${subs ? ` · ${subs} sub-areas` : ''}</span><strong>${A.esc(P[p].toLowerCase())}</strong>`);
    callout.hidden = false;
    const w = callout.offsetWidth, h = callout.offsetHeight, mg = A.margens(W);
    const a = meio(p), c = Math.cos(a) >= 0 ? 1 : -1, r = arcoR(p), fora = geo.R * 1.86;
    const p0 = pt(a, r + 4);
    // Tenta ao lado do arco; se não couber, vai para fora do anel, em cima ou embaixo.
    let x = c > 0 ? geo.cx + fora * Math.cos(a) + 10 : geo.cx + fora * Math.cos(a) - 10 - w, y = geo.cy + fora * Math.sin(a) - h / 2;
    const cabe = x >= mg.esq && x + w <= W - mg.dir;
    if (!cabe) {
      x = Math.max(mg.esq + 8, Math.min(W - mg.dir - w - 8, geo.cx + (c > 0 ? 20 : -20 - w)));
      const baixo = geo.cy + fora - 6, cima = geo.cy - fora - h + 6;
      y = Math.sin(a) >= 0 ? baixo : cima;
      // Se o lado escolhido não cabe na tela, usa o outro (fora do anel) antes de encostar no arco.
      if (y + h > H - 70 && cima >= 54) y = cima; else if (y < 54 && baixo + h <= H - 70) y = baixo;
    }
    y = Math.max(54, Math.min(H - h - 70, y));
    callout.style.left = x + 'px'; callout.style.top = y + 'px';
    const alvoX = x + w / 2 < p0[0] ? x + w + 6 : x - 6, alvoY = cabe ? y + 10 : (y + h / 2 < geo.cy ? y + h + 4 : y - 4);
    const ctx = base.getContext('2d'), joelho = cabe ? [alvoX - c * 18, alvoY] : [p0[0], alvoY];
    ctx.strokeStyle = A.cor(p); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(joelho[0], joelho[1]); ctx.lineTo(cabe ? alvoX : (x + w / 2 < p0[0] ? x + w : x), alvoY); ctx.stroke();
    ctx.fillStyle = A.cor(p); ctx.beginPath(); ctx.arc(p0[0], p0[1], 3, 0, 2 * Math.PI); ctx.fill();
  }
  // Camada de cima: nota sob o mouse e luzes correndo pelos links da nota escolhida.
  function pintarCima(now) {
    const ctx = over.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    let ocupado = false;
    const sel = A.state.sel;
    if (hover !== -1 && !Number.isNaN(geo.ang[hover])) {
      const i = hover, a = geo.ang[i], c = A.cor(N[i][A.PASTA]);
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath(); L.forEach(([x, y]) => { if ((x === i || y === i) && !Number.isNaN(geo.ang[x]) && !Number.isNaN(geo.ang[y])) curva(ctx, x, y); });
      ctx.strokeStyle = A.rgba(c, 0.55); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      const p0 = pt(a, geo.R), p1 = pt(a, geo.R * 1.06 + barra(i));
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    if (sel !== -1 && !Number.isNaN(geo.ang[sel])) {
      const ligs = L.filter(([x, y]) => (x === sel || y === sel) && !Number.isNaN(geo.ang[x]) && !Number.isNaN(geo.ang[y])).slice(0, 60);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ligs.forEach(([x, y], k) => {
        const c = pontos(x, y), cor = A.cor(N[x][A.PASTA]);
        ctx.beginPath(); ctx.moveTo(c[0][0], c[0][1]); ctx.bezierCurveTo(c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]);
        ctx.shadowColor = cor; ctx.shadowBlur = 6; ctx.strokeStyle = A.rgba(cor, 0.7); ctx.lineWidth = 1.6; ctx.stroke();
        if (reduz) return;
        const u0 = ((now / 1600) + k * 0.137) % 1;
        for (let j = 5; j >= 0; j -= 1) {
          const u = u0 - j * 0.03; if (u < 0) continue;
          const q = ao(c, u); ctx.globalAlpha = 1 - j * 0.16; ctx.fillStyle = cor; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(q[0], q[1], 3.2 - j * 0.45, 0, 2 * Math.PI); ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
      ctx.restore();
      ocupado = !reduz;
    }
    return ocupado;
  }
  function quadro(now) {
    raf = 0;
    if (!ligado) return;
    const anim = interpolar(now);
    const rev = pintar(now);
    const cima = pintarCima(now);
    if (anim || rev || cima) pedir();
  }
  function pedir() { if (!raf && ligado) raf = requestAnimationFrame(quadro); }

  // ------------------------------------------------------------------ mouse
  function acertar(x, y) {
    if (!geo) return null;
    const dx = x - geo.cx, dy = y - geo.cy, r = Math.hypot(dx, dy);
    let a = Math.atan2(dy, dx); if (a < -Math.PI / 2) a += 2 * Math.PI;
    if (r > geo.R * 0.9 && r < geo.R * 1.44 + geo.R * 0.2) {
      let melhor = -1, d = Infinity;
      N.forEach((_, i) => { const g = geo.ang[i]; if (Number.isNaN(g)) return; const k = Math.abs(g - a); if (k < d) { d = k; melhor = i; } });
      if (melhor !== -1 && d < Math.max(geo.fspan[melhor] * 0.8, 0.012)) {
        const fim = geo.R * 1.06 + barra(melhor) + 10;
        if (r < fim) return { nota: melhor };
      }
    }
    if (r > geo.R * 1.38 && r < geo.R * 1.85) {
      const p = P.findIndex((_, k) => geo.span[k] && a >= geo.span[k][0] - 0.01 && a <= geo.span[k][1] + 0.01);
      if (p !== -1) return { pasta: p };
    }
    return null;
  }
  root.addEventListener('mousemove', (e) => {
    const b = root.getBoundingClientRect(), h = acertar(e.clientX - b.left, e.clientY - b.top);
    const nh = h && h.nota != null ? h.nota : -1, np = h && h.pasta != null ? h.pasta : -1;
    root.style.cursor = h ? 'pointer' : 'default';
    if (nh !== hover || np !== hoverPasta) { hover = nh; hoverPasta = np; pedir(); }
    if (nh !== -1) A.tip(e.clientX, e.clientY, A.tipNota(nh));
    else if (np !== -1) A.tip(e.clientX, e.clientY, `<b style="color:${A.cor(np)}">${A.esc(P[np])}</b><span>${A.porPasta[np].length} ${A.tr('itens', 'items')} · ${A.state.pasta === np ? A.tr('clique para recolher', 'click to collapse') : A.tr('clique para abrir o setor', 'click to open the sector')}</span>`);
    else A.tip(0, 0, '');
  });
  root.addEventListener('mouseleave', () => { hover = -1; hoverPasta = -1; A.tip(0, 0, ''); pedir(); });
  root.addEventListener('click', (e) => {
    const b = root.getBoundingClientRect(), h = acertar(e.clientX - b.left, e.clientY - b.top);
    if (!h) { if (A.state.sel !== -1 || A.state.achado) { A.state.achado = null; A.select(-1); } return; }
    if (h.nota != null) A.select(A.state.sel === h.nota ? -1 : h.nota);
    else { A.state.sel = -1; A.focarPasta(h.pasta); }
  });
  root.addEventListener('dblclick', (e) => {
    const b = root.getBoundingClientRect(), h = acertar(e.clientX - b.left, e.clientY - b.top);
    if (h && h.nota != null) A.abrir(h.nota);
  });

  function medir() {
    const r = root.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(window.devicePixelRatio || 1, 2);
    [base, over].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
  }
  A.on(() => { if (ligado) atualizar(); });
  A.view('atlas', {
    show() {
      ligado = true; medir();
      if (!visto && !reduz) tRevela = performance.now();
      visto = true; atualizar(true);
      A.caption(A.tr('O BI de uma farmacêutica como um atlas de ligações', 'A pharma company\'s BI as a link atlas'));
      A.legend(A.tr('<span><i style="background:#94a3b8"></i>arco: área · clique abre o setor</span><span><i style="background:#64748b;width:3px;height:10px"></i>barra: item, altura = linhas por mês</span><span><i style="background:#fbbf24"></i>âmbar: atualizado hoje</span><span><i style="background:#34d399"></i>cor cheia: usado por 5 itens ou mais</span><span><i style="background:linear-gradient(90deg,#a78bfa,#22d3ee)"></i>curva: quem usa o quê</span>', '<span><i style="background:#94a3b8"></i>arc: area · click opens the sector</span><span><i style="background:#64748b;width:3px;height:10px"></i>bar: item, height = rows a month</span><span><i style="background:#fbbf24"></i>amber: updated today</span><span><i style="background:#34d399"></i>full colour: used by 5 items or more</span><span><i style="background:linear-gradient(90deg,#a78bfa,#22d3ee)"></i>curve: who uses what</span>'));
    },
    hide() { ligado = false; callout.hidden = true; if (raf) cancelAnimationFrame(raf); raf = 0; },
    resize() { medir(); atualizar(true); },
    focar(i) { if (A.state.pasta !== N[i][A.PASTA]) { A.state.pasta = N[i][A.PASTA]; A.emit({}); } },
  });
})();

// Atlas de BI, vista 03 Clássico. A vista "Classic Overlay" do Archify lê o resultado sobre o diagrama de caixas;
// aqui cada área é uma caixa, os itens são pontos dentro dela (os mais usados no meio),
// as ligações entre áreas são faixas e os destaques ficam por cima.
(function () {
  const A = window.APP; if (!A) return;
  const N = A.N, L = A.L, P = A.P;
  const root = document.getElementById('ab-v-classico');
  const cv = document.createElement('canvas'); root.append(cv);
  let W = 1, H = 1, dpr = 1, ligado = false, raf = 0, hover = -1, hoverCaixa = -1, montado = false;
  const view = { x: 0, y: 0, k: 1 };
  const pos = N.map(() => [0, 0]), raio = N.map((_, i) => 4 + Math.min(Math.sqrt(A.grau[i]), 6) * 1.6);
  const caixas = [];
  const pares = new Map();
  L.forEach(([a, b]) => { const x = N[a][A.PASTA], y = N[b][A.PASTA]; if (x !== y) { const k = x < y ? `${x}-${y}` : `${y}-${x}`; pares.set(k, (pares.get(k) || 0) + 1); } });

  function montar() {
    montado = true;
    const S = 34, PAD = 30, HEAD = 34;
    const tam = P.map((_, p) => { const r = Math.sqrt(A.porPasta[p].length) * S * 0.62 + 14; return { r, w: Math.max(250, 2 * r + PAD * 2), h: 2 * r + PAD * 2 + HEAD }; });
    const area = tam.reduce((s, t) => s + t.w * t.h, 0), largMax = Math.sqrt(area) * 1.7;
    let x = 0, y = 0, linha = [], alturaLinha = 0; const linhas = [];
    P.forEach((_, p) => {
      if (x > 0 && x + tam[p].w > largMax) { linhas.push({ itens: linha, w: x - 40, h: alturaLinha }); linha = []; x = 0; y += alturaLinha + 46; alturaLinha = 0; }
      linha.push({ p, x, y }); x += tam[p].w + 40; alturaLinha = Math.max(alturaLinha, tam[p].h);
    });
    linhas.push({ itens: linha, w: x - 40, h: alturaLinha });
    const larguraTotal = Math.max(...linhas.map((l) => l.w));
    linhas.forEach((l) => l.itens.forEach(({ p, x: bx, y: by }) => {
      const t = tam[p], off = (larguraTotal - l.w) / 2, x0 = bx + off, y0 = by + (l.h - t.h) / 2;
      const cx = x0 + t.w / 2, cy = y0 + HEAD + (t.h - HEAD) / 2;
      caixas[p] = { x: x0, y: y0, w: t.w, h: t.h, cx, cy };
      const notas = A.porPasta[p].slice().sort((a, b) => A.grau[b] - A.grau[a]);
      notas.forEach((i, k) => { const r = S * 0.62 * Math.sqrt(k + 0.5), a = k * 2.39996; pos[i] = [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    }));
    enquadrar();
  }
  function areaUtil() { const { esq, dir } = A.margens(W); return { x0: esq, x1: W - dir, y0: 60, y1: H - 70 }; }
  function enquadrar(lista) {
    const cs = (lista || P.map((_, p) => p)).map((p) => caixas[p]);
    const minX = Math.min(...cs.map((c) => c.x)), maxX = Math.max(...cs.map((c) => c.x + c.w)), minY = Math.min(...cs.map((c) => c.y)), maxY = Math.max(...cs.map((c) => c.y + c.h));
    const u = areaUtil();
    view.k = Math.min((u.x1 - u.x0) / (maxX - minX), (u.y1 - u.y0) / (maxY - minY)) * 0.96;
    view.x = (u.x0 + u.x1) / 2 - view.k * (minX + maxX) / 2; view.y = (u.y0 + u.y1) / 2 - view.k * (minY + maxY) / 2;
  }
  const sx = (x) => view.x + x * view.k, sy = (y) => view.y + y * view.k;

  function pintar() {
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const k = view.k, oc = A.state.ocultas, acesas = A.acesas(), sel = A.state.sel, pasta = A.state.pasta;
    const apagar = !!acesas || pasta !== -1;
    // grade de pontos, como a tela de um diagrama
    const passo = 28 * k; if (passo > 9) { ctx.fillStyle = 'rgba(148,163,184,0.09)'; for (let x = ((view.x % passo) + passo) % passo; x < W; x += passo) for (let y = ((view.y % passo) + passo) % passo; y < H; y += passo) ctx.fillRect(x, y, 1, 1); }
    // faixas entre pastas
    ctx.globalCompositeOperation = 'lighter';
    for (const [chave, w] of pares) {
      const [a, b] = chave.split('-').map(Number); if (oc.has(a) || oc.has(b)) continue;
      const ca = caixas[a], cb = caixas[b], on = !apagar || (pasta !== -1 && (a === pasta || b === pasta));
      const mx = (ca.cx + cb.cx) / 2, my = (ca.cy + cb.cy) / 2 - Math.hypot(cb.cx - ca.cx, cb.cy - ca.cy) * 0.12;
      const g = ctx.createLinearGradient(sx(ca.cx), sy(ca.cy), sx(cb.cx), sy(cb.cy));
      g.addColorStop(0, A.rgba(A.cor(a), on ? 0.42 : 0.05)); g.addColorStop(1, A.rgba(A.cor(b), on ? 0.42 : 0.05));
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.6, (0.6 + Math.log2(1 + w) * 0.9) * Math.min(1.6, k * 1.4));
      ctx.beginPath(); ctx.moveTo(sx(ca.cx), sy(ca.cy)); ctx.quadraticCurveTo(sx(mx), sy(my), sx(cb.cx), sy(cb.cy)); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    // caixas
    P.forEach((nome, p) => {
      if (oc.has(p)) return;
      const c = caixas[p], on = !apagar || p === pasta || (acesas && A.porPasta[p].some((i) => acesas.has(i)));
      const x = sx(c.x), y = sy(c.y), w = c.w * k, h = c.h * k;
      ctx.fillStyle = 'rgba(8,13,24,0.86)'; ctx.strokeStyle = A.rgba(A.cor(p), on ? (p === hoverCaixa || p === pasta ? 0.95 : 0.55) : 0.15); ctx.lineWidth = p === pasta ? 2 : 1.2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 12 * Math.min(1, k * 1.5)) : ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
      if (p === pasta) { ctx.save(); ctx.shadowColor = A.cor(p); ctx.shadowBlur = 18; ctx.stroke(); ctx.restore(); }
      const fs = Math.max(8, Math.min(13, 11 * k));
      if (w > 60) {
        ctx.font = `600 ${fs}px ui-monospace, Consolas, monospace`; ctx.textBaseline = 'middle';
        ctx.fillStyle = A.rgba(A.cor(p), on ? 1 : 0.35); ctx.textAlign = 'left'; ctx.fillText(nome.toUpperCase(), x + 12 * Math.min(1, k * 1.4), y + 16 * k);
        ctx.fillStyle = on ? '#94a3b8' : 'rgba(148,163,184,0.3)'; ctx.textAlign = 'right'; ctx.fillText(String(A.porPasta[p].length), x + w - 12 * Math.min(1, k * 1.4), y + 16 * k);
        // selos de destaque, por cima, como o overlay do Archify
        const lista = A.porPasta[p], hubs = lista.filter((i) => N[i][A.ENT] >= 5).length, rec = lista.filter((i) => A.dias[i] === 0).length, orf = lista.filter((i) => A.grau[i] === 0).length;
        const selos = [[hubs, '◆', '#34d399'], [rec, '●', '#fbbf24'], [orf, '○', '#fb7185']].filter((s) => s[0]);
        ctx.font = `${Math.max(8, fs - 2)}px ui-monospace, Consolas, monospace`; ctx.textAlign = 'left';
        let bx = x + 12 * Math.min(1, k * 1.4);
        selos.forEach(([n, s, cor]) => { const t = `${s} ${n}`; ctx.fillStyle = A.rgba(cor, on ? 0.95 : 0.3); ctx.fillText(t, bx, y + h - 12 * k); bx += ctx.measureText(t).width + 10; });
      }
    });
    // links entre notas: só os acesos, ou todos bem fracos quando aproxima
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1;
    if (sel !== -1 || k > 1.4) {
      L.forEach(([a, b]) => {
        if (oc.has(N[a][A.PASTA]) || oc.has(N[b][A.PASTA])) return;
        const aceso = sel !== -1 && (a === sel || b === sel);
        if (!aceso && (sel !== -1 || k <= 1.4)) return;
        const [x1, y1] = pos[a], [x2, y2] = pos[b];
        ctx.strokeStyle = A.rgba(A.cor(N[a][A.PASTA]), aceso ? 0.75 : 0.06);
        ctx.beginPath(); ctx.moveTo(sx(x1), sy(y1)); ctx.quadraticCurveTo(sx((x1 + x2) / 2 + (y2 - y1) * 0.15), sy((y1 + y2) / 2 - (x2 - x1) * 0.15), sx(x2), sy(y2)); ctx.stroke();
      });
    }
    ctx.globalCompositeOperation = 'source-over';
    // notas
    const comNome = [];
    N.forEach((n, i) => {
      const p = n[A.PASTA]; if (oc.has(p)) return;
      const x = sx(pos[i][0]), y = sy(pos[i][1]); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
      const on = !apagar || (acesas ? acesas.has(i) : p === pasta), r = Math.max(1.2, raio[i] * k);
      ctx.globalAlpha = on ? 1 : 0.14;
      if (A.grau[i] >= 10 && on) { ctx.save(); ctx.shadowColor = A.cor(p); ctx.shadowBlur = 12; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
      if (A.grau[i] === 0) { ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 1; ctx.stroke(); } else { ctx.fillStyle = A.cor(p); ctx.fill(); }
      if (A.grau[i] >= 10 && on) ctx.restore();
      if (A.dias[i] === 0) { ctx.beginPath(); ctx.arc(x, y, r + 2.5, 0, 2 * Math.PI); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.2; ctx.stroke(); }
      if (i === sel || i === hover) { ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 2 * Math.PI); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (on && (r >= 7 || i === sel || (acesas && acesas.has(i) && k > 0.8))) comNome.push([x, y, r, i]);
    });
    ctx.font = '11.5px system-ui, "Segoe UI", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const ocup = [];
    comNome.sort((a, b) => (b[3] === sel) - (a[3] === sel) || b[2] - a[2]).forEach(([x, y, r, i]) => {
      let t = N[i][A.NOME]; if (t.length > 30) t = t.slice(0, 29) + '…';
      const w = ctx.measureText(t).width, bx = [x + r + 4, y - 7, x + r + 8 + w, y + 7];
      if (i !== sel && ocup.some((b) => !(bx[2] < b[0] || bx[0] > b[2] || bx[3] < b[1] || bx[1] > b[3]))) return;
      ocup.push(bx);
      ctx.fillStyle = 'rgba(6,10,19,0.7)'; ctx.fillRect(bx[0] - 2, bx[1], w + 6, 14);
      ctx.fillStyle = i === sel ? '#fff' : '#cbd5e1'; ctx.fillText(t, x + r + 5, y);
    });
  }
  function pedir() { if (!raf && ligado) raf = requestAnimationFrame(() => { raf = 0; if (ligado) pintar(); }); }

  function notaEm(x, y) {
    let melhor = -1, d = 144;
    N.forEach((n, i) => { if (A.state.ocultas.has(n[A.PASTA])) return; const dx = sx(pos[i][0]) - x, dy = sy(pos[i][1]) - y, r = Math.max(6, raio[i] * view.k + 3); const q = dx * dx + dy * dy; if (q < r * r && q < d) { d = q; melhor = i; } });
    return melhor;
  }
  function caixaEm(x, y) { return P.findIndex((_, p) => { if (A.state.ocultas.has(p)) return false; const c = caixas[p]; return x >= sx(c.x) && x <= sx(c.x + c.w) && y >= sy(c.y) && y <= sy(c.y) + 30 * view.k; }); }
  let arr = null;
  cv.addEventListener('pointerdown', (e) => { arr = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, mov: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (arr) { arr.mov = Math.abs(e.clientX - arr.x) + Math.abs(e.clientY - arr.y); view.x = arr.vx + e.clientX - arr.x; view.y = arr.vy + e.clientY - arr.y; A.tip(0, 0, ''); pedir(); return; }
    const i = notaEm(x, y), c = i === -1 ? caixaEm(x, y) : -1;
    if (i !== hover || c !== hoverCaixa) { hover = i; hoverCaixa = c; pedir(); }
    cv.style.cursor = i !== -1 || c !== -1 ? 'pointer' : 'grab';
    if (i !== -1) A.tip(e.clientX, e.clientY, A.tipNota(i));
    else if (c !== -1) A.tip(e.clientX, e.clientY, `<b style="color:${A.cor(c)}">${A.esc(P[c])}</b><span>${A.porPasta[c].length} ${A.tr('itens · clique para focar', 'items · click to focus')}</span>`);
    else A.tip(0, 0, '');
  });
  cv.addEventListener('pointerup', (e) => {
    const a = arr; arr = null; if (!a || a.mov > 5) return;
    const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, i = notaEm(x, y);
    if (i !== -1) return A.select(A.state.sel === i ? -1 : i);
    const c = caixaEm(x, y);
    if (c !== -1) { A.state.sel = -1; const abrir = A.state.pasta !== c; A.focarPasta(c); if (abrir) enquadrar([c]); else enquadrar(); pedir(); return; }
    if (A.state.sel !== -1 || A.state.achado || A.state.pasta !== -1) { A.state.pasta = -1; A.state.achado = null; A.select(-1); }
  });
  cv.addEventListener('dblclick', (e) => { const b = root.getBoundingClientRect(), i = notaEm(e.clientX - b.left, e.clientY - b.top); if (i !== -1) A.abrir(i); else { enquadrar(); pedir(); } });
  cv.addEventListener('wheel', (e) => {
    e.preventDefault(); const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, f = Math.exp(-e.deltaY * 0.0015);
    const k = Math.min(12, Math.max(0.15, view.k * f)), r = k / view.k; view.x = x - (x - view.x) * r; view.y = y - (y - view.y) * r; view.k = k; pedir();
  }, { passive: false });
  cv.addEventListener('mouseleave', () => { hover = -1; hoverCaixa = -1; A.tip(0, 0, ''); pedir(); });

  function medir() { const r = root.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  A.on(() => pedir());
  A.view('classico', {
    show() {
      ligado = true; medir(); if (!montado) montar();
      A.caption(A.tr('Caixas por área, com os destaques por cima', 'Boxes per area, with the highlights on top'));
      A.legend(A.tr('<span><i style="background:#94a3b8"></i>caixa: área · clique foca</span><span><i style="background:#34d399"></i>◆ usados por 5 itens ou mais</span><span><i style="background:#fbbf24"></i>● anel âmbar: atualizado hoje</span><span><i style="background:#fb7185"></i>○ sem ligação: ninguém usa</span><span><i style="background:linear-gradient(90deg,#60a5fa,#f472b6)"></i>faixa: ligações entre áreas</span><span>arraste move · roda aproxima · duplo clique enquadra</span>', '<span><i style="background:#94a3b8"></i>box: area · click to focus</span><span><i style="background:#34d399"></i>◆ used by 5 items or more</span><span><i style="background:#fbbf24"></i>● amber ring: updated today</span><span><i style="background:#fb7185"></i>○ unconnected: nobody uses it</span><span><i style="background:linear-gradient(90deg,#60a5fa,#f472b6)"></i>band: links between areas</span><span>drag to move · wheel to zoom · double click fits</span>'));
      pedir();
    },
    hide() { ligado = false; },
    resize() { medir(); enquadrar(); pedir(); },
    focar(i) { const k = Math.max(view.k, 2.2); view.k = k; const u = areaUtil(); view.x = (u.x0 + u.x1) / 2 - k * pos[i][0]; view.y = (u.y0 + u.y1) / 2 - k * pos[i][1]; pedir(); },
  });
})();

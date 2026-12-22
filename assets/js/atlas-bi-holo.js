// Atlas de BI, vista 04 Holograma: o mesmo grafo como uma interface holográfica de ficção científica.
// Cada área é uma nuvem de pontos dentro de uma esfera de arame; os itens mais usados ficam no miolo.
// Por cima, um HUD em canvas 2D: régua de direção, anéis que giram, rótulos com linha de chamada,
// retículo no item escolhido e leitura dos números reais do grafo. Desenho original, feito com Three.js.
// Serve ao site (#ab-v-holo) e ao visualizador local (#v-holo): os dois expõem o mesmo window.APP.
(function () {
  const A = window.APP, THREE = window.THREE;
  const root = document.getElementById('ab-v-holo') || document.getElementById('v-holo');
  if (!A || !root) return;
  const tr = A.tr || ((pt) => pt);
  if (!THREE) { root.innerHTML = '<p class="ab-falha">' + tr('Não foi possível carregar o holograma.', 'The hologram could not load.') + '</p>'; A.view('holo', { show() {}, hide() {} }); return; }
  const N = A.N, P = A.P;
  const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CIANO = new THREE.Color('#62f0ff'), AMBAR = new THREE.Color('#ffb547'), BRANCO = new THREE.Color('#ffffff');
  const FONTE = 'ui-monospace, "Cascadia Code", Consolas, monospace';
  let renderer, scene, camera, hud, hctx, uniforms, mark, markAttr, linkMat, selGeom, selLines, pacotes, pacGeom, varredura, grupoNuvens;
  let montado = false, ligado = false, raf = 0, W = 1, H = 1, DPR = 1, t0 = 0, tBoot = 0, sujo = true;
  const notePos = [], centro = [], raioA = [], aNote = [], aArea = [];
  const cam = { theta: 0.7, phi: 1.12, dist: 14, target: null };
  let casa = null, Rg = 4;
  const holo = (p) => new THREE.Color(A.cor(p)).lerp(CIANO, 0.5);

  // Ponto i de n numa esfera de Fibonacci (direções bem espalhadas, sempre iguais).
  function fib(i, n) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963;
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  function aleatorio(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function montar() {
    montado = true;
    const areas = P.map((_, p) => p).filter((p) => A.porPasta[p].length);
    raioA.length = P.length;
    areas.forEach((p) => { raioA[p] = 0.55 + 0.13 * Math.sqrt(A.porPasta[p].length); });
    const maxR = Math.max(...areas.map((p) => raioA[p]));
    Rg = Math.max(3.4, maxR * 2.1 + Math.sqrt(areas.length) * 0.55);
    areas.forEach((p, k) => { centro[p] = fib(k, areas.length).multiplyScalar(Rg); centro[p].y *= 0.62; });

    // Itens: os mais ligados no miolo de cada nuvem.
    const pos = [], col = [], size = [], alpha = [], delay = [], seed = [];
    function push(v, c, s, al, d, nota, area) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); size.push(s); alpha.push(al); delay.push(d); seed.push(Math.random()); aNote.push(nota); aArea.push(area); }
    areas.forEach((p) => {
      const lista = A.porPasta[p].slice().sort((a, b) => A.grau[b] - A.grau[a]), n = lista.length, rc = raioA[p];
      const cor = holo(p), dist = centro[p].length() / (Rg * 1.2);
      lista.forEach((i, k) => {
        const v = fib(k * 7 % n, n).multiplyScalar(rc * Math.cbrt((k + 0.5) / n) * 0.92).add(centro[p]);
        notePos[i] = v;
        const g = A.grau[i], hub = N[i][A.ENT] >= 5 || g >= 12;
        push(v, hub ? cor.clone().lerp(BRANCO, 0.35) : cor, 5 + Math.min(Math.sqrt(g), 7) * 2.1, 1, 0.1 + dist * 0.5 + k / n * 0.3, i, p);
      });
      // Névoa: a "nuvem" de cada área, pontos finos que não são itens.
      const rnd = aleatorio(p * 977 + 13), qtd = Math.round(70 + 55 * Math.sqrt(n));
      for (let k = 0; k < qtd; k += 1) {
        const v = fib(Math.floor(rnd() * 997), 997).multiplyScalar(rc * (0.35 + 0.8 * Math.pow(rnd(), 0.6))).add(centro[p]);
        push(v, cor, 1.4 + rnd() * 1.8, 0.28 + rnd() * 0.3, 0.05 + dist * 0.5 + rnd() * 0.4, -1, p);
      }
    });
    // Poeira solta em volta de tudo.
    const rnd = aleatorio(4242);
    for (let k = 0; k < 900; k += 1) { const v = fib(k, 900).multiplyScalar(Rg * (1.25 + rnd() * 1.4)); v.y *= 0.7; push(v, CIANO, 1 + rnd() * 1.2, 0.12 + rnd() * 0.18, rnd() * 0.6, -1, -1); }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geom.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
    geom.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alpha, 1));
    geom.setAttribute('aDelay', new THREE.Float32BufferAttribute(delay, 1));
    geom.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
    mark = new Float32Array(size.length).fill(1); markAttr = new THREE.BufferAttribute(mark, 1); geom.setAttribute('aMark', markAttr);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(DPR); renderer.setClearColor(0x000000, 0);
    root.prepend(renderer.domElement);
    hud = document.createElement('canvas'); hud.className = 'ab-holo-hud'; hctx = hud.getContext('2d');
    const linhas = document.createElement('div'); linhas.className = 'ab-holo-scan';
    root.append(hud, linhas);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
    uniforms = { uGrow: { value: reduz ? 2 : 0 }, uScale: { value: 1 }, uDim: { value: 0 }, uTime: { value: 0 } };
    scene.add(new THREE.Points(geom, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      vertexShader: `
        attribute float aSize; attribute float aAlpha; attribute float aDelay; attribute float aMark; attribute float aSeed;
        uniform float uGrow; uniform float uScale; uniform float uDim; uniform float uTime;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float g = clamp((uGrow - aDelay) / 0.35, 0.0, 1.0);
          vec3 p = mix(position * 0.15, position, g * g * (3.0 - 2.0 * g));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float pisca = 0.82 + 0.18 * sin(uTime * 2.6 + aSeed * 41.0);
          gl_PointSize = aSize * uScale * g / -mv.z;
          vColor = color;
          vAlpha = aAlpha * g * pisca * mix(1.0, mix(0.07, 1.35, aMark), uDim);
        }`,
      fragmentShader: `
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          float anel = smoothstep(0.05, 0.0, abs(d - 0.36)) * 0.55;
          gl_FragColor = vec4(vColor * (0.7 + 0.9 * smoothstep(0.22, 0.0, d)), (a * a + anel) * vAlpha);
        }`,
    })));

    // Esferas de arame e anéis de órbita de cada área.
    grupoNuvens = new THREE.Group(); scene.add(grupoNuvens);
    areas.forEach((p) => {
      const cor = holo(p), rc = raioA[p];
      const g = new THREE.Group(); g.position.copy(centro[p]); g.userData.p = p;
      const malha = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(rc * 1.12, 1)), new THREE.LineBasicMaterial({ color: cor, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false }));
      g.add(malha);
      [[1.32, 0.35, 0], [1.5, -0.6, 0.8]].forEach(([k, rx, rz], j) => {
        const pts = []; const segs = 96;
        for (let s = 0; s < segs; s += 1) { if (j === 1 && s % 4 === 3) continue; const a0 = s / segs * Math.PI * 2, a1 = (s + 1) / segs * Math.PI * 2; pts.push(Math.cos(a0) * rc * k, 0, Math.sin(a0) * rc * k, Math.cos(a1) * rc * k, 0, Math.sin(a1) * rc * k); }
        const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        const anel = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: j ? AMBAR.clone().lerp(cor, 0.5) : cor, transparent: true, opacity: j ? 0.22 : 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
        anel.rotation.set(rx, 0, rz); anel.userData.giro = (j ? -1 : 1) * (0.25 + (p % 3) * 0.08);
        g.add(anel);
      });
      grupoNuvens.add(g);
    });

    // Ligações: retas dentro da área e arcos pelo centro entre áreas.
    const lv = [], lc = [];
    A.L.forEach(([a, b]) => {
      const pa = notePos[a], pb = notePos[b]; if (!pa || !pb) return;
      const ca = holo(N[a][A.PASTA]), cb = holo(N[b][A.PASTA]);
      if (N[a][A.PASTA] === N[b][A.PASTA]) { lv.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z); lc.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b); return; }
      const mid = pa.clone().add(pb).multiplyScalar(0.32);
      const pts = new THREE.QuadraticBezierCurve3(pa, mid, pb).getPoints(14);
      for (let k = 0; k < pts.length - 1; k += 1) { const c = ca.clone().lerp(cb, k / 13); const c2 = ca.clone().lerp(cb, (k + 1) / 13); lv.push(pts[k].x, pts[k].y, pts[k].z, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z); lc.push(c.r, c.g, c.b, c2.r, c2.g, c2.b); }
    });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lv, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
    linkMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: Math.min(0.2, 3 / Math.sqrt(A.L.length + 1)), blending: THREE.AdditiveBlending, depthWrite: false });
    scene.add(new THREE.LineSegments(lg, linkMat));
    selGeom = new THREE.BufferGeometry();
    selLines = new THREE.LineSegments(selGeom, new THREE.LineBasicMaterial({ color: AMBAR, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    selLines.visible = false; scene.add(selLines);
    pacGeom = new THREE.BufferGeometry(); pacGeom.setAttribute('position', new THREE.Float32BufferAttribute(new Array(64 * 3).fill(0), 3));
    pacotes = new THREE.Points(pacGeom, new THREE.PointsMaterial({ color: 0xfff1c9, size: 0.09, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    pacotes.visible = false; pacotes.userData.rotas = []; scene.add(pacotes);

    // Chão: grade polar e um anel de varredura que se abre de tempos em tempos.
    const chao = new THREE.Group(); chao.position.y = -Rg * 0.95; scene.add(chao);
    const gv = [], R0 = Rg * 1.9;
    for (let r = 1; r <= 6; r += 1) { const rr = R0 * r / 6; for (let s = 0; s < 128; s += 1) { const a0 = s / 128 * Math.PI * 2, a1 = (s + 1) / 128 * Math.PI * 2; gv.push(Math.cos(a0) * rr, 0, Math.sin(a0) * rr, Math.cos(a1) * rr, 0, Math.sin(a1) * rr); } }
    for (let s = 0; s < 24; s += 1) { const a = s / 24 * Math.PI * 2; gv.push(Math.cos(a) * R0 / 6, 0, Math.sin(a) * R0 / 6, Math.cos(a) * R0, 0, Math.sin(a) * R0); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gv, 3));
    chao.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x2a8fff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })));
    const vv = []; for (let s = 0; s < 160; s += 1) { const a0 = s / 160 * Math.PI * 2, a1 = (s + 1) / 160 * Math.PI * 2; vv.push(Math.cos(a0), 0, Math.sin(a0), Math.cos(a1), 0, Math.sin(a1)); }
    const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(vv, 3));
    varredura = new THREE.LineSegments(vg, new THREE.LineBasicMaterial({ color: CIANO, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    chao.add(varredura); chao.userData.R0 = R0;
    // Feixes de projeção do chão até cada nuvem, como se a mesa projetasse o holograma.
    const fv = []; areas.forEach((p) => { fv.push(centro[p].x, -Rg * 0.95, centro[p].z, centro[p].x, centro[p].y - raioA[p] * 1.15, centro[p].z); });
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3));
    scene.add(new THREE.LineSegments(fg, new THREE.LineDashedMaterial({ color: CIANO, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })).computeLineDistances());

    cam.target = new THREE.Vector3(0, 0, 0); cam.dist = Rg * 3.9;
    casa = { theta: cam.theta, phi: cam.phi, dist: cam.dist };
    ligarMouse();
  }

  // ------------------------------------------------------------------ seleção e filtro
  function aplicarMarcas() {
    if (!montado) return;
    const acesas = A.acesas(), pasta = A.state.pasta, oc = A.state.ocultas;
    const ativo = !!acesas || pasta !== -1 || oc.size > 0;
    uniforms.uDim.value = ativo ? 1 : 0;
    for (let k = 0; k < mark.length; k += 1) {
      const p = aArea[k], n = aNote[k];
      if (p !== -1 && oc.has(p)) { mark[k] = 0; continue; }
      if (p === -1) { mark[k] = ativo ? 0.3 : 1; continue; }
      mark[k] = acesas ? (n !== -1 && acesas.has(n) ? 1 : (n === -1 ? 0.12 : 0)) : pasta !== -1 ? (p === pasta ? 1 : 0) : 1;
    }
    markAttr.needsUpdate = true;
    grupoNuvens.children.forEach((g) => { const p = g.userData.p; g.visible = !oc.has(p); g.children.forEach((o) => { o.material.opacity = (pasta === -1 || pasta === p) && !acesas ? (o.type === 'LineSegments' && o.geometry.type === 'WireframeGeometry' ? 0.09 : 0.26) : 0.05; }); });
    linkMat.opacity = ativo ? 0.025 : Math.min(0.2, 3 / Math.sqrt(A.L.length + 1));
    const sel = A.state.sel, v = [], rotas = [];
    if (sel !== -1 && notePos[sel]) {
      [...A.sai[sel], ...A.entra[sel]].forEach((j) => {
        if (!notePos[j] || oc.has(N[j][A.PASTA])) return;
        const a = notePos[sel], b = notePos[j], mid = a.clone().add(b).multiplyScalar(N[j][A.PASTA] === N[sel][A.PASTA] ? 0.5 : 0.32);
        const pts = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(18);
        for (let k = 0; k < pts.length - 1; k += 1) v.push(pts[k].x, pts[k].y, pts[k].z, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z);
        rotas.push({ pts, sai: A.sai[sel].includes(j) });
      });
    }
    selGeom.setAttribute('position', new THREE.Float32BufferAttribute(v.length ? v : [0, 0, 0, 0, 0, 0], 3));
    selLines.visible = v.length > 0; pacotes.visible = rotas.length > 0; pacotes.userData.rotas = rotas.slice(0, 64);
    sujo = true; pedir();
  }

  // ------------------------------------------------------------------ câmera e quadro
  const tmp = new THREE.Vector3();
  const tela = (p) => { tmp.copy(p).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H, tmp.z]; };
  function atualizarCamera() {
    cam.phi = Math.min(1.5, Math.max(0.35, cam.phi));
    cam.dist = Math.min(casa.dist * 2.2, Math.max(casa.dist * 0.2, cam.dist));
    camera.position.set(cam.target.x + cam.dist * Math.sin(cam.phi) * Math.cos(cam.theta), cam.target.y + cam.dist * Math.cos(cam.phi), cam.target.z + cam.dist * Math.sin(cam.phi) * Math.sin(cam.theta));
    camera.lookAt(cam.target);
  }
  function medir() {
    const r = root.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false); camera.aspect = W / H;
    const { esq, dir } = A.margens(W), desloc = (esq - dir) / 2;
    camera.setViewOffset(W, H, -desloc, 0, W, H); camera.updateProjectionMatrix();
    hud.width = Math.round(W * DPR); hud.height = Math.round(H * DPR); hud.style.width = W + 'px'; hud.style.height = H + 'px';
    uniforms.uScale.value = H * DPR / 95;
    sujo = true;
  }
  let arrastando = false, ultimo = 0, hover = -1;
  function quadro(now) {
    raf = 0; if (!ligado) return;
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    uniforms.uTime.value = t;
    if (tBoot) { const p = Math.min(1, (now - tBoot) / 2400); uniforms.uGrow.value = p * 2; if (p >= 1) tBoot = 0; }
    if (!reduz) {
      if (!arrastando && now - ultimo > 2500) cam.theta += 0.0012;
      grupoNuvens.children.forEach((g) => g.children.forEach((o) => { if (o.userData.giro) o.rotation.y = t * o.userData.giro; }));
      const R0 = varredura.parent.userData.R0, ciclo = (t % 5) / 5;
      varredura.scale.setScalar(Math.max(0.01, ciclo * R0)); varredura.material.opacity = 0.55 * (1 - ciclo);
      if (pacotes.visible) {
        const pa = pacGeom.getAttribute('position');
        for (let k = 0; k < 64; k += 1) {
          const r = pacotes.userData.rotas[k % Math.max(1, pacotes.userData.rotas.length)];
          if (!r) { pa.setXYZ(k, 0, -999, 0); continue; }
          let f = ((t * 0.45 + k * 0.137) % 1); if (!r.sai) f = 1 - f;
          const q = r.pts[Math.min(r.pts.length - 1, Math.floor(f * (r.pts.length - 1)))];
          pa.setXYZ(k, q.x, q.y, q.z);
        }
        pa.needsUpdate = true;
      }
    }
    atualizarCamera();
    renderer.render(scene, camera);
    desenharHud(t, now);
    sujo = false;
    if (!reduz || tBoot) pedir();
  }
  function pedir() { if (!raf && ligado) raf = requestAnimationFrame(quadro); }

  // ------------------------------------------------------------------ HUD 2D
  function desenharHud(t, now) {
    const c = hctx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    const { esq, dir } = A.margens(W), x0 = esq + 8, x1 = W - dir - 8, cx = (x0 + x1) / 2, cy = H * 0.5;
    const boot = Math.min(1, (now - (tBoot || now - 99999)) / 1200), on = reduz ? 1 : (tBoot ? boot : 1);
    c.globalAlpha = on;
    c.lineWidth = 1; c.font = `600 10px ${FONTE}`; c.textBaseline = 'middle';
    const ciano = (a) => `rgba(98,240,255,${a})`, ambar = (a) => `rgba(255,181,71,${a})`;
    // Cantos. No celular a régua desce para não ficar sob as abas.
    const oy = W < 761 ? 84 : 0;
    const cantos = [[x0, 56 + oy], [x1, 56 + oy], [x0, H - 40], [x1, H - 40]];
    c.strokeStyle = ciano(0.55);
    cantos.forEach(([x, y], k) => { const sx = k % 2 ? -1 : 1, sy = k > 1 ? -1 : 1; c.beginPath(); c.moveTo(x, y + sy * 18); c.lineTo(x, y); c.lineTo(x + sx * 18, y); c.stroke(); });
    // Régua de direção no topo, que corre com a câmera.
    const graus = ((cam.theta * 180 / Math.PI) % 360 + 360) % 360, larg = Math.min(360, x1 - x0 - 80, W < 761 ? W - 150 : 999);
    c.save(); c.beginPath(); c.rect(cx - larg / 2, 50 + oy, larg, 30); c.clip();
    for (let g = Math.floor(graus - 60); g <= graus + 60; g += 1) {
      const x = cx + (g - graus) * (larg / 120), alto = g % 10 === 0 ? 8 : g % 5 === 0 ? 5 : 2;
      c.strokeStyle = ciano(g % 10 === 0 ? 0.7 : 0.35); c.beginPath(); c.moveTo(x, 62 + oy); c.lineTo(x, 62 + oy + alto); c.stroke();
      if (g % 30 === 0) { c.fillStyle = ciano(0.75); c.textAlign = 'center'; c.fillText(String(((g % 360) + 360) % 360).padStart(3, '0'), x, 77 + oy); }
    }
    c.restore();
    c.fillStyle = ambar(0.95); c.beginPath(); c.moveTo(cx, 60 + oy); c.lineTo(cx - 5, 53 + oy); c.lineTo(cx + 5, 53 + oy); c.fill();
    c.textAlign = 'left'; c.fillStyle = ciano(0.8); c.fillText(`HDG ${String(Math.round(graus)).padStart(3, '0')}°  ·  ELV ${String(Math.round(90 - cam.phi * 180 / Math.PI)).padStart(2, '0')}°  ·  ZOOM ${(casa.dist / cam.dist).toFixed(2)}x`, cx - larg / 2, 92 + oy);
    // Anéis do retículo central.
    const Rr = Math.min(x1 - x0, H) * 0.44;
    c.strokeStyle = ciano(0.16); c.beginPath(); c.arc(cx, cy, Rr, 0, Math.PI * 2); c.stroke();
    const giro = reduz ? 0 : t * 0.25;
    [[Rr * 1.03, giro, 0.55, 6], [Rr * 0.97, -giro * 1.4, 0.35, 3]].forEach(([r, g, a, n]) => {
      c.strokeStyle = ciano(a); c.lineWidth = 2;
      for (let k = 0; k < n; k += 1) { const a0 = g + k * Math.PI * 2 / n; c.beginPath(); c.arc(cx, cy, r, a0, a0 + Math.PI * 2 / n * 0.42); c.stroke(); }
    });
    c.lineWidth = 1;
    for (let k = 0; k < 72; k += 1) { const a = k / 72 * Math.PI * 2 + giro * 0.3, r1 = Rr * 1.07, r2 = r1 + (k % 6 === 0 ? 9 : 4); c.strokeStyle = ciano(k % 6 === 0 ? 0.5 : 0.22); c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke(); }
    // Rótulos das áreas com linha de chamada.
    const ocupados = [];
    const lista = P.map((_, p) => p).filter((p) => centro[p] && !A.state.ocultas.has(p)).sort((a, b) => (A.state.pasta === b) - (A.state.pasta === a) || A.porPasta[b].length - A.porPasta[a].length);
    lista.forEach((p) => {
      const topo = centro[p].clone(); topo.y += raioA[p] * 1.15;
      const [sx, sy, sz] = tela(topo); if (sz >= 1) return;
      const lado = sx > cx ? 1 : -1, ex = sx + lado * 26, ey = sy - 22;
      const nome = `${P[p].toUpperCase()}  ${A.porPasta[p].length}`, w = c.measureText(nome).width + 14;
      const bx = lado > 0 ? ex : ex - w, box = [bx, ey - 9, bx + w, ey + 9];
      if (bx < x0 || bx + w > x1 || ey < 100 || ey > H - 50 || (bx < x0 + 250 && ey > H - 70 - (x1 - x0 > 520 && H > 520 ? P.length * 11 + 20 : 10))) return;
      if (ocupados.some((b) => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3])) && A.state.pasta !== p) return;
      ocupados.push(box);
      const cor = '#' + holo(p).getHexString(), forte = A.state.pasta === -1 || A.state.pasta === p;
      c.globalAlpha = on * (forte ? 1 : 0.35);
      c.strokeStyle = cor; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(lado > 0 ? bx + w : bx, ey); c.stroke();
      c.fillStyle = cor; c.beginPath(); c.arc(sx, sy, 2.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(4,14,26,0.72)'; c.fillRect(bx, ey - 9, w, 18);
      c.strokeStyle = cor; c.strokeRect(bx + 0.5, ey - 8.5, w - 1, 17);
      c.fillStyle = cor; c.textAlign = 'left'; c.fillText(nome, bx + 7, ey + 0.5);
      c.globalAlpha = on;
    });
    // Retículo no item escolhido, com a leitura ao lado.
    const sel = A.state.sel;
    if (sel !== -1 && notePos[sel]) {
      const [sx, sy, sz] = tela(notePos[sel]);
      if (sz < 1) {
        const r = 16 + 3 * Math.sin(t * 3);
        c.strokeStyle = ambar(0.95); c.lineWidth = 1.5;
        for (let k = 0; k < 4; k += 1) { const a0 = (reduz ? 0 : t * 1.2) + k * Math.PI / 2; c.beginPath(); c.arc(sx, sy, r, a0, a0 + 0.9); c.stroke(); }
        c.lineWidth = 1; c.strokeStyle = ambar(0.5);
        c.beginPath(); c.moveTo(sx - r - 10, sy); c.lineTo(sx - r - 3, sy); c.moveTo(sx + r + 3, sy); c.lineTo(sx + r + 10, sy); c.moveTo(sx, sy - r - 10); c.lineTo(sx, sy - r - 3); c.moveTo(sx, sy + r + 3); c.lineTo(sx, sy + r + 10); c.stroke();
        const n = N[sel], linhasTxt = [n[A.NOME].toUpperCase(), `${P[n[A.PASTA]]} / ${n[A.SUB] || '-'}`, `IN ${n[A.ENT]}  ·  OUT ${n[A.SAI]}  ·  ${tr('GRAU', 'DEG')} ${A.grau[sel]}`];
        c.font = `600 11px ${FONTE}`;
        const w = Math.min(300, Math.max(...linhasTxt.map((s) => c.measureText(s).width)) + 20), lado = sx + 40 + w < x1 ? 1 : -1;
        const bx = lado > 0 ? sx + 40 : sx - 40 - w, by = Math.max(100, Math.min(H - 110, sy - 60));
        c.strokeStyle = ambar(0.8); c.beginPath(); c.moveTo(sx + lado * (r + 4), sy); c.lineTo(lado > 0 ? bx : bx + w, by + 14); c.stroke();
        c.fillStyle = 'rgba(20,12,2,0.78)'; c.fillRect(bx, by, w, 62); c.strokeRect(bx + 0.5, by + 0.5, w - 1, 61);
        c.fillStyle = ambar(1); c.fillRect(bx, by, 3, 62);
        linhasTxt.forEach((s, k) => { c.fillStyle = k ? 'rgba(255,226,180,0.85)' : ambar(1); c.textAlign = 'left'; c.fillText(s.length > 40 ? s.slice(0, 39) + '…' : s, bx + 10, by + 14 + k * 17); });
        c.font = `600 10px ${FONTE}`;
      }
    }
    // Telemetria: os números reais do grafo e as áreas em barras.
    const barras0 = x1 - x0 > 520 && H > 520, tx = x0 + 10, ty = barras0 ? H - 54 - P.length * 11 : H - 50;
    c.textAlign = 'left';
    const maxA = Math.max(...A.porPasta.map((x) => x.length)), barras = barras0;
    if (barras) { c.fillStyle = 'rgba(2,8,18,0.78)'; c.fillRect(tx - 8, ty - 28, 236, P.length * 11 + 22); c.strokeStyle = ciano(0.3); c.strokeRect(tx - 7.5, ty - 27.5, 235, P.length * 11 + 21); }
    c.fillStyle = ciano(0.85); c.fillText(`${tr('ITENS', 'NODES')} ${A.fmt(N.length)} · ${tr('LIGAÇÕES', 'LINKS')} ${A.fmt(A.L.length)}`, tx, ty - 16);
    if (barras) P.forEach((p, k) => {
      const y = ty + k * 11, w = 70 * A.porPasta[k].length / maxA;
      c.fillStyle = ciano(A.state.ocultas.has(k) ? 0.15 : 0.55); c.fillRect(tx, y - 3, Math.max(1, w), 5);
      c.fillStyle = ciano(0.6); c.fillText(String(p).toUpperCase().slice(0, 20), tx + 78, y);
    });
    // Onda de sinal decorativa no canto direito.
    c.strokeStyle = ciano(0.5); c.beginPath();
    for (let k = 0; k <= 80; k += 1) { const x = x1 - 150 + k * 1.7, y = H - 62 + Math.sin(k * 0.35 + t * 4) * 6 * Math.sin(k * 0.07 + t); k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    c.fillStyle = ciano(0.6); c.textAlign = 'right'; c.fillText(tr('HOLOGRAMA · AO VIVO', 'HOLOGRAM · LIVE'), x1 - 10, H - 80);
    c.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ mouse
  function notaPerto(x, y, raio) {
    let melhor = -1, d = raio * raio;
    notePos.forEach((p, i) => {
      if (!p || A.state.ocultas.has(N[i][A.PASTA])) return;
      const [sx, sy, sz] = tela(p); if (sz >= 1) return;
      const k = (sx - x) * (sx - x) + (sy - y) * (sy - y); if (k < d) { d = k; melhor = i; }
    });
    return melhor;
  }
  function ligarMouse() {
    const cv = renderer.domElement;
    const escolher = (x, y, e) => {
      const i = notaPerto(x, y, e.pointerType === 'mouse' ? 14 : 26);
      if (i !== -1) A.select(A.state.sel === i ? -1 : i); else if (A.state.sel !== -1 || A.state.pasta !== -1 || A.state.achado) { A.state.pasta = -1; A.state.achado = null; A.select(-1); }
    };
    A.gestos(cv, {
      inicio() { arrastando = true; },
      fim() { arrastando = false; ultimo = performance.now(); },
      arrastar(dx, dy) { cam.theta += dx * 0.006; cam.phi -= dy * 0.006; ultimo = performance.now(); A.tip(0, 0, ''); pedir(); },
      zoom(f) { cam.dist *= f; ultimo = performance.now(); pedir(); },
      passar(x, y, e) {
        const i = notaPerto(x, y, 12);
        if (i !== hover) { hover = i; cv.style.cursor = i !== -1 ? 'pointer' : 'grab'; }
        A.tip(e.clientX, e.clientY, i !== -1 ? A.tipNota(i) : '');
      },
      toque: escolher,
    });
    cv.addEventListener('mouseleave', () => A.tip(0, 0, ''));
    cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.0012); ultimo = performance.now(); pedir(); }, { passive: false });
    cv.addEventListener('dblclick', (e) => {
      const b = root.getBoundingClientRect(), i = notaPerto(e.clientX - b.left, e.clientY - b.top, 14);
      if (i !== -1) return A.abrir(i);
      Object.assign(cam, { theta: casa.theta, phi: casa.phi, dist: casa.dist }); cam.target.set(0, 0, 0); pedir();
    });
  }

  A.on(() => { if (montado) { if (ligado) medir(); aplicarMarcas(); } });
  A.view('holo', {
    show() {
      ligado = true;
      const primeira = !montado;
      if (!montado) montar();
      medir(); aplicarMarcas();
      if (primeira && !reduz) tBoot = performance.now();
      A.caption(tr('O mesmo grafo como holograma: uma nuvem por área', 'The same graph as a hologram: one cloud per area'));
      A.legend(tr('<span><i style="background:#62f0ff"></i>nuvem: uma área, com os itens mais usados no miolo</span><span><i style="background:#9fe8ff;width:3px;height:10px"></i>esfera de arame: o limite da área</span><span><i style="background:linear-gradient(90deg,#62f0ff,#a78bfa)"></i>fio: ligação; entre áreas passa pelo centro</span><span><i style="background:#ffb547"></i>âmbar: o item escolhido e o que corre nas ligações dele</span><span>arraste gira · roda aproxima · duplo clique volta</span>', '<span><i style="background:#62f0ff"></i>cloud: one area, with the most used items at the core</span><span><i style="background:#9fe8ff;width:3px;height:10px"></i>wire sphere: the edge of the area</span><span><i style="background:linear-gradient(90deg,#62f0ff,#a78bfa)"></i>thread: a link; between areas it bends through the center</span><span><i style="background:#ffb547"></i>amber: the chosen item and what flows along its links</span><span>drag to turn · wheel to zoom · double click resets</span>'));
      pedir();
    },
    hide() { ligado = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    resize() { if (montado) { medir(); pedir(); } },
    zoom(f) { if (montado) { cam.dist *= f; ultimo = performance.now(); pedir(); } },
    casa() { if (montado) { Object.assign(cam, { theta: casa.theta, phi: casa.phi, dist: casa.dist }); cam.target.set(0, 0, 0); pedir(); } },
    focar(i) { if (notePos[i]) { cam.target.copy(notePos[i]); cam.dist = casa.dist * 0.45; pedir(); } },
  });
})();

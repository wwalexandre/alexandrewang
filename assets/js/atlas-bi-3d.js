// Contém trechos modificados do Archify (experiments/atlas-3d/atlas3d.js, commit bca5338), Copyright (c) 2026 tt-a1i,
// sob a Apache License 2.0: assets/js/vendor/licencas/archify-Apache-2.0.txt e archify-NOTICE.txt.
// Mudanças: dados de BI no lugar de código, textos em português e inglês, cores, painéis e interação.
// Atlas de BI, vista 02 Árvore 3D. Adaptado do Atlas 3D do Archify (experiments/atlas-3d/atlas3d.js, Apache-2.0):
// tronco, camadas, galhos e "flores" de partículas com brilho aditivo, crescendo de baixo para cima.
// Aqui: área = módulo, item = flor, ligação entre áreas = galho ou fio, base em anel = o Atlas 2D deitado.
(function () {
  const A = window.APP, THREE = window.THREE; if (!A) return;
  const root = document.getElementById('ab-v-arvore');
  if (!THREE) { root.innerHTML = '<p class="ab-falha">' + A.tr('Não foi possível carregar o 3D.', 'The 3D view could not load.') + '</p>'; A.view('arvore', { show() {} }); return; }
  const N = A.N, L = A.L, P = A.P, M = P.map((_, p) => p);
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let montado = false, ligado = false;
  let renderer, scene, camera, uniforms, mark, markAttr, aNote = [], aMod = [], fixo = [], notePos = [], node = [], trunk = 0, maxRank = 1, layerY, labels = [], layerLabels = [], selGeom, selLines, threadMat, ring, ringGeom, W = 1, H = 1, raf = 0, sujo = true, tCresce = 0;
  const cam = { theta: 0.65, phi: 1.3, dist: 6, target: null }; let casa = null;

  function montar() {
    montado = true;
    // ------------------------------------------------------------ estrutura (como no Archify)
    const filesOf = A.porPasta, locOf = M.map((m) => filesOf[m].length * 40 + filesOf[m].reduce((s, i) => s + N[i][A.PAL], 0) / 25);
    const pairCount = new Map();
    L.forEach(([a, b]) => { const x = N[a][A.PASTA], y = N[b][A.PASTA]; if (x !== y) { const k = `${x}>${y}`; pairCount.set(k, (pairCount.get(k) || 0) + 1); } });
    const out = M.map(() => []), inn = M.map(() => []);
    for (const [k, w] of pairCount) { const [a, b] = k.split('>').map(Number); out[a].push([b, w]); inn[b].push([a, w]); }
    const fanIn = M.map((m) => inn[m].length), pesoIn = M.map((m) => inn[m].reduce((s, [, w]) => s + w, 0));
    const reach = M.map((m) => { const seen = new Set([m]); const st = [m]; while (st.length) { const x = st.pop(); for (const [a] of inn[x]) if (!seen.has(a)) { seen.add(a); st.push(a); } } return seen.size - 1; });
    const comp = M.map(() => -1), compSize = [];
    {
      let index = 0; const idx = M.map(() => -1), low = M.map(() => 0), onStack = M.map(() => false), stack = [];
      const strong = (v) => {
        idx[v] = low[v] = index++; stack.push(v); onStack[v] = true;
        for (const [w] of out[v]) { if (idx[w] === -1) { strong(w); low[v] = Math.min(low[v], low[w]); } else if (onStack[w]) low[v] = Math.min(low[v], idx[w]); }
        if (low[v] === idx[v]) { const c = compSize.length; let n = 0, w; do { w = stack.pop(); onStack[w] = false; comp[w] = c; n += 1; } while (w !== v); compSize.push(n); }
      };
      M.forEach((v) => { if (idx[v] === -1) strong(v); });
    }
    const compLayer = compSize.map(() => 0);
    for (let c = 0; c < compSize.length; c += 1) M.forEach((m) => { if (comp[m] !== c) return; for (const [b] of out[m]) if (comp[b] !== c) compLayer[c] = Math.max(compLayer[c], compLayer[comp[b]] + 1); });
    const layer = M.map((m) => compLayer[comp[m]]);
    // Tronco: a pasta de que mais pastas dependem, direta ou indiretamente; empate: mais citada.
    trunk = M.slice().sort((a, b) => reach[b] - reach[a] || fanIn[b] - fanIn[a] || pesoIn[b] - pesoIn[a])[0];
    const parent = M.map(() => -1), rootOf = M.map(() => -1), order = [], inTree = new Set();
    const grow = () => {
      for (;;) {
        let best = null;
        M.forEach((m) => {
          if (inTree.has(m)) return;
          for (const [x, w] of out[m]) {
            if (!inTree.has(x)) continue;
            if (!best || w > best.w || (w === best.w && (reach[x] > reach[best.x] || (reach[x] === reach[best.x] && m < best.m)))) best = { m, x, w };
          }
        });
        if (!best) return;
        parent[best.m] = best.x; rootOf[best.m] = rootOf[best.x]; inTree.add(best.m); order.push(best.m);
      }
    };
    inTree.add(trunk); rootOf[trunk] = trunk; order.push(trunk); grow();
    while (inTree.size < M.length) {
      const rest = M.filter((i) => !inTree.has(i));
      const pick = rest.sort((a, b) => reach[b] - reach[a] || locOf[b] - locOf[a])[0];
      inTree.add(pick); rootOf[pick] = pick; order.push(pick); grow();
    }
    const rank = M.map(() => 0);
    order.forEach((m) => { const p = parent[m]; if (p === -1) { rank[m] = 0; return; } rank[m] = comp[m] === comp[p] ? rank[p] + 1 : Math.max(rank[p] + 1, layer[m] - layer[rootOf[m]]); });
    maxRank = Math.max(...rank, 1);
    const children = M.map(() => []); order.forEach((m) => { if (parent[m] !== -1) children[parent[m]].push(m); });
    const isBranch = (a, b) => parent[a] === b;

    // ------------------------------------------------------------------ layout
    const rand = (seed) => { let t = (seed + 0x6d2b79f5) >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
    const gauss = (r) => { const u = Math.max(1e-6, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const TRUNK_H = 1.7, LAYER_H = 0.82;
    layerY = (r) => (r === 0 ? 0 : TRUNK_H + 0.25 + (r - 1) * LAYER_H);
    const crownR = (r) => [0, 1.15, 0.9, 0.55, 0.38, 0.27][Math.min(r, 5)];
    const blobR = (m) => 0.16 + 0.03 * Math.sqrt(filesOf[m].length);
    node = M.map(() => null);
    node[trunk] = new THREE.Vector3(0, TRUNK_H, 0);
    const weight = (m) => Math.sqrt(locOf[m] + 400) + children[m].reduce((s, c) => s + weight(c), 0);
    function place(m, a0, a1) {
      const kids = children[m].slice().sort((p, q) => weight(q) - weight(p));
      const ord = []; while (kids.length) { ord.push(kids.shift()); if (kids.length) ord.push(kids.pop()); }
      const total = ord.reduce((s, c) => s + weight(c), 0) || 1;
      let a = a0;
      ord.forEach((c, k) => {
        const span = (a1 - a0) * weight(c) / total, mid = a + span / 2, r = rand(c * 7919 + 13);
        const radius = crownR(rank[c]) * (0.86 + 0.28 * r());
        const y = layerY(rank[c]) + (k % 2 ? 0.22 : -0.08) + (r() - 0.5) * 0.18;
        node[c] = new THREE.Vector3(Math.cos(mid) * radius, y, Math.sin(mid) * radius);
        place(c, a, a + span); a += span;
      });
    }
    place(trunk, 0, Math.PI * 2);
    const grounded = M.filter((i) => !node[i] && parent[i] === -1);
    grounded.forEach((g, k) => { const a = Math.PI * 0.25 + (k / Math.max(1, grounded.length)) * Math.PI * 2; node[g] = new THREE.Vector3(Math.cos(a) * 1.4, 0.25, Math.sin(a) * 1.4); place(g, a - 0.5, a + 0.5); });

    // --------------------------------------------------------------- partículas
    const pos = [], col = [], size = [], alpha = [], delay = [];
    const yTop = layerY(maxRank) + 0.6;
    const C = (hex) => new THREE.Color(hex);
    const branco = C('#ffffff');
    function push(p, c, s, al, nota, mod, ehFixo, d) {
      pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); size.push(s); alpha.push(al);
      delay.push(d != null ? d : Math.min(1, Math.max(0, (p.y + 0.3) / (yTop + 0.3))) * 0.85);
      aNote.push(nota); aMod.push(mod); fixo.push(ehFixo ? 1 : 0);
    }
    notePos = N.map(() => null);
    function flor(i, centro, rf, seed) {
      notePos[i] = centro;
      const r = rand(seed), p = N[i][A.PASTA], cor = C(A.cor(p)), nucleo = cor.clone().lerp(branco, 0.35);
      const g = A.grau[i];
      push(centro, nucleo, 4 + Math.min(Math.sqrt(g), 6) * 1.8, 0.95, i, p);
      const n = Math.min(26, 4 + Math.ceil(N[i][A.PAL] / 450));
      for (let k = 0; k < n; k += 1) {
        const q = new THREE.Vector3(centro.x + gauss(r) * rf, centro.y + gauss(r) * rf, centro.z + gauss(r) * rf);
        push(q, cor, 1.6 + r() * 1.8, 0.16 + r() * 0.14, i, p);
      }
    }
    // Tronco: as notas da pasta hub empilhadas, as mais citadas embaixo.
    const trunkNotes = filesOf[trunk].slice().sort((a, b) => A.grau[b] - A.grau[a]);
    const trunkRadius = (y) => 0.27 - 0.13 * (y / TRUNK_H);
    trunkNotes.forEach((i, k) => {
      const y = 0.12 + (k + 0.5) / trunkNotes.length * (TRUNK_H - 0.18), a = k * 2.39996, rr = trunkRadius(y) * 0.6;
      flor(i, new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), 0.045, i * 31 + 7);
    });
    { const r = rand(99), casca = C('#9fdcef'); for (let k = 0; k < 5200; k += 1) { const y = r() * TRUNK_H, a = r() * Math.PI * 2, rr = trunkRadius(y) * (0.7 + r() * 0.35) + (y < 0.25 ? (0.25 - y) * 1.4 * r() : 0); push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), casca, 1.3 + r() * 1.1, 0.26, -1, trunk); } }
    // Copas: as notas de cada pasta numa esfera em volta do nó; hubs no meio.
    M.forEach((m) => {
      if (m === trunk) return;
      const notas = filesOf[m].slice().sort((a, b) => A.grau[b] - A.grau[a]), R = blobR(m), n = notas.length;
      notas.forEach((i, k) => {
        const t = n === 1 ? 0 : (k + 0.5) / n, phi = Math.acos(1 - 2 * t), th = k * 2.39996;
        const d = n === 1 ? 0 : R * 0.75 * Math.cbrt((k + 1) / n);
        flor(i, new THREE.Vector3(node[m].x + d * Math.sin(phi) * Math.cos(th), node[m].y + d * Math.cos(phi) * 0.8, node[m].z + d * Math.sin(phi) * Math.sin(th)), 0.035 + 0.012 * Math.sqrt(Math.min(N[i][A.PAL], 9000) / 900), i * 31 + 7);
      });
    });
    // Galhos: um fluxo de partículas do pai até cada pasta, mais grosso com mais links.
    const branchCurve = (m) => {
      const p = parent[m], to = node[m];
      const from = p === trunk ? new THREE.Vector3(to.x * 0.08, TRUNK_H - 0.12, to.z * 0.08) : node[p].clone();
      const o = new THREE.Vector3(to.x - from.x, 0, to.z - from.z).multiplyScalar(0.45);
      return new THREE.CubicBezierCurve3(from, from.clone().add(new THREE.Vector3(o.x * 0.3, (to.y - from.y) * 0.55 + 0.12, o.z * 0.3)), to.clone().add(new THREE.Vector3(-o.x * 0.35, -0.22, -o.z * 0.35)), to);
    };
    M.forEach((m) => {
      if (parent[m] === -1) return;
      const w = pairCount.get(`${m}>${parent[m]}`) || 1, curve = branchCurve(m), r = rand(m * 104729);
      const c0 = C(A.cor(parent[m])).lerp(branco, 0.3), c1 = C(A.cor(m)).lerp(branco, 0.3);
      const thick = 0.01 + 0.006 * Math.sqrt(w), n = 160 + Math.min(900, 12 * w);
      for (let k = 0; k < n; k += 1) {
        const t = r(), p = curve.getPoint(t), taper = thick * (1 - 0.55 * t);
        push(p.add(new THREE.Vector3(gauss(r) * taper, gauss(r) * taper, gauss(r) * taper)), c0.clone().lerp(c1, t), 1.2 + r() * 1.1, 0.3, -1, m);
      }
    });
    // Base em anel: o Atlas 2D deitado no chão, uma partícula por nota, na mesma ordem.
    {
      const r = rand(7), poeira = C('#7dd3fc');
      for (let k = 0; k < 2600; k += 1) { const a = r() * Math.PI * 2, rr = 1.9 + gauss(r) * 0.025; push(new THREE.Vector3(Math.cos(a) * rr, -0.02 + r() * 0.02, Math.sin(a) * rr), poeira, 1.2 + r(), 0.2, -1, -1, true, 0); }
      for (let k = 0; k < 900; k += 1) { const a = r() * Math.PI * 2, rr = 1.62 + gauss(r) * 0.01; push(new THREE.Vector3(Math.cos(a) * rr, -0.01, Math.sin(a) * rr), poeira, 1.0, 0.1, -1, -1, true, 0); }
      const peso = M.map((m) => Math.pow(filesOf[m].length, 0.62)), tot = peso.reduce((s, v) => s + v, 0), gap = 0.03, livre = Math.PI * 2 - gap * M.length;
      let a = 0;
      M.forEach((m) => {
        const s = livre * peso[m] / tot, cor = C(A.cor(m));
        filesOf[m].forEach((i, k) => { const ang = a + s * (k + 0.5) / filesOf[m].length, h = 0.012 + 0.05 * Math.log(1 + N[i][A.PAL]) / 9; push(new THREE.Vector3(Math.cos(ang) * 1.76, h, Math.sin(ang) * 1.76), cor, 2.2 + Math.min(4, Math.sqrt(A.grau[i])), 0.75, i, m, false, 0); });
        a += s + gap;
      });
      // Estrelas ao fundo.
      const estrela = C('#c7d2fe');
      for (let k = 0; k < 700; k += 1) { const u = r() * 2 - 1, t = r() * Math.PI * 2, rr = 9 + r() * 7, s = Math.sqrt(1 - u * u); push(new THREE.Vector3(Math.cos(t) * s * rr, u * rr * 0.6 + 1.5, Math.sin(t) * s * rr), estrela, 3 + r() * 5, 0.12 + r() * 0.25, -1, -1, true, 0); }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geom.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
    geom.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alpha, 1));
    geom.setAttribute('aDelay', new THREE.Float32BufferAttribute(delay, 1));
    mark = new Float32Array(size.length).fill(1); markAttr = new THREE.BufferAttribute(mark, 1); geom.setAttribute('aMark', markAttr);

    // ------------------------------------------------------------------ render
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    root.prepend(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, 1, 0.05, 100);
    uniforms = { uGrow: { value: reduz ? 1.2 : 0 }, uScale: { value: 1 }, uDim: { value: 0 } };
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      vertexShader: `
        attribute float aSize; attribute float aAlpha; attribute float aDelay; attribute float aMark;
        uniform float uGrow; uniform float uScale; uniform float uDim;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float g = clamp((uGrow - aDelay) / 0.15, 0.0, 1.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uScale * g / -mv.z;
          vColor = color;
          vAlpha = aAlpha * g * mix(1.0, mix(0.06, 1.3, aMark), uDim);
        }`,
      fragmentShader: `
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vColor * (0.85 + 0.6 * smoothstep(0.25, 0.0, d)), a * vAlpha);
        }`,
    });
    scene.add(new THREE.Points(geom, material));

    // Fios: toda ligação entre pastas que não virou galho, na cor da pasta de origem.
    function curvas(lista, lift) {
      const v = [], c = [];
      lista.forEach(({ from, to, cor }) => {
        const mid = from.clone().add(to).multiplyScalar(0.5); mid.y += lift + from.distanceTo(to) * 0.18;
        const pts = new THREE.QuadraticBezierCurve3(from, mid, to).getPoints(28);
        for (let i = 0; i < pts.length - 1; i += 1) { v.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z); c.push(cor.r, cor.g, cor.b, cor.r, cor.g, cor.b); }
      });
      return [new THREE.Float32BufferAttribute(v, 3), new THREE.Float32BufferAttribute(c, 3)];
    }
    const fios = [];
    for (const [k, w] of pairCount) { const [a, b] = k.split('>').map(Number); if (!isBranch(a, b)) fios.push({ from: node[a], to: node[b], cor: C(A.cor(a)) }); }
    const threadGeom = new THREE.BufferGeometry(); const [tv, tc] = curvas(fios, 0.15);
    threadGeom.setAttribute('position', tv); threadGeom.setAttribute('color', tc);
    threadMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
    scene.add(new THREE.LineSegments(threadGeom, threadMat));
    selGeom = new THREE.BufferGeometry();
    selLines = new THREE.LineSegments(selGeom, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(selLines);
    APP._curvas3d = curvas;
    ringGeom = new THREE.BufferGeometry(); ringGeom.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    ring = new THREE.Points(ringGeom, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, uniforms: { uScale: uniforms.uScale },
      vertexShader: 'uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 9.0 * uScale / -mv.z; }',
      fragmentShader: 'void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.035, 0.0, abs(d - 0.42)); gl_FragColor = vec4(1.0, 0.95, 0.8, a); }',
    }));
    ring.visible = false; scene.add(ring);

    // ------------------------------------------------------------------ câmera
    const alturaTotal = yTop + 0.2;
    cam.dist = Math.max(alturaTotal * 2.05, 7); cam.target = new THREE.Vector3(0, alturaTotal * 0.44, 0);
    casa = { theta: cam.theta, phi: cam.phi, dist: cam.dist, target: cam.target.clone() };

    // ------------------------------------------------------------------ rótulos
    const head = document.createElement('div'); head.className = 'ab-head3d';
    head.innerHTML = A.tr('<span class="ab-pill"><i></i>ATLAS 3D · ÁRVORE DE PARTÍCULAS</span><span>tronco = área mais usada · altura = camada · flor = item · brilho = ligações</span>', '<span class="ab-pill"><i></i>ATLAS 3D · PARTICLE TREE</span><span>trunk = most used area · height = layer · blossom = item · glow = links</span>');
    const big = document.createElement('div'); big.className = 'ab-big3d';
    big.innerHTML = A.tr(`<small>MESMO GRAFO · ÁRVORE 3D</small><b>${A.fmt(N.length)} ITENS · ${P.length} ÁREAS</b><span>tamanho da flor = ligações · fio brilhante = áreas ligadas</span>`, `<small>SAME GRAPH · 3D TREE</small><b>${A.fmt(N.length)} ITEMS · ${P.length} AREAS</b><span>blossom size = links · glowing thread = linked areas</span>`);
    root.append(head, big);
    labels = M.map((m) => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'ab-lbl3d' + (m === trunk ? ' core' : '');
      el.textContent = P[m].toLowerCase() + (m === trunk ? A.tr(' (tronco)', ' (trunk)') : '');
      el.style.color = m === trunk ? '' : A.cor(m);
      el.addEventListener('click', (e) => { e.stopPropagation(); A.state.sel = -1; A.focarPasta(m); });
      root.append(el); return el;
    });
    for (let r = maxRank; r >= 0; r -= 1) {
      const el = document.createElement('span'); el.className = 'ab-layer3d';
      el.innerHTML = '<i></i>' + (r === 0 ? A.tr('camada 0 · tronco (hub)', 'layer 0 · trunk (hub)') : r === maxRank ? A.tr(`camada ${r} · copas`, `layer ${r} · crowns`) : A.tr(`camada ${r} · áreas`, `layer ${r} · areas`));
      root.append(el); layerLabels.push([el, r]);
    }
    APP._blobR = blobR; APP._trunk = trunk;
    ligarMouse();
  }

  const v = () => new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const toScreen = (p) => { tmp.copy(p).project(camera); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H, tmp.z]; };
  function posicionarRotulos() {
    const taken = [];
    M.slice().sort((a, b) => (A.state.pasta === b) - (A.state.pasta === a) || (b === trunk) - (a === trunk) || A.porPasta[b].length - A.porPasta[a].length).forEach((i) => {
      const anchor = i === trunk ? new THREE.Vector3(0.32, 1.7 * 0.5, 0) : node[i].clone().add(new THREE.Vector3(0, APP._blobR(i) + 0.07, 0));
      const [x, y, z] = toScreen(anchor), el = labels[i], w = el.offsetWidth || 60, h = 16;
      const box = [x - w / 2, y - h, x + w / 2, y];
      const hit = taken.some((b) => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]));
      const mg = A.margens(W); const show = z < 1 && (!hit || A.state.pasta === i) && x > mg.esq && x < W - mg.dir && y > 40 && y < H - 40 && !A.state.ocultas.has(i);
      el.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y - h)}px)`;
      el.hidden = !show; if (show) taken.push(box);
      el.classList.toggle('on', A.state.pasta === i);
    });
    layerLabels.forEach(([el, r]) => { const [, y, z] = toScreen(new THREE.Vector3(0, layerY(r) + 0.02, 0)); el.style.transform = `translate(${A.margens(W).esq + 14}px, ${Math.round(y) - 8}px)`; el.hidden = W < 760 || z >= 1 || y < 70 || y > H - 50; });
  }
  function aplicarMarcas() {
    if (!montado) return;
    const acesas = A.acesas(), pasta = A.state.pasta, oc = A.state.ocultas;
    const ativo = !!acesas || pasta !== -1 || oc.size > 0;
    uniforms.uDim.value = ativo ? 1 : 0;
    for (let i = 0; i < mark.length; i += 1) {
      if (fixo[i]) { mark[i] = 1; continue; }
      const m = aMod[i], n = aNote[i];
      if (m !== -1 && oc.has(m)) { mark[i] = 0; continue; }
      mark[i] = acesas ? (n !== -1 && acesas.has(n) ? 1 : 0) : pasta !== -1 ? (m === pasta ? 1 : 0) : 1;
    }
    markAttr.needsUpdate = true;
    const sel = A.state.sel, linhas = [];
    if (sel !== -1 && notePos[sel]) {
      [...A.sai[sel], ...A.entra[sel]].forEach((j) => { if (notePos[j] && !oc.has(N[j][A.PASTA])) linhas.push({ from: notePos[sel], to: notePos[j], cor: new THREE.Color(A.cor(N[j][A.PASTA])).lerp(new THREE.Color('#ffffff'), 0.35) }); });
    }
    const [lv, lc] = APP._curvas3d(linhas, 0.04); selGeom.setAttribute('position', lv); selGeom.setAttribute('color', lc); selLines.visible = linhas.length > 0;
    threadMat.opacity = ativo ? 0.07 : 0.32;
    ring.visible = sel !== -1 && !!notePos[sel];
    if (ring.visible) { ringGeom.getAttribute('position').setXYZ(0, notePos[sel].x, notePos[sel].y, notePos[sel].z); ringGeom.getAttribute('position').needsUpdate = true; }
    sujo = true; pedir();
  }
  function atualizarCamera() {
    cam.phi = Math.min(1.62, Math.max(0.3, cam.phi));
    cam.dist = Math.min(casa.dist * 2.4, Math.max(casa.dist * 0.22, cam.dist));
    camera.position.set(cam.target.x + cam.dist * Math.sin(cam.phi) * Math.cos(cam.theta), cam.target.y + cam.dist * Math.cos(cam.phi), cam.target.z + cam.dist * Math.sin(cam.phi) * Math.sin(cam.theta));
    camera.lookAt(cam.target);
  }
  function medir() {
    const r = root.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false); camera.aspect = W / H;
    // Desloca o centro da imagem para o meio do espaço entre os painéis.
    const { esq, dir } = A.margens(W), desloc = (esq - dir) / 2; root.style.setProperty('--dir', (dir + 8) + 'px'); root.style.setProperty('--esq', (esq + 12) + 'px'); root.classList.toggle('ab-apertado', W - esq - dir < 640);
    camera.setViewOffset(W, H, -desloc, 0, W, H);
    camera.updateProjectionMatrix();
    uniforms.uScale.value = H * renderer.getPixelRatio() / 95;
    sujo = true;
  }
  let arrastando = false, girando = !reduz, ultimo = 0, hover = -1;
  function quadro(now) {
    raf = 0; if (!ligado) return;
    let continuar = false;
    if (tCresce) { const p = Math.min(1, (now - tCresce) / 2600); uniforms.uGrow.value = p * 1.2; sujo = true; if (p < 1) continuar = true; else tCresce = 0; }
    if (girando && !arrastando && now - ultimo > 2500) { cam.theta += 0.0016; sujo = true; continuar = true; }
    if (sujo) { atualizarCamera(); renderer.render(scene, camera); posicionarRotulos(); sujo = false; }
    if (continuar) pedir();
  }
  function pedir() { if (!raf && ligado) raf = requestAnimationFrame(quadro); }
  function notaPerto(x, y, raio) {
    let melhor = -1, d = raio * raio;
    notePos.forEach((p, i) => {
      if (!p || A.state.ocultas.has(N[i][A.PASTA])) return;
      const [sx, sy, sz] = toScreen(p); if (sz >= 1) return;
      const k = (sx - x) * (sx - x) + (sy - y) * (sy - y); if (k < d) { d = k; melhor = i; }
    });
    return melhor;
  }
  function ligarMouse() {
    const cv = renderer.domElement; let x0 = 0, y0 = 0, mov = 0;
    cv.addEventListener('pointerdown', (e) => { arrastando = true; x0 = e.clientX; y0 = e.clientY; mov = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      const b = root.getBoundingClientRect();
      if (arrastando) {
        const dx = e.clientX - x0, dy = e.clientY - y0; mov += Math.abs(dx) + Math.abs(dy); x0 = e.clientX; y0 = e.clientY;
        cam.theta += dx * 0.006; cam.phi -= dy * 0.006; ultimo = performance.now(); sujo = true; pedir(); A.tip(0, 0, ''); return;
      }
      const i = notaPerto(e.clientX - b.left, e.clientY - b.top, 12);
      if (i !== hover) { hover = i; cv.style.cursor = i !== -1 ? 'pointer' : 'grab'; }
      A.tip(e.clientX, e.clientY, i !== -1 ? A.tipNota(i) : '');
    });
    cv.addEventListener('pointerup', (e) => {
      arrastando = false; ultimo = performance.now();
      if (mov > 5) return;
      const b = root.getBoundingClientRect(), i = notaPerto(e.clientX - b.left, e.clientY - b.top, 14);
      if (i !== -1) A.select(A.state.sel === i ? -1 : i); else if (A.state.sel !== -1 || A.state.pasta !== -1 || A.state.achado) { A.state.pasta = -1; A.state.achado = null; A.select(-1); }
    });
    cv.addEventListener('mouseleave', () => A.tip(0, 0, ''));
    cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.0012); ultimo = performance.now(); sujo = true; pedir(); }, { passive: false });
    cv.addEventListener('dblclick', (e) => {
      const b = root.getBoundingClientRect(), i = notaPerto(e.clientX - b.left, e.clientY - b.top, 14);
      if (i !== -1) return A.abrir(i);
      Object.assign(cam, { theta: casa.theta, phi: casa.phi, dist: casa.dist }); cam.target.copy(casa.target); sujo = true; pedir();
    });
  }

  A.on(() => { if (montado) { if (ligado) medir(); aplicarMarcas(); } });
  A.view('arvore', {
    show() {
      ligado = true;
      const primeira = !montado;
      if (!montado) montar();
      medir(); aplicarMarcas();
      if (primeira && !reduz) tCresce = performance.now();
      A.caption(A.tr('O mesmo grafo em 3D: camadas e ligações', 'The same graph in 3D: layers and links'));
      A.legend(A.tr('<span><i style="background:#9fdcef"></i>tronco: a área de que as outras mais dependem</span><span><i style="background:#a78bfa"></i>galho: a ligação mais forte de cada área</span><span><i style="background:linear-gradient(90deg,#fb923c,#22d3ee)"></i>fio: as outras ligações entre áreas</span><span><i style="background:#7dd3fc"></i>anel: o Atlas 2D deitado no chão</span><span>arraste gira · roda aproxima · duplo clique volta</span>', '<span><i style="background:#9fdcef"></i>trunk: the area the others depend on most</span><span><i style="background:#a78bfa"></i>branch: each area\'s strongest link</span><span><i style="background:linear-gradient(90deg,#fb923c,#22d3ee)"></i>thread: the other links between areas</span><span><i style="background:#7dd3fc"></i>ring: the 2D Atlas lying on the ground</span><span>drag to turn · wheel to zoom · double click resets</span>'));
      sujo = true; pedir();
    },
    hide() { ligado = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    resize() { if (montado) { medir(); pedir(); } },
    focar(i) { if (notePos[i]) { cam.target.copy(notePos[i]); cam.dist = casa.dist * 0.55; sujo = true; pedir(); } },
  });
})();

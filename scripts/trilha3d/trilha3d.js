// Trajetória em 3D: uma maquete low-poly em que o Alexandre anda por uma estrada, da formação em
// Minas Gerais até a Sanofi em São Paulo, passando por uma praça com os projetos abertos e terminando
// no "próximo passo" (contato). Cada parada abre um cartão com cargo, o que foi feito, projetos e
// certificados com imagem.
//
// Fonte deste arquivo: scripts/trilha3d/trilha3d.js. O site usa a versão empacotada e minificada
// em assets/js/trilha3d.js (Three.js embutido, sem CDN, para respeitar a CSP). Para gerar de novo:
//   cd scripts/trilha3d && npm install && npm run build
// Depende de main.js (LANG, REDUCE), carregado antes, e dos elementos de trajetoria-3d(-en).html.
import * as THREE from 'three';
import { DADOS } from './dados.js';

(function trilha3d() {
  const raiz = document.querySelector(".t3d");
  if (!raiz) return;
  const EN = typeof LANG !== 'undefined' ? LANG === 'en' : document.documentElement.lang.startsWith('en');
  const MENOS_MOV = typeof REDUCE !== 'undefined' ? REDUCE : matchMedia('(prefers-reduced-motion: reduce)');
  const D = EN ? DADOS.en : DADOS.pt;
  const BASE = raiz.dataset.base || '';
  const canvas = raiz.querySelector('canvas');

  // ---------- WebGL disponível?
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    raiz.classList.add('t3d-sem-webgl');
    return;
  }
  const MOBILE = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog(0x0b1622, 46, 95);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 260);

  // ---------- luz: fim de tarde, sol quente e céu frio
  cena.add(new THREE.HemisphereLight(0xcfe0ff, 0x1b2a4a, 1.25));
  const sol = new THREE.DirectionalLight(0xffe2b8, 2.6);
  sol.position.set(-18, 34, 22);
  sol.castShadow = true;
  sol.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.03;
  const sc = sol.shadow.camera;
  sc.left = -26; sc.right = 26; sc.top = 20; sc.bottom = -20; sc.near = 1; sc.far = 110;
  cena.add(sol, sol.target);
  const preenchimento = new THREE.DirectionalLight(0x8fa8ff, 0.55);
  preenchimento.position.set(30, 18, -20);
  cena.add(preenchimento);

  // ---------- materiais compartilhados
  const mats = {};
  const mat = (cor, o) => {
    const k = cor + JSON.stringify(o || {});
    if (!mats[k]) mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.72, metalness: 0 }, o || {}));
    return mats[k];
  };
  const brilho = (cor, intens) => mat(cor, { emissive: cor, emissiveIntensity: intens == null ? 1.2 : intens, roughness: 0.4 });
  const COR = {
    navy: 0x0f1c2c, navy2: 0x16283d, navy3: 0x21384f, laranja: 0xf08a24, teal: 0x3cc4a0,
    creme: 0xfff6e9, aco: 0xc9d3dd, asfalto: 0x2a3446, meioFio: 0x55657c, pele: 0xe8c3a0,
    cabelo: 0x1a1a1f, janela: 0xffd58a, vidro: 0x7fc6ff,
  };

  // ---------- geometrias: caixa com cantos arredondados (nada de cubo cru)
  const geos = {};
  function caixa(w, h, d, r) {
    r = Math.min(r == null ? 0.08 : r, w / 2 - 0.001, d / 2 - 0.001, h / 2 - 0.001);
    const k = [w, h, d, r].map(v => v.toFixed(3)).join('x');
    if (geos[k]) return geos[k];
    const s = new THREE.Shape();
    const x = -w / 2 + r, y = -d / 2 + r, ww = w - 2 * r, dd = d - 2 * r;
    s.moveTo(x, y);
    s.lineTo(x + ww, y); s.absarc(x + ww, y, r, -Math.PI / 2, 0);
    s.lineTo(x + ww + r, y + dd); s.absarc(x + ww, y + dd, r, 0, Math.PI / 2);
    s.lineTo(x, y + dd + r); s.absarc(x, y + dd, r, Math.PI / 2, Math.PI);
    s.lineTo(x - r, y); s.absarc(x, y, r, Math.PI, Math.PI * 1.5);
    const bev = Math.min(r, h / 4);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 2, curveSegments: 4 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bev, 0);
    g.computeBoundingBox();
    const bb = g.boundingBox;
    g.translate(0, -bb.min.y, 0); // base em y = 0
    g.computeVertexNormals();
    geos[k] = g;
    return g;
  }
  function malha(geo, material, x, y, z, pai, sombra) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = sombra !== false;
    m.receiveShadow = true;
    if (pai) pai.add(m);
    return m;
  }
  const bloco = (pai, w, h, d, cor, x, y, z, r) => malha(caixa(w, h, d, r), typeof cor === 'number' ? mat(cor) : cor, x, y, z, pai);
  // prisma: triângulo (base b, altura h, pico deslocado em px) extrudado em profundidade d, base em y = 0
  function prisma(pai, b, h, d, cor, x, y, z, px) {
    const s = new THREE.Shape();
    s.moveTo(-b / 2, 0); s.lineTo(b / 2, 0); s.lineTo(px == null ? 0 : px, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return malha(g, typeof cor === 'number' ? mat(cor, { flatShading: true }) : cor, x, y, z, pai);
  }
  const cil = (pai, rt, rb, h, cor, x, y, z, seg) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg || 24);
    g.translate(0, h / 2, 0);
    return malha(g, typeof cor === 'number' ? mat(cor) : cor, x, y, z, pai);
  };

  // ---------- texturas desenhadas em canvas (letreiros, chão, nomes dos estados)
  const carregadas = [];
  function letreiro(desenho, w, h, fundo) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const pintar = img => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = fundo || '#ffffff';
      const r = Math.min(w, h) * 0.14;
      g.beginPath(); g.roundRect(0, 0, w, h, r); g.fill();
      desenho(g, w, h, img);
      tex.needsUpdate = true;
    };
    return { tex, pintar };
  }
  function letreiroLogo(src, w, h, fundo, margem) {
    const L = letreiro((g, W, H, img) => {
      if (!img) return;
      const m = margem == null ? 0.12 : margem;
      const s = Math.min(W * (1 - 2 * m) / img.width, H * (1 - 2 * m) / img.height);
      g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
    }, w, h, fundo);
    L.pintar(null);
    const img = new Image();
    carregadas.push(new Promise(ok => {
      img.onload = () => { L.pintar(img); ok(); };
      img.onerror = ok;
    }));
    img.src = BASE + src;
    return L.tex;
  }
  function letreiroTexto(texto, w, h, cor, fundo, fonte) {
    const L = letreiro((g, W, H) => {
      g.fillStyle = cor;
      g.font = fonte || ('700 ' + Math.round(H * 0.56) + 'px "Barlow Condensed", "Barlow", sans-serif');
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(texto, W / 2, H / 2 + H * 0.03);
    }, w, h, fundo);
    L.pintar();
    if (document.fonts) document.fonts.ready.then(() => L.pintar());
    return L.tex;
  }
  function placa(pai, tex, w, h, x, y, z, rotY) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
    m.position.set(x, y, z);
    if (rotY) m.rotation.y = rotY;
    pai.add(m);
    // moldura atrás, para a placa não parecer um papel solto
    bloco(pai, w + 0.14, h + 0.14, 0.1, COR.navy, x, y - h / 2 - 0.07, z - 0.07, 0.04).rotation.y = rotY || 0;
    return m;
  }

  // ---------- o tabuleiro: ilha flutuante com Minas Gerais à esquerda e São Paulo à direita
  const X0 = -40, X1 = 46, Z0 = -15, Z1 = 12;
  const ilha = new THREE.Group();
  cena.add(ilha);
  const W = X1 - X0, P = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
  bloco(ilha, W, 1.4, P, COR.navy2, CX, -1.4, CZ, 1.2);
  bloco(ilha, W - 1.2, 1.6, P - 1.2, COR.navy, CX, -2.9, CZ, 1.0);

  function texturaChao(tom, linha) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = tom; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = linha; g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const FRONTEIRA = 3.5; // x da divisa entre MG e SP
  function chao(x0, x1, tom, linha) {
    const t = texturaChao(tom, linha);
    t.repeat.set((x1 - x0) / 4, (P - 1) / 4);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, P - 1), mat(0xffffff, { map: t, roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, 0.002, CZ);
    m.receiveShadow = true;
    ilha.add(m);
  }
  chao(X0 + 0.5, FRONTEIRA, '#1d3b3a', '#24504c');
  chao(FRONTEIRA, X1 - 0.5, '#1b2f4a', '#25406a');
  // divisa tracejada, em laranja
  for (let z = Z0 + 1.2; z < Z1 - 1; z += 1.1) bloco(ilha, 0.12, 0.05, 0.6, brilho(COR.laranja, 0.9), FRONTEIRA, 0.0, z, 0.02);
  function nomeEstado(texto, x, z) {
    const tex = letreiroTexto(texto, 1024, 128, 'rgba(255,255,255,.22)', 'rgba(0,0,0,0)', '700 92px "Barlow Condensed", sans-serif');
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.01, z);
    ilha.add(m);
  }
  nomeEstado(EN ? 'MINAS GERAIS' : 'MINAS GERAIS', -27, 9.8);
  nomeEstado(EN ? 'SÃO PAULO' : 'SÃO PAULO', 28, 9.8);

  // ---------- a estrada
  const PTS = [[-38, 6], [-31, 5.5], [-25, 2.5], [-19, 1], [-13, 3], [-7, 4.5], [-1, 3], [4, 1], [10, 2.5], [15, 4], [20, 2.5],
    [25, 1], [30, 3], [35, 4], [40, 2.5], [44, 1.5]];
  const curva = new THREE.CatmullRomCurve3(PTS.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'catmullrom', 0.5);
  const COMP = curva.getLength();
  (function estrada() {
    const N = 400, L = 1.35;
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curva.getPointAt(u), t = curva.getTangentAt(u);
      const n = new THREE.Vector3(-t.z, 0, t.x).normalize();
      pos.push(p.x + n.x * L, 0.03, p.z + n.z * L, p.x - n.x * L, 0.03, p.z - n.z * L);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat(COR.asfalto, { roughness: 0.95, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    ilha.add(m);
    // meio-fio e faixa central tracejada, instanciados
    const nFaixa = Math.floor(COMP / 1.4);
    const faixa = new THREE.InstancedMesh(caixa(0.55, 0.03, 0.12, 0.02), brilho(0xffb25c, 0.8), nFaixa);
    const nGuia = Math.floor(COMP / 0.7) * 2;
    const guia = new THREE.InstancedMesh(caixa(0.62, 0.12, 0.16, 0.04), mat(COR.meioFio), nGuia);
    const o = new THREE.Object3D();
    for (let i = 0; i < nFaixa; i++) {
      const u = (i + 0.5) / nFaixa, p = curva.getPointAt(u), t = curva.getTangentAt(u);
      o.position.set(p.x, 0.035, p.z);
      o.rotation.set(0, Math.atan2(-t.z, t.x), 0);
      o.updateMatrix(); faixa.setMatrixAt(i, o.matrix);
    }
    let k = 0;
    for (let i = 0; i < nGuia / 2; i++) {
      const u = (i + 0.5) / (nGuia / 2), p = curva.getPointAt(u), t = curva.getTangentAt(u);
      const n = new THREE.Vector3(-t.z, 0, t.x).normalize();
      for (const lado of [1, -1]) {
        o.position.set(p.x + n.x * (L + 0.08) * lado, 0, p.z + n.z * (L + 0.08) * lado);
        o.rotation.set(0, Math.atan2(-t.z, t.x), 0);
        o.updateMatrix(); guia.setMatrixAt(k++, o.matrix);
      }
    }
    guia.receiveShadow = true;
    ilha.add(faixa, guia);
  })();

  // pontos da estrada usados para afastar árvores e postes
  const amostras = curva.getSpacedPoints(300);
  const longeDaEstrada = (x, z, d) => amostras.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > d * d);
  const uMaisPerto = (x, z) => {
    let mel = 0, dm = Infinity;
    amostras.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < dm) { dm = d; mel = i; } });
    return mel / (amostras.length - 1);
  };

  // ---------- peças de cenário
  function janelasNaFachada(pai, w, h, x, y, z, cols, linhas, rotY, acesas) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY || 0;
    const cw = w / cols, ch = h / linhas;
    for (let r = 0; r < linhas; r++) for (let c = 0; c < cols; c++) {
      const on = acesas == null ? ((r * 7 + c * 3) % 5) > 1 : acesas;
      bloco(g, cw * 0.62, ch * 0.6, 0.06, on ? brilho(COR.janela, 0.9) : mat(0x2a3b55, { roughness: 0.3, metalness: 0.2 }), -w / 2 + cw * (c + 0.5), ch * (r + 0.2), 0, 0.02);
    }
    pai.add(g);
    return g;
  }
  function arvore(pai, x, z, s, var_) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    cil(g, 0.09, 0.13, 0.7, 0x6b4a33, 0, 0, 0, 8);
    const cores = [0x2fa37a, 0x3cc4a0, 0x23866a];
    const copa = var_ % 2
      ? new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 7), mat(cores[var_ % 3], { flatShading: true }))
      : new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), mat(cores[var_ % 3], { flatShading: true }));
    copa.position.y = var_ % 2 ? 1.35 : 1.15;
    copa.castShadow = true;
    g.add(copa);
    pai.add(g);
  }
  function poste(pai, x, z) {
    cil(pai, 0.05, 0.07, 2.3, COR.navy3, x, 0, z, 10);
    bloco(pai, 0.5, 0.08, 0.14, COR.navy3, x + 0.2, 2.25, z, 0.03);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), brilho(COR.janela, 2.2));
    lamp.position.set(x + 0.4, 2.18, z);
    pai.add(lamp);
  }
  function caixote(pai, x, z, n) {
    bloco(pai, 1.1, 0.16, 1.1, 0x8a6a4a, x, 0, z, 0.03);
    for (let i = 0; i < n; i++) bloco(pai, 0.48, 0.42, 0.48, 0xc98f5a, x - 0.26 + (i % 2) * 0.52, 0.16 + Math.floor(i / 4) * 0.44, z - 0.26 + (Math.floor(i / 2) % 2) * 0.52, 0.05);
  }

  // ---------- os prédios, um por parada. Cada um é montado com várias peças.
  const PREDIOS = {
    formacao(g) {           // universidade: prédio clássico, colunas e frontão
      bloco(g, 6.2, 0.4, 3.6, 0xd9d2c3, 0, 0, 0, 0.1);
      bloco(g, 5.6, 2.4, 3.0, 0xf1ebdf, 0, 0.4, -0.1, 0.12);
      for (let i = 0; i < 6; i++) cil(g, 0.14, 0.16, 2.1, 0xffffff, -2.25 + i * 0.9, 0.4, 1.5, 14);
      bloco(g, 6.0, 0.3, 3.5, 0xe6dfd1, 0, 2.6, 0, 0.08);
      prisma(g, 6.0, 1.35, 3.5, 0xe9e2d4, 0, 2.9, 0);
      janelasNaFachada(g, 4.6, 1.6, 0, 0.75, 1.36, 6, 2, 0, false);
      for (let i = 0; i < 3; i++) bloco(g, 3.2 - i * 0.4, 0.14, 0.4, 0xcfc7b6, 0, i * 0.14, 2.0 + 0.4 - i * 0.2, 0.03);
      placa(g, letreiroLogo('assets/img/ufmg.png', 512, 224, '#ffffff'), 1.5, 0.66, 0, 3.0, 1.82);
      return 4.8;
    },
    funed(g) {              // laboratório de tijolinho com letreiro vermelho
      bloco(g, 5.0, 0.3, 3.4, 0xb9a79a, 0, 0, 0, 0.08);
      bloco(g, 4.6, 3.0, 3.0, 0xe39a82, 0, 0.3, 0, 0.1);
      bloco(g, 4.8, 0.25, 3.2, 0xf6efe6, 0, 3.3, 0, 0.06);
      janelasNaFachada(g, 3.8, 2.4, 0, 0.55, 1.52, 5, 2, 0, true);
      bloco(g, 1.0, 1.4, 0.3, 0x6f3b2c, 0, 0.3, 1.5, 0.05);
      cil(g, 0.3, 0.3, 0.9, COR.aco, 1.5, 3.55, -0.6, 16);
      const tampa = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(COR.aco, { metalness: 0.5, roughness: 0.35 }));
      tampa.position.set(1.5, 4.45, -0.6); g.add(tampa);
      placa(g, letreiroTexto('FUNED', 512, 192, '#ffffff', '#d7262f'), 2.2, 0.82, -0.4, 4.45, 0.6);
      return 5.0;
    },
    abbott(g) {             // prédio de vidro com moldura branca
      bloco(g, 5.2, 0.3, 3.6, 0xcbd6e2, 0, 0, 0, 0.08);
      const vidro = mat(COR.vidro, { roughness: 0.15, metalness: 0.3, emissive: 0x1c5d9a, emissiveIntensity: 0.55 });
      bloco(g, 3.4, 3.2, 3.0, vidro, -0.7, 0.3, 0, 0.08);
      for (let i = 1; i < 4; i++) bloco(g, 3.5, 0.1, 3.1, 0xffffff, -0.7, 0.3 + i * 0.8, 0, 0.03);
      bloco(g, 1.6, 4.2, 1.6, 0xf2f6fa, 1.6, 0.3, 0.5, 0.1);
      janelasNaFachada(g, 1.2, 3.4, 1.6, 0.7, 1.32, 2, 4, 0, true);
      bloco(g, 3.6, 0.2, 3.2, 0xffffff, -0.7, 3.5, 0, 0.06);
      placa(g, letreiroLogo('assets/img/abbott.png', 512, 256, '#ffffff'), 1.9, 0.95, -0.7, 4.25, 0.4);
      return 4.9;
    },
    hypera(g) {             // fábrica com telhado em serra, tanques e chaminé
      bloco(g, 6.4, 0.3, 4.0, 0xa9b3bf, 0, 0, 0, 0.08);
      bloco(g, 5.8, 2.2, 3.4, 0xd5dbe2, -0.2, 0.3, 0, 0.1);
      // telhado em serra: dentes virados para o mesmo lado, com faixa de vidro na face vertical
      for (let i = 0; i < 4; i++) {
        const dente = prisma(g, 1.4, 0.75, 3.3, 0x8e9aa8, -2.25 + i * 1.4, 2.5, 0, 0.7);
        dente.castShadow = true;
        bloco(g, 0.06, 0.6, 3.1, mat(COR.vidro, { emissive: 0x1c5d9a, emissiveIntensity: 0.6, roughness: 0.2 }), -2.25 + i * 1.4 + 0.68, 2.52, 0, 0.02);
      }
      janelasNaFachada(g, 4.6, 1.4, -0.2, 0.6, 1.72, 6, 2, 0, true);
      bloco(g, 1.4, 1.5, 0.2, 0x5a6779, -2.0, 0.3, 1.75, 0.04);
      for (const [x, z] of [[2.7, -1.0], [2.7, 0.6]]) {
        cil(g, 0.55, 0.55, 2.4, 0x9fe3cf, x, 0.3, z, 20);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7fd3bd));
        dome.position.set(x, 2.7, z); dome.castShadow = true; g.add(dome);
        for (let k = 0; k < 2; k++) {
          const anel = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 6, 24), mat(COR.aco, { metalness: 0.5 }));
          anel.rotation.x = Math.PI / 2; anel.position.set(x, 1.0 + k * 0.9, z); g.add(anel);
        }
      }
      cil(g, 0.22, 0.28, 4.6, 0xb04a3a, -2.6, 0.3, -1.2, 14);
      placa(g, letreiroLogo('assets/img/brainfarma-hypera-pharma.png', 640, 200, '#ffffff', 0.08), 2.6, 0.8, -0.6, 3.75, 1.75);
      return 5.4;
    },
    hering(g) {             // loja com vitrine e toldo listrado
      bloco(g, 5.0, 0.3, 3.4, 0xb8bfc9, 0, 0, 0, 0.08);
      bloco(g, 4.6, 2.6, 3.0, 0xf4f1ec, 0, 0.3, 0, 0.1);
      bloco(g, 3.8, 1.5, 0.12, mat(COR.vidro, { roughness: 0.1, metalness: 0.3, emissive: 0xffcf8a, emissiveIntensity: 0.55 }), 0, 0.45, 1.5, 0.03);
      for (let i = 0; i < 8; i++) {
        const faixa = bloco(g, 0.5, 0.08, 1.1, i % 2 ? 0xffffff : COR.laranja, -1.75 + i * 0.5, 2.05, 1.95, 0.02);
        faixa.rotation.x = 0.35;
      }
      // manequins e araras na vitrine
      for (let i = 0; i < 3; i++) {
        cil(g, 0.1, 0.12, 0.8, [0xf08a24, 0x3cc4a0, 0x2f6fbf][i], -1.1 + i * 1.1, 0.45, 1.1, 10);
        const cab = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(0xe9e4dc)); cab.position.set(-1.1 + i * 1.1, 1.35, 1.1); g.add(cab);
      }
      placa(g, letreiroHering(), 2.4, 0.8, 0, 3.4, 0.6);
      return 4.3;
    },
    sanofi(g) {             // torre de escritório, janelas acesas e topo laranja
      bloco(g, 4.4, 0.3, 4.0, 0xb7c1cd, 0, 0, 0, 0.08);
      bloco(g, 3.2, 7.2, 3.0, 0x8e9bab, 0, 0.3, 0, 0.12);
      for (const lado of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const prof = lado === 0 || lado === Math.PI ? 1.52 : 1.62;
        const larg = lado === 0 || lado === Math.PI ? 2.7 : 2.5;
        janelasNaFachada(g, larg, 6.4, Math.sin(lado) * prof, 0.6, Math.cos(lado) * prof, 4, 9, lado);
      }
      bloco(g, 3.4, 0.25, 3.2, 0xd2d9e1, 0, 7.5, 0, 0.06);
      bloco(g, 1.6, 0.6, 1.4, COR.laranja, 0, 7.75, 0, 0.1);
      cil(g, 0.04, 0.04, 1.4, COR.aco, 1.1, 7.75, -1.0, 6);
      placa(g, letreiroLogo('assets/img/sanofi.png', 512, 256, '#ffffff'), 2.2, 1.0, 0, 9.2, 0.2);
      return 10.2;
    },
    praca(g) {              // praça com telões mostrando a prévia de cada projeto
      const disco = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.7, 0.2, 48), mat(0x2b3f5a, { roughness: 0.85 }));
      disco.position.y = 0.1; disco.receiveShadow = true; g.add(disco);
      const anel = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.06, 8, 72), brilho(COR.teal, 0.9));
      anel.rotation.x = Math.PI / 2; anel.position.y = 0.21; g.add(anel);
      const projs = D.praca;
      g.userData.teloes = [];
      projs.forEach((p, i) => {
        // duas fileiras em arco, todas viradas para quem chega pela estrada
        const fila = i % 2, col = Math.floor(i / 2), nCol = Math.ceil(projs.length / 2);
        const x = (col - (nCol - 1) / 2) * 2.3 + (fila ? 1.15 : 0) - 0.55;
        const z = fila ? -2.6 : -0.6;
        const t = new THREE.Group();
        t.position.set(x, fila ? 0.75 : 0.2, z);
        t.rotation.y = Math.atan2(-x * 0.6, 10 - z);
        cil(t, 0.06, 0.08, 1.4, COR.navy3, 0, fila ? -0.55 : 0, 0, 10);
        bloco(t, 1.95, 1.25, 0.14, COR.navy, 0, 1.25, 0, 0.06);
        const tex = letreiroLogo(p.img, 640, 400, '#0f1c2c', 0.0);
        const tela = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.12), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.4 }));
        tela.position.set(0, 1.87, 0.08);
        tela.userData.link = p.href;
        t.add(tela);
        g.userData.teloes.push(tela);
        g.add(t);
      });
      return 3.6;
    },
    proximo(g) {            // portal laranja: o próximo passo
      bloco(g, 3.4, 0.25, 2.0, 0x2b3f5a, 0, 0, 0, 0.08);
      const arco = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.2, 14, 40, Math.PI), brilho(COR.laranja, 1.3));
      arco.position.set(0, 1.6, 0); arco.castShadow = true; g.add(arco);
      cil(g, 0.2, 0.2, 1.6, brilho(COR.laranja, 1.3), -1.35, 0.0, 0, 16);
      cil(g, 0.2, 0.2, 1.6, brilho(COR.laranja, 1.3), 1.35, 0.0, 0, 16);
      const veu = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffb25c, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
      veu.position.set(0, 1.6, 0); g.add(veu);
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.6), new THREE.MeshBasicMaterial({ color: 0xffb25c, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
      quad.position.set(0, 0.8, 0); g.add(quad);
      g.userData.anima = arco;
      placa(g, letreiroTexto(EN ? 'NEXT STEP' : 'PRÓXIMO PASSO', 768, 160, '#0f1c2c', '#ffb25c'), 2.6, 0.54, 0, 3.6, 0.2);
      return 4.2;
    },
  };
  function letreiroHering() {
    const L = letreiro((g, W, H) => {
      g.save();
      g.translate(H * 0.55, H / 2); g.scale(H / 26, H / 26);
      g.fillStyle = '#1f6fd1';
      for (const ang of [0.5, -0.5]) {
        g.save(); g.rotate(ang);
        g.beginPath();
        const p = new Path2D('M-10 0Q-3 -5.2 5 -1.2L9 -4.2 8 0 9 4.2 5 1.2Q-3 5.2 -10 0Z');
        g.fill(p);
        g.restore();
      }
      g.restore();
      g.fillStyle = '#1f6fd1';
      g.font = '700 ' + Math.round(H * 0.5) + 'px "Barlow Condensed", sans-serif';
      g.textBaseline = 'middle';
      g.fillText('HERING', H * 1.15, H / 2 + H * 0.03);
    }, 640, 200, '#ffffff');
    L.pintar();
    if (document.fonts) document.fonts.ready.then(() => L.pintar());
    return L.tex;
  }

  // ---------- paradas: prédio atrás da estrada (para a câmera nunca ficar tapada)
  const paradas = D.paradas.map((p, i) => {
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = p.rot || 0;
    const altura = PREDIOS[p.predio](g);
    g.userData.i = i;
    ilha.add(g);
    const u = uMaisPerto(p.x, p.z + 5.2);
    return Object.assign({}, p, { grupo: g, altura, u });
  });

  // ---------- árvores, postes e caixotes, longe da estrada e dos prédios
  (function vegetacao() {
    let semente = 20261209;
    const rnd = () => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646;
    let n = 0;
    for (let tent = 0; tent < 900 && n < 95; tent++) {
      const x = X0 + 2 + rnd() * (W - 4), z = Z0 + 1.6 + rnd() * (P - 3.2);
      if (!longeDaEstrada(x, z, 2.3)) continue;
      if (paradas.some(p => Math.abs(p.x - x) < 4.2 && Math.abs(p.z - z) < 3.4)) continue;
      if (Math.abs(x - FRONTEIRA) < 0.5) continue;
      if (z > 8.8 && (Math.abs(x + 27) < 8.5 || Math.abs(x - 28) < 8.5)) continue; // deixa os nomes dos estados à mostra
      arvore(ilha, x, z, 0.75 + rnd() * 0.55, n);
      n++;
    }
    for (let i = 0; i < 16; i++) {
      const u = (i + 0.5) / 16, p = curva.getPointAt(u), t = curva.getTangentAt(u);
      const nx = t.z, nz = -t.x; // lado de trás da estrada
      const x = p.x + nx * 2.1, z = p.z + nz * 2.1;
      if (paradas.some(q => Math.abs(q.x - x) < 3.6 && Math.abs(q.z - z) < 3)) continue;
      poste(ilha, x, z);
    }
    const hyp = paradas.find(p => p.id === 'hypera');
    if (hyp) { caixote(ilha, hyp.x + 4.4, hyp.z + 0.8, 6); caixote(ilha, hyp.x + 4.4, hyp.z - 1.0, 4); }
    const her = paradas.find(p => p.id === 'hering');
    if (her) caixote(ilha, her.x - 3.6, her.z + 0.6, 3);
  })();

  // ---------- o Alexandre: um bonequinho com camisa azul-marinho, crachá laranja e óculos
  const boneco = new THREE.Group();
  const corpo = new THREE.Group();
  boneco.add(corpo);
  const quadril = 0.82;
  const perna = lado => {
    const pv = new THREE.Group(); pv.position.set(lado * 0.15, quadril, 0);
    bloco(pv, 0.22, 0.78, 0.26, 0x26354d, 0, -0.78, 0, 0.08);
    bloco(pv, 0.24, 0.12, 0.36, 0x101820, 0, -0.84, 0.05, 0.05);
    corpo.add(pv); return pv;
  };
  const pernaE = perna(-1), pernaD = perna(1);
  bloco(corpo, 0.56, 0.72, 0.34, 0x22406a, 0, quadril - 0.04, 0, 0.12);
  bloco(corpo, 0.12, 0.16, 0.03, brilho(COR.laranja, 0.6), 0.14, quadril + 0.42, 0.17, 0.02);
  const braco = lado => {
    const pv = new THREE.Group(); pv.position.set(lado * 0.36, quadril + 0.62, 0);
    bloco(pv, 0.16, 0.62, 0.2, 0x22406a, 0, -0.62, 0, 0.07);
    const mao = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mat(COR.pele)); mao.position.y = -0.66; pv.add(mao);
    corpo.add(pv); return pv;
  };
  const bracoE = braco(-1), bracoD = braco(1);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14), mat(COR.pele));
  cabeca.position.y = quadril + 0.98; cabeca.castShadow = true; corpo.add(cabeca);
  const cabelo = new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(COR.cabelo));
  cabelo.position.set(0, quadril + 1.0, -0.02); cabelo.rotation.x = -0.25; corpo.add(cabelo);
  for (const lado of [-1, 1]) {
    const lente = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 16), mat(0x111111));
    lente.position.set(lado * 0.1, quadril + 0.99, 0.25); corpo.add(lente);
  }
  bloco(corpo, 0.1, 0.02, 0.02, 0x111111, 0, quadril + 0.99, 0.25, 0.005);
  boneco.scale.setScalar(1.15);
  boneco.traverse(o => { if (o.isMesh) o.castShadow = true; });
  ilha.add(boneco);
  const sombraBoneco = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
  sombraBoneco.rotation.x = -Math.PI / 2; sombraBoneco.position.y = 0.045;
  ilha.add(sombraBoneco);

  // ---------- rótulos HTML que acompanham cada prédio
  const camadaRotulos = raiz.querySelector('.t3d-rotulos');
  paradas.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 't3d-rotulo';
    const nome = document.createElement('b'); nome.textContent = p.rotulo;
    const ano = document.createElement('span'); ano.textContent = p.ano;
    b.append(nome, ano);
    b.addEventListener('click', () => irPara(i));
    camadaRotulos.appendChild(b);
    p.elRotulo = b;
  });

  // ---------- painel lateral (ou de baixo, no celular) com o conteúdo da parada
  const painel = raiz.querySelector('.t3d-painel');
  const passos = raiz.querySelector('.t3d-passos');
  const btnAnt = raiz.querySelector('[data-t3d="ant"]');
  const btnProx = raiz.querySelector('[data-t3d="prox"]');
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const link = (href, txt, cls) => { const a = el('a', cls, txt); a.href = BASE + href; return a; };

  paradas.forEach((p, i) => {
    const b = el('button', 't3d-passo');
    b.type = 'button';
    b.append(el('span', '', p.ano), el('b', '', p.rotulo));
    b.addEventListener('click', () => irPara(i));
    passos.appendChild(b);
    p.elPasso = b;
  });

  function montarPainel(p, i) {
    painel.textContent = '';
    const cab = el('div', 't3d-cab');
    if (p.logo) {
      const lg = el('span', 't3d-logo');
      const im = el('img'); im.src = BASE + p.logo; im.alt = ''; im.width = 120; im.height = 60;
      lg.appendChild(im); cab.appendChild(lg);
    }
    const tit = el('div');
    tit.append(el('div', 't3d-org', p.nome), el('div', 't3d-per', [p.periodo, p.uf].filter(Boolean).join(' · ')));
    cab.appendChild(tit);
    painel.appendChild(cab);
    painel.appendChild(el('h2', 't3d-cargo', p.cargo));
    if (p.resumo) painel.appendChild(el('p', 't3d-resumo', p.resumo));
    if (p.destaques && p.destaques.length) {
      painel.appendChild(el('h3', 't3d-sub', D.txt.feito));
      const ul = el('ul', 't3d-lista');
      p.destaques.forEach(d => ul.appendChild(el('li', '', d)));
      painel.appendChild(ul);
    }
    if (p.projetos && p.projetos.length) {
      painel.appendChild(el('h3', 't3d-sub', p.id === 'praca' ? D.txt.abertos : D.txt.projetos));
      const box = el('div', p.id === 'praca' ? 't3d-demos' : 't3d-projs');
      p.projetos.forEach(pr => {
        const a = link(pr.href, '', p.id === 'praca' ? 't3d-demo' : 't3d-proj');
        if (pr.img) { const im = el('img'); im.src = BASE + pr.img; im.alt = ''; im.loading = 'lazy'; im.width = 320; im.height = 200; a.appendChild(im); }
        const tx = el('span'); tx.append(el('b', '', pr.t)); if (pr.d) tx.append(el('small', '', pr.d));
        a.appendChild(tx);
        box.appendChild(a);
      });
      painel.appendChild(box);
    }
    if (p.certificados && p.certificados.length) {
      painel.appendChild(el('h3', 't3d-sub', D.txt.certificados));
      const gal = el('div', 'tl-media t3d-certs');
      p.certificados.forEach(c => {
        if (c.img) {
          const a = el('a'); a.href = BASE + c.img;
          const im = el('img'); im.src = BASE + c.img; im.alt = c.alt || c.t; im.loading = 'lazy'; im.width = 360; im.height = 260;
          a.append(im, el('b', '', c.t), el('span', '', c.d || ''));
          gal.appendChild(a);
        }
      });
      if (gal.children.length) painel.appendChild(gal);
      const semImg = p.certificados.filter(c => !c.img);
      if (semImg.length) {
        const ul = el('ul', 't3d-lista t3d-lista-certs');
        semImg.forEach(c => ul.appendChild(el('li', '', c.t + (c.d ? ': ' + c.d : ''))));
        painel.appendChild(ul);
      }
    }
    if (p.acoes && p.acoes.length) {
      const row = el('div', 't3d-acoes');
      p.acoes.forEach(a => {
        const b = link(a.href, a.t, 'btn ' + (a.primario ? 'btn-primary' : 'btn-ghost'));
        if (a.cv) { b.setAttribute('data-cv', ''); b.href = '#'; }
        if (a.externo) { b.href = a.href; b.target = '_blank'; b.rel = 'noopener'; }
        row.appendChild(b);
      });
      painel.appendChild(row);
    }
    if (p.mais) painel.appendChild(link(p.mais, D.txt.completa, 't3d-mais'));
    painel.scrollTop = 0;
    btnAnt.disabled = i === 0;
    btnProx.disabled = false;
    btnProx.textContent = i === paradas.length - 1 ? D.txt.fim : D.txt.prox;
    paradas.forEach((q, k) => {
      q.elPasso.classList.toggle('on', k === i);
      q.elPasso.setAttribute('aria-current', k === i ? 'step' : 'false');
      q.elRotulo.classList.toggle('on', k === i);
    });
    // no celular a fileira de paradas rola: deixa a atual à vista sem mexer na rolagem da página
    const pb = paradas[i].elPasso;
    passos.scrollTo({ left: pb.offsetLeft - passos.clientWidth / 2 + pb.clientWidth / 2, behavior: MENOS_MOV.matches ? 'auto' : 'smooth' });
    const vivo = raiz.querySelector('.t3d-vivo');
    if (vivo) vivo.textContent = p.nome + ', ' + p.periodo;
  }

  // ---------- caminhar: o boneco segue a curva até a parada escolhida
  let atual = 0, uAgora = paradas[0].u, uAlvo = uAgora, andando = false, passo = 0;
  const alvoCam = new THREE.Vector3(), olharCam = new THREE.Vector3(), camPos = new THREE.Vector3(), camOlhar = new THREE.Vector3();
  function posicionarBoneco(u) {
    const p = curva.getPointAt(u), t = curva.getTangentAt(u);
    boneco.position.set(p.x, 0.035, p.z);
    const dir = Math.sign(uAlvo - uAgora) || 1;
    boneco.rotation.y = Math.atan2(t.x * dir, t.z * dir);
    sombraBoneco.position.set(p.x, 0.045, p.z);
  }
  function irPara(i) {
    i = Math.max(0, Math.min(paradas.length - 1, i));
    atual = i;
    uAlvo = paradas[i].u;
    montarPainel(paradas[i], i);
    if (MENOS_MOV.matches) { uAgora = uAlvo; posicionarBoneco(uAgora); }
    andando = true;
    try { history.replaceState(null, '', '#' + paradas[i].id); } catch (e) { /* sem hash, sem problema */ }
    if (typeof track === 'function') track('trajetoria-3d-parada', { parada: paradas[i].id });
  }
  btnAnt.addEventListener('click', () => irPara(atual - 1));
  btnProx.addEventListener('click', () => { if (atual === paradas.length - 1) irPara(0); else irPara(atual + 1); });
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input, textarea, dialog')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); irPara(atual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(atual - 1); }
  });
  // rolar a roda sobre o mapa também anda (com intervalo, para não pular várias paradas)
  let ultimoGiro = 0;
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const agora = performance.now();
    if (agora - ultimoGiro < 650 || Math.abs(e.deltaY) < 8) return;
    ultimoGiro = agora;
    irPara(atual + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });
  // deslizar no celular
  let x0 = null;
  canvas.addEventListener('pointerdown', e => { x0 = e.clientX; });
  canvas.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { irPara(atual + (dx < 0 ? 1 : -1)); return; }
    clique(e);
  });
  // clicar num prédio ou num telão
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function clique(e) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(paradas.map(p => p.grupo), true);
    if (!hits.length) return;
    const o = hits[0].object;
    if (o.userData.link && atual === paradas.findIndex(p => p.id === 'praca')) { location.href = BASE + o.userData.link; return; }
    let g = o; while (g && g.userData.i == null) g = g.parent;
    if (g) irPara(g.userData.i);
  }
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    canvas.style.cursor = ray.intersectObjects(paradas.map(p => p.grupo), true).length ? 'pointer' : '';
  });

  // ---------- tamanho e enquadramento
  const vista = raiz.querySelector('.t3d-vista');
  let largura = 1, alturaV = 1;
  function redimensionar() {
    largura = vista.clientWidth; alturaV = vista.clientHeight;
    renderer.setSize(largura, alturaV, false);
    camera.aspect = largura / alturaV;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(redimensionar).observe(vista);
  redimensionar();

  // A câmera fica atrás e acima do boneco. Em telas largas, o painel ocupa a direita, então o foco
  // desliza um pouco para a direita da cena; no celular, o painel fica embaixo e o foco sobe.
  function enquadrar(dt, instantaneo) {
    const p = paradas[atual];
    const larga = largura > 900;
    const dist = (larga ? 1 : 1.25) * (1 + Math.max(0, p.altura - 6) * 0.07);
    alvoCam.set(boneco.position.x * 0.55 + p.x * 0.45, 0, boneco.position.z * 0.5 + (p.z + 1.2) * 0.5);
    if (larga) alvoCam.x += 3.2;
    olharCam.copy(alvoCam).add(new THREE.Vector3(0, 1.8 + p.altura * 0.18, 0));
    const pos = new THREE.Vector3(alvoCam.x + 6 * dist, (11 + p.altura * 0.55) * dist, alvoCam.z + 19 * dist);
    const k = instantaneo ? 1 : 1 - Math.exp(-dt * 2.6);
    camPos.lerp(pos, k);
    camOlhar.lerp(olharCam, k);
    camera.position.copy(camPos);
    camera.lookAt(camOlhar);
  }

  const proj = new THREE.Vector3();
  function rotulos() {
    paradas.forEach(p => {
      proj.set(p.x, p.altura + 0.9, p.z).project(camera);
      const vis = proj.z < 1 && proj.x > -1.1 && proj.x < 1.1 && proj.y > -1.1 && proj.y < 1.1;
      p.elRotulo.style.transform = 'translate(-50%, -100%) translate(' + ((proj.x + 1) / 2 * largura).toFixed(1) + 'px,' + ((1 - proj.y) / 2 * alturaV).toFixed(1) + 'px)';
      p.elRotulo.style.visibility = vis ? 'visible' : 'hidden';
    });
  }

  // ---------- laço de animação (pausa quando a aba fica escondida)
  const relogio = new THREE.Clock(); // Timer exige update() manual; o Clock ainda funciona
  let primeiro = true, visivel = true;
  document.addEventListener('visibilitychange', () => { visivel = !document.hidden; if (visivel) relogio.getDelta(); });
  function quadro() {
    requestAnimationFrame(quadro);
    if (!visivel) return;
    const dt = Math.min(relogio.getDelta(), 0.05);
    const t = relogio.elapsedTime;
    if (andando) {
      const vel = 9 / COMP; // 9 unidades por segundo
      const falta = uAlvo - uAgora;
      if (Math.abs(falta) < vel * dt * 1.2 || MENOS_MOV.matches) { uAgora = uAlvo; andando = false; }
      else uAgora += Math.sign(falta) * vel * dt * Math.min(1, 0.35 + Math.abs(falta) * COMP / 6);
      passo += dt * 11;
    }
    posicionarBoneco(uAgora);
    if (!andando) {
      // parado: vira para o prédio e balança de leve
      const p = paradas[atual];
      const alvoRot = Math.atan2(p.x - boneco.position.x, p.z - boneco.position.z);
      boneco.rotation.y = alvoRot;
      passo *= 0.85;
    }
    const s = Math.sin(passo) * (andando ? 0.6 : 0);
    pernaE.rotation.x = s; pernaD.rotation.x = -s;
    bracoE.rotation.x = -s * 0.8; bracoD.rotation.x = s * 0.8;
    corpo.position.y = andando ? Math.abs(Math.cos(passo)) * 0.06 : Math.sin(t * 2) * 0.012;
    const prox = paradas.find(p => p.id === 'proximo');
    if (prox && prox.grupo.userData.anima && !MENOS_MOV.matches) prox.grupo.userData.anima.material.emissiveIntensity = 1.1 + Math.sin(t * 2.4) * 0.35;
    // a sombra do sol acompanha a câmera, para ficar nítida onde se está olhando
    sol.position.set(camOlhar.x - 18, 34, camOlhar.z + 22);
    sol.target.position.set(camOlhar.x, 0, camOlhar.z);
    enquadrar(dt, primeiro);
    primeiro = false;
    renderer.render(cena, camera);
    rotulos();
  }

  // ---------- começo: parada indicada no endereço (#sanofi, por exemplo) ou a primeira
  addEventListener('hashchange', () => {
    const i = paradas.findIndex(p => '#' + p.id === location.hash);
    if (i >= 0 && i !== atual) irPara(i);
  });
  const inicial = Math.max(0, paradas.findIndex(p => '#' + p.id === location.hash));
  atual = inicial; uAgora = uAlvo = paradas[inicial].u;
  posicionarBoneco(uAgora);
  montarPainel(paradas[inicial], inicial);
  raiz.classList.add('t3d-pronto');
  quadro();
  Promise.all(carregadas).then(() => raiz.classList.add('t3d-texturas'));
})();

// Maquete 3D da fábrica farmacêutica fictícia de Anápolis (compressão, blister e embalagem), o nível "planta" do
// mapa do S&OP e IBP (mapa-pcp.js). Os níveis mundo e Brasil ficam em mapa-rede-cena.js, que reaproveita as peças daqui.
// Cada área é uma "zona" clicável. As peças estáticas de uma zona são fundidas por material
// (poucas chamadas de desenho, leve no celular) e cada zona tem materiais próprios, para
// acender só ela quando o visitante passa o mouse. Nada aqui é caixa crua: tudo chanfrado.
import * as THREE from './vendor/three-pcp.min.js';

const { RoundedBoxGeometry, mergeGeometries } = THREE;

// ---------------------------------------------------------------- materiais base
const std = (cor, rough, metal) => new THREE.MeshStandardMaterial({ color: cor, roughness: rough == null ? 0.8 : rough, metalness: metal || 0 });
function materiaisBase() {
  const vidro = new THREE.MeshStandardMaterial({ color: '#BFDDF2', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.3, depthWrite: false });
  return {
    branco: std('#F6F7F9', 0.82), gelo: std('#E8ECF0', 0.85), cinza: std('#C5CDD5', 0.7), cinzaMed: std('#98A3AF', 0.6),
    grafite: std('#3C444E', 0.55), preto: std('#262B31', 0.6), aco: std('#D2D9E0', 0.3, 0.55), acoEsc: std('#8F9AA6', 0.38, 0.5),
    vidro, azul: std('#3F7BD8', 0.5), azulEsc: std('#2F4F78', 0.6), laranja: std('#F08A24', 0.55), amarelo: std('#F2C230', 0.6),
    madeira: std('#C99A66', 0.85), kraft: std('#D9B68B', 0.9), saco: std('#F1EEE5', 0.95), cacau: std('#7B4A2E', 0.9),
    leite: std('#EEDFBC', 0.95), tambor: std('#3F6FB5', 0.5), teal: std('#3CC4A0', 0.6), vermelho: std('#E5484D', 0.6),
    verde: std('#1FA971', 0.6), roupaAzul: std('#3D5A80', 0.85), roupaBranca: std('#F3F4F6', 0.9), roupaCinza: std('#5F6B79', 0.85),
    pele1: std('#E8B996', 0.8), pele2: std('#B97E57', 0.8), pele3: std('#7E4F33', 0.8), cabelo: std('#2B211C', 0.9),
    piso: std('#D7DDE3', 0.55), concreto: std('#E3E8EC', 0.92), grama: std('#CFE1BF', 0.95), gramaEsc: std('#B9D4A6', 0.95),
    asfalto: std('#6B7480', 0.9), asfaltoClaro: std('#8A939E', 0.9), faixa: std('#FFFFFF', 0.7), lateral: std('#D2D9DF', 0.9),
    pad: std('#DCE2E8', 0.95), borracha: std('#2A2E33', 0.8), tela: std('#13233A', 0.4)
  };
}

// ---------------------------------------------------------------- geometrias com cache
const cacheG = new Map();
const memo = (k, f) => { if (!cacheG.has(k)) cacheG.set(k, f()); return cacheG.get(k); };
const rbox = (w, h, d, r) => {
  const rr = Math.min(r == null ? 0.06 : r, Math.min(w, h, d) / 2 - 0.001);
  return memo('rb' + [w, h, d, rr].join(), () => new RoundedBoxGeometry(w, h, d, rr >= 0.1 ? 2 : 1, Math.max(rr, 0.002)));
};
const cilG = (rt, rb, h, seg) => memo('cy' + [rt, rb, h, seg].join(), () => new THREE.CylinderGeometry(rt, rb, h, seg || 24));
const esfG = (r, w, h, phiLen) => memo('sp' + [r, w, h, phiLen].join(), () => new THREE.SphereGeometry(r, w || 20, h || 14, 0, Math.PI * 2, 0, phiLen || Math.PI));
const capG = (r, l) => memo('ca' + r + ',' + l, () => new THREE.CapsuleGeometry(r, l, 4, 12));
const coneG = (r, h, seg) => memo('co' + [r, h, seg].join(), () => new THREE.ConeGeometry(r, h, seg || 20));
const torG = (r, t) => memo('to' + r + ',' + t, () => new THREE.TorusGeometry(r, t, 10, 28));
function retArred(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// Placa achatada de cantos arredondados, com a face de cima em y = h
const placaG = (w, d, h, r) => memo('pl' + [w, d, h, r].join(), () => {
  const g = new THREE.ExtrudeGeometry(retArred(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  return g;
});

// ---------------------------------------------------------------- montador: junta peças por material
class Montador {
  constructor() { this.baldes = new Map(); this.M = new THREE.Matrix4(); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); }
  add(geo, mat, x, y, z, ry, sx, sy, sz, rx, rz) {
    this._e.set(rx || 0, ry || 0, rz || 0);
    this._q.setFromEuler(this._e);
    this._m.compose(new THREE.Vector3(x || 0, y || 0, z || 0), this._q, new THREE.Vector3(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz));
    const g = geo.clone();
    g.applyMatrix4(this._m.premultiply(this.M));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    // geometrias com e sem índice não se fundem juntas: cada material tem um balde de cada tipo
    const chave = mat + (g.index ? '|i' : '|n');
    if (!this.baldes.has(chave)) this.baldes.set(chave, []);
    this.baldes.get(chave).push(g);
  }
  // caixa chanfrada apoiada no chão local (y é a base)
  cx(w, h, d, mat, x, y, z, r, ry) { this.add(rbox(w, h, d, r), mat, x, y + h / 2, z, ry); }
  // cilindro apoiado (y é a base)
  cil(rt, rb, h, mat, x, y, z, seg) { this.add(cilG(rt, rb, h, seg), mat, x, y + h / 2, z); }
  em(x, y, z, ry, f) { const old = this.M.clone(); const t = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(1, 1, 1)); this.M.multiply(t); f(); this.M = old; }
  fechar(grupo, mats, opc) {
    opc = opc || {};
    const malhas = [];
    for (const [chave, geos] of this.baldes) {
      const k = chave.split('|')[0];
      const mat = mats[k];
      if (!mat) throw new Error('material sem nome: ' + k);
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
      const transparente = mat.transparent;
      m.castShadow = opc.sombra !== false && !transparente;
      m.receiveShadow = true;
      grupo.add(m); malhas.push(m);
      geos.forEach(g => g.dispose());
    }
    this.baldes.clear();
    return malhas;
  }
}

// ---------------------------------------------------------------- texturas desenhadas no navegador
const FONTE = '"Barlow Condensed", "Barlow", system-ui, sans-serif';
function tex(w, h, desenhar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); desenhar(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const NAVY = '#12233A', GRADE = 'rgba(255,255,255,.08)', TEAL = '#3CC4A0', LAR = '#F08A24', AZ = '#5FA8FF', VERM = '#FF6B6E';
function fundoTela(g, w, h, titulo) {
  g.fillStyle = NAVY; g.fillRect(0, 0, w, h);
  g.strokeStyle = GRADE; g.lineWidth = 2;
  for (let y = 46; y < h; y += 36) { g.beginPath(); g.moveTo(20, y); g.lineTo(w - 20, y); g.stroke(); }
  if (titulo) { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '600 26px ' + FONTE; g.fillText(titulo, 22, 32); }
}
const TELAS = {
  previsao: (g, w, h) => {
    fundoTela(g, w, h, 'PREVISÃO x VENDA');
    const pts = [0.42, 0.5, 0.46, 0.58, 0.55, 0.64, 0.6, 0.7, 0.66, 0.8, 0.92];
    const X = i => 30 + i * (w - 60) / (pts.length - 1), Y = v => h - 24 - v * (h - 80);
    g.fillStyle = 'rgba(240,138,36,.18)'; g.beginPath();
    for (let i = 6; i < pts.length; i++) g.lineTo(X(i), Y(pts[i] + 0.08));
    for (let i = pts.length - 1; i >= 6; i--) g.lineTo(X(i), Y(pts[i] - 0.08));
    g.fill();
    g.lineWidth = 5; g.strokeStyle = TEAL; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(X(i), Y(pts[i])); g.stroke();
    g.setLineDash([12, 9]); g.strokeStyle = LAR; g.beginPath(); for (let i = 6; i < pts.length; i++) g.lineTo(X(i), Y(pts[i])); g.stroke(); g.setLineDash([]);
  },
  sop: (g, w, h) => {
    fundoTela(g, w, h, 'S&OP · DEMANDA x CAPACIDADE');
    const d = [0.55, 0.62, 0.7, 0.86, 0.95], c = [0.78, 0.78, 0.8, 0.8, 0.82];
    d.forEach((v, i) => {
      const x = 40 + i * 92, base = h - 22;
      g.fillStyle = TEAL; g.fillRect(x, base - v * 170, 34, v * 170);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 38, base - c[i] * 170, 34, c[i] * 170);
      if (v > c[i]) { g.fillStyle = VERM; g.fillRect(x, base - v * 170, 34, (v - c[i]) * 170); }
    });
  },
  mps: (g, w, h) => {
    fundoTela(g, w, h, 'MPS · SEMANAS 51 a 62');
    for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
      const v = (r * 7 + c * 3) % 5;
      g.fillStyle = c < 2 ? 'rgba(95,168,255,.75)' : ['rgba(60,196,160,.85)', 'rgba(60,196,160,.55)', 'rgba(255,255,255,.18)', 'rgba(240,138,36,.8)', 'rgba(60,196,160,.35)'][v];
      g.fillRect(28 + c * 47, 56 + r * 38, 41, 30);
    }
  },
  mrp: (g, w, h) => {
    fundoTela(g, w, h, 'MRP · LISTA DE MATERIAIS');
    const no = (x, y, c) => { g.fillStyle = c; g.fillRect(x - 46, y - 16, 92, 32); };
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3;
    [[90, 120], [210, 120], [330, 120], [450, 120], [150, 200], [270, 200], [390, 200]].forEach(([x, y]) => { g.beginPath(); g.moveTo(256, 70); g.lineTo(x, y); g.stroke(); });
    no(256, 70, TEAL);
    [[90, 120, TEAL], [210, 120, VERM], [330, 120, TEAL], [450, 120, LAR], [150, 200, TEAL], [270, 200, TEAL], [390, 200, TEAL]].forEach(([x, y, c]) => no(x, y, c));
  },
  capacidade: (g, w, h) => {
    fundoTela(g, w, h, 'CARGA x CAPACIDADE');
    [[0.78, TEAL], [0.88, LAR], [0.96, VERM]].forEach(([v, c], i) => {
      const x = 70 + i * 140, base = h - 22, H = 175;
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, base - H, 80, H);
      g.fillStyle = c; g.fillRect(x, base - v * H, 80, v * H);
      g.fillStyle = '#fff'; g.font = '600 24px ' + FONTE; g.fillText('L' + (i + 1), x + 26, base - v * H - 10);
    });
    g.setLineDash([10, 8]); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, h - 22 - 0.85 * 175); g.lineTo(w - 30, h - 22 - 0.85 * 175); g.stroke(); g.setLineDash([]);
  },
  gantt: (g, w, h) => {
    fundoTela(g, w, h, 'PROGRAMAÇÃO · SEMANA 51');
    const barras = [[0, 30, 120, TEAL], [0, 160, 90, AZ], [0, 260, 160, TEAL], [1, 30, 200, LAR], [1, 240, 110, TEAL], [2, 30, 90, '#B98CFF'], [2, 130, 150, '#9B6A45'], [2, 290, 170, '#9B6A45']];
    barras.forEach(([r, x, l, c]) => { g.fillStyle = c; g.fillRect(x + 40, 62 + r * 60, l, 34); });
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '600 22px ' + FONTE;
    ['L1', 'L2', 'L3'].forEach((t, r) => g.fillText(t, 22, 86 + r * 60));
  },
  portfolio: (g, w, h) => {
    fundoTela(g, w, h, 'PORTFÓLIO · ABC');
    const itens = [[0.9, 0.82, TEAL, 30], [0.7, 0.62, TEAL, 24], [0.55, 0.3, LAR, 18], [0.3, 0.7, AZ, 22], [0.18, 0.22, VERM, 14], [0.12, 0.12, VERM, 11], [0.42, 0.48, TEAL, 16]];
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 50); g.lineTo(w / 2, h - 16); g.moveTo(24, (h + 40) / 2); g.lineTo(w - 24, (h + 40) / 2); g.stroke();
    itens.forEach(([x, y, c, r]) => { g.fillStyle = c; g.globalAlpha = 0.85; g.beginPath(); g.arc(30 + x * (w - 60), h - 20 - y * (h - 80), r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; });
  },
  financeiro: (g, w, h) => {
    fundoTela(g, w, h, 'PLANO x ORÇAMENTO (R$)');
    const orc = [0.62, 0.66, 0.7, 0.8, 0.92], pl = [0.6, 0.65, 0.66, 0.74, 0.86];
    pl.forEach((v, i) => {
      const x = 40 + i * 92, base = h - 22;
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, base - orc[i] * 170, 34, orc[i] * 170);
      g.fillStyle = v < orc[i] - 0.03 ? LAR : TEAL; g.fillRect(x + 38, base - v * 170, 34, v * 170);
    });
  },
  executiva: (g, w, h) => {
    fundoTela(g, w, h, 'DECISÕES DO MÊS');
    [['SÁBADO NO BLISTER', TEAL], ['IFA DE AVIÃO', TEAL], ['SAI A PASTILHA CEREJA', LAR], ['ORÇAMENTO -3,2%', VERM]].forEach(([t, c], i) => {
      const y = 62 + i * 46;
      g.fillStyle = c; g.beginPath(); g.arc(44, y + 12, 11, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.88)'; g.font = '600 26px ' + FONTE; g.fillText(t, 66, y + 21);
    });
  },
  monitor: (g, w, h) => {
    fundoTela(g, w, h);
    for (let i = 0; i < 9; i++) { const v = 0.3 + ((i * 37) % 60) / 100; g.fillStyle = i % 3 ? TEAL : AZ; g.fillRect(24 + i * 26, h - 14 - v * (h - 40), 16, v * (h - 40)); }
  }
};
function telaIndicadores(kpis) {
  return tex(1024, 512, (g, w, h) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '700 46px ' + FONTE; g.fillText(kpis.titulo, 40, 64);
    kpis.itens.forEach((k, i) => {
      const x = 40 + (i % 2) * 482, y = 96 + Math.floor(i / 2) * 200;
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, y, 462, 180);
      g.fillStyle = k.cor; g.fillRect(x, y, 10, 180);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 32px ' + FONTE; g.fillText(k.nome, x + 32, y + 52);
      g.fillStyle = '#fff'; g.font = '700 88px ' + FONTE; g.fillText(k.valor, x + 30, y + 146);
    });
  });
}
// Listras que andam: correia da esteira e traço das linhas de fluxo
const texListra = (claro, escuro, n) => {
  const t = tex(64, 8, (g, w, h) => { g.fillStyle = escuro; g.fillRect(0, 0, w, h); g.fillStyle = claro; g.fillRect(0, 0, w / 2, h); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n || 1, 1); return t;
};
const texTraco = () => {
  const t = tex(128, 16, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 3, w, h - 6); });
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
};
// Sombra de contato: retângulo escuro desfocado, deita sob prédios e máquinas
let _texSombra = null;
function texSombra() {
  if (_texSombra) return _texSombra;
  _texSombra = tex(128, 128, (g, w, h) => { g.filter = 'blur(14px)'; g.fillStyle = '#000'; g.fillRect(26, 26, w - 52, h - 52); });
  return _texSombra;
}

// ---------------------------------------------------------------- peças
function pessoa(b, x, z, ry, o) {
  o = o || {};
  const pele = o.pele || 'pele1', roupa = o.roupa || 'roupaAzul';
  b.em(x, o.y || 0, z, ry || 0, () => {
    if (o.sentado) {
      b.add(capG(0.24, 0.42), roupa, 0, 0.98, 0);
      b.add(esfG(0.19), pele, 0, 1.58, 0);
      b.add(esfG(0.2, 16, 8, Math.PI / 2), 'cabelo', 0, 1.62, 0.02);
    } else {
      b.add(capG(0.14, 0.62), 'roupaCinza', -0.13, 0.46, 0); b.add(capG(0.14, 0.62), 'roupaCinza', 0.13, 0.46, 0);
      b.add(capG(0.27, 0.5), roupa, 0, 1.22, 0);
      b.add(esfG(0.2), pele, 0, 1.82, 0);
      if (o.capacete) { b.add(esfG(0.23, 16, 8, Math.PI / 2), o.capacete, 0, 1.86, 0); b.add(cilG(0.29, 0.29, 0.04, 20), o.capacete, 0, 1.87, 0.04); }
      else b.add(esfG(0.21, 16, 8, Math.PI / 2), 'cabelo', 0, 1.86, 0.02);
    }
  });
}
function cadeira(b, x, z, ry) {
  b.em(x, 0, z, ry || 0, () => {
    b.cil(0.05, 0.05, 0.45, 'acoEsc', 0, 0, 0, 10);
    b.cil(0.32, 0.32, 0.05, 'grafite', 0, 0, 0, 16);
    b.cx(0.56, 0.1, 0.52, 'grafite', 0, 0.45, 0, 0.04);
    b.cx(0.52, 0.55, 0.08, 'grafite', 0, 0.55, -0.24, 0.04);
  });
}
function mesa(b, x, z, ry, telas, mon) {
  b.em(x, 0, z, ry || 0, () => {
    b.cx(1.7, 0.06, 0.8, 'branco', 0, 0.74, 0, 0.03);
    [[-0.78, -0.32], [0.78, -0.32], [-0.78, 0.32], [0.78, 0.32]].forEach(([a, c]) => b.cx(0.06, 0.74, 0.06, 'acoEsc', a, 0, c, 0.02));
    b.cx(0.5, 0.03, 0.18, 'grafite', 0, 0.8, 0.18, 0.01);
    if (mon !== false) {
      b.cx(0.08, 0.3, 0.08, 'acoEsc', 0, 0.8, -0.2, 0.02);
      b.cx(0.9, 0.52, 0.06, 'preto', 0, 1.05, -0.22, 0.02);
      if (telas) telas.push({ x, z, ry: ry || 0, lx: 0, ly: 1.31, lz: -0.185, w: 0.82, h: 0.44, tipo: 'monitor' });
    }
  });
}
function planta(b, x, z) {
  b.cil(0.22, 0.17, 0.42, 'branco', x, 0, z, 16);
  b.add(esfG(0.34, 12, 8), 'gramaEsc', x, 0.72, z, 0, 1, 1.15, 1);
}
function esteira(b, x0, x1, z, mats) {
  const L = x1 - x0, cx = (x0 + x1) / 2;
  b.cx(L, 0.18, 0.12, 'aco', cx, 0.72, z - 0.55, 0.04); b.cx(L, 0.18, 0.12, 'aco', cx, 0.72, z + 0.55, 0.04);
  for (let x = x0 + 0.4; x < x1; x += 1.6) { b.cx(0.1, 0.72, 0.1, 'acoEsc', x, 0, z - 0.5, 0.03); b.cx(0.1, 0.72, 0.1, 'acoEsc', x, 0, z + 0.5, 0.03); b.cx(0.08, 0.06, 1.0, 'acoEsc', x, 0.25, z, 0.02); }
  b.cil(0.12, 0.12, 1.0, 'acoEsc', x0, 0.68, z); b.cil(0.12, 0.12, 1.0, 'acoEsc', x1, 0.68, z);
  const correia = new THREE.Mesh(rbox(L, 0.08, 0.98, 0.03), mats.correia);
  correia.position.set(cx, 0.86, z); correia.receiveShadow = true;
  return correia;
}
function embaladora(b, x, z) {
  b.cx(2.3, 0.5, 1.7, 'grafite', x, 0, z, 0.08);
  b.cx(2.3, 1.4, 1.7, 'branco', x, 0.5, z, 0.12);
  b.cx(1.5, 0.5, 0.05, 'vidro', x - 0.1, 1.2, z + 0.86, 0.02);
  b.cx(2.32, 0.12, 1.72, 'laranja', x, 1.7, z, 0.04);
  b.cx(1.2, 0.5, 1.0, 'branco', x + 0.2, 1.9, z, 0.1);
  b.cx(0.5, 0.4, 0.06, 'tela', x + 1.0, 1.1, z + 0.88, 0.02);
}
function pilhaCaixas(b, x, z, cor) {
  b.cx(1.2, 0.15, 1.0, 'madeira', x, 0, z, 0.03);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) b.cx(0.55, 0.45, 0.46, cor || 'kraft', x - 0.28 + i * 0.57, 0.16 + k * 0.47, z - 0.24 + j * 0.48, 0.03);
}
function torreLuz(grupo, x, z, y) {
  const luzes = {};
  const base = new THREE.Mesh(cilG(0.05, 0.05, 0.6, 10), new THREE.MeshStandardMaterial({ color: '#8F9AA6', metalness: 0.5, roughness: 0.4 }));
  base.position.set(x, y + 0.3, z); grupo.add(base);
  ['critico', 'atencao', 'ok'].forEach((st, i) => {
    const m = new THREE.MeshStandardMaterial({ color: '#555', roughness: 0.3, emissive: '#000' });
    const s = new THREE.Mesh(cilG(0.13, 0.13, 0.2, 16), m);
    s.position.set(x, y + 0.7 + (2 - i) * 0.21, z); grupo.add(s); luzes[st] = m;
  });
  const tampa = new THREE.Mesh(cilG(0.13, 0.13, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#2A2E33' }));
  tampa.position.set(x, y + 1.37, z); grupo.add(tampa);
  return luzes;
}
function rackLinha(b, cx, cz, comp, prof, niveis, alongX) {
  // Porta-palete: montantes azuis e longarinas laranja. alongX: a fileira corre no eixo x.
  const baias = Math.round(comp / 2.4), passo = comp / baias, alt = niveis * 1.8 + 0.4;
  const P = (a, c) => (alongX ? [cx + a, cz + c] : [cx + c, cz + a]);
  for (let i = 0; i <= baias; i++) {
    const a = -comp / 2 + i * passo;
    [-prof / 2, prof / 2].forEach(c => { const [x, z] = P(a, c); b.cx(0.12, alt, 0.12, 'azul', x, 0, z, 0.03); });
    for (let h = 0.4; h < alt; h += 0.9) { const [x, z] = P(a, 0); b.add(rbox(alongX ? 0.05 : prof, 0.05, alongX ? prof : 0.05, 0.01), 'azul', x, h, z); }
  }
  for (let n = 1; n <= niveis; n++) [-prof / 2, prof / 2].forEach(c => {
    const [x, z] = P(0, c); b.add(rbox(alongX ? comp : 0.1, 0.14, alongX ? 0.1 : comp, 0.03), 'laranja', x, n * 1.8 - 0.1, z);
  });
  return { baias, passo, alt };
}
function caminhao(b, corFaixa) {
  // Local: frente (cabine) para +z, traseira em z = 0, apoiado no chão.
  b.cx(2.5, 0.35, 10.0, 'grafite', 0, 0.55, 5.0, 0.06);
  [[1.0], [1.6], [7.9], [8.9]].forEach(([z]) => [-1.15, 1.15].forEach(x => b.add(cilG(0.5, 0.5, 0.38, 20), 'borracha', x, 0.5, z, 0, 1, 1, 1, 0, Math.PI / 2)));
  b.cx(2.55, 2.75, 7.3, 'branco', 0, 0.9, 3.7, 0.12);
  b.cx(2.57, 0.35, 7.32, corFaixa, 0, 1.25, 3.7, 0.05);
  b.cx(2.4, 2.1, 2.3, 'branco', 0, 0.85, 8.75, 0.3);
  b.cx(2.42, 0.9, 1.0, 'vidro', 0, 1.95, 9.6, 0.15);
  b.cx(2.42, 0.25, 2.32, corFaixa, 0, 0.9, 8.75, 0.05);
  b.cx(2.3, 0.3, 0.3, 'grafite', 0, 0.6, 9.95, 0.08);
}
function empilhadeira(b) {
  // Local: garfo para +z.
  b.cx(1.1, 0.75, 1.6, 'amarelo', 0, 0.3, -0.2, 0.15);
  b.cx(1.12, 0.55, 0.5, 'grafite', 0, 0.3, -0.9, 0.12);
  [[-0.5, 0.35], [0.5, 0.35], [-0.5, -0.75], [0.5, -0.75]].forEach(([x, z]) => b.add(cilG(0.28, 0.28, 0.22, 16), 'borracha', x, 0.28, z, 0, 1, 1, 1, 0, Math.PI / 2));
  [[-0.48, 0.35], [0.48, 0.35], [-0.48, -0.75], [0.48, -0.75]].forEach(([x, z]) => b.cx(0.06, 1.3, 0.06, 'grafite', x, 1.05, z, 0.02));
  b.cx(1.1, 0.06, 1.2, 'grafite', 0, 2.35, -0.2, 0.03);
  b.cx(0.36, 0.4, 0.3, 'grafite', 0, 1.05, -0.4, 0.06);
  b.cx(0.08, 2.4, 0.08, 'acoEsc', -0.32, 0.1, 0.62, 0.03); b.cx(0.08, 2.4, 0.08, 'acoEsc', 0.32, 0.1, 0.62, 0.03);
  b.cx(0.12, 0.05, 1.0, 'acoEsc', -0.28, 0.15, 1.15, 0.02); b.cx(0.12, 0.05, 1.0, 'acoEsc', 0.28, 0.15, 1.15, 0.02);
  pessoa(b, 0, -0.35, 0, { y: 0.0, sentado: true, roupa: 'roupaAzul', pele: 'pele2' });
}
function carro(b, x, z, ry, cor) {
  b.em(x, 0, z, ry, () => {
    b.cx(1.8, 0.6, 4.0, cor, 0, 0.3, 0, 0.25);
    b.cx(1.6, 0.55, 2.1, cor, 0, 0.85, -0.2, 0.25);
    b.cx(1.62, 0.42, 2.0, 'vidro', 0, 0.92, -0.2, 0.18);
    [[-0.82, 1.25], [0.82, 1.25], [-0.82, -1.25], [0.82, -1.25]].forEach(([a, c]) => b.add(cilG(0.34, 0.34, 0.22, 16), 'borracha', a, 0.34, c, 0, 1, 1, 1, 0, Math.PI / 2));
  });
}

// ---------------------------------------------------------------- a cena
export async function criarCena(o) {
  const { mobile, dados } = o;
  try { await Promise.all([document.fonts.load('600 26px "Barlow Condensed"'), document.fonts.load('700 46px "Barlow Condensed"')]); } catch (e) { /* segue com a fonte do sistema */ }
  const scene = new THREE.Scene();
  // tudo da fábrica fica num grupo só, para o mapa trocar de nível escondendo ou mostrando a planta inteira
  const raiz = new THREE.Group(); raiz.name = 'planta'; scene.add(raiz);
  const BASE = materiaisBase();
  BASE.correia = new THREE.MeshStandardMaterial({ color: '#59616B', roughness: 0.6, map: texListra('#7B838D', '#4E565F', 18) });
  const zonas = new Map();
  const animadores = [];
  const telasPorZona = [];

  // materiais próprios de cada zona (para acender só ela)
  function novaZona(id, opc) {
    const grupo = new THREE.Group(); grupo.name = id; raiz.add(grupo);
    const cache = {};
    const mats = new Proxy(cache, { get: (c, k) => { if (!(k in c)) { if (!BASE[k]) return undefined; c[k] = BASE[k].clone(); } return c[k]; } });
    const z = Object.assign({ id, grupo, mats, malhas: [], pad: null, ancora: new THREE.Vector3(), alvo: new THREE.Vector3(), dir: new THREE.Vector3(0.55, 0.55, 1).normalize(), dist: 30 }, opc || {});
    zonas.set(id, z);
    return z;
  }
  function fecharZona(z, b, telas) {
    z.malhas.push(...b.fechar(z.grupo, z.mats));
    (telas || []).forEach(t => z.malhas.push(addTela(z.grupo, t)));
  }
  // tela plana (monitor, telão) com textura própria
  const cacheTex = {};
  function addTela(grupo, t) {
    const tx = t.textura || (cacheTex[t.tipo] = cacheTex[t.tipo] || tex(512, 256, TELAS[t.tipo]));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(t.w, t.h), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }));
    const p = new THREE.Vector3(t.lx, t.ly, t.lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), t.ry || 0);
    m.position.set(t.x + p.x, (t.y || 0) + p.y, t.z + p.z); m.rotation.y = (t.ry || 0) + (t.rot || 0);
    grupo.add(m); telasPorZona.push(m);
    return m;
  }
  // mancha de sombra macia sob um volume
  const sombras = new THREE.Group(); raiz.add(sombras);
  function sombra(x, z, w, d, op) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texSombra(), transparent: true, opacity: op || 0.28, depthWrite: false, color: '#1B2733' }));
    m.rotation.x = -Math.PI / 2; m.scale.set(w * 1.35, d * 1.35, 1); m.position.set(x, 0.055, z); m.renderOrder = 1;
    sombras.add(m);
  }
  // piso colorido sob a zona (o status aparece aqui)
  function pad(z, x, zc, w, d, y) {
    const mat = BASE.pad.clone();
    const m = new THREE.Mesh(placaG(w, d, 0.05, Math.min(1.2, Math.min(w, d) / 4)), mat);
    m.position.set(x, y || 0.02, zc); m.receiveShadow = true; z.grupo.add(m); z.pad = m; z.padMat = mat; z.malhas.push(m);
  }

  // ------------------------------------------------ terreno: base, grama, pátio, ruas, estacionamento
  const terreno = new Montador();
  const TER = { ...BASE };
  terreno.add(placaG(76, 56, 1.6, 3.2), 'lateral', 0, -1.6, 0);
  terreno.add(placaG(75.6, 55.6, 0.02, 3), 'grama', 0, 0, 0);
  terreno.add(placaG(64, 39, 0.04, 1.2), 'concreto', -2, 0.0, 0);
  terreno.add(placaG(76, 4, 0.05, 0.3), 'asfalto', 0, 0.0, 22);
  terreno.add(placaG(76, 4, 0.05, 0.3), 'asfalto', 0, 0.0, -22);
  terreno.add(placaG(4, 48, 0.05, 0.3), 'asfalto', 33, 0.0, 0);
  for (let x = -36; x < 36; x += 3) { terreno.cx(1.4, 0.02, 0.16, 'faixa', x, 0.05, 22, 0.01); terreno.cx(1.4, 0.02, 0.16, 'faixa', x, 0.05, -22, 0.01); }
  for (let z = -18; z < 19; z += 3) terreno.cx(0.16, 0.02, 1.4, 'faixa', 33, 0.05, z, 0.01);
  // estacionamento
  terreno.add(placaG(15, 10, 0.05, 0.6), 'asfaltoClaro', -24.5, 0.0, 12);
  for (let i = 0; i <= 6; i++) { terreno.cx(0.1, 0.02, 3.6, 'faixa', -31 + i * 2.2, 0.06, 9.2, 0.01); terreno.cx(0.1, 0.02, 3.6, 'faixa', -31 + i * 2.2, 0.06, 14.8, 0.01); }
  // faixa amarela do rebocador entre o almoxarifado e o galpão
  for (let x = -9; x < 13; x += 1.2) terreno.cx(0.7, 0.02, 0.12, 'amarelo', x, 0.05, -6.4, 0.01);
  terreno.fechar(raiz, TER, { sombra: false }).forEach(m => { m.receiveShadow = true; });

  // carros, árvores e postes (instanciados)
  const viz = new Montador();
  const coresCarro = ['branco', 'cinza', 'azulEsc', 'vermelho', 'grafite', 'teal', 'branco'];
  coresCarro.forEach((c, i) => carro(viz, -29.9 + (i % 6) * 2.2 + (i > 5 ? 1.1 : 0), i > 5 ? 14.8 : 9.2, i > 5 ? Math.PI : 0, c));
  for (let x = -34; x <= 30; x += 8) { viz.cil(0.08, 0.1, 4.2, 'acoEsc', x, 0, 19.6, 10); viz.cx(1.0, 0.12, 0.3, 'acoEsc', x, 4.1, 19.25, 0.04); viz.cx(0.6, 0.1, 0.36, 'branco', x, 4.0, 18.9, 0.04); }
  // utilidades na frente do galpão: tanques de água purificada e de solvente, caldeira com chaminé e a ponte de tubos
  [-9.5, -6.5, -3.5].forEach((x, i) => {
    const z = 15;
    [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([a, c]) => viz.cx(0.2, 2.2, 0.2, 'acoEsc', x + a, 0, z + c, 0.05));
    viz.cil(1.3, 0.35, 1.3, 'aco', x, 1.4, z, 28);
    viz.cil(1.3, 1.3, 5.2, i === 2 ? 'gelo' : 'branco', x, 2.7, z, 28);
    viz.add(coneG(1.3, 0.8, 28), 'branco', x, 8.3, z);
    viz.add(torG(1.3, 0.05), 'acoEsc', x, 4.3, z, 0, 1, 1, 1, Math.PI / 2);
    viz.add(torG(1.3, 0.05), 'acoEsc', x, 6.3, z, 0, 1, 1, 1, Math.PI / 2);
    viz.cx(0.5, 0.5, 0.06, i === 2 ? 'laranja' : 'azul', x, 5.0, z + 1.31, 0.03);
    viz.cx(0.08, 6.2, 0.08, 'amarelo', x + 1.45, 2.4, z - 0.2, 0.03); viz.cx(0.08, 6.2, 0.08, 'amarelo', x + 1.45, 2.4, z + 0.2, 0.03);
  });
  viz.cx(9.2, 0.25, 0.9, 'acoEsc', -6.5, 5.2, 13.2, 0.05);
  viz.cx(0.25, 5.2, 0.25, 'acoEsc', -6.5, 0, 12.2, 0.05); viz.cx(0.25, 5.2, 0.25, 'acoEsc', -1.8, 0, 12.2, 0.05);
  viz.cx(0.9, 0.25, 3.6, 'acoEsc', -1.8, 5.2, 11.6, 0.05);
  [-0.25, 0.25].forEach(dz => viz.add(cilG(0.12, 0.12, 9.4, 10), dz < 0 ? 'branco' : 'laranja', -6.5, 5.6, 13.2 + dz, 0, 1, 1, 1, 0, Math.PI / 2));
  [-0.25, 0.25].forEach(dx => viz.add(cilG(0.12, 0.12, 4.2, 10), dx < 0 ? 'branco' : 'laranja', -1.8 + dx, 5.6, 11.3, 0, 1, 1, 1, Math.PI / 2));
  viz.cx(3.6, 3.0, 3.4, 'branco', -14.2, 0, 15.4, 0.12); viz.cx(3.62, 0.3, 3.42, 'azulEsc', -14.2, 3.0, 15.4, 0.05);
  viz.cx(1.1, 1.9, 0.08, 'grafite', -14.6, 0, 17.12, 0.03);
  viz.cil(0.45, 0.58, 10, 'branco', -15.3, 0, 13.4, 20);
  [3.2, 5.6, 8.0].forEach(y => viz.cil(0.49, 0.52, 0.65, 'vermelho', -15.3, y, 13.4, 20));
  viz.cil(0.47, 0.47, 0.3, 'grafite', -15.3, 10, 13.4, 20);
  viz.fechar(raiz, BASE).forEach(m => { m.castShadow = true; });
  const arvores = [];
  for (let z = -26; z <= 26; z += 2.6) arvores.push([-36.4, z]);
  for (let x = -33; x <= 36; x += 2.8) { arvores.push([x, 26.6]); arvores.push([x, -26.6]); }
  for (let z = -24; z <= 24; z += 2.6) arvores.push([36.6, z]);
  [[-33, 6], [-33, 18], [-16, 18], [-16, 6.5], [-33, 2.5], [-14.5, -17], [-14.5, -1], [7, -18.5], [12.5, -18.5], [27.5, -18], [14, 16], [-11, 17.5], [-7, 17.5], [7.5, 17.5], [11, 17.5]].forEach(p => arvores.push(p));
  const nA = arvores.length;
  const tronco = new THREE.InstancedMesh(cilG(0.14, 0.2, 1.0, 8), std('#8A6A4F', 0.9), nA);
  const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std('#FFFFFF', 0.9), nA);
  const dm = new THREE.Object3D(), cv = new THREE.Color();
  const tons = ['#8FC27E', '#A6D08F', '#7DB673', '#B4D89B', '#94C887'];
  arvores.forEach(([x, z], i) => {
    const s = 0.8 + ((i * 53) % 40) / 100;
    dm.position.set(x, 0.5 * s, z); dm.rotation.set(0, 0, 0); dm.scale.set(s, s, s); dm.updateMatrix(); tronco.setMatrixAt(i, dm.matrix);
    dm.position.set(x, 1.65 * s, z); dm.rotation.set(0, i, 0); dm.scale.set(1.05 * s, 1.25 * s, 1.05 * s); dm.updateMatrix(); copa.setMatrixAt(i, dm.matrix);
    copa.setColorAt(i, cv.set(tons[i % tons.length]));
  });
  [tronco, copa].forEach(m => { m.castShadow = true; m.receiveShadow = true; raiz.add(m); });

  // ------------------------------------------------ torre de planejamento (3 andares = 3 horizontes)
  const T = { x0: -31, x1: -16, z0: -13.5, z1: -4.5, y: [0.4, 3.8, 7.2, 10.6] };
  const tcx = (T.x0 + T.x1) / 2, tcz = (T.z0 + T.z1) / 2;
  const casca = new Montador();
  const CASCA = novaZona('torre-casca', { soVisual: true });
  casca.cx(15.6, 0.4, 9.6, 'gelo', tcx, 0, tcz, 0.1);
  T.y.forEach((y, i) => { if (i > 0) casca.cx(15.4, 0.3, 9.4, 'branco', tcx, y - 0.3, tcz, 0.08); });
  casca.cx(15.6, 0.45, 9.6, 'branco', tcx, T.y[3] - 0.3, tcz, 0.1);
  // parede do fundo com faixa de janela, parede esquerda cheia, fachada direita de vidro
  for (let i = 0; i < 3; i++) {
    const y = T.y[i];
    casca.cx(15, 0.9, 0.3, 'branco', tcx, y, T.z0 + 0.15, 0.05);
    casca.cx(15, 1.1, 0.12, 'vidro', tcx, y + 0.9, T.z0 + 0.15, 0.03);
    casca.cx(15, 1.1, 0.3, 'branco', tcx, y + 2.0, T.z0 + 0.15, 0.05);
    casca.cx(0.3, 3.1, 9, 'branco', T.x0 + 0.15, y, tcz, 0.05);
    casca.cx(0.12, 3.1, 8.6, 'vidro', T.x1 - 0.1, y, tcz, 0.02);
    for (let zz = T.z0 + 0.3; zz <= T.z1; zz += 2.2) casca.cx(0.12, 3.1, 0.12, 'cinza', T.x1 - 0.1, y, zz, 0.03);
    casca.cx(14.6, 1.0, 0.06, 'vidro', tcx, y, T.z1 - 0.15, 0.02);
    casca.cx(14.6, 0.08, 0.1, 'cinza', tcx, y + 1.0, T.z1 - 0.15, 0.03);
  }
  [[T.x0 + 0.2, T.z1 - 0.2], [T.x1 - 0.2, T.z1 - 0.2], [T.x0 + 0.2, T.z0 + 0.2], [T.x1 - 0.2, T.z0 + 0.2], [-26, T.z1 - 0.2], [-21, T.z1 - 0.2]].forEach(([x, z]) => casca.cx(0.34, T.y[3] - 0.4, 0.34, 'branco', x, 0.4, z, 0.06));
  // divisórias de vidro entre as salas
  [[-28, 2], [-25, 2], [-22, 2], [-19, 2], [-26, 1], [-21, 1], [-19.5, 0]].forEach(([x, andar]) => { const y = T.y[andar]; casca.cx(0.08, 3.1, 8.6, 'vidro', x, y, tcz, 0.02); casca.cx(0.1, 0.1, 8.6, 'cinza', x, y + 3.0, tcz, 0.02); });
  // telhado: platibanda, máquinas de ar e a escada
  const yt = T.y[3] + 0.15;
  casca.cx(15.6, 0.5, 0.2, 'branco', tcx, yt, T.z0 + 0.1, 0.05); casca.cx(15.6, 0.5, 0.2, 'branco', tcx, yt, T.z1 - 0.1, 0.05);
  casca.cx(0.2, 0.5, 9.6, 'branco', T.x0 + 0.1, yt, tcz, 0.05); casca.cx(0.2, 0.5, 9.6, 'branco', T.x1 - 0.1, yt, tcz, 0.05);
  [[-29, -12], [-27, -12]].forEach(([x, z]) => { casca.cx(1.6, 0.9, 1.4, 'cinza', x, yt, z, 0.12); casca.cil(0.45, 0.45, 0.08, 'grafite', x, yt + 0.9, z, 20); });
  // marquise da entrada
  casca.cx(4, 0.2, 2, 'branco', -17.8, 3.2, -3.6, 0.06); casca.cx(0.15, 3.2, 0.15, 'acoEsc', -16.1, 0, -2.8, 0.04); casca.cx(0.15, 3.2, 0.15, 'acoEsc', -19.5, 0, -2.8, 0.04);
  fecharZona(CASCA, casca);
  sombra(tcx, tcz, 15.6, 9.6, 0.35);

  // salas (cada uma é uma etapa)
  const salas = [
    { id: 'torre-portfolio', andar: 2, x0: -31, x1: -28, tela: 'portfolio', reuniao: true },
    { id: 'torre-demanda', andar: 2, x0: -28, x1: -25, tela: 'previsao', reuniao: true },
    { id: 'torre-suprimentos', andar: 2, x0: -25, x1: -22, tela: 'sop', reuniao: true },
    { id: 'torre-reconciliacao', andar: 2, x0: -22, x1: -19, tela: 'financeiro', reuniao: true },
    { id: 'torre-executiva', andar: 2, x0: -19, x1: -16, tela: 'executiva', reuniao: true },
    { id: 'torre-mps', andar: 1, x0: -31, x1: -26, tela: 'mps' },
    { id: 'torre-mrp', andar: 1, x0: -26, x1: -21, tela: 'mrp' },
    { id: 'torre-capacidade', andar: 1, x0: -21, x1: -16, tela: 'capacidade' },
    { id: 'torre-programacao', andar: 0, x0: -31, x1: -19.5, tela: 'gantt' }
  ];
  const peles = ['pele1', 'pele2', 'pele3'], roupas = ['roupaAzul', 'roupaBranca', 'roupaCinza', 'azulEsc'];
  salas.forEach((s, si) => {
    const y = T.y[s.andar], cx = (s.x0 + s.x1) / 2, w = s.x1 - s.x0;
    const z = novaZona(s.id, { andar: s.andar });
    const b = new Montador(), telas = [];
    // piso da sala: é aqui que a cor do status aparece
    const mat = BASE.pad.clone();
    const piso = new THREE.Mesh(placaG(w - 0.6, 8.4, 0.03, 0.4), mat);
    piso.position.set(cx, y, tcz); piso.receiveShadow = true; z.grupo.add(piso); z.pad = piso; z.padMat = mat; z.malhas.push(piso);
    b.em(0, y, 0, 0, () => {
      // telão na parede do fundo
      b.cx(Math.min(w - 1.2, 4.2), 2.0, 0.12, 'preto', cx, 0.95, T.z0 + 0.4, 0.04);
      telas.push({ x: cx, z: T.z0 + 0.47, y, lx: 0, ly: 1.95, lz: 0, w: Math.min(w - 1.2, 4.2) - 0.16, h: 1.84, tipo: s.tela, ry: 0 });
      if (s.reuniao) {
        // sala de reunião do ciclo de IBP: mesa comprida, gente dos dois lados e alguém apresentando no telão
        b.cx(1.05, 0.08, 3.4, 'branco', cx, 0.72, tcz + 0.9, 0.04);
        b.cx(0.36, 0.72, 0.36, 'acoEsc', cx, 0, tcz + 0.1, 0.06); b.cx(0.36, 0.72, 0.36, 'acoEsc', cx, 0, tcz + 1.7, 0.06);
        b.cx(0.34, 0.02, 0.22, 'grafite', cx - 0.2, 0.8, tcz + 0.4, 0.01); b.cx(0.34, 0.02, 0.22, 'grafite', cx + 0.2, 0.8, tcz + 1.5, 0.01);
        [-0.35, 0.9, 2.15].forEach((dz, i) => {
          cadeira(b, cx - 0.82, tcz + dz, Math.PI / 2); cadeira(b, cx + 0.82, tcz + dz, -Math.PI / 2);
          if ((i + si) % 3 !== 2) pessoa(b, cx - 0.78, tcz + dz, Math.PI / 2, { sentado: true, pele: peles[(i + si) % 3], roupa: roupas[(i + si) % 4] });
          if ((i + si) % 2 === 0) pessoa(b, cx + 0.78, tcz + dz, -Math.PI / 2, { sentado: true, pele: peles[(i + si + 1) % 3], roupa: roupas[(i + si + 2) % 4] });
        });
        pessoa(b, cx + 0.95, T.z0 + 1.6, -0.4, { pele: peles[si % 3], roupa: si % 2 ? 'roupaBranca' : 'azulEsc' });
      } else {
        const nM = Math.max(1, Math.floor((w - 0.8) / 2.3));
        for (let i = 0; i < nM; i++) {
          const mx = s.x0 + 0.4 + (w - 0.8) * (i + 0.5) / nM;
          [tcz - 0.4, tcz + 2.2].forEach((mz, j) => {
            mesa(b, mx, mz, 0, telas.length < 40 ? telas : null);
            cadeira(b, mx, mz + 0.75, Math.PI);
            if ((i + j + si) % 2 === 0) pessoa(b, mx, mz + 0.7, Math.PI, { sentado: true, pele: peles[(i + j) % 3], roupa: roupas[(i + si) % 4] });
          });
        }
      }
      if (!s.reuniao) planta(b, s.x1 - 0.6, T.z1 - 0.8);
    });
    // as telas dos monitores ficam na altura do andar
    telas.forEach(t => { if (t.tipo === 'monitor') t.y = y; });
    fecharZona(z, b, telas);
    z.ancora.set(cx, y + 3.0, T.z1 + 0.2);
    z.alvo.set(cx, y + 1.3, tcz);
    z.dir.set(0.36, 0.5, 1).normalize(); z.folga = s.reuniao ? 1.1 : 0.7; z.distMin = 20;
  });
  // recepção no térreo
  {
    const b = new Montador();
    b.em(0, T.y[0], 0, 0, () => { b.cx(2.2, 1.05, 0.7, 'branco', -17.8, 0, -7.6, 0.12); b.cx(2.24, 0.08, 0.74, 'laranja', -17.8, 1.0, -7.6, 0.03); planta(b, -16.7, -5.4); pessoa(b, -17.8, -8.3, 0, { sentado: true, pele: 'pele2', roupa: 'roupaBranca' }); });
    b.fechar(CASCA.grupo, CASCA.mats);
  }

  // telão de indicadores no telhado
  const IND = novaZona('torre-indicadores');
  {
    const b = new Montador();
    const yb = yt + 0.3, xb = -23.5, zb = -7.5, ry = -0.3;
    b.em(xb, yb, zb, ry, () => {
      b.cx(0.3, 2.0, 0.3, 'acoEsc', -3.2, 0, 0, 0.06); b.cx(0.3, 2.0, 0.3, 'acoEsc', 3.2, 0, 0, 0.06);
      b.cx(8.4, 4.0, 0.35, 'grafite', 0, 1.8, 0, 0.12);
      b.cx(8.6, 0.16, 0.5, 'laranja', 0, 5.8, 0, 0.05);
    });
    const tx = telaIndicadores(dados.painel);
    fecharZona(IND, b, [{ x: xb, z: zb, y: yb, ry, lx: 0, ly: 3.8, lz: 0.18, w: 8.0, h: 3.7, tipo: 'ind', textura: tx }]);
    IND.ancora.set(xb, yb + 6.4, zb);
    IND.alvo.set(xb, yb + 3.2, zb); IND.dir.set(0.25, 0.32, 1).normalize(); IND.folga = 0.5;
  }

  // ------------------------------------------------ almoxarifado de matéria-prima e recebimento
  const ALM = novaZona('almox');
  {
    const b = new Montador();
    const x0 = -10, x1 = 5, z0 = -18, z1 = -8.5, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    pad(ALM, cx, cz, x1 - x0 + 2, z1 - z0 + 2);
    b.cx(x1 - x0, 0.15, z1 - z0, 'piso', cx, 0, cz, 0.05);
    // paredes: fundo e esquerda altas, frente e direita baixas (corte de maquete)
    b.cx(x1 - x0, 4.4, 0.35, 'cinza', cx, 0, z0, 0.06); b.cx(x1 - x0, 0.5, 0.38, 'branco', cx, 4.4, z0, 0.05);
    b.cx(3.2, 3.4, 0.4, 'grafite', 2.6, 0, z0 + 0.02, 0.05);
    b.cx(0.22, 0.7, 0.42, 'amarelo', 0.85, 0.3, z0 + 0.1, 0.04); b.cx(0.22, 0.7, 0.42, 'amarelo', 4.35, 0.3, z0 + 0.1, 0.04);
    b.cx(0.35, 4.4, z1 - z0, 'cinza', x0, 0, cz, 0.06); b.cx(0.38, 0.5, z1 - z0, 'branco', x0, 4.4, cz, 0.05);
    b.cx(8.2, 1.0, 0.3, 'cinza', x0 + 4.1, 0, z1, 0.06); b.cx(3.6, 1.0, 0.3, 'cinza', x1 - 1.8, 0, z1, 0.06);
    b.cx(0.3, 1.0, z1 - z0, 'cinza', x1, 0, cz, 0.06);
    [[x1, z1], [x1, z0], [x0, z1], [-2, z1], [1.4, z1]].forEach(([x, z]) => b.cx(0.3, 4.6, 0.3, 'acoEsc', x, 0, z, 0.05));
    for (let x = -6; x <= 3; x += 4.5) b.cx(0.18, 0.3, z1 - z0, 'acoEsc', x, 4.6, cz, 0.04);
    // dois porta-paletes de matéria-prima
    rackLinha(b, -5, -15.8, 8, 1.3, 2, true);
    rackLinha(b, -5, -11.6, 8, 1.3, 2, true);
    // fundo: IFA importado em tambores (2 vãos) e excipientes em sacos; frente: o que já foi liberado, misturado
    const conteudo = [
      ['tambor', 'tambor', 'saco'],
      ['saco', 'kraft', 'leite']
    ];
    [-15.8, -11.6].forEach((z, r) => {
      for (let n = 0; n < 3; n++) for (let i = 0; i < 3; i++) {
        const tipo = r === 0 ? conteudo[0][i] === 'saco' && n === 1 ? 'leite' : conteudo[0][i] : conteudo[1][(i + n) % 3];
        if ((r * 7 + n * 3 + i) % 6 === 5) continue;
        const x = -7.65 + i * 2.67, y = n === 0 ? 0.15 : n * 1.8 - 0.03;
        b.cx(1.15, 0.14, 1.05, 'madeira', x, y, z, 0.03);
        if (tipo === 'tambor') { [-0.28, 0.28].forEach(dx => [-0.25, 0.25].forEach(dz => b.cil(0.24, 0.24, 0.8, 'tambor', x + dx, y + 0.15, z + dz, 16))); }
        else if (tipo === 'kraft') { b.cx(1.05, 0.95, 0.95, 'kraft', x, y + 0.15, z, 0.05); }
        else { for (let k = 0; k < 3; k++) b.cx(1.0, 0.3, 0.9, tipo, x, y + 0.15 + k * 0.3, z, 0.13); }
      }
    });
    // quarentena: os tambores de IFA que chegaram atrasados no navio da Ásia
    const qx = 2.6, qz = -15.2;
    b.cx(3.9, 0.02, 0.14, 'amarelo', qx, 0.15, qz - 1.75, 0.01); b.cx(3.9, 0.02, 0.14, 'amarelo', qx, 0.15, qz + 1.75, 0.01);
    b.cx(0.14, 0.02, 3.5, 'amarelo', qx - 1.9, 0.15, qz, 0.01); b.cx(0.14, 0.02, 3.5, 'amarelo', qx + 1.9, 0.15, qz, 0.01);
    [[qx - 0.8, qz - 0.7], [qx + 0.8, qz - 0.7], [qx - 0.8, qz + 0.75]].forEach(([x, z]) => { b.cx(1.15, 0.14, 1.05, 'madeira', x, 0.15, z, 0.03); [-0.28, 0.28].forEach(dx => [-0.25, 0.25].forEach(dz => b.cil(0.24, 0.24, 0.8, 'tambor', x + dx, 0.3, z + dz, 16))); });
    b.cx(0.08, 1.5, 0.08, 'acoEsc', qx + 1.6, 0.15, qz + 1.5, 0.03); b.cx(0.9, 0.5, 0.06, 'amarelo', qx + 1.6, 1.4, qz + 1.5, 0.03);
    // faixa verde: estoque liberado pela qualidade
    b.cx(8.6, 0.02, 0.14, 'verde', -5, 0.15, -10.55, 0.01); b.cx(8.6, 0.02, 0.14, 'verde', -5, 0.15, -12.65, 0.01);
    b.cx(0.14, 0.02, 2.1, 'verde', -9.3, 0.15, -11.6, 0.01); b.cx(0.14, 0.02, 2.1, 'verde', -0.7, 0.15, -11.6, 0.01);
    // embalagem primária: bobinas de filme (claras) e de alumínio (metálicas) em pé no palete
    [[0.75, 'gelo'], [2.05, 'aco']].forEach(([x, mat]) => {
      b.cx(1.15, 0.14, 1.05, 'madeira', x, 0.15, -9.8, 0.03);
      [-0.27, 0.27].forEach(dz => b.cil(0.26, 0.26, 0.55, mat, x, 0.29, -9.8 + dz, 22));
      b.cil(0.26, 0.26, 0.55, mat, x, 0.84, -9.8, 22);
    });
    // embalagem secundária: fardos de cartucho (brancos) e de bula (azul-claro) e caixas de embarque
    b.cx(1.15, 0.14, 1.05, 'madeira', 3.4, 0.15, -9.8, 0.03);
    for (let k = 0; k < 3; k++) b.cx(1.0, 0.28, 0.9, k === 1 ? 'gelo' : 'branco', 3.4, 0.29 + k * 0.28, -9.8, 0.05);
    pilhaCaixas(b, 4.5, -12.2, 'kraft');
    pessoa(b, 1.2, -12.4, -1.2, { capacete: 'branco', roupa: 'roupaAzul', pele: 'pele1' });
    fecharZona(ALM, b);
    sombra(cx, cz, x1 - x0, z1 - z0, 0.22);
    ALM.ancora.set(-2.5, 5.6, -13); ALM.alvo.set(-2.5, 1.2, -13); ALM.dir.set(0.45, 0.8, 1).normalize();
  }

  // ------------------------------------------------ galpão de produção: área limpa (processo) e 3 linhas de embalagem
  const FAB = novaZona('fabrica');
  const linhas = {};
  {
    const b = new Montador();
    const x0 = -13, x1 = 13, z0 = -4, z1 = 10, cx = 0, cz = 3, xLimpa = -1.2;
    pad(FAB, cx, cz, x1 - x0 + 2, z1 - z0 + 2);
    b.cx(x1 - x0, 0.15, z1 - z0, 'piso', cx, 0, cz, 0.05);
    b.cx(xLimpa - x0, 0.02, z1 - z0 - 0.4, 'gelo', (x0 + xLimpa) / 2, 0.15, cz, 0.01);
    b.cx(x1 - x0, 4.0, 0.35, 'branco', cx, 0, z0, 0.06); b.cx(x1 - x0, 0.9, 0.12, 'vidro', cx, 2.6, z0 + 0.2, 0.02); b.cx(x1 - x0, 0.9, 0.38, 'azulEsc', cx, 0, z0, 0.05);
    b.cx(0.35, 4.0, z1 - z0, 'branco', x0, 0, cz, 0.06); b.cx(0.38, 0.9, z1 - z0, 'azulEsc', x0, 0, cz, 0.05);
    b.cx(10, 1.0, 0.3, 'branco', x0 + 5, 0, z1, 0.06); b.cx(10, 1.0, 0.3, 'branco', x1 - 5, 0, z1, 0.06);
    b.cx(0.3, 1.0, 4.2, 'branco', x1, 0, z0 + 2.1, 0.06); b.cx(0.3, 1.0, 6.4, 'branco', x1, 0, z1 - 3.2, 0.06);
    [-13, -6.5, 0, 6.5, 13].forEach(x => { b.cx(0.32, 4.6, 0.32, 'acoEsc', x, 0, z0, 0.05); b.cx(0.32, 4.6, 0.32, 'acoEsc', x, 0, z1, 0.05); });
    [-6.5, 0, 6.5].forEach(x => {
      b.cx(0.16, 0.18, z1 - z0, 'acoEsc', x, 4.6, cz, 0.04); b.cx(0.14, 0.14, z1 - z0, 'acoEsc', x, 5.6, cz, 0.04);
      for (let z = z0 + 1; z < z1; z += 2) b.add(rbox(0.08, 1.15, 0.08, 0.02), 'acoEsc', x, 5.15, z, 0, 1, 1, 1, z % 4 ? 0.5 : -0.5);
    });
    // divisória de vidro da área limpa, com passagem dos contentores
    [[z0 + 0.2, 4.6], [5.8, z1 - 0.2]].forEach(([a, c]) => {
      const m = (a + c) / 2, L = c - a;
      b.cx(0.2, 0.9, L, 'branco', xLimpa, 0.15, m, 0.04); b.cx(0.1, 1.6, L, 'vidro', xLimpa, 1.05, m, 0.02); b.cx(0.22, 0.12, L, 'teal', xLimpa, 2.65, m, 0.03);
    });
    b.cx(0.3, 2.8, 0.3, 'acoEsc', xLimpa, 0.15, 4.6, 0.04); b.cx(0.3, 2.8, 0.3, 'acoEsc', xLimpa, 0.15, 5.8, 0.04);
    // pesagem e dispensação: sala de vidro com fluxo de ar por cima
    {
      const px0 = x0 + 0.2, px1 = -9.8, pz0 = z0 + 0.2, pz1 = -0.8;
      b.cx(px1 - px0, 0.03, pz1 - pz0, 'branco', (px0 + px1) / 2, 0.17, (pz0 + pz1) / 2, 0.01);
      b.cx(0.1, 2.4, pz1 - pz0, 'vidro', px1, 0.15, (pz0 + pz1) / 2, 0.02); b.cx(px1 - px0 - 1.2, 2.4, 0.1, 'vidro', (px0 + px1) / 2 + 0.6, 0.15, pz1, 0.02);
      b.cx(px1 - px0, 0.35, pz1 - pz0, 'branco', (px0 + px1) / 2, 2.55, (pz0 + pz1) / 2, 0.06);
      b.cx(2.2, 0.06, 1.6, 'gelo', (px0 + px1) / 2, 2.5, (pz0 + pz1) / 2, 0.02);
      b.cx(1.0, 0.12, 1.0, 'aco', -11.9, 0.17, -2.0, 0.03); b.cx(0.3, 1.0, 0.2, 'grafite', -11.9, 0.17, -2.6, 0.03); b.cx(0.36, 0.26, 0.04, 'tela', -11.9, 1.0, -2.48, 0.01);
      b.cil(0.3, 0.3, 0.7, 'tambor', -11.9, 0.29, -2.0, 16);
      b.cx(1.4, 0.85, 0.6, 'aco', -10.6, 0.17, -3.3, 0.04); b.cx(0.5, 0.1, 0.4, 'grafite', -10.9, 1.02, -3.3, 0.02); b.cx(0.3, 0.22, 0.3, 'saco', -10.3, 1.02, -3.3, 0.04);
      pessoa(b, -10.9, -2.2, -1.2, { roupa: 'roupaBranca', pele: 'pele2', capacete: 'branco' });
    }
    // trem de processo em linha: granulação, secagem, mistura, compressão e revestimento
    const zp = 3;
    // granulador de alto cisalhamento
    b.cx(1.6, 0.8, 1.3, 'branco', -11.5, 0.15, zp, 0.1); b.cil(0.62, 0.55, 0.8, 'aco', -11.5, 0.95, zp, 28);
    b.add(esfG(0.62, 28, 10, Math.PI / 2), 'aco', -11.5, 1.75, zp, 0, 1, 0.35, 1); b.cx(0.5, 0.45, 0.5, 'azulEsc', -12.15, 1.6, zp, 0.08);
    b.cx(0.45, 1.3, 0.35, 'branco', -10.5, 0.15, zp + 0.8, 0.05); b.cx(0.32, 0.24, 0.03, 'tela', -10.5, 1.05, zp + 0.98, 0.01);
    // secador de leito fluidizado
    b.cx(1.4, 0.4, 1.4, 'grafite', -9.2, 0.15, zp, 0.06); b.add(coneG(0.55, 0.6, 24), 'aco', -9.2, 0.85, zp, 0, 1, 1, 1, Math.PI);
    b.cil(0.55, 0.55, 1.2, 'aco', -9.2, 1.15, zp, 28); b.cil(0.68, 0.68, 0.9, 'gelo', -9.2, 2.35, zp, 28); b.cil(0.15, 0.15, 1.6, 'acoEsc', -9.2, 3.25, zp, 12);
    b.add(torG(0.56, 0.05), 'acoEsc', -9.2, 1.75, zp, 0, 1, 1, 1, Math.PI / 2);
    // misturador de contentor (bin) girando entre dois pilares
    b.cx(0.3, 2.3, 0.5, 'branco', -7.75, 0.15, zp, 0.06); b.cx(0.3, 2.3, 0.5, 'branco', -6.05, 0.15, zp, 0.06); b.cx(2.0, 0.25, 0.6, 'grafite', -6.9, 0.15, zp, 0.04);
    const bin = new THREE.Group(); bin.position.set(-6.9, 1.7, zp); FAB.grupo.add(bin);
    {
      const mb = new THREE.MeshStandardMaterial({ color: '#D2D9E0', roughness: 0.3, metalness: 0.55 });
      const corpo = new THREE.Mesh(rbox(1.0, 1.0, 1.0, 0.12), mb); corpo.castShadow = true;
      const cone = new THREE.Mesh(coneG(0.55, 0.55, 4), mb); cone.position.y = -0.75; cone.rotation.set(Math.PI, Math.PI / 4, 0);
      const eixo = new THREE.Mesh(cilG(0.08, 0.08, 1.7, 12), new THREE.MeshStandardMaterial({ color: '#8F9AA6', metalness: 0.5, roughness: 0.4 })); eixo.rotation.z = Math.PI / 2;
      bin.add(corpo, cone, eixo);
      animadores.push(dt => { bin.rotation.x += dt * 0.8; });
    }
    // compressora rotativa
    b.cx(1.6, 1.0, 1.3, 'branco', -4.6, 0.15, zp, 0.1); b.cx(1.4, 0.8, 1.1, 'vidro', -4.6, 1.15, zp, 0.06); b.cil(0.45, 0.45, 0.12, 'aco', -4.6, 1.2, zp, 28);
    b.cx(1.6, 0.15, 1.3, 'laranja', -4.6, 1.95, zp, 0.04); b.add(coneG(0.35, 0.6, 20), 'aco', -4.6, 2.5, zp, 0, 1, 1, 1, Math.PI); b.cil(0.35, 0.35, 0.25, 'aco', -4.6, 2.8, zp, 20);
    b.cx(0.5, 0.4, 0.05, 'tela', -4.0, 0.7, zp + 0.68, 0.02);
    // revestidora: tambor perfurado atrás de uma janela redonda
    b.cx(1.7, 1.7, 1.4, 'branco', -2.4, 0.15, zp, 0.12); b.add(cilG(0.55, 0.55, 0.06, 28), 'vidro', -2.4, 1.0, zp + 0.72, 0, 1, 1, 1, Math.PI / 2);
    b.add(cilG(0.5, 0.5, 0.9, 28), 'aco', -2.4, 1.0, zp + 0.2, 0, 1, 1, 1, Math.PI / 2); b.add(torG(0.56, 0.05), 'acoEsc', -2.4, 1.0, zp + 0.74, 0, 1, 1, 1, 0);
    b.cil(0.12, 0.12, 1.4, 'acoEsc', -2.4, 1.85, zp - 0.4, 12);
    // contentores de granel esperando a embalagem
    [-11, -9.2, -7.4, -5.6, -3.8].forEach((x, i) => { if (i === 3) return; b.cx(0.9, 0.12, 0.9, 'acoEsc', x, 0.15, 7.6, 0.03); b.cx(0.8, 0.9, 0.8, 'aco', x, 0.3, 7.6, 0.08); b.add(coneG(0.45, 0.4, 4), 'aco', x, 0.15 + 0.12, 7.6, Math.PI / 4, 1, 1, 1, Math.PI); });
    b.cx(xLimpa - x0 - 1, 0.02, 0.12, 'amarelo', (x0 + xLimpa) / 2, 0.17, 1.6, 0.01); b.cx(xLimpa - x0 - 1, 0.02, 0.12, 'amarelo', (x0 + xLimpa) / 2, 0.17, 4.6, 0.01);
    pessoa(b, -8.1, 4.1, 0.6, { capacete: 'branco', roupa: 'roupaBranca', pele: 'pele1' });
    pessoa(b, -3.6, 1.9, 2.6, { capacete: 'branco', roupa: 'roupaBranca', pele: 'pele3' });
    // linhas de embalagem
    const L = [{ id: 'L1', z: -1.0 }, { id: 'L2', z: 3.2 }, { id: 'L3', z: 7.4 }];
    const matsLinha = { correia: BASE.correia };
    const xe0 = -0.6;
    [-3.1, 1.1, 5.3, 9.3].forEach(z => b.cx(x1 - xe0 - 0.6, 0.02, 0.12, 'amarelo', (xe0 + x1) / 2, 0.15, z, 0.01));
    L.forEach((l, i) => {
      const m = BASE.pad.clone();
      const faixa = new THREE.Mesh(placaG(x1 - xe0 - 0.6, 3.0, 0.02, 0.5), m);
      faixa.position.set((xe0 + x1) / 2, 0.15, l.z); faixa.receiveShadow = true; FAB.grupo.add(faixa); FAB.malhas.push(faixa);
      // alimentador do granel
      [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([a, c]) => b.cx(0.1, 1.3, 0.1, 'acoEsc', 0 + a, 0.15, l.z + c, 0.03));
      b.cx(0.9, 0.5, 0.9, 'aco', 0, 1.45, l.z, 0.06); b.add(coneG(0.5, 0.45, 4), 'aco', 0, 1.25, l.z, Math.PI / 4, 1, 1, 1, Math.PI);
      // blisteradeira: bobina de filme, forma, sela com alumínio e corta
      b.cx(2.6, 0.75, 1.3, 'branco', 1.4, 0.15, l.z, 0.1); b.cx(2.6, 0.1, 1.3, 'aco', 1.4, 0.9, l.z, 0.02); b.cx(2.4, 0.6, 1.1, 'vidro', 1.4, 1.0, l.z, 0.05);
      b.cx(2.6, 0.12, 1.3, i === 1 ? 'laranja' : 'teal', 1.4, 1.6, l.z, 0.03);
      b.add(cilG(0.32, 0.32, 0.7, 24), 'gelo', 0.35, 1.25, l.z - 0.2, 0, 1, 1, 1, Math.PI / 2); b.add(cilG(0.26, 0.26, 0.7, 24), 'aco', 2.4, 1.95, l.z, 0, 1, 1, 1, Math.PI / 2);
      b.cx(0.45, 0.35, 0.05, 'tela', 2.3, 0.45, l.z + 0.67, 0.02);
      // encartuchadeira (cartucho e bula)
      embaladora(b, 4.0, l.z);
      // balança de checagem com o cesto de rejeito
      b.cx(1.2, 0.8, 0.8, 'aco', 6.3, 0.15, l.z, 0.04); b.cx(0.5, 0.15, 0.7, 'grafite', 6.3, 0.95, l.z, 0.03); b.cx(0.5, 0.5, 0.45, 'vermelho', 6.3, 0.15, l.z + 0.75, 0.04);
      b.cx(0.3, 0.6, 0.15, 'branco', 6.8, 0.95, l.z - 0.5, 0.03); b.cx(0.24, 0.18, 0.02, 'tela', 6.8, 1.3, l.z - 0.42, 0.01);
      // serialização: impressora e câmera sobre a esteira
      b.cx(1.4, 0.8, 0.9, 'grafite', 8.1, 0.15, l.z, 0.06); b.cx(0.1, 1.2, 0.1, 'acoEsc', 8.1, 0.95, l.z - 0.55, 0.03);
      b.cx(0.9, 0.12, 0.12, 'acoEsc', 8.1, 2.1, l.z - 0.15, 0.03); b.cx(0.3, 0.3, 0.35, 'preto', 7.85, 1.75, l.z, 0.05); b.cx(0.3, 0.35, 0.3, 'azulEsc', 8.4, 1.7, l.z, 0.05);
      b.cx(0.5, 0.35, 0.05, 'tela', 8.6, 0.55, l.z + 0.48, 0.02);
      // encaixotadora e paletização
      b.cx(1.5, 1.4, 1.4, 'branco', 10.1, 0.15, l.z, 0.1); b.cx(1.52, 0.12, 1.42, 'laranja', 10.1, 1.55, l.z, 0.03); b.cx(0.9, 0.5, 0.05, 'vidro', 10.1, 0.8, l.z + 0.72, 0.02);
      pilhaCaixas(b, 12.0, l.z, 'kraft');
      const correia = esteira(b, 2.7, 9.4, l.z, matsLinha);
      FAB.grupo.add(correia);
      pessoa(b, 1.6, l.z + 1.15, 0.4, { capacete: 'branco', roupa: 'roupaBranca', pele: peles[i] });
      pessoa(b, 11.0, l.z + 1.2, -0.6, { capacete: 'branco', roupa: 'roupaAzul', pele: peles[(i + 1) % 3] });
      const ocup = dados.linhas[l.id].ocupacao;
      const nItens = Math.round(ocup / 8);
      // tubos de efervescente na L1, cartelas de blister na L2, cartuchos na L3
      const geo = i === 0 ? new THREE.CylinderGeometry(0.1, 0.1, 0.36, 14) : i === 1 ? rbox(0.34, 0.04, 0.22, 0.015) : rbox(0.38, 0.2, 0.26, 0.03);
      const itens = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.45 }), nItens);
      const coresProd = [['#FFFFFF', '#FCEFE3', '#E3F3EC'], ['#C9D2DA', '#B4BEC8', '#D9E0E6'], ['#FFFFFF', '#DCE8F6', '#FDE7EC']][i];
      for (let k = 0; k < nItens; k++) itens.setColorAt(k, cv.set(coresProd[k % coresProd.length]));
      itens.castShadow = true; FAB.grupo.add(itens);
      const velocidade = 0.3 + ocup / 120;
      animadores.push((dt, t) => {
        const ini = 2.8, comp = 6.4;
        for (let k = 0; k < nItens; k++) {
          const x = ini + ((t * velocidade + k * comp / nItens) % comp);
          dm.position.set(x, i === 0 ? 1.08 : i === 1 ? 0.92 : 1.0, l.z + ((k % 3) - 1) * 0.22); dm.rotation.set(0, i === 0 ? 0 : k, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); itens.setMatrixAt(k, dm.matrix);
        }
        itens.instanceMatrix.needsUpdate = true;
      });
      linhas[l.id] = { faixa, faixaMat: m, luzes: torreLuz(FAB.grupo, 11.0, l.z - 0.6, 1.55), z: l.z };
    });
    fecharZona(FAB, b);
    animadores.push(dt => { BASE.correia.map.offset.x -= dt * 0.5; });
    sombra(cx, cz, x1 - x0, z1 - z0, 0.2);
    FAB.ancora.set(0, 6.6, 1.5); FAB.alvo.set(0, 1, 3); FAB.dir.set(0.4, 0.85, 1).normalize(); FAB.folga = 0.04;
  }

  // ------------------------------------------------ controle de qualidade
  const CQ = novaZona('cq');
  {
    const b = new Montador();
    const x0 = 16, x1 = 24, z0 = -17, z1 = -11, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    pad(CQ, cx, cz, x1 - x0 + 2, z1 - z0 + 2);
    b.cx(x1 - x0, 0.15, z1 - z0, 'gelo', cx, 0, cz, 0.05);
    b.cx(x1 - x0, 3.4, 0.3, 'branco', cx, 0, z0, 0.06); b.cx(0.3, 3.4, z1 - z0, 'branco', x0, 0, cz, 0.06); b.cx(0.3, 3.4, z1 - z0, 'branco', x1, 0, cz, 0.06);
    b.cx(x1 - x0, 0.35, 0.32, 'teal', cx, 3.1, z0, 0.04); b.cx(0.32, 0.35, z1 - z0, 'teal', x0, 3.1, cz, 0.04); b.cx(0.32, 0.35, z1 - z0, 'teal', x1, 3.1, cz, 0.04);
    b.cx(x1 - x0, 0.9, 0.25, 'branco', cx, 0, z1, 0.06); b.cx(x1 - x0 - 0.4, 1.4, 0.08, 'vidro', cx, 0.9, z1, 0.02);
    // bancadas, capela e equipamentos
    [[cx - 1.8, -14.6], [cx + 1.8, -14.6]].forEach(([x, z]) => {
      b.cx(2.8, 0.85, 0.9, 'branco', x, 0, z, 0.06); b.cx(2.84, 0.06, 0.94, 'grafite', x, 0.85, z, 0.02);
      b.cx(0.4, 0.35, 0.35, 'cinza', x - 0.8, 0.91, z, 0.06); b.cil(0.08, 0.12, 0.3, 'vidro', x, 0.91, z + 0.1, 14); b.cil(0.06, 0.06, 0.25, 'teal', x + 0.4, 0.91, z - 0.1, 12); b.cx(0.5, 0.06, 0.35, 'branco', x + 0.8, 0.91, z, 0.02);
    });
    b.cx(2.2, 2.4, 0.9, 'branco', cx + 1.9, 0.15, z0 + 0.6, 0.08); b.cx(2.0, 1.0, 0.06, 'vidro', cx + 1.9, 1.1, z0 + 1.07, 0.02);
    b.cx(1.4, 1.8, 0.7, 'cinza', cx - 2.2, 0.15, z0 + 0.5, 0.08);
    pessoa(b, cx - 1.6, -13.7, Math.PI, { roupa: 'roupaBranca', pele: 'pele1' });
    pessoa(b, cx + 2.4, -15.4, 0.2, { roupa: 'roupaBranca', pele: 'pele3' });
    fecharZona(CQ, b);
    sombra(cx, cz, x1 - x0, z1 - z0, 0.25);
    CQ.ancora.set(cx, 4.6, cz); CQ.alvo.set(cx, 1, cz); CQ.dir.set(0.15, 0.85, 1).normalize(); CQ.folga = 0.35;
  }

  // ------------------------------------------------ armazém de produto acabado
  const ARM = novaZona('armazem');
  const fileiras = [17.2, 21.5, 25.8];
  const paletes = [];
  {
    const b = new Montador();
    const x0 = 15, x1 = 28, z0 = -4.5, z1 = 10.5, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    pad(ARM, cx, cz, x1 - x0 + 2, z1 - z0 + 1.6);
    b.cx(x1 - x0, 0.15, z1 - z0, 'piso', cx, 0, cz, 0.05);
    b.cx(x1 - x0, 6.6, 0.35, 'cinza', cx, 0, z0, 0.06); b.cx(x1 - x0, 0.6, 0.38, 'branco', cx, 6.6, z0, 0.05);
    b.cx(0.35, 6.6, z1 - z0, 'cinza', x1, 0, cz, 0.06); b.cx(0.38, 0.6, z1 - z0, 'branco', x1, 6.6, cz, 0.05);
    b.cx(0.3, 1.0, z1 - z0, 'cinza', x0, 0, cz, 0.06);
    // fachada das docas: baixa, com 3 portais
    [[15.1, 16.8], [19.6, 20.2], [22.8, 23.4], [26.2, 27.9]].forEach(([a, c]) => b.cx(c - a, 1.0, 0.3, 'cinza', (a + c) / 2, 0, z1, 0.06));
    [18.2, 21.5, 24.8].forEach(x => {
      b.cx(0.35, 4.2, 0.4, 'grafite', x - 1.55, 0, z1, 0.06); b.cx(0.35, 4.2, 0.4, 'grafite', x + 1.55, 0, z1, 0.06); b.cx(3.45, 0.5, 0.42, 'grafite', x, 3.7, z1, 0.06);
      b.cx(2.8, 0.15, 1.2, 'acoEsc', x, 0.9, z1 + 0.55, 0.03); b.cx(2.8, 0.9, 0.12, 'grafite', x, 0, z1 + 1.1, 0.03);
      b.cx(0.25, 0.5, 0.25, 'amarelo', x - 1.1, 0.4, z1 + 1.2, 0.05); b.cx(0.25, 0.5, 0.25, 'amarelo', x + 1.1, 0.4, z1 + 1.2, 0.05);
    });
    [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z]) => b.cx(0.35, 7.2, 0.35, 'acoEsc', x, 0, z, 0.05));
    fileiras.forEach(x => rackLinha(b, x, 2.4, 12, 2.4, 3, false));
    // circulação: faixa amarela dos corredores
    [19.35, 23.65].forEach(x => b.cx(0.1, 0.02, 13, 'amarelo', x, 0.15, 2.4, 0.01));
    pessoa(b, 27.2, 9.2, -2.4, { capacete: 'amarelo', roupa: 'laranja', pele: 'pele2' });
    fecharZona(ARM, b);
    // vagas de palete: 3 fileiras x 2 lados x 5 baias x 3 níveis
    fileiras.forEach(x => [-0.62, 0.62].forEach(lado => { for (let bz = 0; bz < 5; bz++) for (let n = 0; n < 4; n++) paletes.push({ x: x + lado, y: n === 0 ? 0.15 : n * 1.8 - 0.03, z: -2.4 + bz * 2.4 }); }));
    sombra(cx, cz, x1 - x0, z1 - z0, 0.25);
    ARM.ancora.set(cx, 8.2, 2); ARM.alvo.set(cx, 2, 3); ARM.dir.set(-0.5, 0.9, 1).normalize(); ARM.folga = 0.05;
  }
  // os paletes: quantidade de cada item proporcional à cobertura (em dias)
  const nPal = paletes.length;
  const ordem = paletes.map((_, i) => i).sort((a, b) => (paletes[a].x - paletes[b].x) || (paletes[a].z - paletes[b].z) || (paletes[a].y - paletes[b].y));
  const totalCob = dados.skus.reduce((s, k) => s + k.cobertura, 0);
  const usados = Math.round(nPal * 0.86);
  const donos = [];
  dados.skus.forEach(k => { const n = Math.max(1, Math.round(usados * k.cobertura / totalCob)); for (let i = 0; i < n; i++) donos.push(k); });
  const ocupados = ordem.filter((_, i) => i % 7 !== 3).slice(0, Math.min(donos.length, nPal));
  const madeiras = new THREE.InstancedMesh(rbox(1.1, 0.14, 1.05, 0.03), std('#C99A66', 0.85), ocupados.length);
  const cargas = new THREE.InstancedMesh(rbox(1.04, 1.15, 0.98, 0.06), new THREE.MeshStandardMaterial({ roughness: 0.85 }), ocupados.length);
  const skuDoPalete = [];
  ocupados.forEach((pi, i) => {
    const p = paletes[pi];
    dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1);
    dm.position.set(p.x, p.y + 0.07, p.z); dm.updateMatrix(); madeiras.setMatrixAt(i, dm.matrix);
    dm.position.set(p.x, p.y + 0.72, p.z); dm.updateMatrix(); cargas.setMatrixAt(i, dm.matrix);
    skuDoPalete.push(donos[i]);
  });
  [madeiras, cargas].forEach(m => { m.castShadow = true; m.receiveShadow = true; ARM.grupo.add(m); ARM.malhas.push(m); });
  function pintarPaletes(corDe) { skuDoPalete.forEach((k, i) => cargas.setColorAt(i, cv.set(corDe(k)))); cargas.instanceColor.needsUpdate = true; }
  pintarPaletes(k => k.cor);

  // ------------------------------------------------ docas e expedição
  const DOC = novaZona('docas');
  {
    const b = new Montador();
    pad(DOC, 21.5, 15.2, 14.5, 8.4, 0.01);
    b.em(18.2, 0, 11.05, 0, () => caminhao(b, 'laranja'));
    b.em(24.8, 0, 11.05, 0, () => caminhao(b, 'azulEsc'));
    [[20.9, 12.4], [22.1, 12.4], [21.5, 13.7]].forEach(([x, z], i) => pilhaCaixas(b, x, z, i === 2 ? 'branco' : 'kraft'));
    pessoa(b, 22.9, 13.2, -0.9, { capacete: 'amarelo', roupa: 'laranja', pele: 'pele1' });
    fecharZona(DOC, b);
    sombra(18.2, 16, 2.6, 10, 0.3); sombra(24.8, 16, 2.6, 10, 0.3);
    DOC.ancora.set(21.5, 5.2, 15.5); DOC.alvo.set(21.5, 1, 15); DOC.dir.set(0.3, 0.7, 1).normalize(); DOC.folga = 0.1;
  }

  // ------------------------------------------------ veículos em movimento
  function veiculo(fn, mats) { const g = new THREE.Group(); const b = new Montador(); fn(b); b.fechar(g, mats || BASE); raiz.add(g); return g; }
  const empi = veiculo(empilhadeira);
  const palEmpi = veiculo(b => { b.cx(1.1, 0.14, 1.0, 'madeira', 0, 0, 0, 0.03); b.cx(1.0, 0.9, 0.95, 'kraft', 0, 0.14, 0, 0.05); });
  empi.add(palEmpi); palEmpi.position.set(0, 0.28, 1.2);
  const rebocador = veiculo(b => {
    b.cx(1.0, 0.7, 1.5, 'laranja', 0, 0.25, 0, 0.15); b.cx(0.9, 0.06, 1.0, 'grafite', 0, 1.6, -0.2, 0.03);
    [[-0.42, -0.5], [0.42, -0.5]].forEach(([x, z]) => b.cx(0.05, 0.7, 0.05, 'grafite', x, 0.95, z, 0.02));
    pessoa(b, 0, -0.25, 0, { sentado: true, roupa: 'roupaAzul', pele: 'pele3' });
    [-2.0, -3.9].forEach(z => { b.cx(1.1, 0.12, 1.6, 'acoEsc', 0, 0.35, z, 0.03); for (let k = 0; k < 2; k++) b.cx(0.95, 0.28, 1.3, k ? 'leite' : 'saco', 0, 0.47 + k * 0.28, z, 0.12); b.cx(0.06, 0.06, 0.5, 'grafite', 0, 0.35, z + 1.0, 0.02); });
    [[-0.45, 0.45], [0.45, 0.45], [-0.45, -0.45], [0.45, -0.45], [-0.5, -1.6], [0.5, -1.6], [-0.5, -2.4], [0.5, -2.4], [-0.5, -3.5], [0.5, -3.5], [-0.5, -4.3], [0.5, -4.3]].forEach(([x, z]) => b.add(cilG(0.2, 0.2, 0.16, 14), 'borracha', x, 0.2, z, 0, 1, 1, 1, 0, Math.PI / 2));
  });
  const caminhaoRua = veiculo(b => b.em(0, 0, -5, 0, () => caminhao(b, 'laranja')));
  const caminhaoChegada = veiculo(b => b.em(0, 0, -5, 0, () => caminhao(b, 'teal')));
  caminhaoChegada.position.set(9, 0, -22); caminhaoChegada.rotation.y = -Math.PI / 2;
  animadores.push((dt, t) => {
    // empilhadeira: corredor do armazém até a doca e volta (garfo à frente)
    const c = (t * 0.09) % 2, ida = c < 1, f = ida ? c : 2 - c, e = f * f * (3 - 2 * f);
    empi.position.set(19.35, 0, -1.8 + e * 11.2); empi.rotation.y = ida ? 0 : Math.PI;
    palEmpi.visible = ida;
    // rebocador: leva matéria-prima do almoxarifado ao galpão
    const r = (t * 0.06) % 2, ir = r < 1, fr = ir ? r : 2 - r, er = fr * fr * (3 - 2 * fr);
    rebocador.position.set(-6 + er * 17, 0, -6.4); rebocador.rotation.y = ir ? Math.PI / 2 : -Math.PI / 2;
    // caminhão de entrega na rua da frente, encolhe ao sair da maquete
    const u = (t * 0.035) % 1, xr = 38 - u * 76;
    caminhaoRua.position.set(xr, 0, 22.8); caminhaoRua.rotation.y = -Math.PI / 2;
    const borda = Math.min(1, (38 - Math.abs(xr)) / 4); caminhaoRua.scale.setScalar(Math.max(0.001, borda));
  });

  // ------------------------------------------------ fluxos: plano descendo (laranja) e realizado subindo (azul)
  const fluxos = new THREE.Group(); raiz.add(fluxos);
  const fluxosAnim = [];
  function arco(a, b, cor, altura, vel) {
    const meio = a.clone().lerp(b, 0.5); meio.y = Math.max(a.y, b.y) + altura;
    const curva = new THREE.QuadraticBezierCurve3(a, meio, b);
    const geo = new THREE.TubeGeometry(curva, 80, 0.09, 8, false);
    const t = texTraco(); t.repeat.set(Math.max(3, Math.round(curva.getLength() / 4)), 1);
    const m = new THREE.MeshBasicMaterial({ color: cor, map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.95 });
    const tubo = new THREE.Mesh(geo, m); tubo.renderOrder = 3;
    const trilho = new THREE.Mesh(new THREE.TubeGeometry(curva, 80, 0.05, 6, false), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }));
    fluxos.add(tubo, trilho);
    fluxosAnim.push(dt => { t.offset.x -= dt * vel; });
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  arco(V(-25, 1.4, -4.6), V(-4, 3.2, 1), dados.cores.plano, 6, 0.55);       // programação libera ordens para a fábrica
  arco(V(-23.5, 4.9, -4.6), V(-2, 4.6, -12.5), dados.cores.plano, 7, 0.55); // MRP pede material: compra e recebimento
  arco(V(2, 3.2, 1), V(-21, 2.2, -4.6), dados.cores.real, 9, 0.45);        // apontamentos voltam para o planejamento
  arco(V(21.5, 3.8, 12), V(-21.5, 14.5, -7.5), dados.cores.real, 10, 0.45); // entregas alimentam os indicadores
  [-29.5, -26.5, -23.5, -20.5].forEach(x => arco(V(x + 0.4, T.y[2] + 2.75, T.z1 + 0.35), V(x + 2.6, T.y[2] + 2.75, T.z1 + 0.35), dados.cores.plano, 0.7, 0.7));
  arco(V(-17.5, T.y[2] + 0.3, T.z1 + 0.35), V(-28.5, T.y[1] + 2.4, T.z1 + 0.35), dados.cores.plano, 0.4, 0.6); // plano aprovado desce para o MPS
  animadores.push(dt => fluxosAnim.forEach(f => f(dt)));

  // ------------------------------------------------ marcador da etapa selecionada
  const pin = new THREE.Group();
  {
    const mPin = new THREE.MeshStandardMaterial({ color: dados.cores.selecao, roughness: 0.35, emissive: dados.cores.selecao, emissiveIntensity: 0.25 });
    const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), mPin); cabeca.position.y = 1.55;
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.4, 24), mPin); ponta.rotation.x = Math.PI; ponta.position.y = 0.75;
    const miolo = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.4 }));
    miolo.position.set(0, 1.6, 0.45);
    pin.add(cabeca, ponta, miolo); pin.visible = false; raiz.add(pin);
  }
  let pinZona = null;
  animadores.push((dt, t) => {
    if (!pinZona) return;
    pin.position.set(pinZona.ancora.x, pinZona.ancora.y + 1.2 + Math.sin(t * 2.4) * 0.25, pinZona.ancora.z);
    pin.rotation.y += dt * 0.9;
  });

  // ------------------------------------------------ API para o mapa
  const neutro = new THREE.Color('#DCE2E8');
  const clareado = (hex, f) => new THREE.Color(hex).lerp(new THREE.Color('#FFFFFF'), f);
  function pintarZona(id, hex) {
    const z = zonas.get(id);
    if (!z || !z.padMat) return;
    z.padMat.color.copy(hex ? clareado(hex, 0.35) : neutro);
  }
  function pintarLinha(l, hex) { linhas[l].faixaMat.color.copy(hex ? clareado(hex, 0.3) : BASE.piso.color); }
  function luzLinha(l, status) {
    const cores = { ok: '#22C77A', atencao: '#F5B71F', critico: '#FF4D52' };
    Object.entries(linhas[l].luzes).forEach(([st, m]) => {
      const on = st === status;
      m.color.set(on ? cores[st] : '#5B636D'); m.emissive.set(on ? cores[st] : '#000000'); m.emissiveIntensity = on ? 1.6 : 0;
    });
  }
  function destacar(id, ligado) {
    const z = zonas.get(id);
    if (!z) return;
    Object.values(z.mats).forEach(m => { if (m.emissive) { m.emissive.set(ligado ? '#4F8FF7' : '#000000'); m.emissiveIntensity = ligado ? 0.16 : 0; } });
  }
  function marcar(id) { pinZona = id ? zonas.get(id) : null; pin.visible = !!pinZona; }
  zonas.delete('torre-casca');

  // caixas de clique: uma por zona. Nas salas da torre, a caixa é o andar inteiro daquela sala.
  scene.updateMatrixWorld(true);
  zonas.forEach(z => { z.caixa = new THREE.Box3().setFromObject(z.grupo); });
  salas.forEach(s => {
    const z = zonas.get(s.id), y = T.y[s.andar];
    z.caixa.set(new THREE.Vector3(s.x0, y - 0.05, T.z0), new THREE.Vector3(s.x1, y + 3.35, T.z1));
  });
  // onde ficam as etiquetas das linhas e de cada item no armazém
  const ancorasLinha = {};
  Object.entries(linhas).forEach(([l, v]) => { ancorasLinha[l] = new THREE.Vector3(12.0, 3.2, v.z); });
  const centrosSku = new Map();
  ocupados.forEach((pi, i) => {
    const k = skuDoPalete[i], p = paletes[pi];
    if (!centrosSku.has(k.id)) centrosSku.set(k.id, { soma: new THREE.Vector3(), n: 0, topo: 0 });
    const c = centrosSku.get(k.id); c.soma.add(new THREE.Vector3(p.x, 0, p.z)); c.n++; c.topo = Math.max(c.topo, p.y + 1.3);
  });
  centrosSku.forEach((c, id) => centrosSku.set(id, c.soma.divideScalar(c.n).setY(7.2)));

  // etiqueta de cada andar fica do lado de fora da torre, na altura do meio do andar
  const ancorasAndar = { ibp: V(T.x0 - 0.3, T.y[2] + 1.7, T.z1), tatico: V(T.x0 - 0.3, T.y[1] + 1.7, T.z1), operacional: V(T.x0 - 0.3, T.y[0] + 1.7, T.z1) };
  return {
    scene, raiz, zonas, linhas, fluxos, ancorasLinha, centrosSku, ancorasAndar,
    anim(dt, t) { animadores.forEach(f => f(dt, t)); },
    pintarZona, pintarLinha, luzLinha, pintarPaletes, destacar, marcar,
    limites: new THREE.Box3(new THREE.Vector3(-37, 0, -27), new THREE.Vector3(37, 12, 27))
  };
}

// peças e materiais que o mundo e o Brasil (mapa-rede-cena.js) também usam
export { Montador, materiaisBase, std, rbox, cilG, esfG, capG, coneG, placaG, retArred, tex, texSombra, texTraco, pessoa, FONTE };

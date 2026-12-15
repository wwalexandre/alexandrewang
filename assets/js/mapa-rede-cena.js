// Os níveis "mundo" e "Brasil" do mapa 3D do S&OP e IBP (mapa-pcp.js). O mundo é um mapa-múndi de pontos com as
// 3 fábricas do grupo e as rotas de navio e de avião; o Brasil é uma placa em relevo com portos, aeroportos, a
// fábrica, os CDs, os clientes e os hospitais com consignação. Contornos reais e simplificados (Natural Earth e
// IBGE, em pcp-contornos.js) e modelos 3D da Kenney (CC0, em pcp-modelos.js). Cada local e cada rota fica num grupo
// próprio, para o mapa pintar o status, apagar o que está fora da BU e acender o que o visitante aponta.
import * as THREE from './vendor/three-pcp.min.js';
import { Montador, materiaisBase, std, rbox, cilG, esfG, capG, coneG, placaG, tex, texTraco, FONTE } from './mapa-pcp-cena.js';

import { BRASIL, BRASIL_ILHAS, UF_CONTORNO, DIVISAS, FRONTEIRAS, dentro, eTerra, noBrasil, AMAZONAS, PASSAGEM } from './pcp-geo.js';
import { MODELOS } from './pcp-modelos.js';

// ---------------------------------------------------------------- modelos 3D (Kenney, CC0)
// Cada modelo vem em partes, uma por material da paleta do mapa, com posições inteiras e índices em base64. Aqui a
// solda é desfeita e a normal de cada face é calculada, para o visual facetado; o uv vazio deixa a parte fundir com
// as peças desenhadas por código no mesmo Montador.
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const MOD = new Map();
function geoModelo(nome) {
  if (MOD.has(nome)) return MOD.get(nome);
  const M = MODELOS[nome];
  const partes = M.partes.map(pt => {
    const q = new Int16Array(bytes(pt.p)), pos = new Float32Array(q.length);
    for (let k = 0; k < q.length; k++) pos[k] = q[k] / M.q;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(pt.i)), 1));
    const f = g.toNonIndexed(); g.dispose();
    f.computeVertexNormals();
    f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2));
    return { mat: pt.mat, geo: f };
  });
  const r = { partes, caixa: M.caixa }; MOD.set(nome, r); return r;
}
// põe o modelo no Montador: o maior lado horizontal fica com "comp" unidades, apoiado em y
function modelo(b, nome, comp, x, y, z, ry) { geoModelo(nome).partes.forEach(p => b.add(p.geo, p.mat, x || 0, y || 0, z || 0, ry || 0, comp)); }

// ---------------------------------------------------------------- projeções (plana, latitude e longitude em linha reta)
const KM = 0.34;                                  // mundo: unidades por grau
const pMundo = (lon, lat, y = 0) => new THREE.Vector3(lon * KM, y, -(lat - 10) * KM);
const KBX = 1.5, KBZ = 1.55;                     // Brasil: unidades por grau
const pBrasil = (lon, lat, y = 0) => new THREE.Vector3((lon + 53) * KBX, y, -(lat + 14.5) * KBZ);
const TOPO_BR = 0.9;                              // altura da placa do Brasil
const TOPO_PONTO = 0.22;                          // altura dos pontos de terra do mundo

// textura do mar: grade de latitude e longitude, linhas do equador e do trópico e o nome dos oceanos
function texMar(w, h, opc) {
  return tex(w, h, (g, W, H) => {
    const grad = g.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H / 2, W * 0.62);
    grad.addColorStop(0, '#C9D8E4'); grad.addColorStop(1, '#B2C6D6');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    const X = lon => (lon - opc.lon0) / (opc.lon1 - opc.lon0) * W, Y = lat => (opc.lat1 - lat) / (opc.lat1 - opc.lat0) * H;
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2;
    for (let lon = Math.ceil(opc.lon0 / opc.passo) * opc.passo; lon <= opc.lon1; lon += opc.passo) { g.beginPath(); g.moveTo(X(lon), 0); g.lineTo(X(lon), H); g.stroke(); }
    for (let lat = Math.ceil(opc.lat0 / opc.passo) * opc.passo; lat <= opc.lat1; lat += opc.passo) { g.beginPath(); g.moveTo(0, Y(lat)); g.lineTo(W, Y(lat)); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke();
    g.setLineDash([14, 10]); g.strokeStyle = 'rgba(255,255,255,.8)';
    g.beginPath(); g.moveTo(0, Y(-23.44)); g.lineTo(W, Y(-23.44)); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(60,86,112,.38)'; g.textAlign = 'center';
    (opc.nomes || []).forEach(([txt, lon, lat, px]) => { g.font = '600 ' + px + 'px ' + FONTE; if (g.letterSpacing !== undefined) g.letterSpacing = (px * 0.3) + 'px'; g.fillText(txt, X(lon), Y(lat)); });
  });
}

// ---------------------------------------------------------------- peças de cada local (frente para +z)
function fabricaMini(b, w, d) {
  // a fábrica é o modelo industrial da Kenney (prédio com tanque e chaminé), de lado para o comprido ficar em x
  modelo(b, 'fabrica', Math.min(w * 0.95, d * 1.2 / geoModelo('fabrica').caixa[0]), 0, 0, 0, Math.PI / 2);
}
function galpao(b, w, d, h, portas) {
  b.cx(w, h, d, 'branco', 0, 0, 0, 0.06);
  b.cx(w + 0.08, 0.08, d + 0.08, 'cinza', 0, h, 0, 0.03);
  for (let i = 0; i < portas; i++) b.cx(w / (portas * 2.2), h * 0.55, 0.04, 'grafite', -w / 2 + w * (i + 0.5) / portas, 0, d / 2, 0.015);
  b.cx(w * 0.92, 0.03, 0.22, 'amarelo', 0, 0, d / 2 + 0.16, 0.01);
}
function guindaste(b) {
  [[-0.32, -0.18], [0.32, -0.18], [-0.32, 0.18], [0.32, 0.18]].forEach(([x, z]) => b.cx(0.06, 0.85, 0.06, 'branco', x, 0, z, 0.02));
  b.cx(0.8, 0.08, 0.5, 'azulEsc', 0, 0.85, 0, 0.03);
  b.cx(0.1, 0.06, 0.9, 'azulEsc', 0, 0.9, 0.45, 0.02);
  [['azul', -0.2, 0], ['grafite', 0.18, 0], ['cinzaMed', 0, 0.2]].forEach(([c, x, y]) => b.cx(0.36, 0.18, 0.16, c, x - 0.05, y, -0.55, 0.02));
  b.cx(0.36, 0.18, 0.16, 'azul', 0.3, 0, -0.75, 0.02);
}
function aeroportoMini(b) {
  b.cx(1.5, 0.03, 0.34, 'grafite', 0, 0, 0.15, 0.02);
  for (let x = -0.6; x <= 0.6; x += 0.3) b.cx(0.14, 0.01, 0.03, 'branco', x, 0.03, 0.15, 0.005);
  b.cil(0.07, 0.09, 0.7, 'branco', -0.45, 0, -0.35, 12);
  b.cil(0.17, 0.13, 0.14, 'tela', -0.45, 0.7, -0.35, 12);
  b.cil(0.19, 0.19, 0.04, 'grafite', -0.45, 0.84, -0.35, 12);
  b.cx(0.6, 0.26, 0.34, 'branco', 0.35, 0, -0.35, 0.05);
}
function hospitalMini(b, kits) {
  b.cx(0.62, 0.5, 0.48, 'branco', 0, 0, 0, 0.05);
  b.cx(0.64, 0.05, 0.5, 'azul', 0, 0.5, 0, 0.02);
  b.cx(0.26, 0.02, 0.07, 'branco', 0, 0.55, 0, 0.005); b.cx(0.07, 0.02, 0.26, 'branco', 0, 0.55, 0, 0.005);
  b.cx(0.26, 0.2, 0.03, 'vidro', 0, 0.06, 0.24, 0.01);
  for (let i = 0; i < kits; i++) b.cx(0.16, 0.1, 0.12, 'kraft', 0.44, i * 0.1, 0.12 - (i % 2) * 0.02, 0.02);
}
function distribuidorMini(b) {
  b.cx(0.55, 0.05, 0.45, 'madeira', 0, 0, 0, 0.01);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) b.cx(0.25, 0.18, 0.2, 'kraft', -0.13 + i * 0.26, 0.05 + k * 0.19, -0.1 + j * 0.21, 0.02);
}
function redeMini(b) {
  b.cx(0.62, 0.36, 0.42, 'branco', 0, 0, 0, 0.04);
  b.cx(0.66, 0.05, 0.2, 'azul', 0, 0.3, 0.27, 0.02);
  b.cx(0.5, 0.18, 0.03, 'vidro', 0, 0.05, 0.215, 0.01);
}
function navio(b) { modelo(b, 'navio', 1.45); }
function aviao(b) {
  b.add(capG(0.07, 0.62), 'branco', 0, 0, 0, 0, 1, 1, 1, Math.PI / 2);
  b.cx(0.95, 0.025, 0.2, 'branco', 0, -0.02, 0.02, 0.01);
  b.cx(0.34, 0.025, 0.1, 'branco', 0, 0, -0.34, 0.01);
  b.cx(0.025, 0.17, 0.13, 'azulEsc', 0, 0, -0.36, 0.01);
}
function caminhaoMini(b) { modelo(b, 'caminhao', 0.8); }

// ---------------------------------------------------------------- a cena dos dois níveis
export function criarRede({ dados, lg }) {
  const { LOCAIS, ROTAS, CORES } = dados;
  const BASE = materiaisBase();
  BASE.terra = std('#FBFCFD', 0.8);
  BASE.terraBr = std('#5D7186', 0.75);
  BASE.vizinho = std('#F4F7F9', 0.85);
  BASE.brasil = std('#F7F9FA', 0.86);
  const en = lg === 'en';
  const corStatus = st => (st === 'ok' || st === 'atencao' || st === 'critico' ? CORES[st] : '#AEB9C4');
  const locais = new Map(), rotas = new Map();
  const animadores = [];
  const dm = new THREE.Object3D();

  // um grupo por peça, com materiais próprios (para apagar e acender um local sem mexer nos outros)
  function peca(montar, sombra = true) {
    const g = new THREE.Group(), b = new Montador(), mats = {};
    montar(b);
    const proxy = new Proxy(mats, { get: (c, k) => { if (!(k in c)) { if (!BASE[k]) return undefined; c[k] = BASE[k].clone(); } return c[k]; } });
    b.fechar(g, proxy, { sombra });
    g.userData.mats = Object.values(mats);
    g.userData.mats.forEach(m => { m.userData.base = { t: m.transparent, o: m.opacity, d: m.depthWrite }; });
    return g;
  }
  // anel de status no chão, embaixo de cada local
  const geoAnel = new THREE.RingGeometry(0.82, 1, 40); geoAnel.rotateX(-Math.PI / 2);
  const geoDisco = new THREE.CircleGeometry(1, 40); geoDisco.rotateX(-Math.PI / 2);
  function anel(r, y) {
    const mat = new THREE.MeshBasicMaterial({ color: '#AEB9C4', transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
    const m = new THREE.Mesh(geoAnel, mat); m.scale.setScalar(r); m.position.y = y; m.renderOrder = 2;
    const halo = new THREE.Mesh(geoDisco, new THREE.MeshBasicMaterial({ color: '#AEB9C4', transparent: true, opacity: 0.16, toneMapped: false, depthWrite: false }));
    halo.scale.setScalar(r * 1.02); halo.position.y = y - 0.005; halo.renderOrder = 1;
    return { anel: m, halo };
  }
  function novoLocal(id, nivel, tipo, grupoNivel, pos, montar, opc) {
    const e = opc.escala || 1, alto = (opc.alto || 1.4) * e;
    const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(e); grupoNivel.add(g);
    const corpo = peca(montar); corpo.rotation.y = opc.ry || 0; g.add(corpo);
    const { anel: a, halo } = anel(opc.raio, opc.yAnel || 0.02); g.add(halo, a);
    const L = { id, nivel, tipo, grupo: g, corpo, anelMesh: a, halo, raio0: opc.raio, raio: opc.raio * e, pos: pos.clone(), status: 'neutro', apagado: false,
      ancora: pos.clone().add(new THREE.Vector3(0, alto, 0)), centro: pos.clone().add(new THREE.Vector3(0, alto * 0.42, 0)) };
    locais.set(id, L);
    return L;
  }

  // ================================================================ MUNDO
  const mundo = new THREE.Group(); mundo.name = 'mundo';
  {
    const W = 128, D = 50;
    const base = new Montador();
    base.add(placaG(W, D, 1.4, 2.6), 'lateral', 0, -1.4, 0);
    base.fechar(mundo, BASE, { sombra: false }).forEach(m => { m.receiveShadow = true; });
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(W - 3, D - 3), new THREE.MeshStandardMaterial({ roughness: 0.92, map: texMar(2048, 800, {
      lon0: -(W - 3) / 2 / KM, lon1: (W - 3) / 2 / KM, lat0: 10 - (D - 3) / 2 / KM, lat1: 10 + (D - 3) / 2 / KM, passo: 30,
      nomes: [[en ? 'ATLANTIC OCEAN' : 'OCEANO ATLÂNTICO', -30, 22, 30], [en ? 'PACIFIC OCEAN' : 'OCEANO PACÍFICO', -135, 5, 30], [en ? 'INDIAN OCEAN' : 'OCEANO ÍNDICO', 78, -22, 30], [en ? 'PACIFIC OCEAN' : 'OCEANO PACÍFICO', 165, 12, 26]]
    }) }));
    mar.rotation.x = -Math.PI / 2; mar.position.y = 0.002; mar.receiveShadow = true; mundo.add(mar);
    // terra em pontos (o Brasil, mais alto e escuro)
    const pts = [], ptsBr = [], passo = 1.55;
    for (let lat = -55, r = 0; lat <= 76; lat += passo * 0.88, r++) {
      for (let lon = -180 + (r % 2) * passo / 2; lon < 180; lon += passo) {
        if (!eTerra(lon, lat)) continue;
        (noBrasil(lon, lat) ? ptsBr : pts).push([lon, lat]);
      }
    }
    const geoP = new THREE.CylinderGeometry(0.19, 0.19, 1, 7); geoP.translate(0, 0.5, 0);
    [[pts, BASE.terra, TOPO_PONTO], [ptsBr, BASE.terraBr, TOPO_PONTO * 1.8]].forEach(([lista, mat, h]) => {
      const im = new THREE.InstancedMesh(geoP, mat, lista.length);
      lista.forEach(([lon, lat], i) => { dm.position.copy(pMundo(lon, lat)); dm.scale.set(1, h, 1); dm.rotation.set(0, 0, 0); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
      im.receiveShadow = true; mundo.add(im);
    });
    // fábricas do grupo
    LOCAIS.filter(l => l.tipo === 'fabrica-exterior').forEach(l => novoLocal(l.id, 'mundo', l.tipo, mundo, pMundo(l.lon, l.lat, TOPO_PONTO), b => { b.cil(1.05, 1.05, 0.08, 'branco', 0, 0, 0, 32); b.em(0, 0.08, 0, 0, () => fabricaMini(b, 1.3, 0.9)); }, { raio: 1.35, alto: 2.2, yAnel: 0.03, escala: 1.9 }));
    // a porta de entrada do Brasil
    const sp = pMundo(-46.6, -23.5, TOPO_PONTO * 1.8);
    const hub = novoLocal('hub-brasil', 'mundo', 'hub', mundo, sp, b => {
      b.cil(0.06, 0.06, 1.7, 'grafite', 0, 0, 0, 10);
      b.add(esfG(0.36, 20, 14), 'laranja', 0, 2.0, 0);
      b.add(coneG(0.32, 0.6, 20), 'laranja', 0, 1.6, 0, 0, 1, 1, 1, Math.PI);
    }, { raio: 1.6, alto: 2.9, yAnel: 0.03, escala: 1.6 });
    hub.fixo = '#F08A24';
  }

  // ================================================================ BRASIL
  const brasil = new THREE.Group(); brasil.name = 'brasil';
  const estadosArea = new Map();
  const LON0 = -82, LON1 = -27, LAT0 = -40, LAT1 = 9;
  {
    const c0 = pBrasil(LON0, LAT1), c1 = pBrasil(LON1, LAT0), W = c1.x - c0.x, D = c1.z - c0.z, cx = (c0.x + c1.x) / 2, cz = (c0.z + c1.z) / 2;
    const base = new Montador();
    base.add(placaG(W, D, 1.4, 3), 'lateral', cx, -1.4, cz);
    base.fechar(brasil, BASE, { sombra: false }).forEach(m => { m.receiveShadow = true; });
    const ins = 2.4;
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(W - ins, D - ins), new THREE.MeshStandardMaterial({ roughness: 0.92, map: texMar(1600, 1460, {
      lon0: LON0 + ins / 2 / KBX, lon1: LON1 - ins / 2 / KBX, lat0: LAT0 + ins / 2 / KBZ, lat1: LAT1 - ins / 2 / KBZ, passo: 5,
      nomes: [[en ? 'ATLANTIC OCEAN' : 'OCEANO ATLÂNTICO', -32.5, -22, 40], [en ? 'PACIFIC' : 'PACÍFICO', -78.5, -21, 34]]
    }) }));
    mar.rotation.x = -Math.PI / 2; mar.position.set(cx, 0.002, cz); mar.receiveShadow = true; brasil.add(mar);
    // vizinhos da América do Sul, em pontos
    const viz = [], passo = 0.55;
    for (let lat = LAT0 + 1.2, r = 0; lat <= LAT1 - 1; lat += passo * 0.88, r++) {
      for (let lon = LON0 + 1.4 + (r % 2) * passo / 2; lon < LON1 - 1; lon += passo) if (eTerra(lon, lat) && !noBrasil(lon, lat)) viz.push([lon, lat]);
    }
    const geoV = new THREE.CylinderGeometry(0.27, 0.27, 0.3, 7); geoV.translate(0, 0.15, 0);
    const im = new THREE.InstancedMesh(geoV, BASE.vizinho, viz.length);
    viz.forEach(([lon, lat], i) => { dm.position.copy(pBrasil(lon, lat)); dm.scale.set(1, 1, 1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
    im.receiveShadow = true; brasil.add(im);
    // o Brasil em relevo, com borda chanfrada
    const v2 = ([lon, lat]) => { const p = pBrasil(lon, lat); return new THREE.Vector2(p.x, -p.z); };
    const formas = [BRASIL, ...BRASIL_ILHAS].map(a => new THREE.Shape(a.map(v2)));
    const bev = 0.14;
    const geoBr = new THREE.ExtrudeGeometry(formas, { depth: TOPO_BR - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 1 });
    geoBr.rotateX(-Math.PI / 2); geoBr.translate(0, bev, 0);
    const mBr = new THREE.Mesh(geoBr, BASE.brasil); mBr.castShadow = true; mBr.receiveShadow = true; brasil.add(mBr);
    // o rio Amazonas
    const rio = new THREE.CatmullRomCurve3(AMAZONAS.map(([lon, lat]) => pBrasil(lon, lat, TOPO_BR + 0.02)));
    const mRio = new THREE.Mesh(new THREE.TubeGeometry(rio, 60, 0.16, 6, false), std('#9FC2DD', 0.6));
    mRio.scale.y = 0.25; mRio.position.y = TOPO_BR * 0.75; brasil.add(mRio);
    // divisas entre estados (em cima da placa) e fronteiras com os vizinhos (em cima dos pontos)
    const naPlaca = ([lon, lat]) => lon > LON0 + 1.2 && lon < LON1 - 1.2 && lat > LAT0 + 1.2 && lat < LAT1 - 1.2;
    const linhas = (ls, y, cor, op) => {
      const v = [];
      ls.forEach(l => { for (let i = 1; i < l.length; i++) { if (!naPlaca(l[i - 1]) || !naPlaca(l[i])) continue; const a = pBrasil(l[i - 1][0], l[i - 1][1], y), b = pBrasil(l[i][0], l[i][1], y); v.push(a.x, a.y, a.z, b.x, b.y, b.z); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false, toneMapped: false }));
      m.renderOrder = 1; brasil.add(m); return m;
    };
    linhas(DIVISAS, TOPO_BR + 0.012, '#93A3B4', 0.75);
    linhas(FRONTEIRAS, 0.32, '#A7B4C2', 0.8);
    // cada estado inteiro, pintado só no modo Estados (por baixo da coluna)
    Object.entries(UF_CONTORNO).forEach(([uf, polys]) => {
      const formas = polys.map(([ext, ...buracos]) => { const f = new THREE.Shape(ext.map(v2)); buracos.forEach(b => f.holes.push(new THREE.Path(b.map(v2)))); return f; });
      const g = new THREE.ShapeGeometry(formas); g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#AEB9C4', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.position.y = TOPO_BR + 0.006; m.visible = false; m.renderOrder = 1; m.userData.uf = uf;
      brasil.add(m); estadosArea.set(uf, m);
    });

    // locais: posição real e um pequeno afastamento entre os que ficam na mesma cidade
    const RAIO = { 'cd-nacional': 1.15, 'cd-regional': 0.9, fabrica: 1.05, porto: 0.85, aeroporto: 0.85, hospital: 0.6, distribuidor: 0.55, rede: 0.55 };
    const PESO = { 'cd-nacional': 4, 'cd-regional': 3, fabrica: 4, porto: 2, aeroporto: 2, hospital: 1, distribuidor: 1, rede: 1 };
    const EB = 1.6; // os marcadores do Brasil ficam maiores que o real para ler de longe
    const br = LOCAIS.filter(l => l.pais === 'BR').map(l => { const p = pBrasil(l.lon, l.lat); return { l, x0: p.x, z0: p.z, x: p.x, z: p.z, r: RAIO[l.tipo], w: PESO[l.tipo] }; });
    for (let it = 0; it < 160; it++) {
      for (let i = 0; i < br.length; i++) for (let j = i + 1; j < br.length; j++) {
        const a = br[i], b = br[j]; let dx = b.x - a.x, dz = b.z - a.z; let d = Math.hypot(dx, dz);
        const min = (a.r + b.r) * 1.12 * EB;
        if (d >= min) continue;
        if (d < 1e-4) { dx = Math.cos(i * 2.4 + j); dz = Math.sin(i * 2.4 + j); d = 1; }
        const em = (min - d) / d, wa = b.w / (a.w + b.w), wb = a.w / (a.w + b.w);
        a.x -= dx * em * wa; a.z -= dz * em * wa; b.x += dx * em * wb; b.z += dz * em * wb;
      }
      br.forEach(p => { p.x += (p.x0 - p.x) * 0.015; p.z += (p.z0 - p.z) * 0.015; });
    }
    const kitsDe = id => Math.max(1, Math.min(5, Math.round(((dados.consignadoValor || {})[id] || 0) / 160000)));
    br.forEach(({ l, x, z, r }) => {
      const pos = new THREE.Vector3(x, TOPO_BR, z);
      const fora = !noBrasil((x / KBX) - 53, -(z / KBZ) - 14.5); // se o afastamento jogou o local no mar, ganha um píer
      const montar = {
        'cd-nacional': b => galpao(b, 1.7, 1.1, 0.7, 3), 'cd-regional': b => galpao(b, 1.25, 0.82, 0.55, 2), fabrica: b => fabricaMini(b, 1.4, 0.95),
        porto: b => guindaste(b), aeroporto: b => aeroportoMini(b), hospital: b => hospitalMini(b, kitsDe(l.id)), distribuidor: b => distribuidorMini(b), rede: b => redeMini(b)
      }[l.tipo];
      const L = novoLocal(l.id, 'brasil', l.tipo, brasil, pos, b => {
        if (fora || l.tipo === 'porto') b.cil(r * 0.95, r * 0.95, TOPO_BR / EB, 'concreto', 0, -TOPO_BR / EB, 0, 28);
        b.cil(r * 0.9, r * 0.9, 0.06, 'branco', 0, 0, 0, 28);
        b.em(0, 0.06, 0, 0, () => montar(b));
      }, { raio: r * 1.1, alto: { 'cd-nacional': 1.5, 'cd-regional': 1.3, fabrica: 1.75, porto: 1.5, aeroporto: 1.4, hospital: 1.15, distribuidor: 0.95, rede: 0.95 }[l.tipo], yAnel: 0.02, ry: l.tipo === 'porto' ? -0.6 : 0, escala: EB });
      if (l.tipo === 'fabrica') L.fixo = '#F08A24';
    });
  }

  // ================================================================ rotas
  const texRota = texTraco();
  function rota(r, nivel, grupo, curva, opc) {
    const g = new THREE.Group(); grupo.add(g);
    const comp = curva.getLength();
    const trilhoMat = new THREE.MeshBasicMaterial({ color: '#AEB9C4', transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
    const trilho = new THREE.Mesh(new THREE.TubeGeometry(curva, Math.max(40, Math.round(comp * 2)), opc.raio, 6, false), trilhoMat); trilho.renderOrder = 3;
    const t = texRota.clone(); t.needsUpdate = true; t.repeat.set(Math.max(3, Math.round(comp / (opc.passoTraco || 3))), 1);
    const tracoMat = new THREE.MeshBasicMaterial({ color: '#AEB9C4', map: t, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    const traco = new THREE.Mesh(new THREE.TubeGeometry(curva, Math.max(40, Math.round(comp * 2)), opc.raio * 1.3, 6, false), tracoMat); traco.renderOrder = 4;
    g.add(trilho, traco);
    const carros = [];
    for (let i = 0; i < opc.carros; i++) { const c = peca(opc.peca); c.scale.setScalar(opc.escala); c.userData.u = i / opc.carros; g.add(c); carros.push(c); }
    const R = { id: r.id, nivel, modal: r.modal, grupo: g, curva, trilhoMat, tracoMat, tex: t, carros, comp, vel: opc.vel, status: 'neutro', apagado: false, ativa: r.ativa, hover: false, sel: false,
      ancora: curva.getPointAt(0.5).add(new THREE.Vector3(0, opc.alturaRotulo || 0.6, 0)), pts: curva.getSpacedPoints(48) };
    g.visible = r.ativa;
    rotas.set(r.id, R);
    return R;
  }
  const posLocal = id => locais.get(id).pos;
  const arco = (a, b, alt) => { const m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + alt; return new THREE.QuadraticBezierCurve3(a.clone(), m, b.clone()); };
  ROTAS.forEach(r => {
    const de = LOCAIS.find(l => l.id === r.de), para = LOCAIS.find(l => l.id === r.para);
    if (de.tipo === 'fabrica-exterior') {
      const a = pMundo(de.lon, de.lat, 0.55), b = pMundo(para.lon, para.lat, 0.55);
      if (r.modal === 'navio') {
        const curva = new THREE.CatmullRomCurve3(PASSAGEM[r.id].map(([lon, lat]) => pMundo(lon, lat, 0.32)), false, 'centripetal');
        curva.points[0].copy(a).setY(0.32); curva.points[curva.points.length - 1].copy(b).setY(0.32);
        rota(r, 'mundo', mundo, curva, { raio: 0.12, carros: r.id === 'r-as-mar' ? 3 : 2, peca: navio, escala: 2.3, vel: 2.6, alturaRotulo: 0.8, passoTraco: 3.5 });
      } else {
        const curva = arco(a, b, Math.min(16, Math.max(6, a.distanceTo(b) * 0.24)));
        rota(r, 'mundo', mundo, curva, { raio: 0.1, carros: 1, peca: aviao, escala: 2.8, vel: 7, alturaRotulo: 0.8, passoTraco: 4 });
      }
      return;
    }
    const a = posLocal(r.de).clone().setY(TOPO_BR + 0.12), b = posLocal(r.para).clone().setY(TOPO_BR + 0.12);
    if (r.modal === 'cabotagem') {
      const ps = PASSAGEM[r.id].map(([lon, lat]) => pBrasil(lon, lat, dentro(lon, lat, BRASIL) ? TOPO_BR + 0.12 : 0.3));
      ps[0].copy(a).setY(0.3); ps[ps.length - 1].copy(b);
      rota(r, 'brasil', brasil, new THREE.CatmullRomCurve3(ps, false, 'centripetal'), { raio: 0.16, carros: r.ativa ? 2 : 1, peca: navio, escala: 1.5, vel: 2.2, alturaRotulo: 0.7, passoTraco: 2.5 });
    } else if (r.modal === 'aviao') {
      rota(r, 'brasil', brasil, arco(a, b, Math.max(5, a.distanceTo(b) * 0.22)), { raio: 0.13, carros: 1, peca: aviao, escala: 2, vel: 6, alturaRotulo: 0.8 });
    } else {
      // caminhão: estrada levemente curva sobre o mapa
      const m = a.clone().lerp(b, 0.5), dir = b.clone().sub(a), nrm = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(dir.length() * 0.07);
      m.add(nrm); m.y = TOPO_BR + 0.12 + Math.min(0.6, dir.length() * 0.02);
      const n = dir.length() > 6 ? Math.min(3, Math.round(r.freteMes / 90000) + 1) : 1;
      rota(r, 'brasil', brasil, new THREE.CatmullRomCurve3([a, m, b]), { raio: 0.15, carros: r.ativa ? n : 1, peca: caminhaoMini, escala: 1.9, vel: 2.4, alturaRotulo: 0.5, passoTraco: 2 });
    }
  });
  const vA = new THREE.Vector3();
  animadores.push((dt, t) => {
    rotas.forEach(R => {
      if (!R.grupo.visible || !R.grupo.parent.visible) return;
      R.tex.offset.x -= dt * (R.modal === 'aviao' ? 0.9 : 0.55);
      R.carros.forEach(c => {
        if (!c.visible) return;
        const u0 = (c.userData.u + dt * R.vel / R.comp) % 1;
        c.userData.u = Number.isFinite(u0) ? (u0 + 1) % 1 : 0;
        const u = c.userData.u;
        R.curva.getPointAt(u, c.position);
        R.curva.getPointAt(Math.min(1, u + 0.004), vA);
        if (vA.distanceToSquared(c.position) > 1e-8) c.lookAt(vA);
        // aparece e some suave nas pontas
        c.scale.setScalar(c.userData.escala * Math.min(1, u * 14, (1 - u) * 14));
      });
    });
  });
  rotas.forEach(R => R.carros.forEach(c => { c.userData.escala = c.scale.x; }));

  // ================================================================ status, BU, destaque e seleção
  function corLocal(L) {
    const c = L.fixo && L.status === 'neutro' ? L.fixo : corStatus(L.status);
    L.anelMesh.material.color.set(c); L.halo.material.color.set(c);
    const op = L.apagado ? 0.25 : 1;
    L.anelMesh.material.opacity = 0.95 * op; L.halo.material.opacity = (L.status === 'neutro' && !L.fixo ? 0.08 : 0.2) * op;
    L.corpo.userData.mats.forEach(m => {
      const b = m.userData.base, t = b.t || L.apagado;
      if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
      m.opacity = b.o * (L.apagado ? 0.3 : 1); m.depthWrite = b.d && !L.apagado;
    });
  }
  function corRota(R) {
    const c = R.cor || corStatus(R.status), forte = R.hover || R.sel;
    R.trilhoMat.color.set(c); R.tracoMat.color.set(c);
    R.trilhoMat.opacity = R.apagado ? 0.06 : forte ? 0.75 : 0.32;
    R.tracoMat.opacity = R.apagado ? 0.12 : 0.95;
    R.carros.forEach(cr => { cr.visible = !R.apagado; });
  }
  function pintarLocal(id, status) { const L = locais.get(id); if (!L) return; L.status = status || 'neutro'; corLocal(L); }
  function apagarLocal(id, sim) { const L = locais.get(id); if (!L) return; L.apagado = !!sim; corLocal(L); }
  function pintarRota(id, status, mostrar, cor) { const R = rotas.get(id); if (!R) return; R.status = status || 'neutro'; R.cor = cor || null; R.base = mostrar == null ? R.ativa : mostrar; R.grupo.visible = R.base && !R.escondido; corRota(R); if (R.bandeira) R.bandeira.visible = bandeirasOn && R.grupo.visible; }
  // bandeira do Incoterm: o ponto da viagem em que o risco passa do vendedor para o comprador
  let bandeirasOn = false;
  ROTAS.filter(r => r.incoterm && dados.INCOTERMS).forEach(r => {
    const R = rotas.get(r.id); if (!R) return;
    const I = dados.INCOTERMS[r.incoterm], p = R.curva.getPointAt(dados.U_PARADA[I.risco]);
    const b = new THREE.Group();
    const preto = new THREE.MeshBasicMaterial({ color: '#0F172A', toneMapped: false });
    const mastro = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), preto); mastro.position.y = 1.3;
    const pano = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.85), new THREE.MeshBasicMaterial({ color: dados.CORES_INCOTERM[I.grupo], side: THREE.DoubleSide, toneMapped: false }));
    pano.position.set(0.72, 2.15, 0);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), preto);
    b.add(mastro, pano, base); b.position.copy(p); b.visible = false; b.renderOrder = 6;
    b.userData.mats = [preto, pano.material];
    R.grupo.parent.add(b); R.bandeira = b;
  });
  function bandeiras(on) { bandeirasOn = !!on; rotas.forEach(R => { if (R.bandeira) R.bandeira.visible = bandeirasOn && R.grupo.visible; }); }
  function apagarRota(id, sim) { const R = rotas.get(id); if (!R) return; R.apagado = !!sim; corRota(R); }
  // filtro: o que não entra sai do mapa (some, em vez de ficar cinza)
  function esconderLocal(id, sim) { const L = locais.get(id); if (!L) return; L.escondido = !!sim; L.grupo.visible = !sim; }
  function esconderRota(id, sim) {
    const R = rotas.get(id); if (!R) return;
    R.escondido = !!sim; R.grupo.visible = (R.base == null ? R.ativa : R.base) && !sim;
    if (R.bandeira) R.bandeira.visible = bandeirasOn && R.grupo.visible;
  }
  let hover = null;
  function destacar(tipo, id, ligado) {
    if (tipo === 'rota') { const R = rotas.get(id); if (R) { R.hover = ligado; corRota(R); } return; }
    const L = locais.get(id); if (!L) return;
    L.corpo.userData.mats.forEach(m => { if (m.emissive) { m.emissive.set(ligado ? '#4F8FF7' : '#000000'); m.emissiveIntensity = ligado ? 0.22 : 0; } });
    hover = ligado ? L : hover === L ? null : hover;
  }
  // marcador de seleção: anel azul que pulsa no local, ou a rota inteira acesa
  const selAnel = new THREE.Mesh(geoAnel, new THREE.MeshBasicMaterial({ color: CORES.selecao, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }));
  selAnel.renderOrder = 5; selAnel.visible = false;
  let sel = null;
  function marcar(tipo, id) {
    rotas.forEach(R => { if (R.sel) { R.sel = false; corRota(R); } });
    sel = null; selAnel.visible = false;
    if (!id) return;
    if (tipo === 'rota') { const R = rotas.get(id); if (R) { R.sel = true; corRota(R); } return; }
    const L = locais.get(id); if (!L) return;
    sel = L; L.grupo.add(selAnel); selAnel.position.set(0, 0.04, 0); selAnel.visible = true;
  }
  animadores.push((dt, t) => {
    if (sel) { const k = (t * 0.9) % 1; selAnel.scale.setScalar(sel.raio0 * (1.15 + k * 0.9)); selAnel.material.opacity = 0.85 * (1 - k); }
    locais.forEach(L => {
      if (!L.grupo.parent.visible) return;
      const alvo = L === hover || L === sel ? 1.12 : 1;
      L.corpo.scale.setScalar(L.corpo.scale.x + (alvo - L.corpo.scale.x) * Math.min(1, dt * 10));
      if (L.status === 'critico' && !L.apagado) L.halo.scale.setScalar(L.raio0 * (1.02 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3.2))));
    });
  });
  locais.forEach(corLocal); rotas.forEach(corRota);

  // colunas dos estados: uma por UF, a altura é a demanda do mês e a cor é a leitura escolhida
  const colunas = new Map();
  const geoCol = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); geoCol.translate(0, 0.5, 0);
  (dados.UFS || []).forEach(u => {
    const mat = new THREE.MeshStandardMaterial({ color: '#AEB9C4', roughness: 0.5, metalness: 0.05, emissive: '#000000' });
    const m = new THREE.Mesh(geoCol, mat);
    m.position.copy(pBrasil(u.lon, u.lat, TOPO_BR + 0.02)); m.scale.set(1, 0.05, 1); m.castShadow = true; m.visible = false;
    brasil.add(m);
    colunas.set(u.uf, { uf: u.uf, mesh: m, alvo: 0.05, centro: m.position.clone(), ancora: m.position.clone().setY(TOPO_BR + 0.6) });
  });
  function pintarColunas(valores, on) {
    colunas.forEach((c, k) => {
      c.mesh.visible = !!on;
      const v = valores && valores[k];
      if (v) { c.alvo = Math.max(0.05, v.h); c.mesh.material.color.set(v.cor); }
      const a = estadosArea.get(k);
      if (a) { a.visible = !!on; if (v) a.material.color.set(v.cor); }
    });
  }
  function destacarColuna(uf, ligado) {
    const c = colunas.get(uf); if (c) { c.mesh.material.emissive.set(ligado ? '#4F8FF7' : '#000000'); c.mesh.material.emissiveIntensity = ligado ? 0.35 : 0; }
    const a = estadosArea.get(uf); if (a) a.material.opacity = ligado ? 0.82 : 0.5;
  }
  // o estado embaixo de um raio (para clicar em qualquer ponto do estado, não só na coluna)
  const ufNoRaio = raio => { const h = raio.intersectObjects([...estadosArea.values()].filter(m => m.visible), false)[0]; return h ? h.object.userData.uf : null; };
  animadores.push(dt => colunas.forEach(c => {
    if (!c.mesh.visible) return;
    const y = c.mesh.scale.y + (c.alvo - c.mesh.scale.y) * Math.min(1, dt * 6);
    c.mesh.scale.y = y; c.ancora.y = c.centro.y + y + 0.45;
  }));

  const caixaDe = g => { g.updateMatrixWorld(true); return new THREE.Box3().setFromObject(g); };
  return {
    mundo: { grupo: mundo, entrada: locais.get('hub-brasil').pos.clone() },
    brasil: { grupo: brasil, entrada: locais.get('fabrica-anapolis').pos.clone(), caixa: caixaDe(brasil) },
    locais, rotas, pBrasil, pMundo, TOPO_BR,
    pintarLocal, apagarLocal, pintarRota, apagarRota, esconderLocal, esconderRota, destacar, marcar, bandeiras, colunas, pintarColunas, destacarColuna, ufNoRaio,
    anim(dt, t) { animadores.forEach(f => f(dt, t)); }
  };
}

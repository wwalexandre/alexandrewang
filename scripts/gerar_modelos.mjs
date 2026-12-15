// Converte os modelos 3D da Kenney (licença CC0) usados no mapa 3D em assets/js/pcp-modelos.js.
// O site não carrega GLB nem textura: cada triângulo pega a cor da paleta da Kenney (colormap.png) e vira a cor
// mais próxima da paleta do próprio mapa (materiaisBase em mapa-pcp-cena.js). Assim o modelo entra no Montador como
// qualquer peça desenhada por código, acende, apaga e fica transparente do mesmo jeito.
//
// Uso (os arquivos baixados ficam fora do repositório):
//   node scripts/gerar_modelos.mjs --car <pasta GLB do Car Kit> --water <pasta GLB do Watercraft Kit> --industrial <pasta GLB do City Kit Industrial>
//   acrescente --cores para só listar as cores de cada modelo.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { join } from 'node:path';

// o que entra no mapa: nome no mapa, kit, arquivo e giro para a frente ficar em +z. A paleta da Kenney é feita de
// degradês de cinza lilás, então cada cor neutra vira um papel pela claridade (claro, médio, escuro e preto) e cada
// cor forte vira a cor mais próxima; cada modelo diz qual material do mapa faz cada papel e pode trocar as fortes.
export const MODELOS = [
  { nome: 'navio', kit: 'water', arquivo: 'ship-cargo-a.glb', ry: 0, papeis: { claro: 'branco', medio: 'cinza', escuro: 'cinzaMed', preto: 'grafite' }, troca: { amarelo: 'azulEsc', laranja: 'azulEsc', verde: 'teal' } },
  { nome: 'caminhao', kit: 'car', arquivo: 'delivery.glb', ry: 0, papeis: { claro: 'branco', medio: 'branco', escuro: 'cinzaMed', preto: 'grafite' }, troca: { verde: 'cinza' } },
  { nome: 'fabrica', kit: 'industrial', arquivo: 'building-c.glb', ry: 0, papeis: { claro: 'branco', medio: 'gelo', escuro: 'azulEsc', preto: 'grafite' }, troca: { amarelo: 'laranja' }, paredes: { escuro: 'branco' } }
];
// "paredes": nas faces em pé (normal quase horizontal), o papel troca de material. Na fábrica, as paredes e os telhados
// da Kenney têm o mesmo tom; assim a parede fica branca e o telhado fica azul-escuro, como nas peças do mapa.
// paleta do mapa (as mesmas cores de materiaisBase)
const PALETA = {
  branco: '#F6F7F9', gelo: '#E8ECF0', cinza: '#C5CDD5', cinzaMed: '#98A3AF', grafite: '#3C444E', preto: '#262B31',
  azul: '#3F7BD8', azulEsc: '#2F4F78', laranja: '#F08A24', amarelo: '#F2C230', vermelho: '#E5484D', verde: '#1FA971',
  madeira: '#C99A66', kraft: '#D9B68B', teal: '#3CC4A0'
};

// ---------------------------------------------------------------- PNG (8 bits, RGB, RGBA ou com paleta, sem entrelaçamento)
function lerPng(buf) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), bits = buf[24], tipo = buf[25];
  if (bits !== 8 || ![2, 3, 6].includes(tipo) || buf[28] !== 0) throw new Error('PNG não suportado');
  const ch = tipo === 6 ? 4 : tipo === 2 ? 3 : 1, partes = [];
  let plte = null;
  for (let p = 8; p < buf.length;) {
    const n = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8);
    if (t === 'IDAT') partes.push(buf.subarray(p + 8, p + 8 + n));
    if (t === 'PLTE') plte = buf.subarray(p + 8, p + 8 + n);
    p += 12 + n;
  }
  const cru = inflateSync(Buffer.concat(partes)), lin = w * ch, px = Buffer.alloc(lin * h);
  for (let y = 0; y < h; y++) {
    const f = cru[y * (lin + 1)], o = y * (lin + 1) + 1;
    for (let x = 0; x < lin; x++) {
      const a = x >= ch ? px[y * lin + x - ch] : 0, b = y ? px[(y - 1) * lin + x] : 0, c = x >= ch && y ? px[(y - 1) * lin + x - ch] : 0;
      let v = cru[o + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * lin + x] = v & 255;
    }
  }
  return { w, h, ch, px, cor(u, v) { const x = Math.min(w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * w))), y = Math.min(h - 1, Math.max(0, Math.floor((v - Math.floor(v)) * h))), i = (y * w + x) * ch; if (plte) { const k = px[i] * 3; return [plte[k], plte[k + 1], plte[k + 2]]; } return [px[i], px[i + 1], px[i + 2]]; } };
}

// ---------------------------------------------------------------- GLB
const TAM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function lerGlb(arquivo) {
  const b = readFileSync(arquivo);
  const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString('utf8'));
  const bin = b.subarray(20 + jl + 8);
  const ler = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = TAM[a.type], off = (v.byteOffset || 0) + (a.byteOffset || 0);
    const C = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
    const passo = v.byteStride ? v.byteStride / C.BYTES_PER_ELEMENT : n, out = new Float64Array(a.count * n);
    const arr = new C(bin.buffer, bin.byteOffset + off, (a.count - 1) * passo + n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = arr[k * passo + c];
    if (a.normalized && C !== Float32Array) { const m = C === Uint8Array ? 255 : 65535; for (let k = 0; k < out.length; k++) out[k] /= m; }
    return out;
  };
  return { j, ler };
}
// matrizes 4x4 em coluna (como o glTF)
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function trs(n) {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, (2 * (x * y + z * w)) * sx, (2 * (x * z - y * w)) * sx, 0,
    (2 * (x * y - z * w)) * sy, (1 - 2 * (x * x + z * z)) * sy, (2 * (y * z + x * w)) * sy, 0,
    (2 * (x * z + y * w)) * sz, (2 * (y * z - x * w)) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1
  ];
}
const ponto = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

// triângulos do modelo inteiro, já no espaço do mundo, cada um com a cor da paleta da Kenney no centro da UV
function triangulos(arquivo, png) {
  const { j, ler } = lerGlb(arquivo), tris = [];
  const visitar = (i, pai) => {
    const n = j.nodes[i], m = mul(pai, trs(n));
    if (n.mesh != null) for (const p of j.meshes[n.mesh].primitives) {
      const P = ler(p.attributes.POSITION), U = p.attributes.TEXCOORD_0 != null ? ler(p.attributes.TEXCOORD_0) : null;
      const I = p.indices != null ? ler(p.indices) : Float64Array.from({ length: P.length / 3 }, (_, k) => k);
      for (let t = 0; t < I.length; t += 3) {
        const v = [I[t], I[t + 1], I[t + 2]];
        const pos = v.map(k => ponto(m, P[k * 3], P[k * 3 + 1], P[k * 3 + 2]));
        const cor = U ? png.cor((U[v[0] * 2] + U[v[1] * 2] + U[v[2] * 2]) / 3, (U[v[0] * 2 + 1] + U[v[1] * 2 + 1] + U[v[2] * 2 + 1]) / 3) : [200, 200, 200];
        tris.push({ pos, cor });
      }
    }
    (n.children || []).forEach(c => visitar(c, m));
  };
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  (j.scenes[j.scene || 0].nodes).forEach(i => visitar(i, I4));
  return tris;
}

// cor mais próxima da paleta do mapa (distância no espaço Lab, que se parece mais com o olho)
const rgbDe = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function lab([r, g, b]) {
  const l = c => { c /= 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; };
  const [R, G, B] = [l(r), l(g), l(b)];
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const X = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), Y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), Z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
const FORTES = ['amarelo', 'laranja', 'vermelho', 'verde', 'azul', 'teal'];
const LAB = Object.entries(PALETA).filter(([k]) => FORTES.includes(k)).map(([k, h]) => [k, lab(rgbDe(h))]);
// papel de uma cor: forte (a mais próxima no matiz) ou neutra (pela claridade)
function papel(rgb) {
  const [L, a, b] = lab(rgb);
  if (Math.hypot(a, b) > 24) {
    let melhor = null, dm = Infinity;
    for (const [k, c] of LAB) { const d = 0.3 * (L - c[0]) ** 2 + (a - c[1]) ** 2 + (b - c[2]) ** 2; if (d < dm) { dm = d; melhor = k; } }
    return melhor;
  }
  return L >= 80 ? 'claro' : L >= 58 ? 'medio' : L >= 38 ? 'escuro' : 'preto';
}

// ---------------------------------------------------------------- geometria compacta
function compactar(tris, ry) {
  // gira, centraliza, apoia no chão e deixa o maior lado horizontal com 1 unidade
  const c = Math.cos(ry), s = Math.sin(ry);
  tris.forEach(t => { t.pos = t.pos.map(([x, y, z]) => [x * c + z * s, y, -x * s + z * c]); });
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  tris.forEach(t => t.pos.forEach(p => p.forEach((v, i) => { mn[i] = Math.min(mn[i], v); mx[i] = Math.max(mx[i], v); })));
  const esc = 1 / Math.max(mx[0] - mn[0], mx[2] - mn[2]), cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
  tris.forEach(t => { t.pos = t.pos.map(([x, y, z]) => [(x - cx) * esc, (y - mn[1]) * esc, (z - cz) * esc]); });
  const caixa = [(mx[0] - mn[0]) * esc, (mx[1] - mn[1]) * esc, (mx[2] - mn[2]) * esc];
  // uma parte por material, com os vértices soldados pela posição (em inteiros). As normais não são guardadas:
  // o mapa desfaz a solda e calcula a normal de cada face, o mesmo visual facetado com bem menos dados.
  const partes = new Map();
  const Q = 4095;                                  // 12 bits por eixo bastam para 1 unidade
  for (const t of tris) {
    const q = t.pos.map(p => p.map(v => Math.round(v * Q)));
    const k3 = q.map(x => x.join(','));
    if (k3[0] === k3[1] || k3[1] === k3[2] || k3[0] === k3[2]) continue;   // triângulo que sumiu no arredondamento
    if (!partes.has(t.mat)) partes.set(t.mat, { mapa: new Map(), pos: [], idx: [] });
    const P = partes.get(t.mat);
    q.forEach((x, j) => {
      let i = P.mapa.get(k3[j]);
      if (i == null) { i = P.pos.length / 3; P.mapa.set(k3[j], i); P.pos.push(...x); }
      P.idx.push(i);
    });
  }
  const b64 = (T, arr) => Buffer.from(new T(arr).buffer).toString('base64');
  return {
    q: Q, caixa: caixa.map(v => Math.round(v * 1000) / 1000),
    partes: [...partes].map(([mat, P]) => ({ mat, n: P.pos.length / 3, t: P.idx.length / 3, p: b64(Int16Array, P.pos), i: b64(Uint16Array, P.idx) }))
  };
}

// ---------------------------------------------------------------- principal
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const so = process.argv.includes('--cores');
const pastas = { car: arg('car'), water: arg('water'), industrial: arg('industrial') };
if (Object.values(pastas).some(p => !p)) { console.error('faltam as pastas: --car, --water e --industrial'); process.exit(1); }
const saida = {};
for (const m of MODELOS) {
  const pasta = pastas[m.kit], png = lerPng(readFileSync(join(pasta, 'Textures', 'colormap.png')));
  const tris = triangulos(join(pasta, m.arquivo), png);
  const hist = new Map();
  tris.forEach(t => {
    const p = papel(t.cor), [a, b, c] = t.pos;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], ny = Math.abs(n[1]) / (Math.hypot(...n) || 1);
    t.mat = (m.paredes && ny < 0.35 && m.paredes[p]) || m.papeis[p] || m.troca[p] || p; hist.set(p + ' > ' + t.mat, (hist.get(p + ' > ' + t.mat) || 0) + 1); });
  if (so) { console.log('== ' + m.nome + ' (' + m.arquivo + '): ' + tris.length + ' triângulos'); [...hist].sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log('  ' + k + ' ' + n)); continue; }
  saida[m.nome] = { arquivo: m.arquivo, ...compactar(tris, m.ry) };
}
if (!so) {
  const texto = '// Gerado por scripts/gerar_modelos.mjs: não edite à mão.\n' +
    '// Modelos 3D da Kenney (www.kenney.nl), licença CC0 (domínio público): Car Kit, Watercraft Kit e City Kit Industrial.\n' +
    '// Cada parte tem um material da paleta do mapa; p = posições Int16 (1 unidade = q), i = índices Uint16, em base64.\n' +
    'export const MODELOS = ' + JSON.stringify(saida) + ';\n';
  writeFileSync(new URL('../assets/js/pcp-modelos.js', import.meta.url), texto);
  for (const [k, v] of Object.entries(saida)) console.log(k + ': ' + v.partes.length + ' partes, ' + v.partes.reduce((s, p) => s + p.t, 0) + ' triângulos, caixa ' + v.caixa.join(' x '));
  console.log('pcp-modelos.js: ' + Math.round(texto.length / 1024) + ' KB');
}

// Mapa 3D do S&OP e do PCP (projetos/mapa-pcp.html): câmera, etiquetas, cartão de cada etapa, KPIs com tendência,
// cenários "E se?", alertas, o tour do ciclo de IBP e o tutorial guiado pelo mascote, por cima da maquete de
// mapa-pcp-cena.js. Todo texto vindo dos dados entra como textContent.
import * as THREE from './vendor/three-pcp.min.js';
import { ETAPAS, LINHAS, SKUS, TOUR, KPIS_TOPO, UI, CORES, statusKpi, statusEtapa, statusLinha, classeCobertura, acharKpi, HIST, MESES, DEF_KPI, LINHA_GARGALO } from './pcp-dados.js';
import { cidadeDe, LOCAIS, ROTAS, BUS, KPI_DEF, CONSIGNADO, ROTULOS, CENARIOS_REDE, simularRede, REGIOES, SKUS_REDE, DOCUMENTOS } from './pcp-rede.js';
import * as C from './pcp-canais.js';
import * as G from './pcp-regioes.js';
import * as F from './pcp-filtro.js';
import * as I from './pcp-ibp.js';
import * as R from './pcp-rede-mapa.js';
import * as P from './pcp-planta.js';
import { criarCena } from './mapa-pcp-cena.js';
import { criarRede } from './mapa-rede-cena.js';

const LANG = (document.documentElement.lang || 'pt').toLowerCase().startsWith('en') ? 'en' : 'pt';
const T = UI[LANG];
const U = R.UI_REDE[LANG];
const UF = F.UI_FILTRO[LANG];
const UB = I.UI_IBP[LANG];
const UP = P.UI_PLANTA[LANG];
const LOC = LANG === 'en' ? 'en-US' : 'pt-BR';
const cid = l => cidadeDe(l, LANG);
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r) => (r || document).querySelector(s);
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

const fmt = v => v.toLocaleString(LOC, { maximumFractionDigits: 1 });
const un = u => (u === 'dias' ? ' ' + T.dias : u === 'h' || u === 'min' ? ' ' + u : u);
const valorTxt = k => fmt(k.valor) + un(k.un);
function metaTxt(k) {
  if (k.sentido === 'faixa') return T.faixaMeta + ' ' + fmt(k.min) + ' ' + T.faixaAte + ' ' + fmt(k.max) + un(k.un);
  if (k.sentido === 'menor' && k.un === '%') return T.teto + ' ' + fmt(k.meta) + un(k.un);
  return T.meta + ' ' + fmt(k.meta) + un(k.un);
}
const ETAPA = Object.fromEntries(ETAPAS.map(e => [e.id, e]));
const DA_ZONA = Object.fromEntries(ETAPAS.map(e => [e.zona, e]));
const ORDEM = ETAPAS.slice().sort((a, b) => a.ordem - b.ordem);
const NIVEIS = ['ibp', 'tatico', 'operacional', 'execucao'];
const SVG = 'http://www.w3.org/2000/svg';
function sv(tag, at) { const n = document.createElementNS(SVG, tag); Object.entries(at || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; }
// link de uma etapa para o portfólio, na língua da página
const hrefLink = u => (u.startsWith('../') ? (LANG === 'en' ? '../en.html#experience' : u) : '../' + (LANG === 'en' ? u.replace('.html', '-en.html') : u));
const reais = v => (LANG === 'en' ? 'R$ ' : 'R$ ') + Math.round(v).toLocaleString(LOC);
const temEmail = () => { try { return !!(localStorage.getItem('lead_email') || localStorage.getItem('cv_email')); } catch (e) { return false; } };

const palco = document.getElementById('mpMapa');
if (palco) iniciar().catch(err => { console.error(err); semWebgl(); });

function semWebgl() {
  const caixa = document.getElementById('mpSemWebgl');
  if (palco) palco.classList.add('mp-sem3d');
  if (!caixa) return;
  caixa.hidden = false;
  caixa.replaceChildren(el('p', 'mp-aviso', T.semWebgl));
  const lista = el('div', 'mp-lista');
  ORDEM.forEach(e => {
    const t = e.txt[LANG], c = el('article', 'mp-lista-item');
    c.dataset.status = statusEtapa(e);
    c.append(el('small', null, T[e.nivel] + ' · ' + t.horizonte), el('h3', null, t.nome), el('p', null, t.oque));
    const k = el('p', 'mp-lista-kpi');
    e.kpis.forEach(kp => k.append(el('span', null, t.kpi[kp.id] + ': ' + valorTxt(kp) + ' (' + metaTxt(kp) + ')')));
    c.append(k);
    lista.append(c);
  });
  caixa.append(lista);
}

async function iniciar() {
  const canvas = $('#mpCanvas', palco);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { semWebgl(); return; }

  const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  // ------------------------------------------------ cena, luz e câmera
  const corDe = k => CORES[statusKpi(k)];
  const kTopo = KPIS_TOPO.map(ref => acharKpi(ref));
  const painel = { titulo: T.painel, itens: [0, 3, 4, 5].map(i => ({ nome: T.topo[i], valor: valorTxt(kTopo[i].kpi), cor: corDe(kTopo[i].kpi) })) };
  const cena = await criarCena({ mobile, dados: { linhas: LINHAS, skus: SKUS, cores: CORES, painel } });
  const scene = cena.scene;
  const consignadoValor = {};
  CONSIGNADO.forEach(x => { consignadoValor[x.local] = (consignadoValor[x.local] || 0) + x.valor; });
  const rede = criarRede({ dados: { LOCAIS, ROTAS, CORES, consignadoValor, UFS: G.UFS, U_PARADA: R.U_PARADA, INCOTERMS: R.INCOTERMS_DEF, CORES_INCOTERM: R.CORES_INCOTERM }, lg: LANG });
  scene.add(rede.mundo.grupo, rede.brasil.grupo);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#AEBBC6', 1.15));
  const sol = new THREE.DirectionalLight('#FFF3E2', 2.5);
  sol.position.set(-30, 48, 34);
  sol.castShadow = true;
  sol.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -50, right: 50, top: 46, bottom: -46, near: 10, far: 140 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.04; sol.shadow.radius = 3;
  scene.add(sol);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 700);
  const controls = new THREE.OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, minDistance: 10, maxDistance: 280, maxPolarAngle: 1.3, minPolarAngle: 0, screenSpacePanning: false, autoRotateSpeed: 0.45, zoomToCursor: true, enabled: false });
  controls.autoRotate = !REDUZ;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const caixaPts = (x0, x1, y0, y1, z0, z1) => { const p = []; [x0, x1].forEach(x => [y0, y1].forEach(y => [z0, z1].forEach(z => p.push(V3(x, y, z))))); return p; };
  // cada nível tem o próprio enquadramento, os limites da câmera e o tamanho da sombra
  const NIV = {
    mundo: { lim: [V3(-62, 0, -24), V3(62, 12, 24)], cantos: caixaPts(-30, 44, 0, 2, -17, 18), sombra: [74, 44, 190], minD: 14, maxD: 330, perto: 60,
      vistas: { geral: { dir: V3(0.0001, 0.95, 0.55), alvo: V3(7, 0, 0.5), fov: 30 }, iso: { dir: V3(0.8, 0.7, 1), alvo: V3(7, 0, 0.5), fov: 18 }, cima: { dir: V3(0.0001, 1, 0.02), alvo: V3(7, 0, 0.5), fov: 30 } } },
    brasil: { lim: [V3(-40, 0, -36), V3(38, 12, 38)], cantos: [[-11, -31], [-31.5, -11], [27.5, -10], [19, 11], [-1, 30], [-21, 4]].flatMap(([x, z]) => [V3(x, 0, z), V3(x, 1.5, z)]), sombra: [60, 60, 170], minD: 10, maxD: 290, perto: 62,
      vistas: { geral: { dir: V3(0.0001, 1, 0.6), alvo: V3(-1.5, 0.9, 0.5), fov: 30 }, iso: { dir: V3(0.9, 0.8, 1), alvo: V3(-1.5, 0.9, 0.5), fov: 18 }, cima: { dir: V3(0.0001, 1, 0.02), alvo: V3(-1.5, 0, 0), fov: 30 } } },
    planta: { lim: [V3(-36, 0, -26), V3(36, 16, 26)], cantos: caixaPts(-35, 35, 0, 9, -25, 25), sombra: [50, 46, 140], minD: 10, maxD: 280,
      vistas: { geral: { dir: V3(0.5, 0.52, 1), alvo: V3(-1.5, 1, 0.5), fov: 30 }, iso: { dir: V3(1, 0.8, 1), alvo: V3(-1.5, 2, 0.5), fov: 18 }, cima: { dir: V3(0.0001, 1, 0.045), alvo: V3(-0.5, 0, 0), fov: 30 } } }
  };
  const modoLocais = () => (modoRede === 'estados' ? 'status' : modoRede);
  // filtro: a BU escolhida fica em filtro.bu; bu é a BU que vale para os indicadores (a dos itens filtrados)
  let filtro = { ...F.FILTRO_INICIAL }, mf = F.mapaDoFiltro(filtro);
  let nivel = 'mundo', bu = 'todas', modoRede = 'status', modoMundo = 'status', trocando = false, selRede = null, hoverRede = null, cenRede = null;
  const LIM_A = NIV.mundo.lim[0].clone(), LIM_B = NIV.mundo.lim[1].clone();

  const tam = { w: 1, h: 1 };
  const off = { x: 0, y: 0, ax: 0, ay: 0 };
  function aplicarOffset() {
    if (off.x < 0.5 && off.y < 0.5) { camera.clearViewOffset(); camera.aspect = tam.w / tam.h; }
    else { camera.aspect = (tam.w + off.x) / (tam.h + off.y); camera.setViewOffset(tam.w + off.x, tam.h + off.y, off.x, off.y, tam.w, tam.h); }
    camera.updateProjectionMatrix();
  }
  const telaEstreita = matchMedia('(max-width: 760px)');
  const lateral = () => !telaEstreita.matches; // cartão do lado (computador) ou de baixo (celular), como no CSS
  const retrato = () => tam.h > tam.w * 1.05;

  // ------------------------------------------------ vistas prontas
  const camTeste = new THREE.PerspectiveCamera();
  const vt = new THREE.Vector3();
  function margens() {
    const topo = $('.mp-topo', palco).offsetHeight, base = $('.mp-base', palco).offsetHeight;
    return { cima: 1 - 2 * (topo * 0.72 + 6) / tam.h, baixo: -1 + 2 * (base * 0.5 + 6) / tam.h, lado: 0.99 };
  }
  // menor distância em que todos os pontos cabem na parte livre da tela (sem os painéis e o cartão)
  function distAjuste(dir, alvo, fov, pts, oX, oY) {
    const m = margens();
    pts = pts || NIV[nivel].cantos; oX = oX || 0; oY = oY || 0;
    camTeste.fov = fov; camTeste.near = 1; camTeste.far = 900;
    if (oX || oY) { camTeste.aspect = (tam.w + oX) / (tam.h + oY); camTeste.setViewOffset(tam.w + oX, tam.h + oY, oX, oY, tam.w, tam.h); }
    else { camTeste.clearViewOffset(); camTeste.aspect = tam.w / tam.h; }
    camTeste.updateProjectionMatrix();
    // o cartão cobre a direita (computador) ou a parte de baixo (celular)
    const ladoD = oX ? 1 - 2 * (oX + 8) / tam.w : m.lado, baixo = oY ? -1 + 2 * (oY + 8) / tam.h : m.baixo;
    let lo = 5, hi = 700;
    for (let i = 0; i < 24; i++) {
      const d = (lo + hi) / 2;
      camTeste.position.copy(dir).normalize().multiplyScalar(d).add(alvo); camTeste.lookAt(alvo); camTeste.updateMatrixWorld();
      const cabe = pts.every(c => { vt.copy(c).project(camTeste); return vt.z < 1 && vt.x > -m.lado && vt.x < ladoD && vt.y < m.cima && vt.y > baixo; });
      if (cabe) hi = d; else lo = d;
    }
    return hi;
  }
  function poseVista(nome) {
    const v = NIV[nivel].vistas[nome] || NIV[nivel].vistas.geral;
    const fov = v.fov + (retrato() ? 14 : 0);
    // no celular em pé, o lado comprido da fábrica fica de frente
    const dir = retrato() && nome !== 'cima' && nivel === 'planta' ? new THREE.Vector3(v.dir.x * 0.6, v.dir.y * 1.25, v.dir.z) : v.dir.clone();
    const d = distAjuste(dir, v.alvo, fov, null, off.ax, off.ay) * (retrato() ? { planta: 0.78, brasil: 0.9, mundo: 1 }[nivel] : 1);
    return { pos: dir.normalize().multiplyScalar(d).add(v.alvo), alvo: v.alvo.clone(), fov };
  }

  // voo da câmera em coordenadas esféricas, para contornar a maquete em vez de atravessar
  let voo = null;
  const sA = new THREE.Spherical(), sB = new THREE.Spherical(), sC = new THREE.Spherical(), vOff = new THREE.Vector3();
  const suave = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  function voar(pose, dur) {
    dur = REDUZ ? 0 : dur == null ? 1.15 : dur;
    sA.setFromVector3(vOff.copy(camera.position).sub(controls.target));
    sB.setFromVector3(vOff.copy(pose.pos).sub(pose.alvo));
    let dT = sB.theta - sA.theta;
    if (dT > Math.PI) dT -= Math.PI * 2; if (dT < -Math.PI) dT += Math.PI * 2;
    voo = { a0: controls.target.clone(), a1: pose.alvo.clone(), r0: sA.radius, r1: sB.radius, p0: sA.phi, p1: sB.phi, t0: sA.theta, dT, f0: camera.fov, f1: pose.fov, t: 0, dur };
    if (dur === 0) passoVoo(0, true);
  }
  function passoVoo(dt, fim) {
    voo.t += dt;
    const k = fim || voo.dur === 0 ? 1 : suave(Math.min(1, voo.t / voo.dur));
    controls.target.lerpVectors(voo.a0, voo.a1, k);
    sC.set(voo.r0 + (voo.r1 - voo.r0) * k, voo.p0 + (voo.p1 - voo.p0) * k, voo.t0 + voo.dT * k);
    camera.position.setFromSpherical(sC).add(controls.target);
    camera.fov = voo.f0 + (voo.f1 - voo.f0) * k;
    aplicarOffset();
    camera.lookAt(controls.target);
    if (k >= 1) voo = null;
  }
  let vistaAtual = 'geral';
  controls.addEventListener('start', () => { voo = null; vistaAtual = null; marcarVista(); });

  // ------------------------------------------------ etiquetas sobre a maquete
  const camada = $('#mpRotulos', palco);
  const rotulos = [];
  function novoRotulo(tipo, id, ancora, montar, nivelR) {
    const botao = tipo === 'etapa' || tipo === 'local' || tipo === 'rota' || tipo === 'posto' || tipo === 'linha';
    const b = el(botao ? 'button' : 'div', 'mp-rot mp-rot-' + tipo);
    if (botao) { b.type = 'button'; b.tabIndex = -1; }
    if (tipo === 'etapa') b.dataset.etapa = id; else if (botao) b.dataset.id = id;
    montar(b);
    camada.append(b);
    const r = { tipo, id, el: b, ancora, w: 0, h: 0, ativo: true, mostrar: false, nivel: nivelR || 'planta' };
    rotulos.push(r);
    return r;
  }
  ETAPAS.forEach(e => {
    const z = cena.zonas.get(e.zona), k = e.kpis[0];
    novoRotulo('etapa', e.id, z.ancora, b => {
      b.dataset.status = statusEtapa(e);
      b.append(el('i'), el('b', null, e.txt[LANG].curto), el('span', null, valorTxt(k) + ' ' + T.kc[e.id]));
      b.setAttribute('aria-label', e.txt[LANG].nome);
    });
  });
  Object.keys(LINHAS).forEach(l => novoRotulo('linha', l, cena.ancorasLinha[l], b => {
    b.dataset.status = statusLinha(l);
    b.append(el('i'), el('b', null, l + ' · ' + LINHAS[l][LANG]), el('span', null, fmt(LINHAS[l].ocupacao) + '% ' + T.ocupacao));
  }));
  // postos da fábrica: matéria-prima, produção e embalagem (modo Processo)
  P.POSTOS.forEach(p => novoRotulo('posto', p.id, new THREE.Vector3(...p.pos), b => {
    b.dataset.status = P.statusPosto(p); b.dataset.area = p.area;
    b.append(el('i'), el('b', null, p[LANG].curto));
    b.setAttribute('aria-label', P.AREAS[p.area][LANG] + ': ' + p[LANG].nome);
  }));
  SKUS.forEach(s => novoRotulo('sku', s.id, cena.centrosSku.get(s.id), b => {
    b.dataset.classe = classeCobertura(s);
    b.append(el('i'), el('b', null, s[LANG]), el('span', null, fmt(s.cobertura) + ' ' + T.dias));
  }));
  Object.keys(cena.ancorasAndar).forEach(a => novoRotulo('andar', a, cena.ancorasAndar[a], b => {
    b.dataset.andar = a;
    b.append(el('b', null, T.andares[a]), el('span', null, T.horizontesAndar[a]));
  }));
  // etiquetas da rede: cada local e cada rota, no nível deles
  const rotRede = new Map();
  rede.locais.forEach((L, id) => {
    const r = novoRotulo('local', id, L.ancora, b => { b.dataset.tipo = id === 'hub-brasil' ? 'hub' : L.tipo; b.append(el('i'), el('b'), el('span')); }, L.nivel);
    r.menor = ['hospital', 'distribuidor', 'rede'].includes(L.tipo);
    rotRede.set('local:' + id, r);
  });
  const rotUf = new Map();
  rede.colunas.forEach((c, uf) => {
    const r = novoRotulo('uf', uf, c.ancora, b => { b.dataset.id = uf; b.append(el('b', null, uf), el('span')); }, 'brasil');
    r.visivel = false; rotUf.set(uf, r);
  });
  rede.rotas.forEach((Rt, id) => {
    const r = novoRotulo('rota', id, Rt.ancora, b => { b.append(el('i'), el('b'), el('span')); }, Rt.nivel);
    r.menor = Rt.nivel === 'brasil' && Rt.modal !== 'cabotagem';
    rotRede.set('rota:' + id, r);
  });
  function textosRede() {
    rede.locais.forEach((L, id) => {
      const r = rotRede.get('local:' + id), b = r.el;
      const t = id === 'hub-brasil' ? { titulo: U.hubBrasil, linha: U.hubLinha } : R.rotuloDoLocal(id, bu, modoLocais(), LANG);
      b.dataset.status = id === 'hub-brasil' ? 'neutro' : L.status;
      b.children[1].textContent = t.titulo; b.children[2].textContent = t.linha;
      b.classList.toggle('fora', L.apagado); r.visivel = L.grupo.visible;
      b.setAttribute('aria-label', (id === 'hub-brasil' ? U.entrarBrasil : R.LOC[id].nome[LANG]) + ', ' + t.linha);
    });
    rede.rotas.forEach((Rt, id) => {
      const r = rotRede.get('rota:' + id), t = Rt.nivel === 'mundo' && !cenRede ? R.rotuloDaRotaModo(id, LANG, modoMundo) : R.rotuloDaRota(id, LANG), o = R.LOC[R.ROTA[id].de];
      r.el.dataset.status = Rt.status;
      r.el.children[1].textContent = (Rt.nivel === 'mundo' ? cid(o) + ' · ' : '') + t.titulo; r.el.children[2].textContent = t.linha;
      r.el.setAttribute('aria-label', cid(o) + ' → ' + cid(R.LOC[R.ROTA[id].para]) + ', ' + t.titulo + ', ' + t.linha);
      r.visivel = Rt.grupo.visible; r.el.classList.toggle('fora', Rt.apagado);
    });
    requestAnimationFrame(medirRotulos);
  }
  function medirRotulos() { rotulos.forEach(r => { r.w = r.el.offsetWidth; r.h = r.el.offsetHeight; }); }
  let obstaculos = [];
  function medirObstaculos() {
    const base = palco.getBoundingClientRect();
    obstaculos = ['.mp-kpis', '.mp-vistas', '.mp-acoes', '.mp-niveis', '.mp-bus', '.mp-legenda', '.mp-fluxo', '.mp-tour-btn', '#mpCartao', '.mp-coach-bolha']
      .map(s => $(s, palco)).filter(n => n && !n.hidden && n.offsetParent)
      .map(n => { const r = n.getBoundingClientRect(); return { x0: r.left - base.left, x1: r.right - base.left, y0: r.top - base.top, y1: r.bottom - base.top }; });
  }
  const vp = new THREE.Vector3();
  let hoverEtapa = null;
  function atualizarRotulos() {
    const lista = [];
    // no Brasil, clientes, hospitais e caminhões só ganham etiqueta de perto (ou quando escolhidos)
    const perto = nivel !== 'planta' && camera.position.distanceTo(controls.target) < NIV[nivel].perto;
    rotulos.forEach(r => {
      const daRede = r.nivel !== 'planta';
      r.eSel = daRede ? !!selRede && selRede.tipo === r.tipo && selRede.id === r.id : r.id === sel || r.id === selPlanta;
      r.eHover = daRede ? !!hoverRede && hoverRede.tipo === r.tipo && hoverRede.id === r.id : r.id === hoverEtapa;
      const ativo = r.nivel === nivel && (daRede ? r.visivel !== false && (!r.menor || perto || r.eSel || r.eHover) : r.ativo);
      if (!ativo) { r.mostrar = false; return; }
      vp.copy(r.ancora).project(camera);
      r.x = (vp.x + 1) / 2 * tam.w; r.y = (1 - vp.y) / 2 * tam.h; r.z = vp.z;
      // problema aparece primeiro: crítico, depois atenção, depois o que está na meta
      const st = { critico: 2, atencao: 3 }[r.el.dataset.status] || 4;
      r.prio = r.eSel ? 0 : r.eHover ? 1 : r.id === 'hub-brasil' || r.id === 'fabrica-anapolis' ? 1.5 : r.tipo === 'etapa' || r.tipo === 'local' ? st + (r.menor ? 0.5 : 0) : r.tipo === 'andar' ? 2.5 : 5;
      lista.push(r);
    });
    lista.sort((a, b) => a.prio - b.prio || a.z - b.z);
    const postos = obstaculos.slice();
    lista.forEach(r => {
      // a etiqueta do andar fica à esquerda da torre; as outras, centradas em cima do ponto
      const esq = r.tipo === 'andar';
      // perto da borda, a etiqueta encosta no canto em vez de ser cortada
      const x0 = Math.max(4, Math.min(tam.w - r.w - 4, esq ? r.x - r.w - 10 : r.x - r.w / 2));
      const dentro = r.z < 1 && r.x > 2 && r.x < tam.w - 2 && r.y > 8 && r.y < tam.h - 4;
      // os postos da fábrica ficam juntos: se bater, a etiqueta sobe numa haste em vez de sumir
      const subidas = r.tipo === 'posto' ? [0, 1, 2, 3] : [0];
      let y0 = 0, caixa = null, haste = 0;
      const bate = c => postos.some(p => c.x0 < p.x1 && c.x1 > p.x0 && c.y0 < p.y1 && c.y1 > p.y0);
      for (const k of subidas) {
        haste = k * (r.h + 5);
        y0 = esq ? r.y - r.h / 2 : r.y - r.h - 9 - haste;
        caixa = { x0: x0 - 3, x1: x0 + r.w + 3, y0: y0 - 3, y1: esq ? y0 + r.h + 3 : y0 + r.h + 3 };
        if (!bate(caixa) || r.prio === 0) break;
        caixa = null;
      }
      r.mostrar = dentro && !!caixa;
      if (r.mostrar) {
        postos.push(caixa); r.el.style.transform = 'translate3d(' + Math.round(x0) + 'px,' + Math.round(y0) + 'px,0)';
        r.el.classList.toggle('haste', haste > 0); if (haste) r.el.style.setProperty('--haste', (haste + 5) + 'px');
      }
    });
    rotulos.forEach(r => {
      if (r.el.classList.contains('on') !== r.mostrar) r.el.classList.toggle('on', r.mostrar);
      r.el.classList.toggle('sel', !!r.eSel);
      r.el.classList.toggle('hover', !!r.eHover && !r.eSel);
    });
  }

  // ------------------------------------------------ faixa de KPIs, vistas, legenda e fluxo
  const kpisEl = $('#mpKpis', palco);
  let kRede = [];
  function montarKpis() {
    kpisEl.replaceChildren();
    if (nivel === 'planta' && bu === 'todas') {
      KPIS_TOPO.forEach((ref, i) => {
        const { etapa, kpi } = kTopo[i];
        const b = el('button', 'mp-kpi');
        b.type = 'button'; b.dataset.etapa = etapa.id; b.dataset.status = statusKpi(kpi);
        b.append(el('span', null, T.topo[i]), el('b', null, valorTxt(kpi)), el('small', null, metaTxt(kpi)));
        b.dataset.ref = ref;
        b.addEventListener('click', () => abrirKpi(i));
        kpisEl.append(b);
      });
      return;
    }
    // mundo e Brasil (e a planta com uma BU escolhida): os números vêm da rede
    kRede = R.kpisDoNivel(nivel, bu);
    kRede.forEach((k, i) => {
      const nome = nivel === 'planta' ? T.topo[i] : U.kpiCurto[k.kpi];
      const b = el('button', 'mp-kpi');
      b.type = 'button'; b.dataset.status = k.na ? 'neutro' : k.status; b.dataset.ref = k.ref || k.kpi;
      b.append(el('span', null, nome), el('b', null, R.valorTexto(k, LANG)), el('small', null, k.na ? U.naoSeAplica : R.alvoTexto(k, LANG)));
      b.addEventListener('click', () => (k.planta && !k.na ? abrirKpi(i) : abrirKpiRede(k, nome)));
      kpisEl.append(b);
    });
  }

  const vistasEl = $('.mp-vistas', palco);
  const ALERTAS = R.alertasMapa(LANG);
  const acoesEl = el('div', 'mp-acoes mp-vidro');
  const acao = (id, txt, extra) => {
    const b = el('button', 'mp-acao'); b.type = 'button'; b.dataset.acao = id;
    b.append(el('i', 'mp-acao-ic mp-ic-' + id), el('span', null, txt)); if (extra) b.append(extra);
    acoesEl.append(b); return b;
  };
  const nCrit = ALERTAS.filter(a => a.status === 'critico').length;
  const nAl = el('b', 'mp-badge', String(nCrit || ALERTAS.length));
  acao('alertas', T.alertas, nAl).addEventListener('click', abrirAlertas);
  acao('cenarios', T.cenarios).addEventListener('click', abrirCenarios);
  acao('canais', C.UI_CANAIS[LANG].botao).addEventListener('click', () => abrirCanais());
  acao('ibp', UB.botao).addEventListener('click', () => abrirIbp());
  acao('portfolio', U.portfolio).addEventListener('click', abrirPortfolio);
  acao('tutorial', T.tutorial).addEventListener('click', () => comecarTutorial(0));
  vistasEl.parentNode.insertBefore(acoesEl, vistasEl);

  // ------------------------------------------------ níveis (mundo, Brasil, planta) e filtro de BU
  const niveisEl = el('div', 'mp-niveis'); niveisEl.setAttribute('role', 'group'); niveisEl.setAttribute('aria-label', U.nivelAria);
  R.NIVEIS_MAPA.forEach(n => {
    const b = el('button', 'mp-nivel-b'); b.type = 'button'; b.dataset.nivel = n; b.setAttribute('aria-pressed', String(n === nivel));
    b.append(el('i', 'mp-nivel-ic mp-ic-' + n), el('span', null, U.niveis[n]));
    niveisEl.append(b);
  });
  niveisEl.addEventListener('click', ev => { const b = ev.target.closest('[data-nivel]'); if (b) irNivel(b.dataset.nivel); });
  const busEl = el('div', 'mp-bus'); busEl.setAttribute('role', 'group'); busEl.setAttribute('aria-label', U.buAria);
  [{ id: 'todas', nome: { pt: U.todas, en: U.todas } }, ...BUS].forEach(x => {
    const b = el('button', 'mp-bu'); b.type = 'button'; b.dataset.bu = x.id; b.setAttribute('aria-pressed', String(x.id === bu));
    const i = el('i', x.cor ? null : 'mp-bu-todas'); if (x.cor) i.style.background = x.cor;
    b.append(i, el('span', null, x.nome[LANG])); busEl.append(b);
  });
  const filtroB = el('button', 'mp-bu mp-filtro-b'); filtroB.type = 'button'; filtroB.setAttribute('aria-haspopup', 'dialog');
  filtroB.append(el('i', 'mp-filtro-ic'), el('span', null, UF.botao), el('b', 'mp-filtro-n')); busEl.append(filtroB);
  filtroB.addEventListener('click', () => abrirFiltros());
  busEl.addEventListener('click', ev => { const b = ev.target.closest('[data-bu]'); if (b) mudarBu(b.dataset.bu); });
  $('.mp-topo', palco).prepend(niveisEl, busEl);
  const anuncio = el('p', 'mp-anuncio'); anuncio.setAttribute('aria-live', 'polite'); palco.append(anuncio);
  const fusao = el('div', 'mp-fusao'); fusao.setAttribute('aria-hidden', 'true'); camada.after(fusao);
  const corBu = id => (BUS.find(b => b.id === id) || {}).cor || '#AEB9C4';
  function marcarVista() {
    vistasEl.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === vistaAtual)));
    const g = $('#mpGirar', palco);
    g.setAttribute('aria-pressed', String(controls.autoRotate));
  }
  // zoom por botão (+ e -) e pelo teclado; "Visão geral" volta ao início do nível
  const ZT = LANG === 'en' ? { mais: 'Zoom in', menos: 'Zoom out', dica: 'Keys: + and - zoom, 0 back to the overview' } : { mais: 'Aproximar', menos: 'Afastar', dica: 'Teclas: + e - para o zoom, 0 volta à visão geral' };
  const zoomBtn = (id, rotulo, d) => {
    const b = el('button'); b.type = 'button'; b.id = id; b.className = 'mp-zoom'; b.setAttribute('aria-label', rotulo); b.title = rotulo + ' · ' + ZT.dica;
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    return b;
  };
  const sepZoom = el('i', 'mp-sep'); sepZoom.setAttribute('aria-hidden', 'true');
  vistasEl.append(sepZoom, zoomBtn('mpZoomMais', ZT.mais, 'M12 5v14M5 12h14'), zoomBtn('mpZoomMenos', ZT.menos, 'M5 12h14'));
  // no celular a barra de câmera some: fica uma coluna com +, - e voltar ao início, no canto direito
  const zoomCel = el('div', 'mp-zoomcel'); zoomCel.setAttribute('role', 'group'); zoomCel.setAttribute('aria-label', 'Zoom');
  const inicioCel = zoomBtn('mpZoomInicio', LANG === 'en' ? 'Back to the overview' : 'Voltar à visão geral', 'M3 11l9-7 9 7M5 10v10h14V10');
  // toque: fora da tela cheia um dedo rola a página; na tela cheia um dedo gira, dois dedos dão zoom e movem
  const cheiaBtn = el('button', 'mp-cheia-btn'); cheiaBtn.type = 'button'; cheiaBtn.id = 'mpCheia'; cheiaBtn.setAttribute('aria-pressed', 'false');
  const cheiaTxt = el('span'); cheiaBtn.append(cheiaTxt);
  zoomCel.append(zoomBtn('mpZoomMaisCel', ZT.mais, 'M12 5v14M5 12h14'), zoomBtn('mpZoomMenosCel', ZT.menos, 'M5 12h14'), inicioCel);
  palco.append(zoomCel, cheiaBtn);
  const dedo = matchMedia('(pointer: coarse)');
  const dicaToque = el('p', 'mp-dica-toque'); dicaToque.hidden = true;
  dicaToque.textContent = LANG === 'en' ? 'One finger scrolls the page. To rotate and zoom the model, tap Full screen.' : 'Um dedo rola a página. Para girar e dar zoom na maquete, toque em Tela cheia.';
  palco.append(dicaToque);
  let cheia = false, dicaT = 0, dicaN = 0;
  function mostrarDicaToque() { if (!dedo.matches || cheia || dicaN >= 3) return; dicaN++; dicaToque.hidden = false; clearTimeout(dicaT); dicaT = setTimeout(() => { dicaToque.hidden = true; }, 3400); }
  function aplicarToque() {
    const preso = dedo.matches && !cheia;
    canvas.style.touchAction = preso ? 'pan-y' : 'none';
    Object.assign(controls, { enableRotate: !preso, enableZoom: !preso, enablePan: !preso });
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    cheiaTxt.textContent = cheia ? (LANG === 'en' ? 'Exit' : 'Sair') : (LANG === 'en' ? 'Full screen' : 'Tela cheia');
    cheiaBtn.setAttribute('aria-pressed', String(cheia));
  }
  function telaCheia(ligar, doHistorico) {
    if (ligar === cheia) return;
    cheia = ligar; dicaToque.hidden = true;
    palco.classList.toggle('mp-cheia', cheia);
    document.documentElement.classList.toggle('mp-trava', cheia);
    if (cheia) { try { history.pushState({ mpCheia: 1 }, ''); } catch (e) { /* sem histórico */ } }
    else if (!doHistorico && history.state && history.state.mpCheia) history.back();
    aplicarToque();
  }
  cheiaBtn.addEventListener('click', () => telaCheia(!cheia));
  window.addEventListener('popstate', () => { if (cheia) telaCheia(false, true); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && cheia) telaCheia(false); });
  if (dedo.addEventListener) dedo.addEventListener('change', aplicarToque);
  canvas.addEventListener('pointercancel', ev => { if (ev.pointerType === 'touch') mostrarDicaToque(); });
  function zoom(fator) {
    if (trocando) return;
    const dir = camera.position.clone().sub(controls.target);
    const r = Math.min(controls.maxDistance, Math.max(controls.minDistance, dir.length() * fator));
    voar({ pos: dir.setLength(r).add(controls.target), alvo: controls.target.clone(), fov: camera.fov }, 0.35);
    vistaAtual = null; marcarVista();
  }
  const voltarInicio = () => { sairTour(); fechar(false); vistaAtual = 'geral'; voar(poseVista('geral')); marcarVista(); };
  zoomCel.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'mpZoomMaisCel') zoom(0.75); else if (b.id === 'mpZoomMenosCel') zoom(1.33); else voltarInicio();
  });
  palco.addEventListener('keydown', ev => {
    if (ev.target.closest('input,select,textarea,[contenteditable]') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === '+' || ev.key === '=') { zoom(0.75); ev.preventDefault(); }
    else if (ev.key === '-' || ev.key === '_') { zoom(1.33); ev.preventDefault(); }
    else if (ev.key === '0') { voltarInicio(); ev.preventDefault(); }
  });
  vistasEl.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.id === 'mpZoomMais') { zoom(0.75); return; }
    if (b.id === 'mpZoomMenos') { zoom(1.33); return; }
    if (b.id === 'mpGirar') { controls.autoRotate = !controls.autoRotate; marcarVista(); return; }
    sairTour(); fechar(false);
    vistaAtual = b.dataset.vista;
    voar(poseVista(vistaAtual));
    marcarVista();
  });

  let modo = 'status';
  const itensEl = $('#mpItens', palco);
  const modosEl = $('.mp-modos', palco);
  function item(cor, txt, linha) {
    const li = el('li', linha ? 'mp-item-linha' : null);
    const i = el('i'); i.style.background = cor; li.append(i, el('span', null, txt));
    return li;
  }
  function aplicarModo(m) {
    if (nivel !== 'planta') {
      if (nivel === 'mundo') modoMundo = m; else modoRede = m;
      modosEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
      if (nivel === 'brasil') ligarEstados(m === 'estados');
      pintarRede();
      montarLegenda();
      return;
    }
    modo = m;
    modosEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
    ETAPAS.forEach(e => cena.pintarZona(e.zona, m === 'status' ? CORES[statusEtapa(e)] : null));
    Object.keys(LINHAS).forEach(l => { cena.pintarLinha(l, m === 'ocupacao' ? CORES[statusLinha(l)] : null); cena.luzLinha(l, statusLinha(l)); });
    cena.pintarPaletes(m === 'cobertura' ? (s => CORES[classeCobertura(s)]) : (s => s.cor));
    const vis = { status: ['etapa', 'andar'], ocupacao: ['linha'], cobertura: ['sku'], processo: ['posto'] }[m];
    const extra = { ocupacao: ['capacidade', 'producao', 'programacao'], cobertura: ['estoque', 'expedicao'] }[m] || [];
    rotulos.forEach(r => { if (r.nivel === 'planta') r.ativo = vis.includes(r.tipo) || (r.tipo === 'etapa' && (extra.includes(r.id) || r.id === sel)); });
    itensEl.replaceChildren();
    if (m === 'status') {
      itensEl.append(item(CORES.ok, T.ok), item(CORES.atencao, T.atencao), item(CORES.critico, T.critico), item(CORES.plano, T.plano, true), item(CORES.real, T.real, true));
    } else if (m === 'processo') {
      itensEl.append(...Object.values(P.AREAS).map(a => item(a.cor, a[LANG])));
      // perto o bastante para cada posto ter a própria etiqueta
      if (!sel && !selPlanta && !voo) { vistaAtual = null; marcarVista(); voar(poseProcesso()); }
    } else if (m === 'ocupacao') {
      itensEl.append(item(CORES.ok, '≤ 85%'), item(CORES.atencao, '85 ' + T.faixaAte + ' 90%'), item(CORES.critico, '> 90%'));
    } else {
      itensEl.append(item(CORES.risco, T.risco), item(CORES.faixa, T.faixa), item(CORES.excesso, T.excesso));
    }
    requestAnimationFrame(() => { medirRotulos(); medirObstaculos(); });
  }
  modosEl.addEventListener('click', ev => { const b = ev.target.closest('button[data-modo]'); if (b) aplicarModo(b.dataset.modo); });
  const nomeModos = $('.mp-modos-nome', palco);
  const MODOS_PLANTA = [...modosEl.querySelectorAll('button')].map(b => [b.dataset.modo, b.textContent]);
  function montarLegenda() {
    const lista = nivel === 'planta' ? MODOS_PLANTA : Object.entries(nivel === 'brasil' ? { ...U.modos, estados: UR.modo } : U.modosMundo);
    const atual = nivel === 'planta' ? modo : nivel === 'brasil' ? modoRede : modoMundo;
    modosEl.replaceChildren(...lista.map(([m, txt]) => { const b = el('button', null, txt); b.type = 'button'; b.dataset.modo = m; b.setAttribute('aria-pressed', String(m === atual)); return b; }));
    modosEl.hidden = !lista.length; nomeModos.hidden = !lista.length;
    if (nivel === 'planta') { aplicarModo(modo); return; }
    if (nivel === 'brasil' && modoRede === 'estados') {
      const cores = CORES_EST[est.leitura === 'alocacao' ? 'cobertura' : est.leitura], txt = est.leitura === 'alocacao' ? UR.legenda.validade.map((x, i) => [U.stKpi.ok, U.stKpi.atencao, U.stKpi.critico][i]) : UR.legenda[est.leitura];
      itensEl.replaceChildren(...cores.map((c, i) => item(c, txt[i])));
      requestAnimationFrame(() => { medirRotulos(); medirObstaculos(); });
      return;
    }
    if (nivel === 'mundo' && modoMundo === 'modal') itensEl.replaceChildren(item(R.CORES_MODAL.aviao, U.legModal.aviao), item(R.CORES_MODAL.navio, U.legModal.navio));
    else if (nivel === 'mundo' && modoMundo === 'incoterm') itensEl.replaceChildren(...['F', 'C', 'D'].map(g => item(R.CORES_INCOTERM[g], U.legIncoterm[g])), item('#0F172A', U.legIncoterm.bandeira, true));
    else itensEl.replaceChildren(item(CORES.ok, T.ok), item(CORES.atencao, T.atencao), item(CORES.critico, T.critico));
    if (nivel === 'mundo' && modoMundo !== 'status') { /* as cores do modo já dizem tudo */ }
    else if (nivel === 'mundo') itensEl.append(item('#7C8A99', U.legenda.navio, true), item('#7C8A99', U.legenda.aviao, true));
    else itensEl.append(item('#7C8A99', U.legenda.caminhao, true), item('#7C8A99', U.legenda.cabotagem, true));
    if (bu !== 'todas') itensEl.append(item(CORES.neutro, U.legenda.foraBu));
    requestAnimationFrame(() => { medirRotulos(); medirObstaculos(); });
  }

  const fluxoEl = $('#mpFluxo', palco);
  const tourBtn = el('button', 'mp-tour-btn');
  tourBtn.type = 'button';
  const tourTxt = () => { tourBtn.replaceChildren(el('i', null, tourI >= 0 ? '■' : '▶'), el('span', null, tourI >= 0 ? T.sairTour : T.tour)); tourBtn.setAttribute('aria-pressed', String(tourI >= 0)); };
  tourBtn.addEventListener('click', () => (tourI >= 0 ? (sairTour(), fechar()) : iniciarTour()));
  $('.mp-base-linha', palco).append(tourBtn);
  const grupos = el('div', 'mp-grupos');
  NIVEIS.forEach(n => {
    const g = el('div', 'mp-grupo'); g.dataset.nivel = n;
    g.append(el('span', 'mp-grupo-nome', T[n]));
    const passos = el('div', 'mp-passos');
    ORDEM.filter(e => e.nivel === n).forEach(e => {
      const b = el('button', 'mp-passo');
      b.type = 'button'; b.dataset.etapa = e.id; b.dataset.status = statusEtapa(e);
      b.append(el('i'), el('span', null, e.txt[LANG].curto));
      b.setAttribute('aria-label', e.txt[LANG].nome + ', ' + T[statusEtapa(e)]);
      passos.append(b);
    });
    g.append(passos);
    grupos.append(g);
  });
  fluxoEl.append(grupos);
  function grupoRede(nome, itens) {
    const g = el('div', 'mp-grupo'); g.dataset.nivel = 'rede';
    g.append(el('span', 'mp-grupo-nome', nome));
    const passos = el('div', 'mp-passos');
    itens.forEach(([tipo, id, txt, st]) => {
      const b = el('button', 'mp-passo'); b.type = 'button'; b.dataset.tipo = tipo; b.dataset.id = id; b.dataset.status = st || 'neutro';
      b.append(el('i'), el('span', null, txt)); b.setAttribute('aria-label', txt + (T[st] ? ', ' + T[st] : ''));
      passos.append(b);
    });
    g.append(passos);
    return g;
  }
  function montarFluxo() {
    if (nivel === 'planta') { fluxoEl.replaceChildren(grupos); return; }
    const g = el('div', 'mp-grupos'), stL = id => rede.locais.get(id).status, curto = id => R.LOC[id].nome[LANG].split(' · ')[0];
    // só entra no fluxo o que o filtro deixou no mapa
    const ve = id => mf.locais.has(id), add = (nome, itens) => { if (itens.length) g.append(grupoRede(nome, itens)); };
    if (nivel === 'mundo') {
      add(U.grupos.fabricasGrupo, R.FABRICAS_GRUPO.filter(ve).map(id => ['local', id, cid(R.LOC[id]), stL(id)]));
      add(U.grupos.rotas, ROTAS.filter(r => r.ativa && R.nivelDaRota(r.id) === 'mundo' && mf.rotas.has(r.id)).map(r => ['rota', r.id, cid(R.LOC[r.de]) + ' · ' + ROTULOS[LANG][r.modal], rede.rotas.get(r.id).status]));
      add(U.grupos.chegada, [['local', 'hub-brasil', U.entrarBrasil + ' →', 'neutro']]);
    } else {
      const ent = LOCAIS.filter(l => (l.tipo === 'porto' || l.tipo === 'aeroporto') && R.chegadas(l.id).length && ve(l.id)).map(l => l.id);
      add(U.grupos.entrada, ent.map(id => ['local', id, curto(id).replace(/^(Porto de |Aeroporto de |Port of )/, ''), stL(id)]));
      add(U.grupos.fabrica, ve('fabrica-anapolis') ? [['local', 'fabrica-anapolis', U.entrarFabrica + ' →', stL('fabrica-anapolis')]] : []);
      add(U.grupos.cds, R.CDS.filter(ve).map(id => ['local', id, curto(id), stL(id)]));
      add(U.grupos.hospitais, R.HOSPITAIS.filter(ve).map(id => ['local', id, cid(R.LOC[id]), stL(id)]));
    }
    fluxoEl.replaceChildren(g);
    marcarFluxo();
  }
  fluxoEl.addEventListener('click', ev => {
    const b = ev.target.closest('.mp-passo'); if (!b) return;
    if (b.dataset.etapa) selecionar(b.dataset.etapa); else clicarRede(b.dataset.tipo, b.dataset.id);
  });
  const rotDaRede = t => t && t.closest('.mp-rot-local, .mp-rot-rota');
  camada.addEventListener('click', ev => {
    const b = ev.target.closest('.mp-rot-etapa'); if (b) { selecionar(b.dataset.etapa); return; }
    const pp = ev.target.closest('.mp-rot-posto'); if (pp) { abrirPlanta('posto', pp.dataset.id); return; }
    const ln = ev.target.closest('.mp-rot-linha'); if (ln) { abrirPlanta('linha', ln.dataset.id); return; }
    const u = ev.target.closest('.mp-rot-uf'); if (u) { abrirUf(u.dataset.id); return; }
    const c = rotDaRede(ev.target); if (c) clicarRede(c.classList.contains('mp-rot-rota') ? 'rota' : 'local', c.dataset.id);
  });
  camada.addEventListener('pointerover', ev => {
    const c = rotDaRede(ev.target);
    if (c) { setHoverRede({ tipo: c.classList.contains('mp-rot-rota') ? 'rota' : 'local', id: c.dataset.id }); return; }
    const b = ev.target.closest('.mp-rot-etapa'); setHover(b ? b.dataset.etapa : null);
  });
  camada.addEventListener('pointerout', ev => { if (ev.target.closest('.mp-rot-etapa')) setHover(null); if (rotDaRede(ev.target)) setHoverRede(null); });
  function marcarFluxo() {
    fluxoEl.querySelectorAll('.mp-passo').forEach(b => {
      const atual = b.dataset.etapa ? b.dataset.etapa === sel : !!selRede && selRede.id === b.dataset.id;
      if (atual) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      const iT = TOUR.findIndex(p => p.etapa === b.dataset.etapa);
      b.classList.toggle('feito', tourI >= 0 && iT >= 0 && iT < tourI);
    });
    const atual = fluxoEl.querySelector('.mp-passo[aria-current]');
    if (atual && fluxoEl.scrollWidth > fluxoEl.clientWidth) {
      const a = atual.getBoundingClientRect(), f = fluxoEl.getBoundingClientRect();
      if (a.left < f.left + 40 || a.right > f.right - 40) fluxoEl.scrollBy({ left: a.left - f.left - f.width / 2 + a.width / 2, behavior: REDUZ ? 'auto' : 'smooth' });
    }
    tourTxt();
  }

  // ------------------------------------------------ seleção e cartão
  const cartao = $('#mpCartao', palco);
  let sel = null, tourI = -1;
  function setHover(id) {
    if (id === hoverEtapa) return;
    if (hoverEtapa) cena.destacar(ETAPA[hoverEtapa].zona, false);
    hoverEtapa = id;
    if (id) cena.destacar(ETAPA[id].zona, true);
    canvas.style.cursor = id ? 'pointer' : '';
  }
  // enquadra a área inteira, com folga para o entorno, no espaço que o cartão deixa livre
  function poseZona(e) {
    const z = cena.zonas.get(e.zona);
    const caixa = z.caixa.clone(), tamZ = caixa.getSize(new THREE.Vector3());
    caixa.expandByVector(tamZ.multiplyScalar(z.folga == null ? 0.12 : z.folga));
    const pts = [];
    [caixa.min.x, caixa.max.x].forEach(x => [caixa.min.y, caixa.max.y].forEach(y => [caixa.min.z, caixa.max.z].forEach(zz => pts.push(new THREE.Vector3(x, y, zz)))));
    const fov = retrato() ? 40 : 30;
    const d = Math.max(z.distMin || 14, distAjuste(z.dir, z.alvo, fov, pts, off.ax, off.ay));
    return { pos: z.dir.clone().normalize().multiplyScalar(d).add(z.alvo), alvo: z.alvo.clone(), fov };
  }
  // postos e linhas da fábrica: cartão próprio, câmera perto da máquina
  let selPlanta = null;
  const poseProcesso = () => poseEm(V3(-1.5, 1, -4), caixaPts(-13, 13, 0, 2, -18, 10));
  function abrirPlanta(tipo, id) {
    if (nivel !== 'planta') { irNivel('planta', { depois: () => abrirPlanta(tipo, id) }); return; }
    if (tourI >= 0) sairTour();
    if (cenAtivo) limparCenario();
    if (sel) { sel = null; cena.marcar(null); }
    selPlanta = id;
    if (tipo === 'posto') cartaoPosto(P.POSTO[id]); else cartaoLinha(id);
    abrirCartao();
    vistaAtual = null; marcarVista();
    const a = tipo === 'posto' ? new THREE.Vector3(...P.POSTO[id].pos).setY(1) : cena.ancorasLinha[id].clone().setX(5.5).setY(1);
    const s = tipo === 'posto' ? 3.2 : 7.5;
    voar(poseEm(a, caixaPts(a.x - s, a.x + s, 0, 3, a.z - 2.2, a.z + 2.2)));
    rotulos.forEach(r => { if (r.id === id) r.ativo = true; });
    marcarFluxo();
  }
  const unP = u => (u === '%' ? '%' : !u ? '' : ' ' + ({ dias: T.dias, lotes: LANG === 'en' ? 'batches' : 'lotes', 'cx/h': LANG === 'en' ? 'cases/h' : 'cx/h' }[u] || u));
  function kpiPlanta(k) {
    const st = k.sentido ? k.status : 'neutro', d = el('div', 'mp-c-kpi'); d.dataset.status = st;
    const l = el('div', 'mp-c-kpi-l'); l.append(el('span', null, k[LANG]), el('b', null, fmt(k.valor) + unP(k.un)));
    d.append(l);
    if (k.sentido) {
      d.append(barra(k, st));
      const alvo = k.sentido === 'faixa' ? T.faixaMeta + ' ' + fmt(k.min) + ' ' + T.faixaAte + ' ' + fmt(k.max) + unP(k.un) : (k.sentido === 'menor' ? (k.un === '%' ? T.teto : T.meta + ' ≤') : T.meta + ' ≥') + ' ' + fmt(k.meta) + unP(k.un);
      d.append(el('small', null, alvo + ' · ' + T[st]));
    }
    return d;
  }
  function topoPlanta(kicker, cor, num) {
    const topo = el('div', 'mp-c-topo');
    const nv = el('span', 'mp-nivel', kicker); nv.dataset.nivel = 'planta'; nv.style.setProperty('--area', cor);
    const fx = el('button', 'mp-fechar'); fx.type = 'button'; fx.setAttribute('aria-label', T.fechar); fx.append(el('span', null, '×'));
    fx.addEventListener('click', () => fechar());
    topo.append(nv, el('span', 'mp-c-num', num), fx);
    return topo;
  }
  function cartaoPosto(p) {
    const t = p[LANG], st = P.statusPosto(p), a = P.AREAS[p.area], i = P.CAMINHO.indexOf(p.id);
    cartao.className = 'mp-cartao mp-cartao-posto'; cartao.dataset.status = st;
    const partes = [topoPlanta(UP.kicker + ' · ' + a[LANG], a.cor, (i + 1) + '/' + P.CAMINHO.length), titulo(t.nome),
      linhaStatus(st, T[st]), el('p', 'mp-c-oque', t.oque), el('h4', 'mp-c-h', T.kpis), ...p.kpis.map(kpiPlanta),
      ...sapBlocos({ erp: p.sap, ibp: p.ibp }), ...linksBloco(p.links)];
    // caminho do produto: anterior e próximo
    const nav = el('div', 'mp-c-caminho'); nav.setAttribute('aria-label', UP.caminho);
    [[i - 1, '← '], [i + 1, '']].forEach(([j, seta]) => {
      if (j < 0 || j >= P.CAMINHO.length) return;
      const q = P.POSTO[P.CAMINHO[j]], bt = el('button', 'mp-prox'); bt.type = 'button';
      bt.append(el('small', null, P.AREAS[q.area][LANG]), el('span', null, seta + q[LANG].curto + (seta ? '' : ' →')));
      bt.addEventListener('click', () => abrirPlanta('posto', q.id));
      nav.append(bt);
    });
    partes.push(el('h4', 'mp-c-h', UP.caminho), nav);
    cartao.replaceChildren(...partes);
  }
  function cartaoLinha(id) {
    const info = P.LINHAS_INFO[id], st = statusLinha(id);
    cartao.className = 'mp-cartao mp-cartao-posto'; cartao.dataset.status = st;
    const partes = [topoPlanta(UP.linhaKicker, P.AREAS.embalagem.cor, LINHAS[id].turnos + ' ' + UP.turnos), titulo(T.linha + ' ' + id.slice(1) + ' · ' + LINHAS[id][LANG]),
      linhaStatus(st, T[st]), el('p', 'mp-c-oque', info[LANG]), el('h4', 'mp-c-h', T.kpis), ...P.kpisDaLinha(id).map(kpiPlanta),
      el('h4', 'mp-c-h', UP.produtos), listaC(P.skusDaLinha(id).map(x => [CORES[classeCobertura(x)], x[LANG], fmt(x.cobertura) + ' ' + T.dias, UP.faixa + ' ' + fmt(x.min) + ' ' + T.faixaAte + ' ' + fmt(x.max)])),
      ...sapBlocos({ erp: P.SAP_LINHA, ibp: P.IBP_LINHA }), ...linksBloco(P.LINKS_LINHA)];
    const bt = el('button', 'mp-prox'); bt.type = 'button';
    bt.append(el('small', null, UP.caminho), el('span', null, P.POSTO.blister[LANG].curto + ' →'));
    bt.addEventListener('click', () => abrirPlanta('posto', 'blister'));
    partes.push(bt);
    cartao.replaceChildren(...partes);
  }
  function selecionar(id, deTour) {
    if (nivel !== 'planta') { irNivel('planta', { depois: () => selecionar(id, deTour) }); return; }
    if (selRede) { selRede = null; rede.marcar(null); }
    if (!deTour && tourI >= 0) sairTour();
    if (cenAtivo) limparCenario();
    kpisEl.querySelectorAll('.mp-kpi[aria-pressed=true]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const e = ETAPA[id];
    sel = id; selPlanta = null;
    cena.marcar(e.zona);
    if (deTour) cartaoTour(); else cartaoEtapa(e);
    abrirCartao();
    vistaAtual = null; marcarVista();
    voar(poseZona(e));
    rotulos.forEach(r => { if (r.tipo === 'etapa' && r.id === id) r.ativo = true; });
    marcarFluxo();
  }
  function abrirCartao() {
    cartao.hidden = false;
    cartao.scrollTop = 0;
    // mede já (o enquadramento da câmera depende do espaço que sobra) e anima a entrada no quadro seguinte
    if (lateral()) { off.ax = cartao.offsetWidth + 16; off.ay = 0; }
    else { off.ax = 0; off.ay = Math.min(cartao.offsetHeight, tam.h * 0.62) * 0.92; }
    requestAnimationFrame(() => { cartao.classList.add('aberto'); medirObstaculos(); });
  }
  function fechar(voltar) {
    if (!sel && !selRede && cartao.hidden) return;
    if (cenAtivo) limparCenario();
    sel = null; cena.marcar(null); selPlanta = null;
    selRede = null; rede.marcar(null);
    cartao.classList.remove('aberto');
    cartao.hidden = true;
    off.ax = 0; off.ay = 0;
    if (nivel === 'planta') aplicarModo(modo); else pintarRede();
    marcarFluxo();
    if (voltar !== false && !voo && nivel === 'planta' && modo === 'processo') { vistaAtual = null; voar(poseProcesso()); marcarVista(); }
    else if (voltar !== false && !voo) { vistaAtual = 'geral'; voar(poseVista('geral')); marcarVista(); }
  }
  function cabecalho(e, extra) {
    const t = e.txt[LANG], st = statusEtapa(e);
    const topo = el('div', 'mp-c-topo');
    const nivel = el('span', 'mp-nivel', T[e.nivel]); nivel.dataset.nivel = e.nivel;
    const fecharB = el('button', 'mp-fechar'); fecharB.type = 'button'; fecharB.setAttribute('aria-label', T.fechar); fecharB.append(el('span', null, '×'));
    fecharB.addEventListener('click', () => { sairTour(); fechar(); });
    topo.append(nivel, el('span', 'mp-c-num', extra || T.etapaDe + ' ' + e.ordem + ' / ' + ETAPAS.length), fecharB);
    const h = el('h3', null, t.nome); h.id = 'mpCartaoTitulo'; h.tabIndex = -1;
    const stEl = el('p', 'mp-c-status'); stEl.dataset.status = st;
    stEl.append(el('i'), el('span', null, T[st] + ' · ' + t.kpi[e.kpis[0].id] + ' ' + valorTxt(e.kpis[0])));
    return [topo, h, stEl];
  }
  function barra(k, stForcado) {
    const st = stForcado || statusKpi(k);
    const S = k.un === '%' ? 100 : Math.max(k.valor, k.sentido === 'faixa' ? k.max : k.meta) * 1.35 || 1;
    const b = el('div', 'mp-barra');
    if (k.sentido === 'faixa') { const f = el('s'); f.style.left = (k.min / S * 100) + '%'; f.style.width = ((k.max - k.min) / S * 100) + '%'; b.append(f); }
    const i = el('i'); i.style.width = Math.max(2, Math.min(100, k.valor / S * 100)) + '%'; i.style.background = CORES[st]; b.append(i);
    if (k.sentido !== 'faixa') { const u = el('u'); u.style.left = Math.min(100, k.meta / S * 100) + '%'; b.append(u); }
    return b;
  }
  function cartaoEtapa(e) {
    const t = e.txt[LANG];
    cartao.className = 'mp-cartao';
    cartao.dataset.status = statusEtapa(e);
    const partes = [];
    if (tourI >= 0) {
      const v = el('button', 'mp-voltar', '← ' + T.voltarTour); v.type = 'button';
      v.addEventListener('click', () => { cartaoTour(); abrirCartao(); });
      partes.push(v);
    }
    partes.push(...cabecalho(e), el('p', 'mp-c-oque', t.oque));
    const ritmo = el('dl', 'mp-c-ritmo');
    ritmo.append(el('dt', null, T.horizonte), el('dd', null, t.horizonte), el('dt', null, T.frequencia), el('dd', null, t.frequencia));
    partes.push(ritmo);
    const io = el('div', 'mp-c-io');
    [[T.entradas, t.entradas, 'ent'], [T.saidas, t.saidas, 'sai']].forEach(([tit, itens, c]) => {
      const s = el('section', 'mp-io-' + c); s.append(el('h4', null, tit));
      const ul = el('ul'); itens.forEach(x => ul.append(el('li', null, x))); s.append(ul); io.append(s);
    });
    partes.push(io, el('h4', 'mp-c-h', T.kpis));
    e.kpis.forEach(k => {
      const st = statusKpi(k), d = el('div', 'mp-c-kpi'); d.dataset.status = st;
      const linha = el('div', 'mp-c-kpi-l');
      linha.append(el('span', null, t.kpi[k.id]), el('b', null, valorTxt(k)));
      d.append(linha, barra(k), el('small', null, metaTxt(k) + ' · ' + T[st]));
      partes.push(d);
    });
    if (e.id === 'capacidade' || e.id === 'producao') {
      partes.push(el('h4', 'mp-c-h', T.linhas));
      Object.keys(LINHAS).forEach(l => {
        const k = { valor: LINHAS[l].ocupacao, meta: 85, sentido: 'menor', tol: 5, un: '%' }, st = statusKpi(k);
        const d = el('div', 'mp-c-kpi mp-c-mini'); d.dataset.status = st;
        const linha = el('div', 'mp-c-kpi-l');
        linha.append(el('span', null, T.linha + ' ' + l.slice(1) + ' · ' + LINHAS[l][LANG] + ' · ' + LINHAS[l].turnos + ' ' + T.turnos), el('b', null, valorTxt(k)));
        d.append(linha, barra(k));
        partes.push(d);
      });
    }
    if (e.id === 'estoque') {
      partes.push(el('h4', 'mp-c-h', T.itensPa));
      const ul = el('ul', 'mp-skus');
      SKUS.slice().sort((a, b) => a.cobertura / a.min - b.cobertura / b.min).forEach(s => {
        const c = classeCobertura(s), li = el('li'); li.dataset.classe = c;
        const i = el('i'); i.style.background = CORES[c];
        li.append(i, el('span', null, s[LANG]), el('b', null, fmt(s.cobertura) + ' ' + T.dias), el('small', null, fmt(s.min) + ' ' + T.faixaAte + ' ' + fmt(s.max)));
        ul.append(li);
      });
      partes.push(ul);
    }
    partes.push(el('h4', 'mp-c-h', T.nuvem));
    const nuv = el('ul', 'mp-nuvem');
    e.nuvem.forEach(x => {
      const li = el('li'), tag = el('span', 'mp-prod', x.produto); tag.dataset.prod = x.produto.split(' ')[0];
      li.append(tag, el('b', null, x.app[LANG] || x.app), el('span', null, x[LANG])); nuv.append(li);
    });
    partes.push(nuv);
    // no ERP entram só as transações; IBP e SAC já aparecem na parte da nuvem
    const erp = e.sap.filter(x => !/^(IBP|SAC)$/.test(x.cod));
    if (erp.length) {
      const sap = el('ul', 'mp-sap');
      erp.forEach(x => { const li = el('li'); li.append(el('code', null, x.cod), el('span', null, x[LANG])); sap.append(li); });
      partes.push(el('h4', 'mp-c-h', T.erp), sap);
    }
    partes.push(el('h4', 'mp-c-h', T.portfolio));
    const lks = el('ul', 'mp-links');
    e.links.forEach(l => {
      const li = el('li'), a = el('a'); a.href = hrefLink(l.u); a.dataset.tipo = l.tipo;
      a.append(el('small', null, T['tipo' + l.tipo[0].toUpperCase() + l.tipo.slice(1)]), el('span', null, l[LANG]));
      li.append(a); lks.append(li);
    });
    partes.push(lks);
    const iProx = ORDEM.indexOf(e) + 1, prox = ORDEM[iProx % ORDEM.length];
    const pb = el('button', 'mp-prox'); pb.type = 'button';
    pb.append(el('small', null, iProx >= ORDEM.length ? T.ciclo : T.proximaEtapa), el('span', null, prox.txt[LANG].nome + ' →'));
    pb.addEventListener('click', () => selecionar(prox.id));
    partes.push(pb);
    cartao.replaceChildren(...partes);
  }
  function cartaoTour() {
    const p = TOUR[tourI], e = ETAPA[p.etapa];
    cartao.className = 'mp-cartao mp-cartao-tour';
    cartao.dataset.status = statusEtapa(e);
    const kicker = el('p', 'mp-tour-kicker', T.tour + ' · ' + T.passo + ' ' + (tourI + 1) + ' / ' + TOUR.length);
    const prog = el('div', 'mp-tour-prog'); const pi = el('i'); pi.style.width = ((tourI + 1) / TOUR.length * 100) + '%'; prog.append(pi);
    const [topo, h, st] = cabecalho(e, T.etapaDe + ' ' + e.ordem + ' / ' + ETAPAS.length);
    const texto = el('div', 'mp-tour-fala');
    texto.append(rostoBot(), el('p', 'mp-tour-txt', p.txt[LANG]));
    const nav = el('div', 'mp-tour-nav');
    const ant = el('button', 'mp-btn', '← ' + T.anterior); ant.type = 'button'; ant.disabled = tourI === 0;
    const ult = tourI === TOUR.length - 1;
    const prx = el('button', 'mp-btn mp-btn-forte', ult ? T.concluir : T.proximo + ' →'); prx.type = 'button';
    ant.addEventListener('click', () => irTour(tourI - 1));
    prx.addEventListener('click', () => (ult ? (sairTour(), fechar()) : irTour(tourI + 1)));
    nav.append(ant, prx);
    const det = el('button', 'mp-link', T.detalhes); det.type = 'button';
    det.addEventListener('click', () => { cartaoEtapa(e); abrirCartao(); });
    cartao.replaceChildren(topo, kicker, prog, h, st, texto, nav, det);
  }
  function iniciarTour() {
    if (nivel !== 'planta') { irNivel('planta', { depois: iniciarTour }); return; }
    if (modo !== 'status') aplicarModo('status'); irTour(0);
  }

  // ------------------------------------------------ troca de nível, filtro de BU e cores da rede
  function aplicarNivel(n) {
    nivel = n;
    const cfg = NIV[n];
    cena.raiz.visible = n === 'planta'; rede.mundo.grupo.visible = n === 'mundo'; rede.brasil.grupo.visible = n === 'brasil';
    LIM_A.copy(cfg.lim[0]); LIM_B.copy(cfg.lim[1]);
    controls.minDistance = cfg.minD; controls.maxDistance = cfg.maxD;
    const sc = sol.shadow.camera;
    sc.left = -cfg.sombra[0]; sc.right = cfg.sombra[0]; sc.top = cfg.sombra[1]; sc.bottom = -cfg.sombra[1]; sc.far = cfg.sombra[2]; sc.updateProjectionMatrix();
    palco.dataset.nivel = n;
    if (n !== 'brasil') pararAno();
    palco.classList.toggle('mp-estados', n === 'brasil' && modoRede === 'estados');
    niveisEl.querySelectorAll('[data-nivel]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.nivel === n)));
    tourBtn.hidden = n !== 'planta';
    pintarRede(); montarKpis(); montarLegenda(); montarFluxo();
    anuncio.textContent = U.anuncio + ': ' + U.nivelTitulo[n];
    requestAnimationFrame(() => { medirRotulos(); medirObstaculos(); });
  }
  // voo até o ponto clicado, a tela funde e o nível novo chega de longe (descendo) ou de perto (subindo)
  function irNivel(n, opc) {
    opc = opc || {};
    if (trocando) return;
    if (n === nivel) { if (opc.depois) opc.depois(); return; }
    trocando = true;
    if (tutI >= 0 && !opc.tut) fimTutorial();
    sairTour(); fechar(false);
    const desce = R.NIVEIS_MAPA.indexOf(n) > R.NIVEIS_MAPA.indexOf(nivel);
    const trocar = () => {
      aplicarNivel(n);
      const fim = opc.pose ? opc.pose() : poseVista('geral');
      const ini = { pos: fim.pos.clone().sub(fim.alvo).multiplyScalar(desce ? 1.7 : 0.55).add(fim.alvo), alvo: fim.alvo.clone(), fov: fim.fov };
      vistaAtual = opc.pose ? null : 'geral';
      voar(ini, 0); voar(fim, 1.1); marcarVista();
      fusao.classList.remove('on');
      trocando = false;
      if (opc.depois) opc.depois();
    };
    if (REDUZ) { trocar(); return; }
    const d = camera.position.distanceTo(controls.target), dir = camera.position.clone().sub(controls.target).normalize();
    if (opc.de) voar({ pos: opc.de.clone().add(dir.multiplyScalar(d * 0.32)), alvo: opc.de.clone(), fov: camera.fov }, 0.6);
    else voar({ pos: controls.target.clone().add(dir.multiplyScalar(d * (desce ? 0.45 : 1.6))), alvo: controls.target.clone(), fov: camera.fov }, 0.6);
    fusao.classList.add('on');
    setTimeout(trocar, 420);
  }
  function mudarBu(b) {
    filtro.bu = b;
    if (b !== 'todas' && filtro.sku !== 'todos' && SKUS_REDE.find(x => x.id === filtro.sku).bu !== b) filtro.sku = 'todos';
    aplicarFiltro();
  }
  function aplicarFiltro() {
    mf = F.mapaDoFiltro(filtro); bu = mf.bu;
    busEl.querySelectorAll('[data-bu]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.bu === filtro.bu)));
    const n = ['sku', 'estrategia', 'canal'].filter(k => filtro[k] !== F.FILTRO_INICIAL[k]).length;
    filtroB.lastChild.textContent = n ? String(n) : ''; filtroB.classList.toggle('ativo', n > 0);
    palco.dataset.bu = bu;
    if (mf.itens.length === 1) est.sku = mf.itens[0];
    else if (est.sku !== 'todos' && !mf.itens.includes(est.sku)) est.sku = 'todos';
    pintarRede(); pintarEstados(); montarKpis(); montarLegenda(); montarFluxo();
    // o cartão aberto acompanha o filtro; se o que ele mostra saiu do mapa, ele fecha
    const aberto = c => !cartao.hidden && cartao.classList.contains(c);
    if (selRede) { const ok = selRede.tipo === 'local' ? mf.locais.has(selRede.id) : mf.rotas.has(selRede.id); if (ok) (selRede.tipo === 'local' ? cartaoLocal : cartaoRota)(selRede.id); else fechar(); }
    else if (aberto('mp-cartao-filtro')) abrirFiltros(true);
    else if (aberto('mp-cartao-estados') && !est.uf) abrirEstados();
    else if (aberto('mp-cartao-canais')) abrirCanais();
    else if (aberto('mp-cartao-alertas')) abrirAlertas();
    anuncio.textContent = UF.resumo(mf.itens.length, mf.canais.length, mf.locais.size - 1);
  }
  // o painel do filtro: BU, produto, estratégia e canal; cada opção que zeraria o mapa fica apagada
  function abrirFiltros(manter) {
    const top = manter ? cartao.scrollTop : 0;
    const partes = painelBase('mp-cartao-filtro', UF.botao, UF.titulo);
    partes.push(el('p', 'mp-c-oque', UF.intro));
    const chips = (rot, chave, opcoes) => {
      const g = el('div', 'mp-cen-chips');
      opcoes.forEach(([v, nome, cor]) => {
        const b = el('button', 'mp-cen-chip'); b.type = 'button'; b.setAttribute('aria-pressed', String(filtro[chave] === v));
        if (cor) { const i = el('i', 'mp-f-cor'); i.style.background = cor; b.append(i); }
        b.append(el('span', null, nome));
        const teste = { ...filtro, [chave]: v }; if (chave === 'bu' && v !== 'todas' && teste.sku !== 'todos' && SKUS_REDE.find(x => x.id === teste.sku).bu !== v) teste.sku = 'todos';
        b.disabled = filtro[chave] !== v && !F.itensDoFiltro(teste).length;
        b.addEventListener('click', () => { filtro[chave] = v; if (chave === 'bu') mudarBu(v); else aplicarFiltro(); });
        g.append(b);
      });
      partes.push(el('span', 'mp-est-rot', rot), g);
    };
    const ctr = el('div', 'mp-est-ctr'); const ant = partes.length;
    chips(U.buAria, 'bu', [['todas', U.todas], ...BUS.map(b => [b.id, b.nome[LANG], b.cor])]);
    const sel = el('select', 'mp-cen-sel'); sel.setAttribute('aria-label', UF.produto);
    const o0 = el('option', null, UF.todosProdutos); o0.value = 'todos'; sel.append(o0);
    BUS.filter(b => filtro.bu === 'todas' || b.id === filtro.bu).forEach(b => {
      const g = el('optgroup'); g.label = b.nome[LANG];
      SKUS_REDE.filter(x => x.bu === b.id).forEach(x => { const o = el('option', null, x.nome[LANG]); o.value = x.id; o.disabled = !F.itensDoFiltro({ ...filtro, sku: x.id }).length; g.append(o); });
      sel.append(g);
    });
    sel.value = filtro.sku;
    sel.addEventListener('change', () => { filtro.sku = sel.value; aplicarFiltro(); });
    partes.push(el('span', 'mp-est-rot', UF.produto), sel);
    chips(UF.estrategia, 'estrategia', [['todas', UF.todas], ...Object.keys(C.ESTRATEGIAS).map(k => [k, UF.estrategias[k]])]);
    chips(UF.canal, 'canal', [['todos', UF.todos], ...C.CANAIS_VENDA.map(c => [c.id, UF.canais[c.id]])]);
    ctr.append(...partes.splice(ant));
    partes.push(ctr);
    if (mf.vazio) partes.push(el('p', 'mp-c-nota', UF.vazio));
    else {
      partes.push(el('h4', 'mp-c-h', UF.resumo(mf.itens.length, mf.canais.length, mf.locais.size - 1)));
      const ul = el('ul', 'mp-f-itens');
      mf.itens.forEach(id => { const x = SKUS_REDE.find(y => y.id === id), li = el('li'), i = el('i'); i.style.background = corBu(x.bu); li.append(i, el('span', null, x.nome[LANG])); ul.append(li); });
      partes.push(ul);
      if (F.filtroAtivo(filtro)) partes.push(el('p', 'mp-c-nota', UF.kpiBu));
    }
    const limpar = el('button', 'mp-btn', UF.limpar); limpar.type = 'button'; limpar.disabled = !F.filtroAtivo(filtro) && filtro.bu === 'todas';
    limpar.addEventListener('click', () => { filtro = { ...F.FILTRO_INICIAL }; aplicarFiltro(); });
    partes.push(limpar);
    cartao.replaceChildren(...partes);
    sel0Rede();
    abrirCartao();
    if (manter) cartao.scrollTop = top;
  }
  function sel0Rede() { sel = null; cena.marcar(null); selRede = null; rede.marcar(null); }
  function pintarRede() {
    const cl = (cenRede && cenRede.locais) || {}, cr = (cenRede && cenRede.rotas) || {};
    const estOn = modoRede === 'estados' && !cenRede;
    rede.locais.forEach((L, id) => {
      if (id === 'hub-brasil') return;
      rede.pintarLocal(id, cl[id] || R.statusDoLocal(id, bu, L.nivel === 'brasil' ? modoLocais() : 'status'));
      rede.apagarLocal(id, false);
      rede.esconderLocal(id, !cl[id] && (!mf.locais.has(id) || (estOn && L.nivel === 'brasil' && !/^cd-/.test(L.tipo))));
    });
    const corModo = id => {
      if (cenRede || R.nivelDaRota(id) !== 'mundo' || modoMundo === 'status') return null;
      if (modoMundo === 'modal') return R.CORES_MODAL[R.ROTA[id].modal];
      const i = R.incotermDaRota(id, LANG); return i ? R.CORES_INCOTERM[i.grupo] : null;
    };
    rede.bandeiras(modoMundo === 'incoterm' && !cenRede);
    rede.rotas.forEach((Rt, id) => {
      rede.esconderRota(id, !cr[id] && (!mf.rotas.has(id) || (estOn && Rt.nivel === 'brasil')));
      rede.pintarRota(id, cr[id] || R.statusDaRota(id), cr[id] ? true : undefined, corModo(id));
      rede.apagarRota(id, false);
    });
    textosRede();
  }

  // ------------------------------------------------ cartões dos locais e das rotas
  function clicarRede(tipo, id) {
    if (tipo === 'uf') { abrirUf(id); return; }
    if (tipo === 'local' && id === 'hub-brasil') { irNivel('brasil', { de: rede.locais.get(id).pos }); return; }
    if (tipo === 'local' && id === 'fabrica-anapolis' && nivel === 'brasil') { irNivel('planta', { de: rede.locais.get(id).pos }); return; }
    selecionarRede(tipo, id);
  }
  function selecionarRede(tipo, id) {
    const alvoN = tipo === 'local' ? R.nivelDoLocal(id) : R.nivelDaRota(id);
    if (alvoN !== nivel) { irNivel(alvoN, { depois: () => selecionarRede(tipo, id) }); return; }
    sairTour();
    if (cenAtivo) limparCenario();
    if (sel) { sel = null; cena.marcar(null); }
    selPlanta = null;
    kpisEl.querySelectorAll('.mp-kpi[aria-pressed=true]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    selRede = { tipo, id };
    rede.marcar(tipo, id);
    if (tipo === 'local') cartaoLocal(id); else cartaoRota(id);
    abrirCartao();
    vistaAtual = null; marcarVista();
    voar(tipo === 'local' ? poseLocal(id) : poseRota(id));
    marcarFluxo();
  }
  function poseEm(alvo, pts) {
    const v = NIV[nivel].vistas.geral, fov = retrato() ? 40 : 30;
    const d = Math.max(NIV[nivel].minD, distAjuste(v.dir, alvo, fov, pts, off.ax, off.ay));
    return { pos: v.dir.clone().normalize().multiplyScalar(d).add(alvo), alvo: alvo.clone(), fov };
  }
  function poseLocal(id) {
    const L = rede.locais.get(id), s = nivel === 'mundo' ? 10 : 5;
    return poseEm(L.centro, caixaPts(L.pos.x - s, L.pos.x + s, L.pos.y, L.pos.y + 2, L.pos.z - s, L.pos.z + s));
  }
  function poseRota(id) {
    const Rt = rede.rotas.get(id), pts = Rt.pts.filter((p, i) => i % 4 === 0).concat([Rt.pts[Rt.pts.length - 1]]);
    return poseEm(new THREE.Box3().setFromPoints(pts).getCenter(V3()), pts);
  }
  function topoRede(kicker) {
    const topo = el('div', 'mp-c-topo');
    const nv = el('span', 'mp-nivel', kicker); nv.dataset.nivel = 'rede';
    const fx = el('button', 'mp-fechar'); fx.type = 'button'; fx.setAttribute('aria-label', T.fechar); fx.append(el('span', null, '×'));
    fx.addEventListener('click', () => fechar());
    topo.append(nv, el('span', 'mp-c-num', U.nivelKicker[nivel]), fx);
    return topo;
  }
  function titulo(txt) { const h = el('h3', null, txt); h.id = 'mpCartaoTitulo'; h.tabIndex = -1; return h; }
  function linhaStatus(st, txt) { const p = el('p', 'mp-c-status'); p.dataset.status = st; p.append(el('i'), el('span', null, txt)); return p; }
  function tagsBu(bus) {
    const d = el('div', 'mp-c-bus'); d.setAttribute('aria-label', U.bus);
    bus.forEach(id => { const x = BUS.find(y => y.id === id), s = el('span', 'mp-tag-bu'), i = el('i'); i.style.background = x.cor; s.append(i, el('span', null, x.nome[LANG])); d.append(s); });
    return d;
  }
  const temAlvo = k => k.sentido && (k.sentido === 'faixa' ? k.min != null && k.max != null : k.meta != null);
  function kpiLinha(k, nome) {
    const st = k.na ? 'neutro' : k.status, d = el('div', 'mp-c-kpi'); d.dataset.status = st;
    const l = el('div', 'mp-c-kpi-l'); l.append(el('span', null, nome), el('b', null, R.valorTexto(k, LANG)));
    d.append(l);
    if (!k.na && temAlvo(k)) d.append(barra(k, st));
    const alvo = R.alvoTexto(k, LANG);
    d.append(el('small', null, [alvo, U.stKpi[st]].filter(Boolean).join(' · ')));
    return d;
  }
  const nomesTimes = ids => ids.map(id => I.TIMES.find(x => x.id === id).curto[LANG]).join(', ');
  // o que o local ou a rota é no SAP IBP: dado mestre, key figures, algoritmo e quem decide (RACI)
  function blocoIbp(info) {
    const d = el('div', 'mp-ibp-c'), dl = el('dl', 'mp-c-ritmo');
    [[UB.dm, info.dm.join(' · ')], [UB.kf, info.kf.join(' · ')], [UB.alg, info.alg.map(a => I.ALGORITMOS[a][LANG].nome).join(' · ')]]
      .forEach(([a, b]) => dl.append(el('dt', null, a), el('dd', null, b)));
    const ul = el('ul', 'mp-raci-mini');
    info.raci.forEach(id => {
      const l = I.RACI_ID[id], li = el('li'), b = el('button', 'mp-raci-ir', l.curto[LANG]); b.type = 'button';
      b.addEventListener('click', () => abrirIbp(id));
      li.append(b, el('span', null, 'R ' + nomesTimes(I.quem(id, 'R')) + ' · A ' + nomesTimes(I.quem(id, 'A')) + (I.quem(id, 'C').length ? ' · C ' + nomesTimes(I.quem(id, 'C')) : '')));
      ul.append(li);
    });
    d.append(dl, el('span', 'mp-est-rot', UB.quemDecide), ul);
    return d;
  }
  function sapBlocos(sap, info) {
    const out = [];
    if ((sap.ibp && sap.ibp.length) || info) {
      const nuv = el('ul', 'mp-nuvem');
      (sap.ibp || []).forEach(x => { const li = el('li'), tag = el('span', 'mp-prod', x.produto); tag.dataset.prod = x.produto.split(' ')[0]; li.append(tag, el('b', null, x.app[LANG] || x.app), el('span', null, x[LANG])); nuv.append(li); });
      out.push(el('h4', 'mp-c-h', U.ibp));
      if (info) out.push(blocoIbp(info));
      if (sap.ibp && sap.ibp.length) out.push(nuv);
    }
    if (sap.erp && sap.erp.length) {
      const ul = el('ul', 'mp-sap');
      sap.erp.forEach(x => { const li = el('li'); li.append(el('code', null, x.cod), el('span', null, x[LANG])); ul.append(li); });
      out.push(el('h4', 'mp-c-h', U.erp), ul);
    }
    return out;
  }
  function linksBloco(lista) {
    const lks = el('ul', 'mp-links');
    lista.forEach(l => {
      const li = el('li'), a = el('a'); a.href = hrefLink(l.u); a.dataset.tipo = l.tipo;
      a.append(el('small', null, T['tipo' + l.tipo[0].toUpperCase() + l.tipo.slice(1)]), el('span', null, l[LANG]));
      li.append(a); lks.append(li);
    });
    return [el('h4', 'mp-c-h', T.portfolio), lks];
  }
  function listaC(itens) {
    const ul = el('ul', 'mp-c-lista');
    itens.forEach(([cor, nome, valor, nota]) => { const li = el('li'), i = el('i'); i.style.background = cor; li.append(i, el('span', null, nome), el('b', null, valor)); if (nota) li.append(el('small', null, nota)); ul.append(li); });
    return ul;
  }
  function botoesRotas(ids) {
    const d = el('div', 'mp-c-rotas');
    ids.forEach(id => {
      const r = R.ROTA[id], b = el('button', 'mp-btn'); b.type = 'button'; b.dataset.status = rede.rotas.get(id).status;
      b.append(el('i'), el('span', null, cid(R.LOC[r.de]) + ' → ' + cid(R.LOC[r.para]) + ' · ' + ROTULOS[LANG][r.modal]));
      b.addEventListener('click', () => selecionarRede('rota', id));
      d.append(b);
    });
    return d;
  }
  const textoSt = (st, apagado) => (st === 'neutro' ? (apagado ? U.legenda.foraBu : U.contingencia) : T[st]);
  function cartaoLocal(id) {
    const l = R.LOC[id], L = rede.locais.get(id), tx = R.TEXTO_LOCAL[l.tipo][LANG], st = L.status;
    cartao.className = 'mp-cartao mp-cartao-rede'; cartao.dataset.status = st;
    const ks = R.kpisDoLocal(id, bu), k0 = ks[0];
    const partes = [topoRede(U.localKicker + ' · ' + ROTULOS[LANG][l.tipo]), titulo(l.nome[LANG]),
      linhaStatus(st, textoSt(st, L.apagado) + (k0 && !k0.na ? ' · ' + U.kpiCurto[k0.kpi] + ' ' + R.valorTexto(k0, LANG) : '')),
      el('p', 'mp-c-oque', tx.oque), tagsBu(R.busDoLocal(id))];
    if (ks.length) { partes.push(el('h4', 'mp-c-h', T.kpis)); ks.forEach(k => partes.push(kpiLinha(k, U.kpiCurto[k.kpi] || k.kpi))); }
    if (l.tipo === 'cd-nacional' || l.tipo === 'cd-regional') {
      const itens = R.itensAbaixo(id, bu, LANG).filter(x => mf.itens.includes(x.sku));
      partes.push(el('h4', 'mp-c-h', U.abaixoMin + ' · ' + itens.length));
      if (!itens.length) partes.push(el('p', 'mp-c-oque', U.nenhumAbaixo));
      else partes.push(listaC(itens.slice(0, 6).map(x => [corBu(x.bu), x.nome, fmt(x.cobertura) + ' ' + T.dias, U.faixa + ' ' + fmt(x.min) + ' ' + U.a + ' ' + fmt(x.max) + ' ' + T.dias])));
    }
    if (l.tipo === 'hospital') {
      partes.push(el('h4', 'mp-c-h', U.consignado));
      partes.push(listaC(R.consignadoDoHospital(id, LANG).filter(x => mf.itens.includes(x.sku)).map(x => [CORES[x.status], x.nome, fmt(x.quantidade) + ' ' + U.qtd, fmt(x.cobertura) + ' ' + U.usoDias + (x.vence90d ? ' · ' + x.vence90d + ' ' + U.vence : '') + ' · ' + R.reaisCurto(x.valor, LANG)])));
      partes.push(blocoDocs(U.docsConsig, R.documentosConsignacao(LANG)));
      const bc = el('button', 'mp-prox'); bc.type = 'button';
      bc.append(el('small', null, C.UI_CANAIS[LANG].botao), el('span', null, C.UI_CANAIS[LANG].abrirCiclo + ' →'));
      bc.addEventListener('click', () => abrirCanais('ciclo'));
      partes.push(bc);
    }
    if (l.tipo === 'distribuidor' || l.tipo === 'rede') {
      const c = R.canalDoCliente(id);
      if (c) partes.push(el('h4', 'mp-c-h', U.canal), listaC([['#7C8A99', 'Sell-in', R.reaisCurto(c.sellIn, LANG)], [CORES.real, 'Sell-out', R.reaisCurto(c.sellOut, LANG)]]));
    }
    const passam = ROTAS.filter(r => (r.de === id || r.para === id) && (r.ativa || (cenRede && cenRede.rotas && cenRede.rotas[r.id]))).map(r => r.id);
    if (passam.length) partes.push(el('h4', 'mp-c-h', U.rotas), botoesRotas(passam));
    partes.push(el('h4', 'mp-c-h', U.oQueMuda), el('p', 'mp-c-oque', tx.sop), ...sapBlocos(R.SAP_LOCAL[l.tipo], I.ibpDoLocal(id)), ...linksBloco(R.LINKS_LOCAL[l.tipo]));
    if (id === 'fabrica-anapolis') {
      const pb = el('button', 'mp-prox'); pb.type = 'button';
      pb.append(el('small', null, U.niveis.planta), el('span', null, U.entrarFabrica + ' →'));
      pb.addEventListener('click', () => irNivel('planta', { de: L.pos }));
      partes.push(pb);
    }
    cartao.replaceChildren(...partes);
  }
  // avião x navio: o mesmo mês com o outro modal
  function blocoTroca(r, x) {
    const tb = el('table', 'mp-troca'), cab = el('tr');
    cab.append(el('th'), el('th', null, ROTULOS[LANG][r.modal]), el('th', null, ROTULOS[LANG][x.alt]));
    const pct = v => R.numero(v, LANG, 1) + '%', dia = v => v + ' ' + (v === 1 ? T.dia : T.dias);
    const linhas = [[U.trocaFreteMes, R.reaisCurto(x.frete, LANG), R.reaisCurto(x.freteAlt, LANG)], [U.trocaFreteValor, pct(x.freteValor), pct(x.freteValorAlt)],
      [U.trocaViagem, dia(x.transito), dia(x.transitoAlt)], [U.trocaParado, R.reaisCurto(x.parado, LANG), R.reaisCurto(x.paradoAlt, LANG)]];
    tb.append(cab, ...linhas.map(([a, b, c]) => { const tr = el('tr'); tr.append(el('th', null, a), el('td', null, b), el('td', null, c)); return tr; }));
    return [el('h4', 'mp-c-h', U.trocaTitulo[x.alt]), tb, el('p', 'mp-c-nota', x.nota)];
  }
  // Incoterm: até onde o vendedor paga e onde o risco passa, parada por parada
  function blocoIncoterm(i) {
    const box = el('div', 'mp-inc'); box.dataset.grupo = i.grupo;
    box.style.setProperty('--inc', R.CORES_INCOTERM[i.grupo]);
    const topo = el('div', 'mp-inc-topo');
    topo.append(el('b', null, i.codigo), el('span', null, i.nome + ' · ' + i.local));
    const faixa = el('div', 'mp-inc-faixa');
    [[U.incFrete, i.custo], [U.incRisco, i.risco]].forEach(([nome, ate], k) => {
      const linha = el('div', 'mp-inc-linha');
      linha.append(el('span', 'mp-inc-nome', nome));
      for (let sg = 0; sg < 5; sg++) { const c = el('i'); c.dataset.lado = sg < ate ? 'vendedor' : 'comprador'; if (k === 1 && sg === ate) c.dataset.bandeira = ''; linha.append(c); }
      faixa.append(linha);
    });
    const paradas = el('div', 'mp-inc-paradas'), pts = el('div', 'mp-inc-pts'); paradas.append(el('span'), pts);
    i.paradas.forEach((p, k) => { const sp = el('span', null, p); sp.style.left = (k * 20) + '%'; sp.dataset.k = k; if (k === i.risco) sp.dataset.risco = ''; pts.append(sp); });
    const leg = el('div', 'mp-inc-leg');
    leg.append(el('span', 'mp-inc-v', U.incVendedor), el('span', 'mp-inc-c', U.incComprador));
    faixa.append(paradas, leg);
    box.append(topo, faixa);
    const extra = [i.seguro === 'C' ? U.seguroC : U.seguroNao, i.soMar ? U.soMar : ''].filter(Boolean).join(' ');
    return [el('h4', 'mp-c-h', U.incoterm), box, el('p', 'mp-c-oque', i.resumo), el('p', 'mp-c-oque', i.sop), el('p', 'mp-c-nota', extra + ' ' + U.incSap)];
  }
  // documentos: fecha numa lista que abre com um clique, para o cartão não ficar comprido
  function blocoDocs(titulo, docs) {
    const d = el('details', 'mp-docs'), sm = el('summary');
    sm.append(el('span', null, titulo), el('b', null, String(docs.length)));
    const ul = el('ul');
    docs.forEach(x => { const li = el('li'); li.dataset.emite = x.emite; li.append(el('b', null, x.nome), el('small', null, U.emite + ': ' + x.quem), el('span', null, x.oque)); ul.append(li); });
    d.append(sm, ul);
    return d;
  }
  function cartaoRota(id) {
    const r = R.ROTA[id], tipo = R.tipoDaRota(id), tx = R.TEXTO_ROTA[tipo][LANG], Rt = rede.rotas.get(id), st = Rt.status, rot = R.rotuloDaRota(id, LANG);
    cartao.className = 'mp-cartao mp-cartao-rede'; cartao.dataset.status = st;
    const para = R.LOC[r.para].nome[LANG].split(' · ')[0];
    const partes = [topoRede(U.rotaKicker + ' · ' + ROTULOS[LANG][r.modal]), titulo(cid(R.LOC[r.de]) + ' → ' + para),
      linhaStatus(st, st === 'neutro' ? textoSt(st, Rt.apagado) : rot.linha), el('p', 'mp-c-oque', tx.oque), tagsBu(R.busDaRota(id))];
    const dl = el('dl', 'mp-c-ritmo');
    const dia = v => v + ' ' + (v === 1 ? T.dia : T.dias);
    [[U.transito, dia(r.transito)], [U.leadTime, dia(r.lead)], [U.atraso, r.atraso ? '+' + dia(r.atraso) : U.semAtraso], [U.freteMes, R.reaisCurto(r.freteMes, LANG)],
      [U.distancia, R.numero(r.distKm, LANG, 0) + ' km'], [U.emTransito, R.transitoDaRota(id) ? R.reaisCurto(R.transitoDaRota(id), LANG) : '']].forEach(([a, b]) => { if (b) dl.append(el('dt', null, a), el('dd', null, b)); });
    partes.push(dl);
    const cargas = R.cargasDaRota(id, LANG);
    if (cargas.length) partes.push(el('h4', 'mp-c-h', U.cargas), listaC(cargas.map(c => [corBu(c.bu), c.nome, R.reaisCurto(c.valor, LANG) + U.porMes])));
    const mod = R.modalDaRota(id, LANG);
    if (mod) {
      partes.push(el('h4', 'mp-c-h', U.porqueModal[r.modal]), el('p', 'mp-c-oque', mod.motivo));
      const dm = el('dl', 'mp-c-ritmo');
      [[U.valorKg, mod.valorKgTxt], [U.pesoMes, mod.pesoTxt], [U.freteValor, r.ativa ? mod.freteValorTxt : '']].forEach(([a, b]) => { if (b) dm.append(el('dt', null, a), el('dd', null, b)); });
      partes.push(dm);
      if (r.ativa) partes.push(...blocoTroca(r, R.trocaModal(id, LANG)));
    }
    const inc = R.incotermDaRota(id, LANG);
    if (inc) partes.push(...blocoIncoterm(inc));
    partes.push(el('h4', 'mp-c-h', U.oQueMuda), el('p', 'mp-c-oque', tx.sop), blocoDocs(U.documentos, R.documentosDaRota(id, LANG)), ...sapBlocos(R.SAP_ROTA[tipo], I.ibpDaRota(id)), ...linksBloco(R.LINKS_ROTA[tipo]));
    const nav = el('div', 'mp-tour-nav');
    [r.de, r.para].forEach((lid, i) => {
      const b = el('button', i ? 'mp-btn mp-btn-forte' : 'mp-btn', (i ? '' : '← ') + R.LOC[lid].nome[LANG].split(' · ')[0] + (i ? ' →' : '')); b.type = 'button';
      b.addEventListener('click', () => selecionarRede('local', lid));
      nav.append(b);
    });
    partes.push(nav);
    cartao.replaceChildren(...partes);
  }
  function abrirKpiRede(k, nome) {
    const def = KPI_DEF[k.kpi], d = def ? def[LANG] : null, st = k.na ? 'neutro' : k.status;
    const partes = painelBase('mp-cartao-kpi', T.kpiTitulo, nome);
    cartao.dataset.status = st;
    const grande = el('div', 'mp-kpi-grande'); grande.dataset.status = st;
    grande.append(el('b', null, R.valorTexto(k, LANG)), el('span', null, [k.na ? U.naoSeAplica : R.alvoTexto(k, LANG), U.stKpi[st]].filter(Boolean).join(' · ')));
    partes.push(grande);
    if (k.na) partes.push(el('p', 'mp-c-oque', nivel === 'mundo' ? U.semImportacao : U.semFabrica));
    else if (k.serie) partes.push(el('h4', 'mp-c-h', T.kpiTendencia), tendencia(k.serie, k));
    if (d) {
      partes.push(el('p', 'mp-c-oque', d.oque));
      const dl = el('dl', 'mp-c-ritmo');
      dl.append(el('dt', null, T.kpiFormula), el('dd', 'mp-formula', d.formula), el('dt', null, T.kpiSap), el('dd', null, def.sap));
      if (d.dono) dl.append(el('dt', null, U.dono), el('dd', null, d.dono));
      if (d.decisao) dl.append(el('dt', null, U.decisao), el('dd', null, d.decisao));
      partes.push(dl);
    }
    // atalho para o local mais fora da meta neste KPI
    if (nivel !== 'planta' && !k.na) {
      const cands = nivel === 'mundo' ? R.fabricasDaBu(bu) : /^consignado/.test(k.kpi) ? R.HOSPITAIS : R.CDS;
      const notas = cands.map(id => ({ id, st: R.lerKpi(k.kpi, { bu, locais: [id] }).status })).filter(x => x.st === 'critico' || x.st === 'atencao');
      const pior = notas.find(x => x.st === 'critico') || notas[0];
      if (pior) {
        const nav = el('div', 'mp-tour-nav'), b = el('button', 'mp-btn mp-btn-forte', U.verNoMapa + ': ' + R.LOC[pior.id].nome[LANG].split(' · ')[0] + ' →'); b.type = 'button';
        b.addEventListener('click', () => selecionarRede('local', pior.id));
        nav.append(b); partes.push(nav);
      }
    }
    cartao.replaceChildren(...partes);
    sel = null; cena.marcar(null); selRede = null; rede.marcar(null);
    abrirCartao();
    vistaAtual = null; marcarVista(); marcarFluxo();
    kpisEl.querySelectorAll('.mp-kpi').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ref === (k.ref || k.kpi))));
  }

  // ------------------------------------------------ painéis que usam o mesmo cartão (KPI, cenários, alertas)
  function painelBase(classe, nivelTxt, titulo, onFechar) {
    sairTour();
    if (cenAtivo && classe !== 'mp-cartao-cen') limparCenario();
    cartao.className = 'mp-cartao ' + classe;
    cartao.dataset.status = '';
    const topo = el('div', 'mp-c-topo');
    const nivel = el('span', 'mp-nivel', nivelTxt); nivel.dataset.nivel = 'painel';
    const fecharB = el('button', 'mp-fechar'); fecharB.type = 'button'; fecharB.setAttribute('aria-label', T.fechar); fecharB.append(el('span', null, '×'));
    fecharB.addEventListener('click', () => { if (onFechar) onFechar(); fechar(); });
    topo.append(nivel, el('span', 'mp-c-num', ''), fecharB);
    const h = el('h3', null, titulo); h.id = 'mpCartaoTitulo'; h.tabIndex = -1;
    return [topo, h];
  }
  function focar(etapaId) {
    const e = ETAPA[etapaId];
    sel = etapaId; cena.marcar(e.zona);
    rotulos.forEach(r => { if (r.tipo === 'etapa' && r.id === etapaId) r.ativo = true; });
    vistaAtual = null; marcarVista(); marcarFluxo();
    voar(poseZona(e));
  }
  // linha do tempo de 12 meses com a meta (ou a faixa) e o ponto de dezembro na cor do status
  function tendencia(h, k) {
    const W = 340, H = 118, pE = 8, pD = 34, pT = 12, pB = 22, alvo = temAlvo(k);
    const refs = h.concat(!alvo ? [] : k.sentido === 'faixa' ? [k.min, k.max] : [k.meta]);
    let lo = Math.min(...refs), hi = Math.max(...refs); const m = (hi - lo) * 0.18 || 1; lo -= m; hi += m;
    const X = i => pE + i * (W - pE - pD) / 11, Y = v => pT + (hi - v) / (hi - lo) * (H - pT - pB);
    const svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'mp-tend', role: 'img', 'aria-label': T.kpiTendencia });
    if (!alvo) { /* indicador sem meta: só a linha */ }
    else if (k.sentido === 'faixa') svg.append(sv('rect', { x: pE, y: Y(k.max), width: W - pE - pD, height: Y(k.min) - Y(k.max), class: 'mp-tend-faixa' }));
    else { svg.append(sv('line', { x1: pE, x2: W - pD, y1: Y(k.meta), y2: Y(k.meta), class: 'mp-tend-meta' })); const t = sv('text', { x: W - pD + 4, y: Y(k.meta) + 4, class: 'mp-tend-rot' }); t.textContent = fmt(k.meta); svg.append(t); }
    const pts = h.map((v, i) => X(i) + ',' + Y(v)).join(' ');
    svg.append(sv('polygon', { points: X(0) + ',' + (H - pB) + ' ' + pts + ' ' + X(11) + ',' + (H - pB), class: 'mp-tend-area' }));
    svg.append(sv('polyline', { points: pts, class: 'mp-tend-linha' }));
    h.forEach((v, i) => { const cor = alvo ? CORES[statusKpi({ ...k, valor: v })] : '#7C8A99'; svg.append(sv('circle', { cx: X(i), cy: Y(v), r: i === 11 ? 5 : 2.6, fill: cor, class: i === 11 ? 'mp-tend-ult' : '' })); });
    [0, 5, 11].forEach(i => { const t = sv('text', { x: X(i), y: H - 5, class: 'mp-tend-mes', 'text-anchor': i === 0 ? 'start' : i === 11 ? 'end' : 'middle' }); t.textContent = MESES[LANG][i]; svg.append(t); });
    return svg;
  }
  function abrirKpi(i) {
    const ref = KPIS_TOPO[i], { etapa, kpi } = kTopo[i], def = DEF_KPI[ref], d = def[LANG], st = statusKpi(kpi);
    const partes = painelBase('mp-cartao-kpi', T.kpiTitulo, T.topo[i]);
    cartao.dataset.status = st;
    const grande = el('div', 'mp-kpi-grande'); grande.dataset.status = st;
    grande.append(el('b', null, valorTxt(kpi)), el('span', null, metaTxt(kpi) + ' · ' + T[st]));
    partes.push(grande, el('h4', 'mp-c-h', T.kpiTendencia), tendencia(HIST[ref], kpi), el('p', 'mp-c-oque', d.oque));
    const dl = el('dl', 'mp-c-ritmo');
    dl.append(el('dt', null, T.kpiFormula), el('dd', 'mp-formula', d.formula), el('dt', null, T.kpiSap), el('dd', null, def.chave));
    partes.push(dl);
    const reun = ETAPA[def.reuniao];
    const nav = el('div', 'mp-tour-nav');
    const r1 = el('button', 'mp-btn', T.kpiReuniao + ': ' + reun.txt[LANG].curto); r1.type = 'button'; r1.addEventListener('click', () => selecionar(reun.id));
    const r2 = el('button', 'mp-btn mp-btn-forte', T.irEtapa + ' →'); r2.type = 'button'; r2.addEventListener('click', () => selecionar(etapa.id));
    nav.append(r1, r2); partes.push(nav);
    cartao.replaceChildren(...partes);
    abrirCartao(); focar(etapa.id);
    kpisEl.querySelectorAll('.mp-kpi').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ref === ref)));
  }
  function abrirAlertas() {
    const partes = painelBase('mp-cartao-alertas', 'Control Tower', T.tituloAlertas);
    partes.push(el('p', 'mp-c-oque', ETAPA.indicadores.nuvem[0][LANG] + '.'));
    // com uma BU escolhida, saem os alertas de locais e rotas que não são dela
    const lista = ALERTAS.filter(a => a.tipo === 'etapa' || (a.tipo === 'rota' ? mf.rotas.has(a.id) : mf.locais.has(a.id)));
    if (!lista.length) partes.push(el('p', null, T.semAlerta));
    const onde = a => (a.tipo === 'etapa' ? ETAPA[a.id].txt[LANG].curto : a.tipo === 'rota' ? cid(R.LOC[R.ROTA[a.id].de]) + ' → ' + cid(R.LOC[R.ROTA[a.id].para]) : R.LOC[a.id].nome[LANG].split(' · ')[0]);
    ['critico', 'atencao'].forEach(st => {
      const grupo = lista.filter(a => a.status === st);
      if (!grupo.length) return;
      const h = el('h4', 'mp-c-h mp-al-h', T[st] + ' · ' + grupo.length); h.dataset.status = st;
      const ul = el('ul', 'mp-alertas');
      grupo.forEach(a => {
        const li = el('li'), b = el('button', 'mp-alerta'); b.type = 'button'; b.dataset.status = a.status;
        b.append(el('i'), el('small', null, U.alertasNivel[a.nivel] + ' · ' + onde(a)), el('span', null, a.texto));
        b.addEventListener('click', () => (a.tipo === 'etapa' ? selecionar(a.id) : selecionarRede(a.tipo, a.id)));
        li.append(b); ul.append(li);
      });
      partes.push(h, ul);
    });
    cartao.replaceChildren(...partes);
    sel = null; cena.marcar(null); selRede = null; rede.marcar(null);
    abrirCartao();
    vistaAtual = 'geral'; voar(poseVista('geral')); marcarVista(); marcarFluxo();
  }

  // ------------------------------------------------ estados: colunas por UF, sazonalidade, ABC, validade e alocação
  const UR = G.UI_REGIOES[LANG], MC = G.MESES_CURTOS[LANG];
  const CORES_EST = { demanda: ['#8FB3D9', '#F0A35E', '#E5484D'], cobertura: [CORES.ok, CORES.atencao, CORES.critico], validade: [CORES.ok, CORES.atencao, CORES.critico] };
  const est = { sku: 'FAR-05', leitura: 'demanda', mes: 4, oferta: 0.7, regra: 'cobertura', uf: null, timer: null };
  const nomeSku = id => (id === 'todos' ? (F.filtroAtivo(filtro) || filtro.bu !== 'todas' ? UR.todosFiltro : UR.todos) : SKUS_REDE.find(x => x.id === id).nome[LANG]);
  const pct = v => R.numero(v * 100, LANG, 0) + '%';
  function valorUf(uf, mes) { return est.sku === 'todos' ? mf.itens.reduce((a, s) => a + G.demandaReais(s, uf, mes), 0) : G.demanda(est.sku, uf, mes); }
  // a altura usa o maior mês do ano do item, para o pico crescer de verdade quando o mês passa
  function escalaMax() { let m = 0; G.UFS.forEach(u => { for (let i = 1; i <= 12; i++) m = Math.max(m, valorUf(u.uf, i)); }); return m || 1; }
  function leituraUf(uf) {
    const u = G.UF[uf], v = valorUf(uf, est.mes), mesMedio = (() => { let a = 0; for (let i = 1; i <= 12; i++) a += valorUf(uf, i); return a / 12; })();
    const idx = v / mesMedio;
    const st = { ok: 0, atencao: 1, critico: 2 };
    if (est.leitura === 'cobertura' && est.sku !== 'todos') { const d = G.coberturaUf(est.sku, uf, est.mes), s2 = G.statusCobertura(est.sku, d); return { v, idx, cor: s2 === 'neutro' ? '#AEB9C4' : CORES_EST.cobertura[st[s2]], txt: d == null ? '' : R.numero(d, LANG, 0) + ' d' }; }
    if (est.leitura === 'validade' && est.sku !== 'todos') { const x = G.validadeNaEntrega(est.sku, uf, est.mes), s2 = G.statusValidade(est.sku, x); return { v, idx, cor: s2 === 'neutro' ? '#AEB9C4' : CORES_EST.validade[st[s2]], txt: x == null ? '' : pct(x) }; }
    if (est.leitura === 'alocacao' && est.sku !== 'todos') { const a = alocAtual().find(y => y.regiao === u.regiao); return { v, idx, cor: CORES_EST.cobertura[st[a.status]], txt: pct(a.atende) }; }
    return { v, idx, cor: CORES_EST.demanda[idx >= 1.3 ? 2 : idx >= 1.1 ? 1 : 0], txt: R.numero(idx * 100, LANG, 0) + '%' };
  }
  let alocCache = null;
  const alocAtual = () => alocCache || (alocCache = G.alocar(est.sku, est.mes, est.oferta, est.regra));
  function pintarEstados() {
    alocCache = null;
    const on = nivel === 'brasil' && modoRede === 'estados', max = escalaMax(), vals = {};
    G.UFS.forEach(u => { const l = leituraUf(u.uf); vals[u.uf] = { h: 0.15 + 7.5 * l.v / max, cor: l.cor }; const r = rotUf.get(u.uf); r.visivel = on; r.el.lastChild.textContent = l.txt; r.el.style.setProperty('--cor', l.cor); });
    rede.pintarColunas(vals, on);
    requestAnimationFrame(medirRotulos);
  }
  function ligarEstados(on) {
    palco.classList.toggle('mp-estados', on);
    if (!on) { pararAno(); pintarEstados(); if (cartao.classList.contains('mp-cartao-estados')) fechar(); return; }
    pintarEstados(); abrirEstados();
  }
  function pararAno() { if (est.timer) { clearInterval(est.timer); est.timer = null; } const b = $('.mp-est-play', cartao); if (b) b.textContent = '▶ ' + UR.tocar; }
  function tocarAno() {
    if (est.timer) { pararAno(); return; }
    est.timer = setInterval(() => { est.mes = est.mes % 12 + 1; const sl = $('.mp-est-mes input', cartao); if (sl) sl.value = est.mes; atualizarEstados(); }, 1100);
    const b = $('.mp-est-play', cartao); if (b) b.textContent = '■ ' + UR.parar;
  }
  let dinEl = null;
  function atualizarEstados() {
    pintarEstados(); montarLegenda();
    const m = $('.mp-est-mes b', cartao); if (m) m.textContent = MC[est.mes - 1];
    if (!dinEl || !cartao.contains(dinEl)) return;
    const partes = [];
    const sku = est.sku;
    if (est.leitura === 'alocacao' && sku !== 'todos') {
      const tb = el('table', 'mp-troca mp-est-tab'), cab = el('tr');
      cab.append(el('th', null, UR.regioes), el('th', null, UR.recebe), el('th', null, UR.atende), el('th', null, UR.cobertura));
      tb.append(cab, ...alocAtual().map(a => { const tr = el('tr'); tr.dataset.status = a.status; tr.append(el('th', null, REGIOES[a.regiao][LANG]), el('td', null, R.numero(a.recebe, LANG, 0) + ' ' + UR.un), el('td', null, pct(a.atende)), el('td', null, R.numero(a.cobertura, LANG, 0) + ' ' + UR.dias)); return tr; }));
      partes.push(el('p', 'mp-c-nota', G.REGRAS[est.regra][LANG].oque), tb);
    }
    if (sku !== 'todos') {
      partes.push(el('h4', 'mp-c-h', UR.oQueDiz));
      const ul = el('ul', 'mp-est-diz'); G.leituras(sku, LANG).forEach(x => ul.append(el('li', null, x))); partes.push(ul);
    }
    // as regiões no mês escolhido
    const tb = el('table', 'mp-troca mp-est-tab'), cab = el('tr');
    cab.append(el('th', null, UR.regioes), el('th', null, MC[est.mes - 1]), el('th', null, UR.indice), el('th', null, UR.pico));
    tb.append(cab);
    G.REG.forEach(rg => {
      const v = sku === 'todos' ? mf.itens.reduce((a, s) => a + G.demandaRegiao(s, rg, est.mes) * SKUS_REDE.find(x => x.id === s).preco, 0) : G.demandaRegiao(sku, rg, est.mes);
      const p = sku === 'todos' ? null : G.preparoPico(sku, rg);
      const tr = el('tr'); tr.append(el('th', null, REGIOES[rg][LANG]), el('td', null, sku === 'todos' ? R.reaisCurto(v, LANG) : R.numero(v, LANG, 0) + ' ' + UR.un),
        el('td', null, sku === 'todos' ? '' : pct(G.indiceMes(sku, rg, est.mes))), el('td', null, p ? MC[p.pico - 1] : ''));
      tb.append(tr);
    });
    partes.push(el('h4', 'mp-c-h', UR.regioes), tb);
    // curva ABC e XYZ do Brasil e de cada região: a classe muda de uma região para outra
    const abc = G.curvaABC(), porReg = Object.fromEntries(G.REG.map(rg => [rg, Object.fromEntries(G.curvaABC(rg).map(l => [l.sku, l.abc]))]));
    const ta = el('table', 'mp-troca mp-est-abc'), ca = el('tr');
    ca.append(el('th', null, UR.item), el('th', null, UR.brasil), ...G.REG.map(rg => el('th', null, rg)));
    ta.append(ca, ...abc.filter(l => mf.itens.includes(l.sku)).map(l => {
      const tr = el('tr'); if (l.sku === sku) tr.dataset.sel = '';
      const n = el('th'); const i = el('i'); i.style.background = corBu(l.bu); n.append(i, el('span', null, nomeSku(l.sku)));
      tr.append(n, el('td', 'mp-abc-' + l.abc, l.abc + l.xyz), ...G.REG.map(rg => el('td', 'mp-abc-' + porReg[rg][l.sku], porReg[rg][l.sku])));
      return tr;
    }));
    partes.push(el('h4', 'mp-c-h', UR.abc), ta);
    dinEl.replaceChildren(...partes);
  }
  function abrirEstados() {
    const partes = painelBase('mp-cartao-estados', U.niveis.brasil, UR.titulo);
    partes.push(el('p', 'mp-c-oque', UR.intro));
    const ctr = el('div', 'mp-est-ctr');
    const sel = el('select', 'mp-cen-sel'); sel.setAttribute('aria-label', UR.item);
    const og = el('option', null, nomeSku('todos')); og.value = 'todos'; sel.append(og);
    BUS.forEach(b => { const ls = SKUS_REDE.filter(x => x.bu === b.id && mf.itens.includes(x.id)); if (!ls.length) return; const g = el('optgroup'); g.label = b.nome[LANG]; ls.forEach(x => { const o = el('option', null, x.nome[LANG]); o.value = x.id; g.append(o); }); sel.append(g); });
    sel.value = est.sku;
    const chips = el('div', 'mp-cen-chips');
    const montarChips = () => chips.replaceChildren(...[...Object.keys(UR.leituras), 'alocacao'].map(k => {
      const b = el('button', 'mp-cen-chip', k === 'alocacao' ? UR.alocacao : UR.leituras[k]); b.type = 'button'; b.setAttribute('aria-pressed', String(est.leitura === k));
      b.disabled = est.sku === 'todos' && k !== 'demanda';
      b.addEventListener('click', () => { est.leitura = k; montarChips(); aloc.hidden = k !== 'alocacao'; atualizarEstados(); });
      return b;
    }));
    sel.addEventListener('change', () => { est.sku = sel.value; if (est.sku === 'todos') est.leitura = 'demanda'; montarChips(); aloc.hidden = est.leitura !== 'alocacao'; atualizarEstados(); });
    const mes = el('label', 'mp-est-mes'), rg = el('input'); rg.type = 'range'; rg.min = 1; rg.max = 12; rg.step = 1; rg.value = est.mes;
    mes.append(el('span', null, UR.mes), rg, el('b', null, MC[est.mes - 1]));
    rg.addEventListener('input', () => { est.mes = +rg.value; atualizarEstados(); });
    const play = el('button', 'mp-btn mp-est-play', (est.timer ? '■ ' + UR.parar : '▶ ' + UR.tocar)); play.type = 'button'; play.addEventListener('click', tocarAno);
    // alocação: quanto chegou e a regra
    const aloc = el('div', 'mp-est-aloc'); aloc.hidden = est.leitura !== 'alocacao';
    const of = el('label', 'mp-est-mes'), ofr = el('input'); ofr.type = 'range'; ofr.min = 40; ofr.max = 100; ofr.step = 5; ofr.value = Math.round(est.oferta * 100);
    const ofb = el('b', null, Math.round(est.oferta * 100) + '% ' + UR.daDemanda); of.append(el('span', null, UR.oferta), ofr, ofb);
    ofr.addEventListener('input', () => { est.oferta = +ofr.value / 100; ofb.textContent = ofr.value + '% ' + UR.daDemanda; atualizarEstados(); });
    const regras = el('div', 'mp-cen-chips');
    const montarRegras = () => regras.replaceChildren(...Object.keys(G.REGRAS).map(k => { const b = el('button', 'mp-cen-chip', G.REGRAS[k][LANG].nome); b.type = 'button'; b.setAttribute('aria-pressed', String(est.regra === k)); b.addEventListener('click', () => { est.regra = k; montarRegras(); atualizarEstados(); }); return b; }));
    montarRegras();
    aloc.append(el('p', 'mp-c-nota', UR.alocIntro), of, el('span', 'mp-est-rot', UR.regra), regras);
    montarChips();
    ctr.append(el('span', 'mp-est-rot', UR.item), sel, el('span', 'mp-est-rot', UR.leitura), chips, mes, play, aloc);
    dinEl = el('div', 'mp-est-din');
    partes.push(ctr, dinEl);
    cartao.replaceChildren(...partes);
    abrirCartao();
    atualizarEstados();
  }
  function abrirUf(uf) {
    if (est.uf) rede.destacarColuna(est.uf, false);
    est.uf = uf; rede.destacarColuna(uf, true);
    const u = G.UF[uf], cd = G.CD_DA_REGIAO[u.regiao], partes = painelBase('mp-cartao-estados', UR.ufTitulo + ' · ' + REGIOES[u.regiao][LANG], u.nome, () => rede.destacarColuna(uf, false));
    const l = leituraUf(uf), dl = el('dl', 'mp-c-ritmo');
    const sku = est.sku, linhas = [[UR.item, nomeSku(sku)], [UR.mes, MC[est.mes - 1]],
      [UR.demandaMes, sku === 'todos' ? R.reaisCurto(l.v, LANG) : R.numero(l.v, LANG, 0) + ' ' + UR.un], [UR.indice, pct(l.idx)],
      [UR.parteBrasil, sku === 'todos' ? '' : pct(G.parteDaUf(sku, uf))], [UR.cd, R.LOC[cd].nome[LANG]]];
    if (sku !== 'todos') {
      const c = G.coberturaUf(sku, uf, est.mes), v = G.validadeNaEntrega(sku, uf, est.mes), p = G.preparoPico(sku, u.regiao);
      linhas.push([UR.coberturaMes, c == null ? '' : R.numero(c, LANG, 0) + ' ' + UR.dias], [UR.validadeEntrega, v == null ? UR.semValidade : pct(v)], [UR.pico, MC[p.pico - 1] + ' (' + pct(p.indice) + ')'], [UR.comecar, MC[p.comecar - 1]]);
    }
    linhas.forEach(([a, b]) => { if (b) dl.append(el('dt', null, a), el('dd', null, b)); });
    const volta = el('button', 'mp-prox'); volta.type = 'button'; volta.append(el('small', null, UR.modo), el('span', null, UR.titulo.split(':')[0] + ' →'));
    volta.addEventListener('click', () => { rede.destacarColuna(uf, false); est.uf = null; abrirEstados(); });
    partes.push(dl, volta);
    cartao.replaceChildren(...partes);
    abrirCartao();
  }

  // ------------------------------------------------ canais de venda, MTS x MTO e o consignado por dentro
  function abrirCanais(secao) {
    const UC = C.UI_CANAIS[LANG], partes = painelBase('mp-cartao-canais', UC.botao, UC.titulo);
    const canais = C.CANAIS_VENDA.filter(c => mf.canais.includes(c.id));
    partes.push(el('p', 'mp-c-oque', UC.intro), el('h4', 'mp-c-h', UC.canais + ' · ' + canais.length));
    const lista = el('div', 'mp-canais');
    canais.forEach((c, i) => {
      const x = c[LANG], d = el('details', 'mp-canal'), sm = el('summary');
      if (i === 0 && !secao) d.open = true;
      sm.append(el('span', null, x.nome), el('b', 'mp-estr', x.estrategia));
      const dl = el('dl', 'mp-c-ritmo');
      [[UC.dono, x.dono], [UC.receita, x.receita], [UC.forecast, x.forecast], [UC.sap, x.sap], [UC.risco, x.risco], [UC.kpi, x.kpi]].forEach(([a, b]) => dl.append(el('dt', null, a), el('dd', null, b)));
      const ir = el('button', 'mp-btn', UC.verNoMapa + ' →'); ir.type = 'button';
      ir.addEventListener('click', () => selecionarRede('local', c.onde));
      d.append(sm, tagsBu(c.bus), dl, ir); lista.append(d);
    });
    partes.push(lista, el('h4', 'mp-c-h', UC.estrategias));
    const est = el('div', 'mp-estrats');
    Object.entries(C.ESTRATEGIAS).forEach(([k, v]) => {
      const doGrupo = C.ESTRATEGIA_SKU.filter(x => x.tipos.includes(k) && mf.itens.includes(x.sku));
      if (!doGrupo.length || (filtro.estrategia !== 'todas' && filtro.estrategia !== k)) return;
      const g = el('div', 'mp-estrat'); g.dataset.tipo = k;
      g.append(el('b', null, v[LANG].nome), el('p', null, v[LANG].oque));
      const ul = el('ul');
      doGrupo.forEach(x => {
        const sku = SKUS_REDE.find(y => y.id === x.sku), li = el('li'), i = el('i'); i.style.background = corBu(sku.bu);
        li.append(i, el('span', null, sku.nome[LANG]), el('small', null, x.motivo[LANG])); ul.append(li);
      });
      g.append(ul); est.append(g);
    });
    partes.push(est);
    const hCiclo = el('h4', 'mp-c-h', UC.ciclo); hCiclo.id = 'mpCiclo';
    const ol = el('ol', 'mp-ciclo');
    C.CICLO_CONSIGNADO.forEach((p, i) => {
      const x = p[LANG], li = el('li');
      li.append(el('b', null, x.titulo), el('p', null, x.oque));
      const meta = el('div', 'mp-ciclo-meta');
      meta.append(el('code', null, p.sap[LANG]));
      if (p.doc) meta.append(el('span', null, UC.doc + ': ' + DOCUMENTOS[p.doc].nome[LANG]));
      li.append(meta, el('small', 'mp-ciclo-erro', UC.erro + ': ' + x.erro)); ol.append(li);
    });
    const joias = el('div', 'mp-joias'); joias.append(el('b', null, UC.joias), el('p', null, C.JOIAS[LANG]));
    if (mf.canais.includes('consignacao')) partes.push(hCiclo, ol, joias);
    cartao.replaceChildren(...partes);
    sel = null; cena.marcar(null); selRede = null; rede.marcar(null);
    abrirCartao();
    if (secao === 'ciclo') requestAnimationFrame(() => { const h = $('#mpCiclo', cartao); if (h) cartao.scrollTop = h.offsetTop - 12; });
  }

  // ------------------------------------------------ o IBP por trás do mapa: ciclo, RACI, módulos, dados mestres e algoritmos
  function irPara(onde) {
    const depois = () => {
      if (onde.modoMundo && nivel === 'mundo') aplicarModo(onde.modoMundo);
      if (onde.sku && mf.itens.includes(onde.sku)) est.sku = onde.sku;
      if (onde.leitura && est.sku !== 'todos') est.leitura = onde.leitura;
      if (onde.modo && nivel === 'brasil') aplicarModo(onde.modo);
      if (onde.local) { if (mf.locais.has(onde.local)) selecionarRede('local', onde.local); }
      if (onde.etapa) selecionar(onde.etapa);
      if (onde.acao === 'alertas') abrirAlertas();
      if (!onde.modo && !onde.local && !onde.etapa && !onde.acao && !(onde.modoMundo && nivel === 'mundo')) fechar();
    };
    if (onde.nivel && onde.nivel !== nivel) { fechar(); irNivel(onde.nivel, { depois }); } else depois();
  }
  function botaoIr(onde) { const b = el('button', 'mp-btn', UB.verNoMapa + ' →'); b.type = 'button'; b.addEventListener('click', () => irPara(onde)); return b; }
  function abrirIbp(foco) {
    const partes = painelBase('mp-cartao-ibp', 'SAP IBP', UB.titulo);
    partes.push(el('p', 'mp-c-oque', I.O_QUE_E[LANG]));
    const sec = (titulo, aberto, ...conteudo) => { const d = el('details', 'mp-ibp-sec'); d.open = aberto; d.append(el('summary', null, titulo), ...conteudo); partes.push(d); return d; };
    const nomeMod = id => I.MODULOS.find(m => m.id === id).nome;
    const atividades = grupo => {
      const ol = el('ol', 'mp-ibp-lista');
      I.RACI.filter(l => l.grupo === grupo).forEach(l => {
        const li = el('li'); li.id = 'mpIbp-' + l.id; if (l.id === foco) li.dataset.foco = '';
        const tag = el('span', 'mp-prod', nomeMod(l.modulo).replace('SAP IBP for ', '').replace('SAP ', '')); tag.dataset.prod = 'IBP';
        li.append(el('b', null, l.atividade[LANG]), tag, el('small', null, 'R ' + nomesTimes(I.quem(l.id, 'R')) + ' · A ' + nomesTimes(I.quem(l.id, 'A'))), botaoIr(l.onde));
        ol.append(li);
      });
      return ol;
    };
    sec(UB.ciclo, true, atividades('ciclo'));
    sec(UB.decisoes, true, atividades('decisao'));
    // a matriz RACI inteira
    const tb = el('table', 'mp-raci'), cab = el('tr');
    cab.append(el('th', null, UB.atividade), ...I.TIMES.map(x => { const th = el('th', null, x.curto[LANG]); th.title = x.nome[LANG]; return th; }));
    tb.append(cab, ...I.RACI.map(l => {
      const tr = el('tr'); if (l.id === foco) tr.dataset.foco = '';
      tr.append(el('th', null, l.curto[LANG]), ...I.TIMES.map(x => { const v = l.papeis[x.id] || ''; const td = el('td', null, v === 'RA' ? 'R/A' : v); td.dataset.p = v; return td; }));
      return tr;
    }));
    const leg = el('ul', 'mp-raci-leg');
    Object.entries(I.PAPEIS).forEach(([k, v]) => { const li = el('li'); const b = el('b', null, k); b.dataset.p = k; li.append(b, el('span', null, v[LANG])); leg.append(li); });
    const wrap = el('div', 'mp-raci-wrap'); wrap.append(tb);
    sec(UB.raci, true, el('p', 'mp-c-nota', UB.raciIntro), wrap, leg);
    // módulos
    const mods = el('ul', 'mp-ibp-lista');
    I.MODULOS.forEach(m => { const li = el('li'); li.append(el('b', null, m.nome), el('p', null, m.oque[LANG]), botaoIr(m.onde)); mods.append(li); });
    sec(UB.modulos, false, mods);
    // dados mestres
    const dms = el('ul', 'mp-ibp-lista');
    I.DADOS_MESTRES.forEach(d => {
      const li = el('li'); li.append(el('code', null, d.id), el('p', null, d.oque[LANG]));
      if (d.exemplo) { const ehRota = !!R.ROTA[d.exemplo], nv = ehRota ? R.nivelDaRota(d.exemplo) : R.nivelDoLocal(d.exemplo);
        const b = el('button', 'mp-btn', UB.verNoMapa + ' →'); b.type = 'button';
        b.addEventListener('click', () => { const ir = () => (d.exemplo === 'fabrica-anapolis' ? selecionarRede('local', d.exemplo) : selecionarRede(ehRota ? 'rota' : 'local', d.exemplo)); if (nv !== nivel) { fechar(); irNivel(nv, { depois: ir }); } else ir(); });
        li.append(b); }
      dms.append(li);
    });
    sec(UB.dadosMestres, false, dms);
    const algs = el('ul', 'mp-ibp-lista');
    Object.values(I.ALGORITMOS).forEach(a => { const li = el('li'); li.append(el('b', null, a[LANG].nome), el('p', null, a[LANG].oque)); algs.append(li); });
    sec(UB.algoritmos, false, algs);
    sec(UB.integracao, false, el('p', 'mp-c-oque', I.INTEGRACAO[LANG]));
    cartao.replaceChildren(...partes);
    sel0Rede();
    abrirCartao();
    if (foco) requestAnimationFrame(() => { const x = $('#mpIbp-' + foco, cartao); if (x) cartao.scrollTop = x.offsetTop - 12; });
  }

  // ------------------------------------------------ portfólio: cada publicação e cada projeto do site, e onde aparece no mapa
  function abrirPortfolio() {
    const partes = painelBase('mp-cartao-port', U.portfolio, U.tituloPortfolio);
    partes.push(el('p', 'mp-c-oque', U.portfolioIntro));
    const todos = R.ondeNoMapa(LANG);
    [['publicacao', U.publicacoes], ['projeto', U.projetos]].forEach(([tipo, nome]) => {
      const lista = todos.filter(e => e.link.tipo === tipo && e.lugares.length);
      partes.push(el('h4', 'mp-c-h', nome + ' · ' + lista.length));
      const ul = el('ul', 'mp-port');
      lista.forEach(e => {
        const li = el('li'), a = el('a', 'mp-port-t', e.link[LANG]); a.href = hrefLink(e.link.u);
        const lug = el('div', 'mp-port-lug');
        e.lugares.forEach(x => {
          const b = el('button', 'mp-port-b'); b.type = 'button'; b.dataset.nivel = x.nivel;
          b.append(el('small', null, U.alertasNivel[x.nivel]), el('span', null, x.nome));
          b.addEventListener('click', () => (x.tipo === 'etapa' ? (nivel === 'planta' ? selecionar(x.id) : irNivel('planta', { depois: () => selecionar(x.id) })) : selecionarRede(x.tipo, x.id)));
          lug.append(b);
        });
        li.append(a, lug); ul.append(li);
      });
      partes.push(ul);
    });
    cartao.replaceChildren(...partes);
    sel = null; cena.marcar(null); selRede = null; rede.marcar(null);
    abrirCartao();
  }

  // ------------------------------------------------ cenários "E se?" da rede: cada um repinta o nível onde acontece
  let cenAtivo = false, cenId = 'navio', cenP = {};
  const statusGargalo = v => statusKpi({ valor: v, meta: 85, sentido: 'menor', tol: 5 });
  function rotGargalo(v, st) {
    const rL = rotulos.find(x => x.tipo === 'linha' && x.id === LINHA_GARGALO);
    if (rL) { rL.el.dataset.status = st; rL.el.querySelector('span').textContent = fmt(v) + '% ' + T.ocupacao; }
    return rL;
  }
  function limparCenario() {
    cenAtivo = false; cenRede = null; cenP = {};
    rotGargalo(LINHAS[LINHA_GARGALO].ocupacao, statusLinha(LINHA_GARGALO));
    montarKpis();
    if (nivel === 'planta') aplicarModo(modo); else pintarRede();
  }
  function pintarCenario(r) {
    cenRede = r;
    pintarRede();
    if (nivel === 'planta') {
      aplicarModo(modo === 'status' ? 'status' : modo);
      if (cenId === 'capacidade') {
        const st = statusGargalo(r.ocupacaoGargalo);
        cena.pintarLinha(LINHA_GARGALO, CORES[st]); cena.luzLinha(LINHA_GARGALO, st);
        ['torre-capacidade', 'torre-mps'].forEach(z => cena.pintarZona(z, CORES[st]));
        const rL = rotGargalo(r.ocupacaoGargalo, st); if (rL) rL.ativo = true;
      } else if (r.locais['fabrica-anapolis']) ['almox', 'torre-suprimentos', 'torre-mrp'].forEach(z => cena.pintarZona(z, CORES[r.locais['fabrica-anapolis']]));
      cena.pintarZona('docas', CORES[r.status.otif]);
    }
    // os KPIs do topo que o cenário mexe ficam tracejados
    kpisEl.querySelectorAll('.mp-kpi').forEach(b => {
      const ref = b.dataset.ref;
      if (ref === 'otif-cd' || ref === 'expedicao.otif') { b.classList.add('cen'); b.dataset.status = r.status.otif; b.querySelector('b').textContent = fmt(r.otif) + '%'; }
      if (ref === 'capacidade.gargalo' && cenId === 'capacidade') { b.classList.add('cen'); b.dataset.status = statusGargalo(r.ocupacaoGargalo); b.querySelector('b').textContent = fmt(r.ocupacaoGargalo) + '%'; }
    });
  }
  function nomeOpcao(o) { return R.LOC[o] ? R.LOC[o].nome[LANG].split(' · ')[0] + ' · ' + cid(R.LOC[o]) : REGIOES[o] ? REGIOES[o][LANG] : o; }
  function abrirCenarios(id) {
    if (typeof id === 'string') cenId = id;
    const c = CENARIOS_REDE.find(x => x.id === cenId), alvoN = R.NIVEL_CENARIO[cenId];
    if (alvoN !== nivel) { irNivel(alvoN, { depois: () => abrirCenarios(cenId) }); return; }
    const partes = painelBase('mp-cartao-cen', T.cenarios, U.tituloCenarios, () => limparCenario());
    cenAtivo = true;
    if (cenP._id !== cenId) cenP = { _id: cenId, ...Object.fromEntries(c.params.map(x => [x.id, x.base])), mitigar: false };
    const chips = el('div', 'mp-cen-chips'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', T.cenarios);
    CENARIOS_REDE.forEach(x => {
      const b = el('button', 'mp-cen-chip', x.nome[LANG]); b.type = 'button'; b.setAttribute('aria-pressed', String(x.id === cenId));
      b.addEventListener('click', () => { if (x.id !== cenId) { cenP = {}; abrirCenarios(x.id); } });
      chips.append(b);
    });
    const form = el('div', 'mp-cen-form');
    c.params.forEach(pr => {
      const w = el('label', 'mp-cen-campo'), top = el('span', 'mp-cen-rot');
      if (pr.tipo === 'faixa') {
        const out = el('output', null, String(cenP[pr.id]));
        top.append(el('span', null, pr.nome[LANG]), out);
        const inp = el('input'); inp.type = 'range'; inp.min = pr.min; inp.max = pr.max; inp.step = pr.passo; inp.value = cenP[pr.id];
        inp.addEventListener('input', () => { cenP[pr.id] = +inp.value; out.textContent = inp.value; calcular(); });
        w.append(top, inp);
      } else {
        top.append(el('span', null, pr.nome[LANG]));
        const sl = el('select', 'mp-cen-sel');
        pr.opcoes.forEach(o => { const op = el('option', null, nomeOpcao(o)); op.value = o; sl.append(op); });
        sl.value = cenP[pr.id];
        sl.addEventListener('change', () => { cenP[pr.id] = sl.value; calcular(); });
        w.append(top, sl);
      }
      form.append(w);
    });
    const mit = el('label', 'mp-cen-campo mp-cen-sab'), chk = el('input'); chk.type = 'checkbox'; chk.checked = !!cenP.mitigar;
    chk.addEventListener('change', () => { cenP.mitigar = chk.checked; calcular(); });
    mit.append(chk, el('span', null, U.cenAcao + ': ' + c.mitigacao[LANG]));
    form.append(mit);
    const res = el('div', 'mp-cen-res');
    const reset = el('button', 'mp-link', U.cenReset); reset.type = 'button';
    reset.addEventListener('click', () => { cenP = {}; abrirCenarios(cenId); });
    const base = simularRede(cenId, {});
    function tile(rot, atual, novo, st) {
      const t = el('div', 'mp-cen-tile'); if (st) t.dataset.status = st;
      t.append(el('small', null, rot), el('b', null, novo), el('span', null, U.cenAtual + ': ' + atual));
      return t;
    }
    function calcular() {
      const { _id, ...prm } = cenP, r = simularRede(cenId, prm);
      const tiles = [tile(U.cenOtif, fmt(base.otif) + '%', fmt(r.otif) + '%', r.status.otif),
        tile(U.cenCob[r.coberturaItem] || U.cenCob.sku, fmt(base.cobertura) + ' ' + T.dias, fmt(r.cobertura) + ' ' + T.dias, r.status.cobertura)];
      if (cenId === 'capacidade') tiles.push(tile(T.cenOcupacao, fmt(base.ocupacaoGargalo) + '%', fmt(r.ocupacaoGargalo) + '%', statusGargalo(r.ocupacaoGargalo)));
      tiles.push(tile(U.cenCusto, reais(base.custoExtra), reais(r.custoExtra), r.custoExtra ? 'atencao' : 'ok'),
        tile(U.cenRisco, reais(base.receitaRisco), reais(r.receitaRisco), r.receitaRisco ? 'critico' : 'ok'));
      res.dataset.n = tiles.length;
      res.replaceChildren(...tiles);
      pintarCenario(r);
    }
    partes.push(chips, el('p', 'mp-c-oque mp-cen-perg', c.pergunta[LANG]), form, res, el('p', 'mp-cen-nota', c.nota[LANG]), el('p', 'mp-cen-nota', U.cenNivel + ' ' + U.niveis[alvoN] + '.'), reset);
    cartao.replaceChildren(...partes);
    if (nivel === 'planta' && modo !== 'status') aplicarModo('status');
    sel = null; cena.marcar(null); selRede = null; rede.marcar(null);
    calcular();
    abrirCartao();
    vistaAtual = null; marcarVista(); marcarFluxo();
    if (nivel === 'planta') voar(poseCaixa(new THREE.Box3(new THREE.Vector3(-14, 0, -6), new THREE.Vector3(29, 5, 22)), new THREE.Vector3(0.35, 0.95, 1), new THREE.Vector3(7, 0.5, 6)));
    else voar(poseVista('geral'));
    falarBot(T.botCenario);
  }
  function poseCaixa(caixa, dir, alvo) {
    const pts = [];
    [caixa.min.x, caixa.max.x].forEach(x => [caixa.min.y, caixa.max.y].forEach(y => [caixa.min.z, caixa.max.z].forEach(z => pts.push(new THREE.Vector3(x, y, z)))));
    const fov = retrato() ? 40 : 30, d = distAjuste(dir, alvo, fov, pts, off.ax, off.ay);
    return { pos: dir.clone().normalize().multiplyScalar(d).add(alvo), alvo: alvo.clone(), fov };
  }

  // ------------------------------------------------ o mascote do site vira o guia do mapa
  function rostoBot() {
    const r = el('span', 'mp-bot');
    if (window.Mascotes && window.Mascotes.svg) r.innerHTML = window.Mascotes.svg(); // conteúdo fixo do mascotes.js
    else r.append(el('b', null, 'AW'));
    return r;
  }
  function falarBot(txt) { if (window.AvatarGuia && window.AvatarGuia.dizer) window.AvatarGuia.dizer(txt); }
  const coach = el('div', 'mp-coach'); coach.hidden = true;
  const foco = el('div', 'mp-coach-foco'), bolha = el('div', 'mp-coach-bolha mp-vidro');
  bolha.setAttribute('role', 'dialog'); bolha.setAttribute('aria-live', 'polite');
  coach.append(foco, bolha); palco.append(coach);
  let tutI = -1;
  const TORRE = new THREE.Box3(new THREE.Vector3(-33, 0, -14), new THREE.Vector3(-14.5, 14, -4));
  // cada passo diz em que nível acontece: o guia leva o visitante do mundo até a fábrica
  const geral = () => poseVista('geral');
  const TUT = [
    { nivel: 'mundo', alvo: null, cam: geral }, { nivel: 'mundo', alvo: '.mp-niveis' }, { nivel: 'mundo', alvo: '.mp-bus' },
    { nivel: 'mundo', alvo: null, lado: 'dir', cam: geral },
    { nivel: 'brasil', alvo: null, lado: 'dir', cam: geral }, { nivel: 'brasil', alvo: '.mp-legenda', cam: geral },
    { nivel: 'planta', alvo: null, lado: 'dir', cam: () => poseCaixa(TORRE, new THREE.Vector3(0.55, 0.32, 1), new THREE.Vector3(-23.5, 6, -9)) },
    { nivel: 'planta', alvo: '.mp-legenda', cam: geral }, { nivel: 'planta', alvo: '#mpKpis' }, { nivel: 'planta', alvo: '.mp-acao[data-acao=alertas]' },
    { nivel: 'planta', alvo: '.mp-acao[data-acao=cenarios]' }, { nivel: 'planta', alvo: '#mpFluxo' }, { nivel: 'planta', alvo: null, fim: true }
  ];
  function comecarTutorial(i) {
    if (!controls.enabled) { tutPendente = true; return; }
    sairTour(); fechar(false);
    passoTutorial(i || 0);
  }
  function fimTutorial() {
    tutI = -1; coach.hidden = true; palco.classList.remove('tut');
    if (cartao.hidden) { off.ax = 0; off.ay = 0; }
    try { localStorage.setItem('mpTutorial', '1'); } catch (e) { /* sem storage */ }
    medirObstaculos();
  }
  function passoTutorial(i) {
    tutI = i; const p = TUT[i];
    if (p.nivel && p.nivel !== nivel) { coach.hidden = true; irNivel(p.nivel, { tut: true, depois: () => passoTutorial(i) }); return; }
    coach.hidden = false; palco.classList.add('tut');
    // o balão ocupa um lado (ou a parte de baixo, no celular) e a maquete se enquadra no espaço que sobra
    if (cartao.hidden) { off.ax = p.lado && !retrato() ? Math.min(460, tam.w * 0.42) : 0; off.ay = retrato() && !p.alvo ? tam.h * 0.4 : 0; }
    if (p.cam) { vistaAtual = null; voar(p.cam()); }
    const corpo = el('div', 'mp-coach-corpo');
    corpo.append(el('small', null, T.tutPasso + ' · ' + (i + 1) + ' / ' + TUT.length), el('p', null, T.tut[i]));
    const nav = el('div', 'mp-coach-nav');
    const b = (txt, cls, f) => { const x = el('button', cls, txt); x.type = 'button'; x.addEventListener('click', f); nav.append(x); return x; };
    if (p.fim) {
      b(T.explorarSozinho, 'mp-btn', () => { fimTutorial(); vistaAtual = 'geral'; voar(poseVista('geral')); marcarVista(); });
      b(T.comecarCiclo + ' →', 'mp-btn mp-btn-forte', () => { fimTutorial(); iniciarTour(); }).focus();
    } else {
      b(T.pular, 'mp-link', fimTutorial);
      if (i > 0) b('←', 'mp-btn', () => passoTutorial(i - 1));
      b(T.proximo + ' →', 'mp-btn mp-btn-forte', () => passoTutorial(i + 1)).focus({ preventScroll: true });
    }
    corpo.append(nav);
    bolha.replaceChildren(rostoBot(), corpo);
    requestAnimationFrame(() => posicionarCoach(p));
  }
  function posicionarCoach(p) {
    const base = palco.getBoundingClientRect(), alvo = p.alvo && $(p.alvo, palco);
    const bw = bolha.offsetWidth, bh = bolha.offsetHeight;
    if (alvo && alvo.offsetParent) {
      const r = alvo.getBoundingClientRect(), x0 = r.left - base.left - 6, y0 = r.top - base.top - 6, w = r.width + 12, h = r.height + 12;
      foco.hidden = false; foco.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)'; foco.style.width = w + 'px'; foco.style.height = h + 'px';
      const abaixo = y0 + h + 14 + bh < tam.h, by = abaixo ? y0 + h + 14 : Math.max(10, y0 - bh - 14);
      const bx = Math.max(10, Math.min(tam.w - bw - 10, x0 + w / 2 - bw / 2));
      bolha.style.transform = 'translate(' + bx + 'px,' + by + 'px)';
    } else {
      foco.hidden = true;
      const bx = retrato() ? (tam.w - bw) / 2 : p.lado ? tam.w - bw - 24 : (tam.w - bw) / 2;
      const by = retrato() ? tam.h - bh - 70 : tam.h * 0.5 - bh / 2;
      bolha.style.transform = 'translate(' + Math.max(10, bx) + 'px,' + Math.max(10, by) + 'px)';
    }
    medirObstaculos();
  }
  let tutPendente = false;
  // o chip "Me guie pelo mapa" do assistente começa o tutorial aqui, sem ir ao servidor
  document.addEventListener('click', ev => {
    const c = ev.target.closest && ev.target.closest('.chat-chip');
    if (!c || c.textContent.trim() !== T.chipTutorial) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const fx = document.querySelector('.balao-fechar'); if (fx) fx.click();
    palco.scrollIntoView({ behavior: REDUZ ? 'auto' : 'smooth', block: 'center' });
    if (controls.enabled) comecarTutorial(0);
    else { tutPendente = true; if (temEmail()) entrar(); else { pediu = true; $('#mpExplorar', palco).click(); } }
  }, true);
  function irTour(i) { tourI = Math.max(0, Math.min(TOUR.length - 1, i)); selecionar(TOUR[tourI].etapa, true); }
  function sairTour() { if (tourI < 0) return; tourI = -1; marcarFluxo(); }

  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && tutI >= 0) { fimTutorial(); return; }
    if (ev.key === 'Escape' && (sel || selRede || !cartao.hidden)) { sairTour(); fechar(); }
    const alvo = ev.target instanceof Element ? ev.target : document.body;
    if (tourI >= 0 && !alvo.closest('input,select,textarea,[contenteditable]')) {
      if (ev.key === 'ArrowRight' && tourI < TOUR.length - 1) irTour(tourI + 1);
      if (ev.key === 'ArrowLeft' && tourI > 0) irTour(tourI - 1);
    }
  });

  // ------------------------------------------------ mouse e toque na maquete
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  function zonaEm(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let melhor = null, dMin = Infinity;
    cena.zonas.forEach((z, id) => {
      if (!DA_ZONA[id] || !ray.ray.intersectBox(z.caixa, hit)) return;
      const d = hit.distanceTo(ray.ray.origin);
      if (d < dMin) { dMin = d; melhor = DA_ZONA[id].id; }
    });
    return melhor;
  }
  const vS = new THREE.Vector3(), vS2 = new THREE.Vector3();
  const tela = (p, o) => { vS.copy(p).project(camera); o.x = (vS.x + 1) / 2 * tam.w; o.y = (1 - vS.y) / 2 * tam.h; o.z = vS.z; return o; };
  const toque = matchMedia('(pointer: coarse)').matches;
  // na rede o alvo é procurado na tela: o local mais perto do dedo, senão a rota que passa ali
  function redeEm(cx, cy) {
    const rc = canvas.getBoundingClientRect(), x = cx - rc.left, y = cy - rc.top, a = {}, b = {};
    let melhor = null, dMin = Infinity;
    if (nivel === 'brasil' && modoRede === 'estados') {
      rede.colunas.forEach(c => {
        tela(c.centro, a); tela(c.ancora, b);
        const d = Math.min(Math.hypot(x - a.x, y - a.y), Math.hypot(x - b.x, y - b.y), Math.abs(x - a.x) < 14 && y <= a.y && y >= b.y ? 0 : Infinity);
        if (a.z < 1 && d < (toque ? 22 : 16) && d < dMin) { dMin = d; melhor = { tipo: 'uf', id: c.uf }; }
      });
      if (melhor) return melhor;
    }
    rede.locais.forEach(L => {
      if (L.nivel !== nivel || !L.grupo.visible) return;
      tela(L.centro, a); tela(vS2.copy(L.centro).setX(L.centro.x + L.raio), b);
      const raio = Math.max(toque ? 22 : 15, Math.hypot(b.x - a.x, b.y - a.y) * 1.2), d = Math.hypot(x - a.x, y - a.y);
      if (a.z < 1 && d < raio && d < dMin) { dMin = d; melhor = { tipo: 'local', id: L.id }; }
    });
    if (melhor) return melhor;
    dMin = toque ? 16 : 10;
    rede.rotas.forEach(Rt => {
      if (Rt.nivel !== nivel || !Rt.grupo.visible) return;
      let ant = null;
      Rt.pts.forEach(p => {
        const q = tela(p, {});
        if (ant && q.z < 1) {
          const vx = q.x - ant.x, vy = q.y - ant.y, l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - ant.x) * vx + (y - ant.y) * vy) / l2));
          const d = Math.hypot(x - ant.x - t * vx, y - ant.y - t * vy);
          if (d < dMin) { dMin = d; melhor = { tipo: 'rota', id: Rt.id }; }
        }
        ant = q;
      });
    });
    // no modo Estados, clicar em qualquer ponto de um estado abre o estado
    if (!melhor && nivel === 'brasil' && modoRede === 'estados') {
      ndc.set(x / rc.width * 2 - 1, -(y / rc.height) * 2 + 1); ray.setFromCamera(ndc, camera);
      const uf = rede.ufNoRaio(ray); if (uf) melhor = { tipo: 'uf', id: uf };
    }
    return melhor;
  }
  function setHoverRede(h) {
    const igual = hoverRede && h ? hoverRede.tipo === h.tipo && hoverRede.id === h.id : hoverRede === h;
    if (igual) return;
    if (hoverRede) (hoverRede.tipo === 'uf' ? rede.destacarColuna(hoverRede.id, hoverRede.id === est.uf) : rede.destacar(hoverRede.tipo, hoverRede.id, false));
    hoverRede = h;
    if (h) (h.tipo === 'uf' ? rede.destacarColuna(h.id, true) : rede.destacar(h.tipo, h.id, true));
    canvas.style.cursor = h ? 'pointer' : '';
  }
  let apertou = null, ponteiro = null, arrastando = false;
  canvas.addEventListener('pointerdown', ev => { apertou = { x: ev.clientX, y: ev.clientY }; arrastando = true; });
  canvas.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') ponteiro = { x: ev.clientX, y: ev.clientY }; });
  canvas.addEventListener('pointerleave', () => { ponteiro = null; setHover(null); setHoverRede(null); });
  canvas.addEventListener('pointerup', ev => {
    arrastando = false;
    if (!apertou || !controls.enabled) return;
    const mov = Math.hypot(ev.clientX - apertou.x, ev.clientY - apertou.y);
    apertou = null;
    if (mov > 6) return;
    if (nivel !== 'planta') { const h = redeEm(ev.clientX, ev.clientY); if (h) clicarRede(h.tipo, h.id); return; }
    const id = zonaEm(ev.clientX, ev.clientY);
    if (id) selecionar(id);
  });

  // ------------------------------------------------ entrada (pede o e-mail, como as outras demos)
  const veu = $('#mpVeu', palco);
  let pediu = false;
  function entrar() {
    if (controls.enabled) return;
    controls.enabled = true;
    controls.autoRotate = false;
    aplicarToque();
    setTimeout(mostrarDicaToque, 1200);
    marcarVista();
    veu.classList.add('fora');
    palco.classList.add('ativo');
    setTimeout(() => {
      veu.hidden = true; medirObstaculos();
      if (tutPendente) { tutPendente = false; comecarTutorial(0); } else falarBot(T.botEntrar);
    }, REDUZ ? 0 : 450);
  }
  const explorar = $('#mpExplorar', palco);
  explorar.addEventListener('pointerdown', () => { pediu = true; });
  explorar.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') pediu = true; });
  explorar.addEventListener('click', entrar);
  // a janela do e-mail (main.js) segura o primeiro clique; quando ela fecha com o e-mail salvo, o mapa abre
  document.addEventListener('close', ev => { if (pediu && ev.target.matches && ev.target.matches('dialog') && temEmail()) entrar(); }, true);

  // "Comece por aqui": os três passos acima do mapa. Sem e-mail salvo, o pedido do site segura o clique
  // e o passo roda quando a janela fecha com o e-mail preenchido.
  let passoPendente = null;
  function rodarPasso(passo) {
    passoPendente = null;
    const espera = controls.enabled ? 0 : (REDUZ ? 50 : 550);
    entrar();
    setTimeout(() => {
      if (tutI >= 0) fimTutorial();
      sairTour(); fechar();
      if (passo === 'caminho') iniciarTour();
      else if (passo === 'problema') abrirAlertas();
      else if (nivel !== 'mundo') irNivel('mundo');
      else { vistaAtual = 'geral'; voar(poseVista('geral')); marcarVista(); }
    }, espera);
    palco.scrollIntoView({ block: 'center', behavior: REDUZ ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('.guia [data-passo]'); if (!b) return;
    if (temEmail()) setTimeout(() => rodarPasso(b.dataset.passo), 0); else passoPendente = b.dataset.passo;
  }, true);
  document.addEventListener('close', ev => { if (passoPendente && ev.target.matches && ev.target.matches('dialog') && temEmail()) rodarPasso(passoPendente); }, true);

  // ------------------------------------------------ tamanho, laço e pausa fora da tela
  function redimensionar() {
    tam.w = Math.max(1, palco.clientWidth); tam.h = Math.max(1, palco.clientHeight);
    renderer.setSize(tam.w, tam.h, false);
    aplicarOffset();
    medirRotulos(); medirObstaculos();
    if (vistaAtual && !sel && !selRede && !trocando) voar(poseVista(vistaAtual), 0);
    if (tutI >= 0) requestAnimationFrame(() => posicionarCoach(TUT[tutI]));
  }
  new ResizeObserver(redimensionar).observe(palco);
  aplicarNivel(nivel);
  redimensionar();
  marcarFluxo();
  marcarVista();
  voar(poseVista('geral'), 0);

  let visivel = true, rodando = false, ultimo = 0, relogio = 0;
  const io = new IntersectionObserver(es => { visivel = es[0].isIntersecting; ligar(); }, { rootMargin: '120px' });
  io.observe(palco);
  document.addEventListener('visibilitychange', ligar);
  function ligar() {
    const deve = visivel && !document.hidden;
    if (deve && !rodando) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); }
    if (!deve) rodando = false;
  }
  function quadro(agora) {
    if (!rodando) return;
    // o carimbo do quadro pode vir antes do performance.now() guardado ao religar: dt nunca fica negativo
    const dt = Math.max(0, Math.min(0.05, (agora - ultimo) / 1000)); ultimo = agora;
    if (!REDUZ) { relogio += dt; if (nivel === 'planta') cena.anim(dt, relogio); else rede.anim(dt, relogio); }
    // cartão aberto: o centro da imagem anda para o lado livre
    const kOff = 1 - Math.exp(-dt * 9);
    if (Math.abs(off.x - off.ax) > 0.5 || Math.abs(off.y - off.ay) > 0.5) {
      off.x += (off.ax - off.x) * kOff; off.y += (off.ay - off.y) * kOff;
      if (REDUZ) { off.x = off.ax; off.y = off.ay; }
      aplicarOffset();
    }
    if (voo) passoVoo(dt); else controls.update(dt);
    controls.target.clamp(LIM_A, LIM_B);
    if (ponteiro && !arrastando && controls.enabled && !voo) {
      const p = ponteiro; ponteiro = null;
      if (nivel === 'planta') setHover(zonaEm(p.x, p.y)); else setHoverRede(redeEm(p.x, p.y));
    }
    renderer.render(scene, camera);
    atualizarRotulos();
    requestAnimationFrame(quadro);
  }
  cena.anim(0.016, 6); rede.anim(0.016, 6);
  [cena.raiz, rede.mundo.grupo, rede.brasil.grupo].forEach(g => { const v = g.visible; g.visible = true; renderer.compile(scene, camera); g.visible = v; });
  ligar();
  palco.classList.add('pronto');
  // só no servidor local, para testar o enquadramento
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__mp = { renderer, scene, atualizarRotulos, camera, controls, cena, rede, poseZona, poseVista, ETAPA, off, tam, selecionar, selecionarRede, irNivel, mudarBu, nivel: () => nivel, redeEm, rotulos };
}

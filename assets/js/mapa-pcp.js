// Mapa 3D do PCP (projetos/mapa-pcp.html): câmera, etiquetas, cartão de cada etapa, modos de cor e o tour
// "Siga um pedido", por cima da maquete de mapa-pcp-cena.js. Todo texto vindo dos dados entra como textContent.
import * as THREE from './vendor/three-pcp.min.js';
import { ETAPAS, LINHAS, SKUS, TOUR, KPIS_TOPO, UI, CORES, statusKpi, statusEtapa, statusLinha, classeCobertura, acharKpi } from './pcp-dados.js';
import { criarCena } from './mapa-pcp-cena.js';

const LANG = (document.documentElement.lang || 'pt').toLowerCase().startsWith('en') ? 'en' : 'pt';
const T = UI[LANG];
const LOC = LANG === 'en' ? 'en-US' : 'pt-BR';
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
const NIVEIS = ['estrategico', 'tatico', 'operacional', 'execucao', 'indicadores'];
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
  const painel = { titulo: T.painel, itens: [0, 1, 2, 4].map(i => ({ nome: T.topo[i], valor: valorTxt(kTopo[i].kpi), cor: corDe(kTopo[i].kpi) })) };
  const cena = await criarCena({ mobile, dados: { linhas: LINHAS, skus: SKUS, cores: CORES, painel } });
  const scene = cena.scene;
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
  const LIM_A = new THREE.Vector3(-36, 0, -26), LIM_B = new THREE.Vector3(36, 16, 26);

  const tam = { w: 1, h: 1 };
  const off = { x: 0, y: 0, ax: 0, ay: 0 };
  function aplicarOffset() {
    if (off.x < 0.5 && off.y < 0.5) { camera.clearViewOffset(); camera.aspect = tam.w / tam.h; }
    else { camera.aspect = (tam.w + off.x) / (tam.h + off.y); camera.setViewOffset(tam.w + off.x, tam.h + off.y, off.x, off.y, tam.w, tam.h); }
    camera.updateProjectionMatrix();
  }
  const lateral = () => tam.w >= 760; // cartão do lado (computador) ou de baixo (celular)
  const retrato = () => tam.h > tam.w * 1.05;

  // ------------------------------------------------ vistas prontas
  const VISTAS = {
    geral: { dir: new THREE.Vector3(0.5, 0.52, 1), alvo: new THREE.Vector3(-1.5, 1, 0.5), fov: 30 },
    iso: { dir: new THREE.Vector3(1, 0.8, 1), alvo: new THREE.Vector3(-1.5, 2, 0.5), fov: 18 },
    planta: { dir: new THREE.Vector3(0.0001, 1, 0.045), alvo: new THREE.Vector3(-0.5, 0, 0), fov: 30 }
  };
  const cantos = [];
  [-35, 35].forEach(x => [0, 9].forEach(y => [-25, 25].forEach(z => cantos.push(new THREE.Vector3(x, y, z)))));
  const camTeste = new THREE.PerspectiveCamera();
  const vt = new THREE.Vector3();
  function margens() {
    const topo = $('.mp-topo', palco).offsetHeight, base = $('.mp-base', palco).offsetHeight;
    return { cima: 1 - 2 * (topo * 0.55 + 6) / tam.h, baixo: -1 + 2 * (base * 0.5 + 6) / tam.h, lado: 0.99 };
  }
  // menor distância em que todos os pontos cabem na parte livre da tela (sem os painéis e o cartão)
  function distAjuste(dir, alvo, fov, pts, oX, oY) {
    const m = margens();
    pts = pts || cantos; oX = oX || 0; oY = oY || 0;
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
    const v = VISTAS[nome];
    const fov = v.fov + (retrato() ? 14 : 0);
    // no celular em pé, o lado comprido da fábrica fica de frente
    const dir = retrato() && nome !== 'planta' ? new THREE.Vector3(v.dir.x * 0.6, v.dir.y * 1.25, v.dir.z) : v.dir.clone();
    const d = distAjuste(dir, v.alvo, fov) * (retrato() ? 0.78 : 1);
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
  function novoRotulo(tipo, id, ancora, montar) {
    const b = el(tipo === 'etapa' ? 'button' : 'div', 'mp-rot mp-rot-' + tipo);
    if (tipo === 'etapa') { b.type = 'button'; b.tabIndex = -1; b.dataset.etapa = id; }
    montar(b);
    camada.append(b);
    const r = { tipo, id, el: b, ancora, w: 0, h: 0, ativo: true, mostrar: false };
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
  SKUS.forEach(s => novoRotulo('sku', s.id, cena.centrosSku.get(s.id), b => {
    b.dataset.classe = classeCobertura(s);
    b.append(el('i'), el('b', null, s[LANG]), el('span', null, fmt(s.cobertura) + ' ' + T.dias));
  }));
  function medirRotulos() { rotulos.forEach(r => { r.w = r.el.offsetWidth; r.h = r.el.offsetHeight; }); }
  let obstaculos = [];
  function medirObstaculos() {
    const base = palco.getBoundingClientRect();
    obstaculos = ['.mp-kpis', '.mp-vistas', '.mp-legenda', '.mp-fluxo', '#mpCartao']
      .map(s => $(s, palco)).filter(n => n && !n.hidden && n.offsetParent)
      .map(n => { const r = n.getBoundingClientRect(); return { x0: r.left - base.left, x1: r.right - base.left, y0: r.top - base.top, y1: r.bottom - base.top }; });
  }
  const vp = new THREE.Vector3();
  let hoverEtapa = null;
  function atualizarRotulos() {
    const lista = [];
    rotulos.forEach(r => {
      if (!r.ativo) { r.mostrar = false; return; }
      vp.copy(r.ancora).project(camera);
      r.x = (vp.x + 1) / 2 * tam.w; r.y = (1 - vp.y) / 2 * tam.h; r.z = vp.z;
      // problema aparece primeiro: crítico, depois atenção, depois o que está na meta
      r.prio = r.id === sel ? 0 : r.id === hoverEtapa ? 1 : r.tipo === 'etapa' ? ({ critico: 2, atencao: 3 }[r.el.dataset.status] || 4) : 5;
      lista.push(r);
    });
    lista.sort((a, b) => a.prio - b.prio || a.z - b.z);
    const postos = obstaculos.slice();
    lista.forEach(r => {
      const x0 = r.x - r.w / 2, y0 = r.y - r.h - 9, caixa = { x0: x0 - 3, x1: x0 + r.w + 3, y0: y0 - 3, y1: r.y - 6 };
      const dentro = r.z < 1 && r.x > 4 && r.x < tam.w - 4 && r.y > 8 && r.y < tam.h - 4;
      const bate = postos.some(p => caixa.x0 < p.x1 && caixa.x1 > p.x0 && caixa.y0 < p.y1 && caixa.y1 > p.y0);
      r.mostrar = dentro && (!bate || r.prio === 0);
      if (r.mostrar) { postos.push(caixa); r.el.style.transform = 'translate3d(' + Math.round(x0) + 'px,' + Math.round(y0) + 'px,0)'; }
    });
    rotulos.forEach(r => {
      if (r.el.classList.contains('on') !== r.mostrar) r.el.classList.toggle('on', r.mostrar);
      r.el.classList.toggle('sel', r.id === sel);
      r.el.classList.toggle('hover', r.id === hoverEtapa && r.id !== sel);
    });
  }

  // ------------------------------------------------ faixa de KPIs, vistas, legenda e fluxo
  const kpisEl = $('#mpKpis', palco);
  KPIS_TOPO.forEach((ref, i) => {
    const { etapa, kpi } = kTopo[i];
    const b = el('button', 'mp-kpi');
    b.type = 'button'; b.dataset.etapa = etapa.id; b.dataset.status = statusKpi(kpi);
    b.append(el('span', null, T.topo[i]), el('b', null, valorTxt(kpi)), el('small', null, metaTxt(kpi)));
    b.addEventListener('click', () => selecionar(etapa.id));
    kpisEl.append(b);
  });

  const vistasEl = $('.mp-vistas', palco);
  function marcarVista() {
    vistasEl.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === vistaAtual)));
    const g = $('#mpGirar', palco);
    g.setAttribute('aria-pressed', String(controls.autoRotate));
  }
  vistasEl.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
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
    modo = m;
    modosEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
    ETAPAS.forEach(e => cena.pintarZona(e.zona, m === 'status' ? CORES[statusEtapa(e)] : null));
    Object.keys(LINHAS).forEach(l => { cena.pintarLinha(l, m === 'ocupacao' ? CORES[statusLinha(l)] : null); cena.luzLinha(l, statusLinha(l)); });
    cena.pintarPaletes(m === 'cobertura' ? (s => CORES[classeCobertura(s)]) : (s => s.cor));
    const vis = { status: ['etapa'], ocupacao: ['linha'], cobertura: ['sku'] }[m];
    const extra = { ocupacao: ['capacidade', 'producao', 'programacao'], cobertura: ['estoque', 'expedicao'] }[m] || [];
    rotulos.forEach(r => { r.ativo = vis.includes(r.tipo) || (r.tipo === 'etapa' && (extra.includes(r.id) || r.id === sel)); });
    itensEl.replaceChildren();
    if (m === 'status') {
      itensEl.append(item(CORES.ok, T.ok), item(CORES.atencao, T.atencao), item(CORES.critico, T.critico), item(CORES.plano, T.plano, true), item(CORES.real, T.real, true));
    } else if (m === 'ocupacao') {
      itensEl.append(item(CORES.ok, '≤ 85%'), item(CORES.atencao, '85 ' + T.faixaAte + ' 90%'), item(CORES.critico, '> 90%'));
    } else {
      itensEl.append(item(CORES.risco, T.risco), item(CORES.faixa, T.faixa), item(CORES.excesso, T.excesso));
    }
    requestAnimationFrame(() => { medirRotulos(); medirObstaculos(); });
  }
  modosEl.addEventListener('click', ev => { const b = ev.target.closest('button[data-modo]'); if (b) aplicarModo(b.dataset.modo); });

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
  fluxoEl.addEventListener('click', ev => { const b = ev.target.closest('.mp-passo'); if (b) selecionar(b.dataset.etapa); });
  camada.addEventListener('click', ev => { const b = ev.target.closest('.mp-rot-etapa'); if (b) selecionar(b.dataset.etapa); });
  camada.addEventListener('pointerover', ev => { const b = ev.target.closest('.mp-rot-etapa'); setHover(b ? b.dataset.etapa : null); });
  camada.addEventListener('pointerout', ev => { if (ev.target.closest('.mp-rot-etapa')) setHover(null); });
  function marcarFluxo() {
    fluxoEl.querySelectorAll('.mp-passo').forEach(b => {
      if (b.dataset.etapa === sel) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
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
  function selecionar(id, deTour) {
    if (!deTour && tourI >= 0) sairTour();
    const e = ETAPA[id];
    sel = id;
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
    if (!sel && cartao.hidden) return;
    sel = null; cena.marcar(null);
    cartao.classList.remove('aberto');
    cartao.hidden = true;
    off.ax = 0; off.ay = 0;
    aplicarModo(modo);
    marcarFluxo();
    if (voltar !== false && !voo) { vistaAtual = 'geral'; voar(poseVista('geral')); marcarVista(); }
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
  function barra(k) {
    const st = statusKpi(k);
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
    partes.push(el('h4', 'mp-c-h', T.sap));
    const sap = el('ul', 'mp-sap');
    e.sap.forEach(x => { const li = el('li'); li.append(el('code', null, x.cod), el('span', null, x[LANG])); sap.append(li); });
    partes.push(sap);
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
    const texto = el('p', 'mp-tour-txt', p.txt[LANG]);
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
  function iniciarTour() { if (modo !== 'status') aplicarModo('status'); irTour(0); }
  function irTour(i) { tourI = Math.max(0, Math.min(TOUR.length - 1, i)); selecionar(TOUR[tourI].etapa, true); }
  function sairTour() { if (tourI < 0) return; tourI = -1; marcarFluxo(); }

  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && sel) { sairTour(); fechar(); }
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
  let apertou = null, ponteiro = null, arrastando = false;
  canvas.addEventListener('pointerdown', ev => { apertou = { x: ev.clientX, y: ev.clientY }; arrastando = true; });
  canvas.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') ponteiro = { x: ev.clientX, y: ev.clientY }; });
  canvas.addEventListener('pointerleave', () => { ponteiro = null; setHover(null); });
  canvas.addEventListener('pointerup', ev => {
    arrastando = false;
    if (!apertou || !controls.enabled) return;
    const mov = Math.hypot(ev.clientX - apertou.x, ev.clientY - apertou.y);
    apertou = null;
    if (mov > 6) return;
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
    marcarVista();
    veu.classList.add('fora');
    palco.classList.add('ativo');
    setTimeout(() => { veu.hidden = true; medirObstaculos(); }, REDUZ ? 0 : 450);
  }
  const explorar = $('#mpExplorar', palco);
  explorar.addEventListener('pointerdown', () => { pediu = true; });
  explorar.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') pediu = true; });
  explorar.addEventListener('click', entrar);
  // a janela do e-mail (main.js) segura o primeiro clique; quando ela fecha com o e-mail salvo, o mapa abre
  document.addEventListener('close', ev => { if (pediu && ev.target.matches && ev.target.matches('dialog') && temEmail()) entrar(); }, true);

  // ------------------------------------------------ tamanho, laço e pausa fora da tela
  function redimensionar() {
    tam.w = Math.max(1, palco.clientWidth); tam.h = Math.max(1, palco.clientHeight);
    renderer.setSize(tam.w, tam.h, false);
    aplicarOffset();
    medirRotulos(); medirObstaculos();
    if (vistaAtual && !sel) voar(poseVista(vistaAtual), 0);
  }
  new ResizeObserver(redimensionar).observe(palco);
  redimensionar();
  aplicarModo('status');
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
    const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora;
    if (!REDUZ) { relogio += dt; cena.anim(dt, relogio); }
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
      setHover(zonaEm(p.x, p.y));
    }
    renderer.render(scene, camera);
    atualizarRotulos();
    requestAnimationFrame(quadro);
  }
  cena.anim(0.016, 6);
  renderer.compile(scene, camera);
  ligar();
  palco.classList.add('pronto');
  // só no servidor local, para testar o enquadramento
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__mp = { camera, controls, cena, poseZona, poseVista, ETAPA, off, tam, selecionar };
}

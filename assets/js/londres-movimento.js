// Movimento de /londres: a troca entre áreas, a resposta ao mouse e o cartão de voto que se arrasta.
// Só mexe em transform e opacity. Com "reduzir movimento" ligado, nada disto acontece e a página funciona igual.
(() => {
  'use strict';
  // Cada área abre de um jeito que lembra o lugar: porta do metrô, pino no mapa, capa de guia, cortina de teatro, painel de estação.
  const TROCA = { roteiro: ['metro', 2], lugares: ['pino', 1], dicas: ['capa', 1], eventos: ['cortina', 2], planejar: ['painel', 6], votar: ['carta', 1], inicio: ['veu', 1] };
  const FECHA = 230, ABRE = 330, VAI = 'cubic-bezier(.5,0,.3,1)', VEM = 'cubic-bezier(.3,0,.1,1)';
  // Quanto cada peça anda, do lugar escondido até cobrir a tela. Volta pelo mesmo caminho.
  const FORA = {
    metro: i => 'translateX(' + (i ? 101 : -101) + '%)', cortina: i => 'scaleX(0)', pino: () => 'translate(-50%,-50%) scale(0)', capa: () => 'perspective(1600px) rotateY(-96deg)',
    painel: () => 'scaleY(0)', carta: () => 'translateY(104%) rotate(5deg)', veu: () => 'translateX(-101%)'
  };
  const DENTRO = { pino: 'translate(-50%,-50%) scale(1)' };
  const passo = (tipo, i) => tipo === 'painel' ? i * 26 : 0;

  // Voto pelo gesto: precisa andar bastante para o lado, para um toque ou uma rolagem não virar voto.
  const LIMITE = 96;
  const voto = dx => dx >= LIMITE ? 'quero' : dx <= -LIMITE ? 'nao' : '';
  const giro = dx => Math.max(-9, Math.min(9, dx / 18));

  if (typeof module !== 'undefined' && module.exports) { module.exports = { TROCA, voto, giro, LIMITE }; return; }

  const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mouse = () => matchMedia('(hover:hover) and (pointer:fine)').matches && !calmo();
  let toque = { x: innerWidth / 2, y: innerHeight / 2 }, pendente = null;
  addEventListener('pointerdown', e => { toque = { x: e.clientX, y: e.clientY }; }, { passive: true });

  // Cobre a tela, troca o conteúdo por baixo e descobre. O relógio manda, não a animação: se o navegador parar de desenhar, a troca acontece igual.
  function troca(area, faz) {
    if (pendente) pendente();
    if (calmo() || document.hidden || !Element.prototype.animate) { faz(); return; }
    const [tipo, n] = TROCA[area] || TROCA.inicio, pano = document.createElement('div'), pecas = [];
    pano.className = 'pano pn-' + tipo + ' l-' + area; pano.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) { const p = document.createElement('i'); pano.append(p); pecas.push(p); }
    if (tipo === 'pino') { const d = 2 * Math.hypot(Math.max(toque.x, innerWidth - toque.x), Math.max(toque.y, innerHeight - toque.y)); pecas[0].style.cssText = 'left:' + toque.x + 'px;top:' + toque.y + 'px;width:' + d + 'px;height:' + d + 'px'; }
    document.body.append(pano);
    const vai = (ida, dur) => pecas.forEach((p, i) => { const a = { transform: FORA[tipo](i) }, b = { transform: DENTRO[tipo] || 'none' }; p.animate(ida ? [a, b] : [b, a], { duration: dur, delay: passo(tipo, i), easing: ida ? VAI : VEM, fill: 'both' }); });
    const espera = passo(tipo, n - 1); let feito = false, t2 = 0;
    const muda = () => { if (feito) return; feito = true; try { faz(); } finally { vai(false, ABRE); } };
    const tira = () => { clearTimeout(t1); clearTimeout(t2); pendente = null; pano.remove(); };
    vai(true, FECHA);
    const t1 = setTimeout(() => { muda(); t2 = setTimeout(tira, ABRE + espera + 30); }, FECHA + espera);
    pendente = () => { if (!feito) { feito = true; faz(); } tira(); };
  }

  // Peças que são refeitas a cada toque (marca do menu, ônibus do roteiro) saem de onde estavam, e não do zero.
  // A peça já nasce com estilo(chave): se a tela for medida antes do desliza, ela não pisca no zero.
  const onde = new Map(), estilo = (chave, padrao) => Object.entries(onde.get(chave) || padrao || {}).map(([k, v]) => k + ':' + v).join(';');
  function desliza(el, chave, props) {
    const antes = onde.get(chave); onde.set(chave, props);
    const poe = p => Object.entries(p).forEach(([k, v]) => el.style.setProperty(k, v));
    if (!antes || calmo()) { el.style.transition = 'none'; poe(props); el.getBoundingClientRect(); el.style.transition = ''; return; }
    el.style.transition = 'none'; poe(antes); el.getBoundingClientRect(); el.style.transition = ''; poe(props);
  }

  // Mouse: a foto acompanha o cursor dentro da moldura, como quem olha por uma janela. Na capa, à noite, o cursor é uma lanterna.
  let alvo = null, quadro = 0, ult = null;
  function pinta() {
    quadro = 0; const e = ult, el = e.target.closest ? e.target.closest('.porta,.capa') : null;
    if (alvo && alvo !== el) { alvo.style.removeProperty('--mx'); alvo.style.removeProperty('--my'); alvo.classList.remove('luzida'); }
    alvo = el; if (!el) return;
    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    el.style.setProperty('--mx', (x / r.width * 2 - 1).toFixed(3)); el.style.setProperty('--my', (y / r.height * 2 - 1).toFixed(3));
    if (el.classList.contains('capa')) { el.style.setProperty('--lx', Math.round(x) + 'px'); el.style.setProperty('--ly', Math.round(y) + 'px'); el.classList.add('luzida'); }
  }
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !mouse()) return; ult = e; if (!quadro) quadro = requestAnimationFrame(pinta); }, { passive: true });
  document.addEventListener('pointerleave', () => { if (alvo) { alvo.classList.remove('luzida'); alvo.style.removeProperty('--mx'); alvo.style.removeProperty('--my'); alvo = null; } });

  // Voto: arrastar a foto para a direita quer dizer "Quero ir", para a esquerda "Não faço questão". Os botões continuam valendo.
  let dr = null;
  addEventListener('pointerdown', e => { const f = e.target.closest && e.target.closest('#vtF'); if (!f || e.button) return; dr = { f, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, ativo: false }; });
  addEventListener('pointermove', e => {
    if (!dr || e.pointerId !== dr.id) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
    if (!dr.ativo) { if (Math.abs(dx) < 9) return; if (Math.abs(dy) > Math.abs(dx)) { dr = null; return; } dr.ativo = true; dr.f.classList.add('leva'); try { dr.f.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } }
    dr.dx = dx; const v = voto(dx); dr.f.dataset.v = v || (dx > 0 ? 'quase-quero' : 'quase-nao');
    dr.f.style.transform = 'translateX(' + dx + 'px) rotate(' + (calmo() ? 0 : giro(dx)) + 'deg)';
  });
  const larga = e => {
    if (!dr || e.pointerId !== dr.id) return; const d = dr; dr = null; if (!d.ativo) return;
    const segura = c => { if (d.f.contains(c.target)) { c.stopPropagation(); c.preventDefault(); } }; addEventListener('click', segura, true); setTimeout(() => removeEventListener('click', segura, true), 60);
    const v = e.type === 'pointercancel' ? '' : voto(d.dx), b = v && document.getElementById(v === 'quero' ? 'vtq' : 'vtn');
    const de = d.f.style.transform, solta = () => { d.f.style.transform = ''; d.f.classList.remove('leva'); delete d.f.dataset.v; };
    if (!b) { solta(); if (!calmo() && d.f.animate) d.f.animate([{ transform: de }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.3,.4,1)' }); return; }
    if (calmo() || !d.f.animate) { b.click(); return; }
    d.f.animate([{ transform: de, opacity: 1 }, { transform: 'translateX(' + (d.dx > 0 ? 130 : -130) + '%) rotate(' + (d.dx > 0 ? 16 : -16) + 'deg)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => b.click(), 190);
  };
  addEventListener('pointerup', larga); addEventListener('pointercancel', larga);
  addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('#vtF')) e.preventDefault(); });

  window.LondresMovimento = { troca, desliza, estilo, calmo };
})();

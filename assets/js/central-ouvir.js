// Ouvir meu dia: conversa curta entre duas vozes do próprio aparelho, em quatro partes, com música calma opcional.
// Sem IA, sem custo e sem mandar nada para fora. Arquivo público e sem nenhum dado: o texto é montado na hora.
(function (raiz) {
  'use strict';
  const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b), fim = s => (/[.!?]$/.test(s) ? s : s + '.'), lista = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join('; ') + '; e ' + l[l.length - 1]);
  const hora = h => { const [a, b] = h.split(':').map(Number); return a + (b ? ' e ' + b : '') + (b ? '' : a === 1 ? ' hora' : ' horas'); };
  // Datas e siglas do jeito que se fala
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const falado = t => t.replace(/\b(\d{1,2})\/(\d{2})\b(?:\/\d{2,4})?/g, (_, d, m) => (MES[m - 1] ? (+d === 1 ? 'primeiro' : +d) + ' de ' + MES[m - 1] : _)).replace(/\b(\d{1,2})h(\d{2})\b/g, '$1 e $2').replace(/\b(\d{1,2})h\b/g, '$1 horas').replace(/\bS&OP\b/g, 'S and O P').replace(/\bmin\b/g, 'minutos').replace(/[""“”*_#]/g, '');
  // v: 0 pergunta, 1 responde. en: lido em inglês britânico
  function roteiro(o) {
    const A = (t, x) => ({ v: 0, t, ...x }), B = (t, x) => ({ v: 1, t, ...x }), p = [], h = o.hora, oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const um = [A(oi + (o.nome ? ', ' + o.nome : '') + '. Hoje é ' + o.diaTx + '. O que tem para hoje?')];
    if (o.folga) um.push(B('Hoje é dia livre: ' + fim(o.folga) + ' Nada para cobrar. Descanse sem culpa.'));
    else if (o.tarefas.length) { um.push(B((o.tarefas.length === 1 ? 'Uma atividade: ' : 'São ' + o.tarefas.length + '. A primeira é: ') + fim(o.tarefas[0].t) + (o.tarefas[0].min ? ' Leva cerca de ' + o.dura(o.tarefas[0].min) + '.' : ''))); if (o.tarefas[0].pq) um.push(A('E por que essa?'), B(o.tarefas[0].pq)); if (o.tarefas.length > 1) um.push(B('Depois vem: ' + fim(lista(o.tarefas.slice(1, 3).map(x => x.t))) + ' Se o dia apertar, só a primeira já vale.')); }
    else um.push(B('O plano de hoje está completo. Pode parar por aqui.'));
    um.push(B(o.agenda.length ? 'Na agenda: ' + fim(lista(o.agenda.slice(0, 4).map(e => (e.h ? 'às ' + hora(e.h) + ', ' : 'o dia todo, ') + e.t))) : 'A agenda está sem compromisso.'));
    p.push({ n: 'O que fazer hoje', l: um });
    if (o.pilula) p.push({ n: 'Pílula de conhecimento', l: [A('Agora uma ideia para guardar. O que é ' + o.pilula[0] + '?'), B(o.pilula[1]), A('Dá um exemplo?'), B(o.pilula[2]), B('Tente repetir com as suas palavras.', { pausa: 4500 })] });
    const c = o.caminho; if (c) p.push({ n: 'O seu futuro', l: [A('E para onde isso está indo?'), B('O objetivo é: ' + fim(c.obj) + ' A próxima parada é ' + c.parada + ', ' + (c.dias === 0 ? 'hoje' : c.dias === 1 ? 'amanhã' : 'daqui a ' + c.dias + ' dias') + '.'), B(c.frase), ...(o.datas.length ? [A('O que mais vem aí?'), B(fim(lista(o.datas.map(x => x[1] + ', em ' + x[0]))))] : []), ...(c.por ? [B('Vale a pena porque ' + c.por.charAt(0).toLowerCase() + fim(c.por.slice(1)))] : [])] });
    if (o.melhorar) p.push({ n: 'O que melhorar', l: [A('Se fosse para melhorar uma coisa só, qual seria?'), B(fim(o.melhorar[0]) + ' ' + fim(o.melhorar[1])), B(o.folga ? 'Bom descanso.' : o.tarefas.length ? 'Então, para começar agora: ' + fim(o.tarefas[0].t) + ' Bom trabalho.' : 'Por hoje é isso.')] });
    const n = o.tarefas.length; p.push({ n: 'Em inglês', l: [A('Now, the same day in English.', { en: 1 }), B((o.folga ? 'Today is a day off. There is nothing on your list, so enjoy it.' : n ? 'You have ' + (n === 1 ? 'one thing' : n + ' things') + ' to do today.' + (o.tarefas[0].min ? ' The first one takes about ' + o.tarefas[0].min + ' minutes.' : '') : 'You have finished everything for today.') + (o.agenda.length ? ' There ' + (o.agenda.length === 1 ? 'is one event' : 'are ' + o.agenda.length + ' events') + ' in your diary.' : ' Your diary is clear.') + (c && c.dias > 1 ? ' Your next milestone is ' + c.dias + ' days away.' : '') + (o.folga ? ' Have a lovely day.' : ' Do the first one, and you are on your way.'), { en: 1 })] });
    return p;
  }

  // ---------- Música calma, feita na hora: quatro acordes longos e macios ----------
  let ac = null, som = null, vol = null, relogio = 0;
  const AC = [[174.6, 220, 261.6, 329.6], [146.8, 220, 261.6, 349.2], [130.8, 196, 246.9, 329.6], [116.5, 174.6, 233.1, 293.7]];
  function acorde(i) {
    if (!som) return; const t = ac.currentTime + .05, d = 9;
    AC[i % 4].forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = k ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = k * 3 - 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2 / (k + 1.4), t + 3); g.gain.linearRampToValueAtTime(0, t + d + 2); o.connect(g).connect(som); o.start(t); o.stop(t + d + 2.2); });
    const f = AC[i % 4][1 + (i * 7) % 3] * 2, o = ac.createOscillator(), g = ac.createGain(), q = t + 2 + (i % 3); o.frequency.value = f; g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(.06, q + .03); g.gain.exponentialRampToValueAtTime(.0005, q + 3.5); o.connect(g).connect(som); o.start(q); o.stop(q + 3.6);
    relogio = setTimeout(() => acorde(i + 1), d * 1000);
  }
  const musica = {
    tem: () => typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext), on: () => !!som,
    liga() { if (som || !musica.tem()) return; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; vol = ac.createGain(); vol.gain.value = .3; lp.connect(vol).connect(ac.destination); som = lp; acorde(0); },
    desliga() { clearTimeout(relogio); if (!som) return; const v = vol; som = null; v.gain.linearRampToValueAtTime(0, ac.currentTime + .6); setTimeout(() => { v.disconnect(); if (!som && ac) ac.suspend(); }, 700); },
    baixa: b => { if (som) vol.gain.linearRampToValueAtTime(b ? .09 : .3, ac.currentTime + .5); }
  };

  // ---------- Tocador ----------
  let P = null, i = 0, j = 0, tocando = false, vez = 0, trava = null, avisar = () => {}, vel = 1, fimOk = () => {};
  const vozes = l => (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(l)).sort((a, b) => /natural|premium|enhanced|neural/i.test(b.name) - /natural|premium|enhanced|neural/i.test(a.name));
  function diz(x, eu) {
    return new Promise(ok => {
      const u = new SpeechSynthesisUtterance(x.en ? x.t : falado(x.t)), l = vozes(x.en ? 'en-gb' : 'pt-br'), v = l[x.v] || l[0] || vozes(x.en ? 'en' : 'pt')[0]; u.lang = x.en ? 'en-GB' : 'pt-BR'; if (v) { u.voice = v; u.lang = v.lang; } u.rate = vel * (x.en ? .92 : 1); if (l.length < 2) u.pitch = x.v ? 1 : 1.18;
      const teto = setTimeout(ok, 6000 + x.t.length * 140 / vel); u.onend = u.onerror = () => { clearTimeout(teto); ok(); }; if (eu !== vez) { clearTimeout(teto); ok(); return; } speechSynthesis.speak(u);
    });
  }
  async function toca() {
    const eu = ++vez; tocando = true; musica.baixa(true); try { trava = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch (e) { trava = null; }
    if (eu !== vez) return;
    for (; i < P.length; i++, j = 0) for (; j < P[i].l.length; j++) { avisar(); const x = P[i].l[j]; await diz(x, eu); if (eu !== vez) return; await new Promise(r => setTimeout(r, x.pausa || 260)); if (eu !== vez) return; }
    tocando = false; i = 0; j = 0; solta(); fimOk(); avisar();
  }
  const solta = () => { musica.baixa(false); if (trava) { trava.release().catch(() => {}); trava = null; } };
  const para = () => { vez++; tocando = false; if (window.speechSynthesis) speechSynthesis.cancel(); solta(); };
  const pula = n => { const t = tocando; para(); i = Math.max(0, Math.min(P.length - 1, n)); j = 0; if (t) toca(); else avisar(); };
  const minutos = p => Math.max(1, Math.round(p.reduce((s, x) => s + x.l.reduce((a, y) => a + y.t.length, 0), 0) / 840));
  function tela(o) {
    const { h, bt, det, re, monta, liga, mus, setMus, ouvi, abrir } = o, ok = typeof window.speechSynthesis !== 'undefined';
    if (!ok) return null; if (!P || !tocando && !i && !j) { P = roteiro(monta()); if (vozes('pt').length && !vozes('en').length) P.pop(); } // sem voz em inglês, a parte em inglês sairia lida com som de português
    avisar = re; fimOk = ouvi; const at = P[i], x = at.l[j], meio = i > 0 || j > 0;
    if (!abrir && !tocando && !meio) return h('p.ouv-l', null, bt('Ouvir meu dia, ' + minutos(P) + ' min', () => { liga(true); if (mus) musica.liga(); toca(); }, 'q', { id: 'ouT', 'data-u': 'Ouvir meu dia' }));
    return h('section.ouv', { id: 'ouvir' }, h('h2', { 'data-s': 'Ouvir meu dia' }, 'Ouvir meu dia'), !tocando && !meio && h('p', null, 'Hoje, uma ideia para guardar, para onde você está indo, o que melhorar e um resumo em inglês britânico. Cerca de ' + pl(minutos(P), 'minuto', 'minutos') + '.'),
      (tocando || meio) && h('p.ouv-t' + (x.v ? '.r' : ''), { lang: x.en ? 'en' : null }, x.t),
      h('div.row', null, tocando ? bt('Pausar', () => { para(); re(); }, 'p', { id: 'ouT' }) : bt(meio ? 'Continuar' : 'Tocar', () => { liga(true); if (mus) musica.liga(); toca(); }, 'p', { id: 'ouT', 'data-u': 'Ouvir meu dia' }), bt('Velocidade ' + String(vel).replace('.', ','), () => { vel = vel === 1 ? 1.2 : vel === 1.2 ? 1.4 : 1; const t = tocando; if (t) { para(); toca(); } else re(); }, 'q', { id: 'ouV', 'data-u': 'Ouvir: velocidade' }), musica.tem() && bt(mus ? 'Música calma: ligada' : 'Música calma: desligada', () => { setMus(!mus); mus ? musica.desliga() : tocando && (musica.liga(), musica.baixa(true)); re(); }, 'q', { id: 'ouM', 'aria-pressed': String(!!mus), 'data-u': 'Música' }), bt('Fechar', () => { para(); i = j = 0; musica.desliga(); liga(false); re(); }, 'lk', { id: 'ouF' })),
      h('div.ouv-p', { role: 'group', 'aria-label': 'Partes' }, P.map((y, n) => bt(y.n, () => pula(n), 'q', { id: 'ouP' + n, 'aria-pressed': String(n === i && (tocando || meio)), 'data-u': 'Ouvir: parte' }))),
      det('ouvF', 'Tocar quando eu conectar o fone (iPhone)', h('ol', null, ['No iPhone, abra o app Atalhos e toque em Automação, embaixo.', 'Toque no + e escolha Bluetooth. Escolha o seu fone e deixe "Está conectado".', 'Escolha "Executar imediatamente" e toque em Seguinte.', 'Crie um atalho em branco com a ação "Abrir URLs" e cole o endereço abaixo.', 'Conecte o fone: a Central abre nesta tela. Toque em Tocar.'].map(t => h('li', null, t))), h('pre', null, location.origin + '/central/#ouvir'), h('p.g', null, 'O iPhone não deixa um site falar sem um toque, por isso ainda falta esse. Com a tela travada, a voz pode parar: enquanto toca, a Central pede para a tela ficar acesa.')));
  }
  const C = { roteiro, falado, tela, musica, para, minutos };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralOuvir = C;
})(typeof window === 'undefined' ? globalThis : window);

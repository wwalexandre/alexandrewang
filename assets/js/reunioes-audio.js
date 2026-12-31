// Gravador de /reunioes. O áudio é guardado neste aparelho (IndexedDB) em pedaços de 2 segundos: se a página
// fechar no meio, o que foi gravado continua aqui e dá para seguir na mesma gravação. Some sozinho em 25 dias.
(function () {
  'use strict';
  const IDIOMAS = ['pt-BR', 'en-US', 'es-US'];
  const PARTE = 13 * 60, TAXA = 2000, GUARDA = 25 * 864e5, VIVO_MAX = 9 * 6e4; // o serviço separa quem fala em até 15 min por parte
  const WS = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=';
  const mimeLimpo = m => { const t = String(m || '').split(';')[0]; return t === 'audio/mp4' || t === 'audio/x-m4a' ? 'audio/m4a' : t; };

  // ---------- Guardar no aparelho ----------
  let bd;
  const abre = () => bd || (bd = new Promise((ok, ruim) => { const r = indexedDB.open('reunioes', 1); r.onupgradeneeded = () => { r.result.createObjectStore('partes', { keyPath: ['r', 'n'] }); r.result.createObjectStore('pedacos', { keyPath: ['r', 'n', 'i'] }); }; r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; ruim(r.error); }; }));
  const faz = async (loja, modo, f) => { const d = await abre(); return new Promise((ok, ruim) => { const t = d.transaction(loja, modo), q = f(t.objectStore(loja)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ruim(t.error); }); };
  const semRede = () => navigator.onLine === false;
  const daParte = (r, n) => IDBKeyRange.bound([r, n, -1], [r, n, 1e9]), daReuniao = r => IDBKeyRange.bound([r, -1], [r, 1e9]);
  const guarda = {
    parte: p => faz('partes', 'readwrite', s => s.put(p)), partes: r => faz('partes', 'readonly', s => (r ? s.getAll(daReuniao(r)) : s.getAll())),
    pedaco: p => faz('pedacos', 'readwrite', s => s.put(p)),
    async audio(p) { const l = await faz('pedacos', 'readonly', s => s.getAll(daParte(p.r, p.n))); return l.length ? new Blob(l.map(x => x.b), { type: p.mime }) : null; },
    // O áudio inteiro numa parte só, no lugar das partes que já viraram texto
    async troca(r, b, mime) { const em = Math.min(...(await guarda.partes(r)).map(p => p.em)); await guarda.apaga(r); await guarda.pedaco({ r, n: 1, i: 0, b }); await guarda.parte({ r, n: 1, t0: 0, mime, estado: 'ok', em, nuvem: 'aparelho', tudo: 1 }); },
    async apaga(r) { for (const p of await guarda.partes(r)) await faz('pedacos', 'readwrite', s => s.delete(daParte(p.r, p.n))); await faz('partes', 'readwrite', s => s.delete(daReuniao(r))); },
    // Só limpa o que já virou texto há mais de 25 dias. Áudio sem transcrição nunca é apagado sozinho.
    async limpa() {
      const tira = async p => { await faz('pedacos', 'readwrite', s => s.delete(daParte(p.r, p.n))); await faz('partes', 'readwrite', s => s.delete([p.r, p.n])); }, l = (await guarda.partes()).filter(p => p.estado === 'ok').sort((a, b) => a.em - b.em);
      for (const p of l) if (Date.now() - p.em > GUARDA) await tira(p);
      // Aparelho quase cheio: sai primeiro o que também está na nuvem, do mais velho para o mais novo
      const cheio = async () => { const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : {}; return e.quota > 0 && e.usage / e.quota > 0.85; };
      for (const p of l) { if (Date.now() - p.em > GUARDA || p.nuvem !== 1) continue; if (!await cheio()) break; await tira(p); }
    }
  };
  // Cópia das telas para abrir sem internet: lista, textos, cartões e o texto ao vivo ainda não salvo. Fica só neste aparelho
  let bc;
  const abreC = () => bc || (bc = new Promise((ok, ruim) => { const r = indexedDB.open('reunioes-copia', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result); r.onerror = () => { bc = null; ruim(r.error); }; }));
  const fazC = async (modo, f) => { const d = await abreC(); return new Promise((ok, ruim) => { const t = d.transaction('c', modo), q = f(t.objectStore('c')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ruim(t.error); }); };
  const copia = { le: k => fazC('readonly', s => s.get(k)).catch(() => undefined), poe: (k, v) => fazC('readwrite', s => s.put(v, k)).catch(() => {}), tira: k => fazC('readwrite', s => s.delete(k)).catch(() => {}), chaves: () => fazC('readonly', s => s.getAllKeys()).catch(() => []), limpa: () => fazC('readwrite', s => s.clear()).catch(() => {}) };

  // ---------- Legenda ao vivo ----------
  // Só para ler na hora. O texto que fica é o da transcrição completa, que separa quem fala.
  // `recente` guarda o som desde a última frase fechada: se o serviço cair, ele é reenviado e nada do que foi dito some.
  // Duas quedas ou travadas seguidas: a reserva transcreve de 10 em 10 segundos até o serviço voltar.
  const PEDACO = 100, SOBRA = 8, VOZ = 600; // pedaços de 0,1 s
  function legenda({ token, texto: escreve, aviso, reserva }) {
    let ws = null, pronto = false, fim = false, recente = [], base = 0, falhas = 0, troca, religa, mudo = 0, limite = 80, ocupada = false, ligando = false, parcial = '', dito = '', emenda = false, solta = '', L = null, local = false, passa = false, quebrou = false, folga, prova = false, esp = '', provado = 0;
    // `emenda`: a primeira frase depois de uma queda pode repetir o fim da anterior. `solta`: frase guardada sem o serviço ter fechado
    const X = window.ReunioesTexto, fecha = x => { parcial = ''; emenda = false; dito = (dito + ' ' + x).slice(-600); if (x) escreve(x, true); };
    function texto(cru, f) {
      if (f && solta && X.lembra(cru, solta) > 0.7) { solta = ''; return; } // o fechamento atrasado do que já foi guardado
      if (!/\*/.test(cru) && X.virou(parcial, cru)) { solta = parcial; fecha(parcial); }
      const t = X.fala(cru, parcial, f); if (t === null) return; const x = emenda ? X.semRepetir(dito, t) : t; if (f) { solta = ''; return fecha(x); } parcial = x; if (x) escreve(x, false);
    }
    // Sem internet, ou com ela ruim, quem escreve é o motor deste aparelho. Ele recebe tudo o que ficou sem texto e segue dali
    const Q = window.ReunioesLocal, temLocal = () => !!Q && Q.tem() && !quebrou, daqui = (t, f) => { if (prova) { if (f && t) esp = (esp + ' ' + t).trim(); const y = f ? esp : (esp + ' ' + t).trim(); if (y) escreve(emenda ? X.semRepetir(dito, y) : y, false); return; } if (!local) return; const x = emenda ? X.semRepetir(dito, t) : t; if (f) return x ? fecha(x) : void escreve(parcial = '', false); parcial = x; escreve(x, false); };
    // Rede só engasgada: num trecho de até 16 s, o texto do aparelho é provisório e o som fica guardado. Se o serviço volta nesse tempo, ele ouve de novo e escreve por cima
    const firma = () => { if (!prova) return; prova = false; const x = emenda ? X.semRepetir(dito, esp) : esp; esp = ''; if (x) fecha(x); tira(provado); provado = 0; };
    function assume() {
      if (!temLocal() || (!semRede() && recente.length < (falhas ? 25 : 40))) return false;
      clearTimeout(folga); if (!L) try { L = Q.abre({ texto: daqui, erro: () => { firma(); L = null; local = passa = false; quebrou = true; if (!fim) cai(); } }); } catch (e) { quebrou = true; return false; }
      local = true; recente.forEach(L.som); if (semRede()) tira(recente.length); else { prova = true; esp = ''; provado = recente.length; } diz(); return true;
    }
    const diz = () => aviso(semRede() ? 'Sem internet. O texto está saindo deste aparelho, e a versão final melhora quando ela voltar.' : 'Internet ruim. O texto está saindo deste aparelho até ela firmar.');
    const b64 = p => { const u = new Uint8Array(p.buffer); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };
    const tira = n => { if (n > 0) base += recente.splice(0, n).length; };
    const manda = (w, p) => { w.foram++; w.send(JSON.stringify({ realtimeInput: { audio: { data: b64(p), mimeType: 'audio/pcm;rate=16000' } } })); };
    // Depois de um reenvio o serviço fica atrasado e escreve a cerca do dobro da velocidade. Só descarta o som que ele já teve tempo de ouvir
    const ouvido = w => w.de + Math.min(w.foram - Math.ceil((w.bufferedAmount || 0) / 4350), (performance.now() - w.em) / 50); // sem contar o que ficou preso na saída
    const temVoz = p => { for (let i = 0; i < p.length; i += 8) if (p[i] > VOZ || p[i] < -VOZ) return true; return false; };
    async function liga() {
      if (fim || ligando) return; ligando = true; let c; try { c = await token(); } catch (e) { ligando = false; return pronto ? void 0 : cai(); } if (fim) return;
      const w = new WebSocket(WS + encodeURIComponent(c.token)), velho = ws, demora = setTimeout(() => w.close(), 9000); w.binaryType = 'arraybuffer';
      w.onopen = () => w.send(JSON.stringify({ setup: c.setup }));
      w.onmessage = e => {
        let m; try { m = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data)); } catch (x) { return; }
        if (m.setupComplete) {
          clearTimeout(demora); if (fim) return w.close(); if (!local) return entra(w, velho);
          if (prova) { prova = local = false; esp = ''; provado = 0; parcial = ''; L.acaba(); L = null; return entra(w, velho); }
          // O aparelho termina a frase dele antes de passar a vez. O que for dito nesse meio tempo espera e vai para o serviço
          passa = true; L.fecha().then(() => { passa = false; if (fim) return w.close(); if (w.readyState === 1) { local = false; emenda = false; return entra(w, velho); } if (L) { recente.forEach(L.som); tira(recente.length); } }); return;
        }
        const s = m.serverContent || {}, i = s.interimInputTranscription && s.interimInputTranscription.text, t = s.inputTranscription && s.inputTranscription.text;
        if (i || t) { mudo = 0; limite = 80; falhas = 0; } if (i) texto(i, false); if (t) { texto(t, true); tira(Math.floor(ouvido(w)) - SOBRA - base); }
      };
      w.onclose = () => { clearTimeout(demora); if (w === ws) { pronto = false; ws = null; salva(w); cai(); } else if (ligando && ws === velho) { ligando = false; if (!pronto) cai(); } };
    }
    function entra(w, velho) {
      ligando = false; const troquei = velho && velho === ws && velho.readyState === 1; ws = w; pronto = true; mudo = 0; w.foram = 0; w.em = performance.now(); w.de = troquei ? base + recente.length : base; aviso('');
      if (troquei) { velho.send('{"realtimeInput":{"audioStreamEnd":true}}'); setTimeout(() => velho.close(), 4000); } else recente.forEach(p => manda(w, p));
      clearTimeout(troca); troca = setTimeout(liga, VIVO_MAX);
      // Internet firme por um minuto e meio: solta a memória do motor. Se cair de novo, ele volta em 1 ou 2 segundos
      clearTimeout(folga); folga = setTimeout(() => { if (!local && !passa && L) { L.acaba(); L = null; } }, 9e4);
    }
    // Caiu no meio da frase: o que já apareceu fica, e só o som que faltava ouvir vai de novo
    function salva(w) { if (parcial) { texto(parcial, true); tira(Math.floor(ouvido(w)) - SOBRA - base); } emenda = true; }
    function cai() { if (fim) return; clearTimeout(troca); clearTimeout(religa); if (temLocal()) { if (!semRede()) falhas++; diz(); religa = setTimeout(liga, semRede() ? 10000 : Math.min(20000, 1500 * falhas)); return; } if (semRede()) { aviso('Sem internet. A gravação continua neste aparelho, e o que for dito agora entra no texto quando ela voltar.'); religa = setTimeout(liga, 10000); return; } falhas++; aviso(falhas > 1 && reserva ? 'Texto ao vivo na reserva: chega de 10 em 10 segundos. A gravação continua normal.' : falhas > 5 ? 'Texto ao vivo fora do ar agora. A gravação continua normal e o texto sai no fim.' : 'Reconectando o texto ao vivo. A gravação continua normal.'); religa = setTimeout(liga, falhas > 1 && reserva ? Math.min(20000, 6000 * (falhas - 1)) : Math.min(15000, 700 * falhas * falhas)); }
    async function socorro() {
      if (ocupada || pronto || fim || semRede() || falhas < 2 || !reserva || recente.length < PEDACO) return; ocupada = true; const l = recente.slice(0, PEDACO); tira(PEDACO);
      try { if (l.some(temVoz)) { const x = new Float32Array(l.reduce((s, p) => s + p.length, 0)); let k = 0; for (const p of l) for (const v of p) x[k++] = v / 32768; const t = await reserva(x); if (t && !fim) texto(t, true); } }
      catch (e) { /* sem reserva agora: o texto sai no fim */ } finally { ocupada = false; }
    }
    // O aparelho avisa quando a rede cai e volta: não espera o serviço perceber
    const saiu = () => { const w = ws; pronto = false; ws = null; if (w) { w.close(); salva(w); } cai(); }, voltou = () => { if (fim || pronto) return; clearTimeout(religa); falhas = 0; liga(); };
    if (window.addEventListener) { window.addEventListener('offline', saiu); window.addEventListener('online', voltou); }
    liga();
    return {
      som(p) {
        if (fim) return; recente.push(p); if (recente.length > 600) tira(1);
        if (!pronto || ws.readyState !== 1) { if (passa) return; if (local) { L.som(p); if (prova) { provado++; if (semRede() || provado > 160) firma(); return; } return tira(recente.length); } return void (assume() || socorro()); } manda(ws, p);
        // Rede morta sem aviso: o som se acumula sem sair. Três segundos presos e o aparelho assume
        if (ws.bufferedAmount > 130000 && performance.now() - ws.em > 6000) return saiu();
        // Ligado, com voz chegando e nenhum texto: começa de novo. Com música ou ruído, espera cada vez mais
        if (temVoz(p) && ++mudo > limite) { limite = Math.min(1200, limite * 2); const w = ws; pronto = false; ws = null; w.close(); salva(w); cai(); }
      },
      // Na pausa, a frase em andamento já vira texto guardado
      pausa() { firma(); if (local && L && !passa) L.fecha(); },
      para() { firma(); fim = true; clearTimeout(folga); clearTimeout(troca); clearTimeout(religa); if (window.removeEventListener) { window.removeEventListener('offline', saiu); window.removeEventListener('online', voltou); } if (ws && ws.readyState === 1) { ws.send('{"realtimeInput":{"audioStreamEnd":true}}'); const w = ws; setTimeout(() => w.close(), 3000); } if (!L) return Promise.resolve(); const l = L; return (local ? l.fecha() : Promise.resolve()).then(l.acaba); }
    };
  }

  // ---------- Gravador ----------
  const podeSistema = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  async function grava({ r, sistema, nivel, parte, vivo, aviso, de }) {
    if (!window.MediaRecorder || !navigator.mediaDevices) throw new Error('sem-gravador');
    const abertos = []; let tela = null, mic, ctx;
    const solta = () => { abertos.forEach(s => s.getTracks().forEach(t => t.stop())); if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {}); };
    try {
      // A tela vem primeiro: o navegador só deixa escolher logo depois do toque
      if (sistema) { tela = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 2, width: { max: 2560 }, height: { max: 1600 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, systemAudio: 'include', windowAudio: 'system' }).catch(() => { throw new Error('tela'); }); abertos.push(tela); if (!tela.getAudioTracks().length) throw new Error('sem-som'); }
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !!sistema, noiseSuppression: false, autoGainControl: true, channelCount: 1 } }).catch(e => { throw new Error(e.name === 'NotFoundError' ? 'sem-microfone' : 'microfone'); }); abertos.push(mic);
      ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.audioWorklet.addModule('/assets/js/reunioes-pcm.js');
    } catch (e) { solta(); throw e; }
    const no = new AudioWorkletNode(ctx, 'pcm', { numberOfOutputs: 1 }), mudo = ctx.createGain(); mudo.gain.value = 0; no.connect(mudo).connect(ctx.destination);
    const fontes = [ctx.createMediaStreamSource(mic)]; let som = mic, olho = null, ouviu = -1e9; const am = new Float32Array(2048);
    if (tela) { const d = ctx.createMediaStreamDestination(); d.channelCount = 1; fontes.push(ctx.createMediaStreamSource(new MediaStream(tela.getAudioTracks()))); fontes.forEach(f => f.connect(d)); som = d.stream; olho = ctx.createAnalyser(); olho.fftSize = 2048; fontes[1].connect(olho); }
    fontes.forEach(f => f.connect(no));
    ctx.resume().catch(() => {});

    const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    let n = de ? de.n : 0, rec = null, gravado = de ? de.t : 0, desde = 0, pausado = false, acabou = false, tiq, trava = null; const espera = [];
    const tempo = () => gravado + (desde ? (performance.now() - desde) / 1000 : 0);
    function nova() {
      n++; const m = n, t0 = tempo(), x = new MediaRecorder(som, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: /mp4/.test(mime) ? 64000 : 32000 }), p = { r, n: m, t0, mime: mimeLimpo(x.mimeType || mime), estado: 'gravando', em: Date.now() }; let i = 0, cad = guarda.parte(p);
      const grav = f => { cad = cad.then(f).catch(() => aviso('disco')); };
      x.ondataavailable = e => { if (e.data && e.data.size) { const k = i++, fim = tempo(); grav(() => guarda.pedaco({ r, n: m, i: k, b: e.data })); grav(() => guarda.parte({ ...p, fim, em: Date.now() })); } };
      espera.push(new Promise(ok => { x.onstop = () => { const fim = tempo(); grav(() => guarda.parte({ ...p, fim, estado: 'fila', em: Date.now() })); cad.then(() => { parte(m); ok(); }); }; }));
      x.t0 = t0; x.start(TAXA); return x;
    }
    // A parte nova começa antes de a velha parar, para não perder palavra na troca
    const vira = () => { const velho = rec; rec = nova(); velho.stop(); };
    const acorda = async () => { try { if (!acabou && navigator.wakeLock && document.visibilityState === 'visible') trava = await navigator.wakeLock.request('screen'); } catch (e) { /* sem suporte ou bateria fraca */ } };
    // Saindo da tela, guarda na hora o que ainda estava na memória
    const descarrega = () => { if (!acabou && rec && rec.state === 'recording') try { rec.requestData(); } catch (e) { /* já parou */ } };
    const volta = () => { if (document.visibilityState !== 'visible') return descarrega(); if (acabou) return; acorda(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
    // Em pausa nada é guardado nem enviado. Só conta se tem fala, para avisar quem pausou sem querer
    let falou = 0; const naPausa = p => { let a = 0; for (let i = 0; i < p.length; i += 8) a = Math.max(a, Math.abs(p[i])); falou = Math.max(0, falou + (a > VOZ * 2 ? 1 : -0.5)); if (falou > 30) { falou = -600; aviso('falando'); } };
    no.port.onmessage = e => { if (acabou) return; if (pausado) return naPausa(e.data.pcm); if (olho) { olho.getFloatTimeDomainData(am); let q = 0; for (const v of am) q += v * v; if (Math.sqrt(q / am.length) > 0.006) ouviu = performance.now(); } nivel(e.data.nivel, e.data.pcm); if (vivo) vivo.som(e.data.pcm); };
    const caiu = q => () => { if (!acabou) aviso(q); };
    mic.getAudioTracks()[0].onended = caiu('microfone'); mic.getAudioTracks()[0].onmute = caiu('mudo'); mic.getAudioTracks()[0].onunmute = caiu('');
    if (tela) tela.getAudioTracks()[0].onended = caiu('sistema');
    document.addEventListener('visibilitychange', volta); window.addEventListener('pagehide', descarrega);
    const app = window.AppReunioes; if (app) app.gravando(true); // no Android, mantém o microfone ligado com a tela apagada
    const conta = () => { if (app && app.estado) app.estado(pausado, Math.round(tempo())); }; // o aviso do app mostra o mesmo tempo e a mesma pausa
    let destrava = () => {}; if (navigator.locks) navigator.locks.request('gravando-' + r, () => new Promise(ok => { destrava = ok; })).catch(() => {});
    desde = performance.now(); rec = nova(); acorda();
    conta(); tiq = setInterval(() => { if (!pausado && tempo() - rec.t0 >= PARTE) vira(); }, 1000);
    return {
      tempo, pausado: () => pausado,
      // A imagem da tela compartilhada só é usada se a pessoa pede um print ou liga o vídeo da tela
      tela: () => (tela && !acabou ? tela.getVideoTracks()[0] : null), som: () => som,
      // Só dá para saber no computador, onde o som da chamada chega separado do microfone. Enquanto a chamada não fez som nenhum, vale o microfone
      outroCalado: () => !!olho && ouviu > 0 && performance.now() - ouviu > 4000,
      pausa() { if (pausado || acabou) return; gravado = tempo(); desde = 0; pausado = true; falou = 0; rec.pause(); try { rec.requestData(); } catch (e) { /* já guardou */ } nivel(0); if (vivo && vivo.pausa) vivo.pausa(); conta(); },
      continua() { if (!pausado || acabou) return; pausado = false; desde = performance.now(); rec.resume(); conta(); },
      async para() { if (acabou) return tempo(); gravado = tempo(); desde = 0; acabou = true; clearInterval(tiq); const dito = vivo ? Promise.resolve(vivo.para()).catch(() => {}) : null; document.removeEventListener('visibilitychange', volta); window.removeEventListener('pagehide', descarrega); if (trava) trava.release().catch(() => {}); if (rec.state !== 'inactive') rec.stop(); await Promise.all(espera); solta(); await Promise.race([dito, new Promise(ok => setTimeout(ok, 6000))]); destrava(); if (app) app.gravando(false); return gravado; }
    };
  }

  // ---------- Intérprete: ouve e traduz enquanto a pessoa fala ----------
  // Segunda conexão, só com Traduzir ligado. Se ela cair, a gravação e o texto principal seguem, e a tradução por texto assume até ela voltar
  function interprete({ token, ouviu, traduziu, estado }) {
    let ws = null, pronto = false, fim = false, tenta = null, ligando = false, fila = [], falhas = 0, espera = 0, desde = 0; const ja = () => performance.now();
    const b64 = p => { const u = new Uint8Array(p.buffer); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };
    const manda = (w, p) => w.send(JSON.stringify({ realtimeInput: { audio: { data: b64(p), mimeType: 'audio/pcm;rate=16000' } } }));
    function caiu() { if (fim) return; if (desde && ja() - desde > 30000) falhas = 0; falhas++; espera = ja() + Math.min(60000, 1500 * 2 ** (falhas - 1)); if (!pronto) estado(false); }
    async function liga() {
      ligando = true; let c; try { c = await token(); } catch (e) { ligando = false; return caiu(); } if (fim) return;
      const w = tenta = new WebSocket(WS + encodeURIComponent(c.token)), demora = setTimeout(() => w.close(), 9000); w.binaryType = 'arraybuffer';
      w.onopen = () => w.send(JSON.stringify({ setup: c.setup }));
      w.onmessage = e => {
        let m; try { m = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data)); } catch (x) { return; }
        if (m.setupComplete) { clearTimeout(demora); ligando = false; if (fim) return w.close(); const velho = ws, novo = !pronto; ws = w; pronto = true; desde = ja(); if (velho && velho.readyState === 1) { velho.send('{"realtimeInput":{"audioStreamEnd":true}}'); setTimeout(() => velho.close(), 5000); } if (novo) estado(true); fila.splice(0).forEach(p => manda(w, p)); return; }
        const s = m.serverContent || {}, o = s.inputTranscription, t = s.outputTranscription; if (fim) return; if (o && o.text) ouviu(o.text, o.languageCode, ja()); if (t && t.text) traduziu(t.text, ja());
      };
      w.onclose = () => { clearTimeout(demora); if (w === ws) { ws = null; pronto = false; caiu(); } else if (ligando && w === tenta) { ligando = false; caiu(); } };
    }
    return {
      som(p) {
        if (fim) return; if (!pronto) { fila.push(p); if (fila.length > 50) fila.shift(); if (!ligando && ja() >= espera) liga(); return; }
        if (ws.readyState !== 1 || ws.bufferedAmount > 130000) { fila.push(p); return ws.close(); } manda(ws, p);
        if (!ligando && ja() - desde > VIVO_MAX && ja() >= espera) liga(); // troca antes de o serviço encerrar a sessão
      },
      para() { fim = true; fila = []; if (ws) ws.close(); if (tenta && tenta !== ws) tenta.close(); }
    };
  }

  // Só ouve e escreve, para o treino: nada é guardado
  async function escuta({ token, texto, aviso, nivel, reserva }) {
    let mic, ctx; const solta = () => { if (mic) mic.getTracks().forEach(t => t.stop()); if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {}); };
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: false, autoGainControl: true, channelCount: 1 } }).catch(e => { throw new Error(e.name === 'NotFoundError' ? 'sem-microfone' : 'microfone'); }); ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.audioWorklet.addModule('/assets/js/reunioes-pcm.js'); } catch (e) { solta(); throw e; }
    const no = new AudioWorkletNode(ctx, 'pcm', { numberOfOutputs: 1 }), mudo = ctx.createGain(), l = legenda({ token, texto, aviso, reserva }); mudo.gain.value = 0; no.connect(mudo).connect(ctx.destination); ctx.createMediaStreamSource(mic).connect(no); ctx.resume().catch(() => {});
    no.port.onmessage = e => { nivel(e.data.nivel); l.som(e.data.pcm); };
    return { para() { l.para(); solta(); } };
  }

  // ---------- Importar um arquivo ----------
  async function importa(r, arq, extra) {
    let b; try { b = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await arq.arrayBuffer()); } catch (e) { throw new Error('arquivo'); }
    const c = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), tam = PARTE * 16000; let n = 0;
    for (let i = 0; i < b.length; i += tam) {
      const am = c[0].slice(i, i + tam); if (c[1]) { const d = c[1].subarray(i, i + tam); for (let k = 0; k < am.length; k++) am[k] = (am[k] + d[k]) / 2; }
      n++; await guarda.pedaco({ r, n, i: 0, b: new Blob([window.ReunioesTexto.wav(am)], { type: 'audio/wav' }) }); await guarda.parte({ r, n, t0: i / 16000, mime: 'audio/wav', estado: 'fila', em: Date.now(), ...extra });
    }
    return b.duration;
  }

  // ---------- Transcrever uma parte ----------
  // Fila de serviços: o primeiro que responder vale. Quem falha descansa 10 minutos, para a próxima parte não esperar de novo.
  let semPasse = false; const descansa = {}, PASSA = 4.2e6, CORTE = 120;
  // A função da Vercel aceita até 4,4 MB. Áudio maior vira WAV de 2 em 2 minutos
  async function pedacos(audio, mime, dur) {
    if (audio.size <= PASSA) return [{ b: audio, mime, t: 0, d: dur }];
    const b = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await audio.arrayBuffer()), c = b.getChannelData(0), l = [];
    for (let i = 0; i < c.length; i += CORTE * 16000) { const x = c.subarray(i, i + CORTE * 16000); l.push({ b: new Blob([window.ReunioesTexto.wav(x)]), mime: 'audio/wav', t: i / 16000, d: x.length / 16000 }); } return l;
  }
  async function transcreve({ audio, mime, dur, vocab, liga, api, manda, pista, curto, espera = 4000 }) {
    let uri = '', erro = null; const fila = [];
    const google = via => async () => {
      if (!uri) { const { url } = await api('subir', { mime, tamanho: audio.size }), e = await fetch(url, { method: 'POST', headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: audio }); if (!e.ok) throw new Error('servico'); uri = (await e.json()).file.uri; }
      return (await api('transcrever', { uri, mime, vocab, via, idiomas: IDIOMAS })).falas;
    };
    // Em pedaços, a contagem de pessoas recomeça a cada um
    const porPedaco = async f => { const o = []; let c = 0; for (const p of await pedacos(audio, mime, dur)) { o.push(...(await f(p)).map(x => ({ ...x, p: String(+x.p + c * 20), t: Math.round((x.t + p.t) * 10) / 10 }))); c++; } return o; };
    const deepgram = async () => {
      let token = ''; if (!semPasse) try { token = (await api('deepgram')).token; } catch (e) { if (e.message !== 'servico') throw e; semPasse = true; }
      if (!token) return porPedaco(async p => (await manda(p, { acao: 'deepgram' }, vocab.slice(0, 60))).falas);
      const q = new URLSearchParams({ model: 'nova-3', language: 'multi', smart_format: 'true', diarize_model: 'latest', utterances: 'true', mip_opt_out: 'true' }); vocab.slice(0, 60).forEach(v => q.append('keyterm', v));
      const x = await fetch('https://api.deepgram.com/v1/listen?' + q, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': mime === 'audio/m4a' ? 'audio/mp4' : mime }, body: audio }); if (!x.ok) throw new Error(x.status === 402 || x.status === 429 ? 'cota' : 'servico');
      return (((await x.json()).results || {}).utterances || []).map(u => ({ p: String(u.speaker || 0), t: Math.round(u.start * 10) / 10, d: Math.round((u.end - u.start) * 10) / 10, x: u.transcript })).filter(f => f.x);
    };
    const reserva = async () => { const o = []; for (const p of await pedacos(audio, mime, dur)) o.push(...(await manda(p)).falas.map(f => ({ ...f, t: Math.round((f.t + p.t) * 10) / 10 }))); return o; };
    // A AssemblyAI responde em minutos: manda, espera e pergunta. Até 4 minutos por pedaço
    const assembly = async () => {
      return porPedaco(async p => {
        const { audio: onde } = await manda(p, { acao: 'assembly' }), { tarefa } = await api('assembly', { audio: onde, vocab }), ate = Date.now() + 24e4; let j = {};
        while (!j.pronta) { if (Date.now() > ate) throw new Error('tempo'); await new Promise(r => setTimeout(r, espera)); j = await api('assembly', { tarefa }); }
        return j.falas;
      });
    };
    if (liga.google) fila.push(['g0', google(0)], ['g2', google(2)], ['g1', google(1)]); if (liga.deepgram) fila.push(['dg', deepgram]); if (liga.reserva) fila.push(['rs', reserva]); if (liga.assembly) fila.push(['aa', assembly]);
    if (curto) fila.splice(0, 9, ...(liga.google ? [['c2', google(2)]] : []), ...(liga.reserva ? [['cr', reserva]] : [])); // reserva do texto ao vivo: não gasta a cota da versão final
    // Todos descansando: tenta a fila inteira mesmo assim
    const livres = fila.filter(([k]) => !(descansa[k] > Date.now()));
    for (const [k, f] of livres.length ? livres : fila) {
      try {
        // Serviço cheio costuma voltar em segundos: o melhor modelo ganha uma segunda chance antes de cair para outro
        let falas = window.ReunioesTexto.ajusta(await f().catch(async e => { if (e.message !== 'servico' || k !== 'g0') throw e; await new Promise(r => setTimeout(r, espera)); return f(); }), dur); delete descansa[k];
        // Em conversa com vários idiomas, um modelo pode pular trechos. Se o texto ao vivo ouviu algo no vazio, outro modelo completa
        const vazios = /^g[01]$/.test(k) ? window.ReunioesTexto.vazios(falas, dur, k === 'g1' ? null : pista || []) : [];
        if (vazios.length) try { falas = window.ReunioesTexto.completa(falas, window.ReunioesTexto.ajusta(await google(2)(), dur), vazios); } catch (e) { /* fica o que já veio */ }
        return { falas, uri, via: k };
      }
      catch (e) { if (/^(sessao|rede|dono|id|banco)$/.test(e.message) || !navigator.onLine) throw e; if (e.message !== 'audio') descansa[k] = Date.now() + (e.message === 'cota' ? 6e5 : 3e4); erro = e.message in { cota: 1, tempo: 1, audio: 1 } ? e : erro || e; }
    }
    throw erro || new Error('desligado');
  }
  window.ReunioesAudio = { IDIOMAS, guarda, copia, grava, escuta, legenda, interprete, importa, transcreve, podeSistema };
})();

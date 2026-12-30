// Vídeo da tela: grava num arquivo do próprio computador. Nada daqui sobe para a nuvem.
// Enquanto grava, os pedaços ficam guardados no navegador. Se a página cair, o vídeo até ali é recuperado na volta.
(function () {
  'use strict';
  const PASTA = 'Gravações de reunião', BANCO = 'reunioes-video', FPS = 5, LARGO = 1920, ALTO = 1200, TAXA = 5000, CHAVE = 10000, VBPS = 600000, ABPS = 48000, DIA = 864e5;
  const sono = ms => new Promise(ok => setTimeout(ok, ms));
  // Nome padrão: dia, hora e assunto. Fora da pasta própria, o começo diz o que é
  function nome({ dia, hora, titulo, v, fim }, solto) {
    const t = String(titulo || '').replace(/^Reunião de \d.*$/, 'Reunião').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80).replace(/[. ]+$/, '');
    return (solto ? 'Gravação de reunião ' : '') + dia + ' ' + String(hora).replace(':', 'h') + (t ? ' ' + t : '') + (v > 1 ? ' parte ' + v : '') + fim;
  }
  // Tamanho do vídeo: cabe em Full HD, sem esticar, sempre par, porque o MP4 não aceita lado ímpar
  function medida(w, h) { const k = Math.min(1, LARGO / w, ALTO / h), par = x => Math.max(2, Math.round(x * k / 2) * 2); return { w: par(w), h: par(h) }; }
  // Janela ou aba pode crescer no meio da reunião: o quadro já nasce do tamanho da tela, para a letra não ficar pequena
  const quadroDe = (s, t) => (/window|browser/.test(s.displaySurface || '') ? medida(Math.max(s.width || 0, t.w), Math.max(s.height || 0, t.h)) : medida(s.width || LARGO, s.height || 1080));
  // Onde a imagem entra no quadro fixo: inteira e no meio, mesmo que a janela mude de tamanho
  function encaixa(w, h, W, H) { const k = Math.min(1, W / w, H / h), a = Math.round(w * k), b = Math.round(h * k); return { x: Math.round((W - a) / 2), y: Math.round((H - b) / 2), w: a, h: b }; }

  // O navegador grava o MP4 em fatias e sem dizer a duração: o Windows abre, mas não deixa avançar. Aqui o índice é refeito no fim do arquivo.
  // Imagem e som passam intactos. Fatia cortada por uma queda fica de fora. Qualquer coisa inesperada devolve null, e o arquivo vai como veio
  async function arruma(blob) {
    const lePed = async (a, n) => new DataView(await blob.slice(a, a + n).arrayBuffer()), tipo = (d, a) => String.fromCharCode(d.getUint8(a + 4), d.getUint8(a + 5), d.getUint8(a + 6), d.getUint8(a + 7)), DENTRO = /^(moov|trak|mdia|minf|stbl|moof|traf)$/;
    const u32 = (...l) => { const b = new Uint8Array(l.length * 4), d = new DataView(b.buffer); l.forEach((x, i) => d.setUint32(i * 4, x)); return b; }, grande = l => { const b = new Uint8Array(l.length * 4), d = new DataView(b.buffer); for (let i = 0; i < l.length; i++) d.setUint32(i * 4, l[i]); return b; };
    const caixa = (t, ...p) => { let n = 8; for (const x of p) n += x.length; const b = new Uint8Array(n); new DataView(b.buffer).setUint32(0, n); for (let i = 0; i < 4; i++) b[4 + i] = t.charCodeAt(i); let k = 8; for (const x of p) { b.set(x, k); k += x.length; } return b; };
    function* filhos(d, a, z) { while (a + 8 <= z) { const n = d.getUint32(a); if (n < 8 || a + n > z) throw new Error('caixa'); yield { t: tipo(d, a), a, n }; a += n; } }
    try {
      const saem = [], T = {}; let pos = 0, novo = 0, moov = null, moof = null;
      while (pos + 8 <= blob.size) {
        const c = await lePed(pos, 16); let n = c.getUint32(0); const t = tipo(c, 0); if (n === 1) n = Number(c.getBigUint64(8)); if (n < 8 || pos + n > blob.size) break;
        if (t === 'ftyp') { saem.push(blob.slice(pos, pos + n)); novo += n; } else if (t === 'moov') moov = await lePed(pos, n); else if (t === 'moof') moof = { d: await lePed(pos, n), a: pos, n };
        else if (t === 'mdat' && moof) {
          for (const f of filhos(moof.d, 8, moof.n)) if (f.t === 'traf') {
            const d = moof.d; let id = 0, base = 0, dd = 0, ds = 0, df = 0;
            for (const x of filhos(d, f.a + 8, f.a + f.n)) {
              const fl = d.getUint32(x.a + 8) & 0xffffff; let k = x.a + 12;
              if (x.t === 'tfhd') { if (fl & 1 || !(fl & 0x20000)) return null; id = d.getUint32(k); k += 4; if (fl & 2) k += 4; if (fl & 8) { dd = d.getUint32(k); k += 4; } if (fl & 16) { ds = d.getUint32(k); k += 4; } if (fl & 32) df = d.getUint32(k); }
              else if (x.t === 'tfdt') base = d.getUint8(x.a + 8) ? Number(d.getBigUint64(k)) : d.getUint32(k);
              else if (x.t === 'trun') {
                if (!(fl & 1) || fl & 0x800) return null; const q = T[id] || (T[id] = { tam: [], dur: [], chave: [], onde: [], quantos: [], fim: 0 }), n0 = d.getUint32(k), desl = d.getInt32(k + 4); k += 8; let pri = null; if (fl & 4) { pri = d.getUint32(k); k += 4; } if (!n0) continue;
                if (q.dur.length && base > q.fim) { q.dur[q.dur.length - 1] += base - q.fim; q.fim = base; }
                q.onde.push(novo + (moof.a + desl - pos)); q.quantos.push(n0);
                for (let i = 0; i < n0; i++) { let D = dd, S = ds, F = i === 0 && pri !== null ? pri : df; if (fl & 0x100) { D = d.getUint32(k); k += 4; } if (fl & 0x200) { S = d.getUint32(k); k += 4; } if (fl & 0x400) { F = d.getUint32(k); k += 4; } q.dur.push(D); q.tam.push(S); q.fim += D; base += D; if (!(F & 0x10000)) q.chave.push(q.tam.length); }
              }
            }
          }
          saem.push(blob.slice(pos, pos + n)); novo += n; moof = null;
        }
        pos += n;
      }
      if (!moov || !Object.keys(T).length) return null;
      const O = new Uint8Array(moov.buffer), corta = (a, n) => O.slice(a, a + n), escala = moov => { for (const x of filhos(moov, 8, moov.byteLength)) if (x.t === 'mvhd') return moov.getUint32(x.a + (moov.getUint8(x.a + 8) ? 28 : 20)); return 1000; }, E = escala(moov);
      // A duração fica em lugar diferente em cada caixa, e muda se ela usa datas de 32 ou 64 bits
      const comDur = (x, v, tk) => { const b = corta(x.a, x.n), d = new DataView(b.buffer), l = d.getUint8(8); if (l) d.setBigUint64(8 + (tk ? 28 : 24), BigInt(Math.round(v))); else d.setUint32(8 + (tk ? 20 : 16), Math.round(v)); return b; };
      const tabelas = q => { const tt = []; for (const D of q.dur) { if (tt.length && tt[tt.length - 1] === D) tt[tt.length - 2]++; else tt.push(1, D); } const sc = []; q.quantos.forEach((m, i) => { if (!sc.length || sc[sc.length - 2] !== m) sc.push(i + 1, m, 1); }); const on = new Uint8Array(q.onde.length * 8), od = new DataView(on.buffer); q.onde.forEach((x, i) => od.setBigUint64(i * 8, BigInt(x)));
        return [caixa('stts', u32(0, tt.length / 2), grande(tt)), ...(q.chave.length < q.tam.length ? [caixa('stss', u32(0, q.chave.length), grande(q.chave))] : []), caixa('stsc', u32(0, sc.length / 3), grande(sc)), caixa('stsz', u32(0, 0, q.tam.length), grande(q.tam)), caixa('co64', u32(0, q.onde.length), on)]; };
      let maior = 0; const esc = {}; for (const x of filhos(moov, 8, moov.byteLength)) if (x.t === 'trak') { let id = 0; for (const y of filhos(moov, x.a + 8, x.a + x.n)) { if (y.t === 'tkhd') id = moov.getUint32(y.a + (moov.getUint8(y.a + 8) ? 28 : 20)); if (y.t === 'mdia') for (const w of filhos(moov, y.a + 8, y.a + y.n)) if (w.t === 'mdhd') esc[id] = moov.getUint32(w.a + (moov.getUint8(w.a + 8) ? 28 : 20)); } if (T[id]) maior = Math.max(maior, T[id].fim / esc[id]); }
      const refaz = (x, id) => { const p = []; for (const y of filhos(moov, x.a + 8, x.a + x.n)) {
        if (y.t === 'mvex' || /^(stts|stsc|stsz|stco|co64|stss)$/.test(y.t)) continue; if (y.t === 'tkhd') id = moov.getUint32(y.a + (moov.getUint8(y.a + 8) ? 28 : 20));
        if (y.t === 'mvhd') p.push(comDur(y, maior * E)); else if (y.t === 'tkhd') p.push(comDur(y, T[id] ? T[id].fim / esc[id] * E : 0, true)); else if (y.t === 'mdhd') p.push(comDur(y, T[id] ? T[id].fim : 0));
        else if (y.t === 'trak') { let i = 0; for (const w of filhos(moov, y.a + 8, y.a + y.n)) if (w.t === 'tkhd') i = moov.getUint32(w.a + (moov.getUint8(w.a + 8) ? 28 : 20)); if (T[i]) p.push(refaz(y, i)); } else p.push(DENTRO.test(y.t) ? refaz(y, id) : corta(y.a, y.n)); }
        if (x.t === 'stbl') p.push(...tabelas(T[id])); return caixa(x.t, ...p); };
      return new Blob([...saem, refaz({ t: 'moov', a: 0, n: moov.byteLength })], { type: 'video/mp4' });
    } catch (e) { return null; }
  }

  function monta({ h, bt, st, quadro, mudou, dataHora }) {
    let bd, dir, todos = [], atual = null, livreJa = Promise.resolve();
    const abre = () => bd || (bd = new Promise((ok, ruim) => { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => { r.result.createObjectStore('v', { keyPath: ['r', 'v'] }); r.result.createObjectStore('b'); r.result.createObjectStore('c'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; ruim(r.error); }; }));
    const faz = async (loja, modo, f) => { const d = await abre(); return new Promise((ok, ruim) => { const t = d.transaction(loja, modo), q = f(t.objectStore(loja)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ruim(t.error || new Error('disco')); }); };
    const faixa = p => IDBKeyRange.bound([p.r, p.v, 0], [p.r, p.v, 1e9]), anota = async p => { await faz('v', 'readwrite', s => s.put(p)); todos = todos.filter(x => !(x.r === p.r && x.v === p.v)).concat(p); };
    const solta = p => faz('b', 'readwrite', s => s.delete(faixa(p)));
    const mime = () => window.MediaRecorder && ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    const pode = () => !!(window.MediaStreamTrackProcessor && window.MediaStreamTrackGenerator && window.OffscreenCanvas && window.indexedDB && mime());

    // ---------- Pasta ----------
    // O site não alcança Downloads sozinho: a pessoa mostra a pasta uma vez e o navegador lembra dela
    const podePasta = () => typeof window.showDirectoryPicker === 'function';
    async function escolhe() {
      let d; try { d = await window.showDirectoryPicker({ id: 'gravacoes', mode: 'readwrite', startIn: 'downloads' }); } catch (e) { if (e.name !== 'AbortError') st('O navegador não deixou usar essa pasta. O vídeo vai para Downloads.', true); return false; }
      try { if (d.name.normalize('NFC') !== PASTA) d = await d.getDirectoryHandle(PASTA, { create: true }); await faz('c', 'readwrite', s => s.put(d, 'pasta')); dir = d; } catch (e) { st('Não consegui criar a pasta ali. Escolha outro lugar.', true); return false; }
      st('Pronto. Os vídeos vão para a pasta ' + PASTA + '.'); mudou(); for (const p of todos.filter(x => x.estado === 'espera')) salva(p); return true;
    }
    // Pedir a permissão de novo só funciona logo depois de um toque
    async function permite(toque) { if (!dir) return false; try { const q = { mode: 'readwrite' }; return (await dir.queryPermission(q)) === 'granted' || (!!toque && (await dir.requestPermission(q)) === 'granted'); } catch (e) { return false; } }
    async function livre(n) { const i = n.lastIndexOf('.'); for (let k = 1; k < 50; k++) { const x = k < 2 ? n : n.slice(0, i) + ' (' + k + ')' + n.slice(i); try { await dir.getFileHandle(x); } catch (e) { if (e.name === 'NotFoundError') return x; throw e; } } return n; }

    // ---------- Salvar ----------
    const salvando = new Set();
    async function salva(p, toque) {
      const id = p.r + p.v; if (salvando.has(id)) return; salvando.add(id);
      try {
        const ok = await permite(toque), l = await faz('b', 'readonly', s => s.getAll(faixa(p))), cru = new Blob(l, { type: p.mime.split(';')[0] }), fim = /mp4/.test(p.mime) ? '.mp4' : '.webm', b = (fim === '.mp4' && await arruma(cru)) || cru;
        if (b.size < 2000) { await solta(p); await faz('v', 'readwrite', s => s.delete([p.r, p.v])); todos = todos.filter(x => x !== p && !(x.r === p.r && x.v === p.v)); return; }
        if (dir && !ok) return await anota({ ...p, estado: 'espera', tam: b.size });
        if (dir) try {
          const n = await livre(nome({ ...p, fim })), f = await dir.getFileHandle(n, { create: true }), w = await f.createWritable(); await b.stream().pipeTo(w);
          if ((await f.getFile()).size !== b.size) throw new Error('tamanho'); await anota({ ...p, estado: 'salvo', nome: n, tam: b.size, em: Date.now() }); await solta(p); st('Vídeo salvo na pasta ' + PASTA + '.'); return;
        } catch (e) { st('Não consegui gravar na pasta. O vídeo vai para Downloads.', true); }
        // Sem a pasta, desce como um download comum. A cópia daqui fica por um dia, porque o site não sabe se o download terminou
        const n = nome({ ...p, fim }, true), a = h('a', { href: URL.createObjectURL(b), download: n }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e5); await anota({ ...p, estado: 'baixado', nome: n, tam: b.size, em: Date.now() });
      } catch (e) { await anota({ ...p, estado: 'espera' }).catch(() => {}); st('O vídeo ainda está guardado no navegador. Abra a reunião e toque em Salvar o vídeo.', true); } finally { salvando.delete(id); mudou(); }
    }

    // ---------- Gravar ----------
    async function liga({ r, titulo, inicio, tela, som }) {
      if (atual || !pode() || !tela || tela.readyState !== 'live') return false;
      const g = atual = { r, tela, fim: false }, quando = dataHora(new Date(inicio)); mudou();
      try {
        const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : {}; if (e.quota && e.quota - e.usage < 5e8) throw new Error('disco');
        await tela.applyConstraints({ frameRate: { max: FPS }, width: { max: 2560 }, height: { max: 1600 } }).catch(() => {});
        const m = quadroDe(tela.getSettings(), { w: screen.width * devicePixelRatio, h: screen.height * devicePixelRatio }), c = new OffscreenCanvas(m.w, m.h), x = c.getContext('2d', { alpha: false }), saida = new window.MediaStreamTrackGenerator({ kind: 'video' }), w = saida.writable.getWriter(); let ult = 0, emUso = false, veio; const primeira = new Promise(ok => { veio = ok; });
        const pinta = f => { const a = f.displayWidth || f.width, b = f.displayHeight || f.height, k = encaixa(a, b, m.w, m.h); if (k.w < m.w || k.h < m.h) { x.fillStyle = '#000'; x.fillRect(0, 0, m.w, m.h); } x.drawImage(f, k.x, k.y, k.w, k.h); };
        const manda = async () => { if (g.fim || emUso) return; emUso = true; ult = performance.now(); const f = new VideoFrame(c, { timestamp: Math.round(ult * 1000) }); try { await w.write(f); } catch (y) { f.close(); } finally { emUso = false; } };
        g.le = new window.MediaStreamTrackProcessor({ track: tela, maxBufferSize: 1 }).readable.getReader();
        (async () => { for (;;) { const { done, value: f } = await g.le.read(); if (done) return; try { if (!g.rec) { pinta(f); veio(); } else if (!g.fim && performance.now() - ult > 900 / FPS) { pinta(f); manda(); } else if (!g.fim) pinta(f); } finally { f.close(); } } })().catch(() => {});
        // Tela parada pode não mandar nada até mudar: pega a imagem por outro caminho e não espera mais que isto
        quadro(tela).then(q => { if (!g.rec) { pinta(q); veio(); } if (q.close) q.close(); }).catch(() => {}); await Promise.race([primeira, sono(1500)]); if (g.fim) throw new Error('parou');
        g.tq = setInterval(() => { if (performance.now() - ult > 900) manda(); }, 1000); // tela parada não manda imagem nova: repete a última
        const v = 1 + Math.max(0, ...todos.filter(p => p.r === r).map(p => p.v)), t = mime(), rec = g.rec = new MediaRecorder(new MediaStream([saida, ...som.getAudioTracks()]), { mimeType: t, videoBitsPerSecond: VBPS, audioBitsPerSecond: ABPS, videoKeyFrameIntervalDuration: CHAVE });
        const p = g.p = { r, v, titulo, dia: quando.dia, hora: quando.hora, mime: rec.mimeType || t, estado: 'gravando', em: Date.now() }; let i = 0, cad = anota(p); g.solta = () => {}; if (navigator.locks) navigator.locks.request('video-' + r + '-' + v, () => new Promise(ok => { g.solta = ok; })).catch(() => {});
        rec.ondataavailable = d => { if (!d.data || !d.data.size) return; const k = i++; cad = cad.then(() => faz('b', 'readwrite', s => s.put(d.data, [r, v, k]))).catch(() => { if (!g.fim) desliga('Sem espaço para o vídeo. O áudio continua gravando.'); }); };
        g.acabou = new Promise(ok => { rec.onstop = () => cad.then(ok, ok); }); rec.onerror = () => desliga('O vídeo parou. O áudio continua gravando.');
        g.caiu = () => desliga('A tela parou de ser compartilhada. O vídeo até aqui foi guardado.'); tela.addEventListener('ended', g.caiu);
        rec.start(TAXA); await manda(); if (g.pausar) rec.pause(); g.saida = saida; mudou(); return true;
      } catch (e) { clearInterval(g.tq); if (g.le) g.le.cancel().catch(() => {}); if (atual === g) atual = null; if (e.message !== 'parou') st(e.message === 'disco' ? 'Pouco espaço no computador para o vídeo. O áudio está gravando.' : 'O vídeo da tela não começou. O áudio está gravando.', true); mudou(); return false; }
    }
    // Fecha o arquivo e salva. O áudio e a transcrição não esperam por isto
    function desliga(porque, toque) {
      const g = atual; if (!g || g.fim) return livreJa; if (!g.rec) { g.fim = true; atual = null; mudou(); return livreJa; } g.fim = true; atual = null; const pede = toque ? permite(true) : null; clearInterval(g.tq); g.tela.removeEventListener('ended', g.caiu);
      const para = () => { if (g.rec.state !== 'inactive') { if (g.rec.state === 'paused') g.rec.resume(); g.rec.stop(); } return g.acabou; }; if (porque) st(porque, true); mudou();
      return livreJa = (async () => { await para(); g.le.cancel().catch(() => {}); g.saida.stop(); g.solta(); const p = { ...g.p, estado: 'fila' }; await anota(p); await pede; await salva(p); })().catch(() => {});
    }
    const pausa = () => { if (!atual) return; if (atual.rec && atual.rec.state === 'recording') atual.rec.pause(); else atual.pausar = true; }, continua = () => { if (!atual) return; atual.pausar = false; if (atual.rec && atual.rec.state === 'paused') atual.rec.resume(); };

    // ---------- Volta depois de uma queda, e limpeza ----------
    async function preso(p) { if (!navigator.locks) return false; return (await navigator.locks.query()).held.some(x => x.name === 'video-' + p.r + '-' + p.v); }
    async function retoma() {
      dir = await faz('c', 'readonly', s => s.get('pasta')).catch(() => undefined); todos = (await faz('v', 'readonly', s => s.getAll()).catch(() => [])) || [];
      for (const p of todos.slice()) {
        if (p.estado === 'baixado' && Date.now() - p.em > DIA) { await solta(p); await anota({ ...p, estado: 'foi' }); continue; }
        if (!/^(gravando|fila|espera)$/.test(p.estado) || (atual && atual.p === p) || await preso(p)) continue;
        if (dir && await permite()) await salva({ ...p, estado: 'fila' }); else await anota({ ...p, estado: 'espera' });
      }
      mudou();
    }
    async function apaga(r) { for (const p of todos.filter(x => x.r === r)) { await solta(p); await faz('v', 'readwrite', s => s.delete([p.r, p.v])); } todos = todos.filter(x => x.r !== r); }

    // ---------- Tela ----------
    const megas = n => (n >= 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB');
    async function assiste(p, onde) { if (!await permite(true)) return st('O navegador não liberou a pasta. O vídeo continua lá.', true); try { const f = await (await dir.getFileHandle(p.nome)).getFile(); onde.replaceChildren(h('video', { controls: true, src: URL.createObjectURL(f), 'aria-label': 'Vídeo da tela' })); onde.firstChild.play().catch(() => {}); } catch (e) { st('Esse vídeo não está mais na pasta.', true); } }
    function linha(r) {
      const l = todos.filter(p => p.r === r && /^(salvo|baixado|espera)$/.test(p.estado)).sort((a, b) => a.v - b.v); if (!l.length) return null;
      return h('section.filme', null, h('h2', null, 'Vídeo da tela'), l.map(p => { const onde = h('div', null); return h('div', null, h('p', null, p.estado === 'espera' ? 'Guardado no navegador, ainda fora da pasta. ' : [h('b', null, p.nome), h('small', null, (p.estado === 'salvo' ? 'Pasta ' + PASTA : 'Downloads') + ' deste computador, ' + megas(p.tam))]), p.estado === 'salvo' ? bt('Assistir', () => assiste(p, onde), 'q') : bt(p.estado === 'espera' ? 'Salvar o vídeo' : 'Baixar de novo', () => salva(p, true), p.estado === 'espera' ? 'rec' : 'q'), onde); }));
    }
    const aviso = () => { const l = todos.filter(p => p.estado === 'espera'); return l.length > 0 && !atual && h('section.parou', { role: 'status' }, h('h2', null, l.length > 1 ? l.length + ' vídeos ainda não foram para a pasta' : 'Um vídeo ainda não foi para a pasta'), h('p', null, l.map(p => p.titulo).join(', ') + '.'), h('div.row', null, bt('Salvar no computador', async () => { for (const p of l) await salva(p, true); }, 'rec'))); };
    const botaoPasta = () => podePasta() && bt(dir ? 'Trocar a pasta' : 'Escolher a pasta', escolhe, 'q');
    return { pode, liga, desliga, pausa, continua, retoma, apaga, linha, aviso, botaoPasta, escolhe, podePasta, tem: () => !!dir, ligado: () => !!atual && !atual.fim, espera: () => livreJa, PASTA };
  }
  const tudo = { monta, nome, medida, encaixa, quadroDe, arruma, PASTA }; if (typeof module === 'object' && module.exports) module.exports = tudo; else window.ReunioesVideo = tudo;
})();

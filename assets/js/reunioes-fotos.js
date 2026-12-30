// Imagens das notas: colar um print ou escolher uma foto. A imagem é reduzida no aparelho, fica guardada nele na hora
// e sobe para um balde fechado, que só o dono logado abre. Sem internet, sobe quando ela voltar.
// A IA lê cada imagem uma vez, e o texto lido entra no resumo e nas respostas. No computador, o print sai da tela compartilhada.
(function () {
  'use strict';
  const BALDE = 'reunioes-fotos', PIXELS = 6e6, LADO = 8000, MAX = 3e6, K = 'f:', KX = 'fx:', KT = 'ft:';
  // Do nome do arquivo saem a reunião, o segundo da gravação em que a imagem entrou (se estava gravando) e a hora
  const nome = (r, s, em) => r + '_' + (s == null ? '' : Math.round(s)) + '_' + em + '.jpg';
  const leNome = x => { const m = /^([0-9a-f-]{36})_(\d*)_(\d{13})\.jpg$/.exec(x); return m ? { r: m[1], s: m[2] === '' ? null : +m[2], em: +m[3] } : null; };
  // Reduz pela área, e não pela altura: print comprido de conversa continua legível
  const medida = (w, a) => { const k = Math.min(1, Math.sqrt(PIXELS / (w * a)), LADO / Math.max(w, a)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(a * k))]; };
  // Redesenhar também tira os dados escondidos da foto, como o lugar onde ela foi feita
  async function reduz(arq) {
    const b = await createImageBitmap(arq); let [w, a] = medida(b.width, b.height);
    for (const q of [0.88, 0.75, 0.6]) { const c = document.createElement('canvas'); c.width = w; c.height = a; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, a); x.drawImage(b, 0, 0, w, a); const j = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q)); if (j && j.size <= MAX) { b.close(); return j; } w = Math.round(w * 0.8); a = Math.round(a * 0.8); }
    throw new Error('grande');
  }

  function monta({ h, bt, sb, dono, copia, st, semNet, relogio, segundo, ler, textos, grava, podeLer, refaz, tela, podeTela, pausa = 4000 }) {
    const balde = () => sb.storage.from(BALDE), areas = new Map(); let ocupado = false, mais = false, ultimo = 0;
    const comeco = async p => (await copia.chaves()).filter(k => typeof k === 'string' && k.startsWith(p)).map(k => k.slice(p.split(':')[0].length + 1));
    async function naNuvem(r) { if (semNet()) throw new Error('rede'); const { data, error } = await balde().list(dono(), { limit: 1000, search: r }); if (error) throw new Error('nuvem'); return (data || []).map(x => x.name).filter(n => leNome(n) && n.startsWith(r)); }
    const tira = async l => { if (!l.length) return; const { error } = await balde().remove(l.map(n => dono() + '/' + n)); if (error) throw new Error('nuvem'); };
    async function sobe() {
      if (semNet() || !dono()) return; if (ocupado) { mais = true; return; } ocupado = true; mais = false;
      try {
        for (const x of await comeco(KX)) { const u = leNome(x); await tira(u ? [x] : await naNuvem(x)); if (u) await grava(u.r, x, null); await copia.tira(KX + x); }
        for (const n of await comeco(K)) {
          const v = await copia.le(K + n); if (!v || v.nuvem) continue; const { error } = await balde().upload(dono() + '/' + n, v.b, { contentType: 'image/jpeg', upsert: false });
          if (error && !/exist|duplicate/i.test(error.message || '')) { diz(leNome(n).r, 'A imagem está neste aparelho e ainda não subiu. Tento de novo sozinho.'); break; }
          if (await copia.le(K + n)) await copia.poe(K + n, { ...v, nuvem: 1 }); else await tira([n]); diz(leNome(n).r, '');
        }
      } catch (e) { /* a cópia do aparelho continua: tenta na próxima vez */ } finally { ocupado = false; } if (mais) return sobe();
    }
    const diz = (r, ...t) => { const e = areas.get(r); if (e) e.st.replaceChildren(...t.filter(Boolean)); };
    // ---------- A IA lê cada imagem uma vez ----------
    let lendo = null; const falhas = new Map(), sono = ms => new Promise(ok => setTimeout(ok, ms));
    const falta = async () => { const ja = new Set(await comeco(KT)), fora = await comeco(KX); return (await comeco(K)).filter(n => leNome(n) && !ja.has(n) && !fora.includes(n) && !fora.includes(leNome(n).r) && (falhas.get(n) || 0) < 3); };
    function leitura() {
      if (lendo) return lendo; let fim;
      const roda = async () => {
        for (;;) {
          if (semNet() || !dono() || !podeLer()) return; const n = (await falta())[0]; if (!n) return; const r = leNome(n).r; fim = r;
          try {
            const t = await textos(r); if (!t) return; // a gravação ainda não chegou ao banco: lê depois
            if (!t[n]) { diz(r, 'A IA está lendo a imagem'); const v = await copia.le(K + n); if (!v) continue; t[n] = await ler(r, v.b); if (!(await copia.le(K + n))) continue; await grava(r, n, t[n]); }
            await copia.poe(KT + n, t[n]);
          } catch (e) { if (semNet()) return; falhas.set(n, (falhas.get(n) || 0) + 1); if (falhas.get(n) < 3) await sono(pausa); }
        }
      };
      lendo = roda().catch(() => {}).finally(() => { lendo = null; if (fim) contaLidas(fim); }); return lendo;
    }
    async function contaLidas(r) {
      const e = areas.get(r); if (!e || !e.l.length) return; const ja = new Set(await comeco(KT + r)), nao = e.l.filter(n => (falhas.get(n) || 0) >= 3 && !ja.has(n));
      if (nao.length) return diz(r, 'A IA não conseguiu ler ' + (nao.length === 1 ? '1 imagem. ' : nao.length + ' imagens. '), bt('Tentar de novo', () => { nao.forEach(n => falhas.delete(n)); leitura(); }, 'lk'));
      if (e.novas) { const f = refaz(r); diz(r, 'A IA leu ' + (e.novas === 1 ? 'a imagem. ' : 'as imagens. '), f ? bt('Refazer o resumo com ela' + (e.novas === 1 ? '' : 's'), () => { e.novas = 0; diz(r); f(); }, 'lk') : 'Ela entra no resumo.'); }
    }
    // Espera a leitura acabar antes de resumir ou de perguntar, sem prender a tela
    const espera = ms => Promise.race([leitura(), sono(ms)]);
    // O que está na tela agora: as duas últimas imagens dos últimos 10 minutos
    async function vista(r) { const l = (await comeco(KT + r)).filter(n => leNome(n) && Date.now() - leNome(n).em < 6e5).sort().slice(-2), o = []; for (const n of l) { const v = await copia.le(KT + n); if (v) o.push([v.n, v.x].filter(Boolean).join('\n')); } return o.reverse().join('\n\n').slice(0, 3000); }
    // ---------- Print da outra tela ----------
    let minha = null, janela = null;
    async function quadro(t) {
      if (window.ImageCapture) try { return await Promise.race([new window.ImageCapture(t).grabFrame(), sono(900).then(() => { throw new Error('tempo'); })]); } catch (e) { /* tela parada não manda quadro novo: usa o último, pelo vídeo */ }
      const v = document.createElement('video'); v.muted = true; v.srcObject = new MediaStream([t]); await Promise.race([v.play(), sono(1500)]); for (let i = 0; i < 40 && !(v.videoWidth && v.readyState > 1); i++) await sono(50); const b = await createImageBitmap(v); v.srcObject = null; return b;
    }
    // A tela já compartilhada serve. Sem ela, pede uma vez e guarda até encerrar
    async function pega(id) {
      const t = tela(id) || minha; if (t && t.readyState === 'live') return t;
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 2, width: { max: 2560 }, height: { max: 1600 } }, audio: false }).catch(() => null); if (!s) return null; minha = s.getVideoTracks()[0]; await sono(500); return minha;
    }
    async function print(id) {
      const e = areas.get(id); if (!e || e.tirando) return; e.tirando = true;
      try {
        const t = await pega(id); if (!t) { st('Print cancelado: nenhuma tela foi escolhida.'); return; }
        const q = await quadro(t), c = document.createElement('canvas'); c.width = q.width || q.videoWidth; c.height = q.height || q.videoHeight; c.getContext('2d').drawImage(q, 0, 0); if (q.close) q.close(); if (segundo(id) == null) solta();
        await poe(e, [await new Promise(ok => c.toBlob(ok, 'image/png'))]);
      } catch (x) { st('O print não saiu. Tente de novo.', true); } finally { e.tirando = false; }
    }
    const solta = () => { if (minha) minha.stop(); minha = null; };
    // Janelinha que fica por cima dos outros programas: dá para deixar na tela da reunião
    async function flutua(id) {
      if (janela) { janela.close(); return; } let w; try { w = await window.documentPictureInPicture.requestWindow({ width: 280, height: 150 }); } catch (e) { return st('Este navegador não deixou abrir a janelinha.', true); }
      janela = w; const d = w.document, css = d.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('/assets/css/reunioes.css', location.href).href; d.head.append(css); d.title = 'Print'; d.documentElement.lang = 'pt-BR';
      const hr = h('time', null, relogio(segundo(id) || 0)), av = h('p', { role: 'status' }, 'Gravando'), b = bt('Tirar print', async () => { const n = areas.get(id).l.length; b.disabled = true; av.textContent = 'Tirando'; await print(id); b.disabled = false; const m = areas.get(id).l.length; av.textContent = m > n ? 'Print ' + m + ' guardado' : 'Não saiu. Tente de novo'; }, 'rec');
      d.body.className = 'jan'; d.body.append(h('div.row', null, hr, av), b); const tq = setInterval(() => { const s = segundo(id); if (s == null) return w.close(); hr.textContent = relogio(s); }, 500); w.addEventListener('pagehide', () => { clearInterval(tq); janela = null; });
    }
    const fecha = () => { solta(); if (janela) janela.close(); };
    async function acha(r) {
      const fora = await comeco(KX); if (fora.includes(r)) return []; let l = await comeco(K + r);
      try { const nv = await naNuvem(r); for (const n of l.slice()) { const v = await copia.le(K + n); if (v && v.nuvem && !nv.includes(n)) { await copia.tira(K + n); l = l.filter(x => x !== n); } } l = [...new Set(l.concat(nv))]; } catch (e) { if (semNet()) diz(r, l.length ? 'Sem internet: aqui estão só as imagens deste aparelho.' : ''); }
      return l.filter(n => !fora.includes(n)).sort((a, b) => leNome(a).em - leNome(b).em);
    }
    async function le(n) { const v = await copia.le(K + n); if (v && v.b) return v.b; const { data, error } = await balde().download(dono() + '/' + n); if (error || !data) throw new Error('nuvem'); const b = new Blob([data], { type: 'image/jpeg' }); copia.poe(K + n, { b, nuvem: 1 }); return b; }
    async function apaga(r) { for (const n of await comeco(K + r)) await copia.tira(K + n); for (const n of await comeco(KT + r)) await copia.tira(KT + n); areas.delete(r); await copia.poe(KX + r, 1); sobe(); }
    async function apagaUma(e, n) { await copia.poe(KX + n, 1); await copia.tira(K + n); await copia.tira(KT + n); e.l = e.l.filter(x => x !== n); mostra(e); sobe(); }

    function abre(e, n, url) {
      const d = h('dialog.vefoto', { 'aria-label': 'Imagem da nota', close: () => d.remove(), click: x => { if (x.target === d) d.close(); } }), pe = h('div.row'), normal = () => pe.replaceChildren(bt('Fechar', () => d.close(), 'rec'), bt('Apagar imagem', () => { pe.replaceChildren(h('span', null, 'Apagar esta imagem?'), bt('Apagar', () => { d.close(); apagaUma(e, n); }, 'per'), bt('Manter', normal, 'q')); }, 'lk'));
      const lido = h('details.lido', { hidden: true }, h('summary', null, 'O que a IA leu'));
      (async () => { let v = await copia.le(KT + n); if (!v && !semNet()) v = ((await textos(e.id)) || {})[n]; if (v) { lido.append(h('p', null, [v.n, v.x].filter(Boolean).join('\n')), h('p.g', null, 'Confira os números importantes na imagem.')); lido.hidden = false; } })().catch(() => {});
      normal(); d.append(h('div.rola', null, h('img', { src: url, alt: 'Imagem da nota em tamanho grande' }), lido), pe); document.body.append(d); d.showModal();
    }
    function mostra(e) {
      e.gr.replaceChildren(...e.l.map((n, i) => {
        if (e.nos.has(n)) return e.nos.get(n); const s = leNome(n).s, im = h('img', { alt: '' }), b = bt([im, s != null && h('small', null, relogio(s))], () => { if (im.src) abre(e, n, im.src); else carrega(); }, 'foto', { 'aria-label': 'Abrir a imagem ' + (i + 1) + (s != null ? ', aos ' + relogio(s) : '') });
        const carrega = () => le(n).then(x => { im.src = URL.createObjectURL(x); b.classList.remove('falta'); }, () => b.classList.add('falta')); carrega(); e.nos.set(n, b); return b;
      })); e.gr.hidden = !e.l.length;
    }
    async function poe(e, arqs) {
      const s = segundo(e.id); let n = 0; for (const f of arqs) try {
        e.st.textContent = 'Guardando a imagem'; const b = await reduz(f); ultimo = Math.max(ultimo + 1, Date.now()); const x = nome(e.id, s, ultimo); await copia.poe(K + x, { b, nuvem: 0 });
        if (!(await copia.le(K + x))) throw new Error('espaco'); e.l.push(x); mostra(e); n++;
      } catch (x) { e.st.textContent = x.message === 'espaco' ? 'O aparelho está sem espaço para guardar a imagem.' : 'Não consegui abrir esta imagem. Tente um print ou uma foto em JPG ou PNG.'; if (n) { sobe(); leitura(); } return; }
      e.st.textContent = semNet() ? 'Imagem guardada neste aparelho. Sobe quando a internet voltar.' : ''; e.novas = (e.novas || 0) + n; st(n === 1 ? 'Imagem na nota.' : n + ' imagens na nota.'); sobe(); leitura();
    }
    // Uma área por reunião. A tela se redesenha à vontade: as imagens não carregam de novo
    function area(id) {
      let e = areas.get(id); if (e) return e.no; const dedo = matchMedia('(pointer:coarse)').matches;
      e = { id, l: [], nos: new Map(), gr: h('div.fotos', { hidden: true }), st: h('p.g', { role: 'status' }) };
      e.no = h('div.areaf', null, e.gr, h('div.row', null, podeTela() && bt('Tirar print', () => print(id), 'q', { title: 'Tira uma foto da tela compartilhada' }), h('label.arq.q', null, 'Pôr imagem', h('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Pôr print ou foto nas notas', change: x => { const l = [...x.target.files]; x.target.value = ''; if (l.length) poe(e, l); } })), !dedo && h('span.g', null, 'Ou cole um print com Ctrl+V.')), e.st);
      areas.set(id, e); acha(id).then(l => { e.l = [...new Set(l.concat(e.l))]; mostra(e); }).catch(() => {}); return e.no;
    }
    // O print colado vai para a nota em qualquer lugar da tela da gravação
    document.addEventListener('paste', ev => { const l = [...((ev.clipboardData || {}).files || [])].filter(f => /^image\//.test(f.type)), e = l.length && [...areas.values()].find(x => x.no.isConnected); if (e) { ev.preventDefault(); poe(e, l); } });
    const podeFlutuar = () => podeTela() && !!window.documentPictureInPicture;
    return { le, lista: async r => (await acha(r)).map(n => ({ nome: n, s: leNome(n).s })), area, apaga, sobe, leitura, espera, vista, print, pega, aberta: () => !!(minha && minha.readyState === 'live'), quadro, flutua, podeFlutuar, fecha };
  }
  const tudo = { monta, nome, leNome, medida }; if (typeof module === 'object' && module.exports) module.exports = tudo; else window.ReunioesFotos = tudo;
})();

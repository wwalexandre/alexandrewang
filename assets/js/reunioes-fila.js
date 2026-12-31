// Várias gravações de outro aplicativo de uma vez: cada arquivo é copiado para o aparelho e vira texto, um por um.
// Fechar a página não perde nada: o que falta continua na próxima abertura.
(function () {
  'use strict';
  const p2 = n => String(n).padStart(2, '0'), LIM = 4e8, CEL = 2 * 3600, PC = 5 * 3600;
  // Data dentro do nome: "Voz 251230_140533", "Recording_20251230_1405", "2025-12-30 14.05", "AUD-20251230-WA0003". Hora de São Paulo
  function dataNome(nome, agora) {
    const m = /(?<!\d)(20\d\d|\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?:(?:[ _T-]|\s+at\s+|\s+às\s+)*([01]\d|2[0-3])[-_.:h]?([0-5]\d)(?:[-_.:m]?([0-5]\d))?)?(?!\d)/i.exec(String(nome || '')); if (!m) return null;
    const a = m[1].length === 2 ? '20' + m[1] : m[1], d = Date.parse(`${a}-${m[2]}-${m[3]}T${m[4] || '12'}:${m[5] || '00'}:${m[6] || '00'}-03:00`), dia = new Date(d - 108e5);
    return d > Date.parse('2005-01-01') && d <= agora && dia.getUTCDate() === +m[3] ? { d, hora: !!m[4] } : null;
  }
  // O m4a guarda quando foi gravado, em segundos desde 1904. Vale mais que a data do arquivo, que muda quando ele é copiado
  async function dataMp4(b, agora) {
    for (let i = 0, k = 0; i + 16 <= b.size && k < 40; k++) {
      const v = new DataView(await b.slice(i, i + 16).arrayBuffer()), t = String.fromCharCode(v.getUint8(4), v.getUint8(5), v.getUint8(6), v.getUint8(7)); let n = v.getUint32(0); if (n === 1) n = Number(v.getBigUint64(8)); if (!/^[a-z0-9 ]{4}$/i.test(t)) return null;
      if (t === 'moov') { const x = new DataView(await b.slice(i + 8, i + 40).arrayBuffer()); if (x.byteLength < 24 || x.getUint32(4) !== 0x6d766864) return null; const s = x.getUint8(8) === 1 ? Number(x.getBigUint64(12)) : x.getUint32(12), d = (s - 2082844800) * 1000; return d > Date.parse('2005-01-01') && d <= agora ? d : null; }
      if (n < 8) return null; i += n;
    }
    return null;
  }
  async function quando(b, nome, mod, agora) {
    const n = dataNome(nome, agora); if (n && n.hora) return n.d; const m = await dataMp4(b, agora).catch(() => null); if (n) return m && Math.abs(m - n.d) < 864e5 ? m : n.d;
    return m || (mod > Date.parse('2005-01-01') && mod <= agora ? mod : agora);
  }
  const titulo = nome => String(nome || '').replace(/\.[^.]{1,5}$/, '').trim().slice(0, 200) || 'Áudio importado';
  // Mesmo dia, hora e duração: é a mesma gravação mandada duas vezes
  const jaTem = (l, inicio, s) => (l || []).find(m => Math.abs(Date.parse(m.inicio) - inicio) < 1500 && Math.abs((m.duracao_s || 0) - s) <= 3 && !m.juntou) || null;

  let bd; const abre = () => bd || (bd = new Promise((ok, ruim) => { const r = indexedDB.open('reunioes-fila', 1); r.onupgradeneeded = () => r.result.createObjectStore('arq', { keyPath: 'k' }); r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; ruim(r.error); }; }));
  const faz = async (modo, f) => { const d = await abre(); return new Promise((ok, ruim) => { const t = d.transaction('arq', modo), q = f(t.objectStore('arq')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ruim(t.error || new Error('cheio')); }); };

  function monta({ h, bt, st, A, dono, semNet, gravando, desenha, lista, atual, cria, processa, deve, ativa, celular, sb }) {
    const NOITE = 4, O = window.ReunioesOpus; let podeN = false, cheia = false, nuvem = [];
    // Só liga se o navegador compacta o som e se o banco já tem a fila
    const veNoite = async () => { if (!O || !sb || semNet() || !dono() || !await O.pode()) return false; const { error } = await sb.from('reunioes_noite').select('id').limit(1); return !error; };
    let l = [], rodando = false, feitos = 0, total = 0, copiando = 0, leu = false; const sono = ms => new Promise(ok => setTimeout(ok, ms)), leve = ({ b, ...x }) => x;
    const le = async () => { l = ((await faz('readonly', s => s.getAll())) || []).filter(x => x.u === dono()).sort((a, b) => a.k - b.k).map(leve); leu = true; }, vivos = () => l.filter(x => !x.erro);
    const guarda = async (x, muda) => { const v = await faz('readonly', s => s.get(x.k)); if (!v) return; await faz('readwrite', s => s.put({ ...v, ...muda })); Object.assign(x, muda); }, tira = async x => { await faz('readwrite', s => s.delete(x.k)); l = l.filter(y => y.k !== x.k); };
    // Primeiro copia todos: depois disso o app de origem e a página podem fechar
    async function poe(arqs) {
      podeN = await veNoite().catch(() => false); if (!leu) await le(); const noite = podeN && arqs.length >= NOITE, base = Date.now() * 1000; let pus = 0, rep = 0, grande = 0, cheio = false; copiando = arqs.length; desenha();
      for (const [i, a] of arqs.entries()) {
        let f; try { f = a.le ? await a.le() : a; } catch (e) { continue; } const nome = a.name || (f && f.name) || 'Áudio', mod = a.lastModified || 0; if (!f || !f.size) continue;
        if (f.size > LIM) { grande++; continue; } if (l.some(x => x.nome === nome && x.tam === f.size)) { rep++; continue; }
        const x = { k: base + i, u: dono(), nome, mod, tam: f.size, b: new Blob([f], { type: f.type }), vezes: 0, noite }; try { await faz('readwrite', s => s.put(x)); } catch (e) { cheio = true; break; } l.push(leve(x)); pus++; total++; copiando--; desenha();
      }
      copiando = 0; desenha(); const s = [pus && (pus === 1 ? '1 gravação entrou na fila.' : pus + ' gravações entraram na fila.'), rep && rep + ' já estavam na fila.', grande && grande + ' passam de 400 MB e ficaram fora.', cheio && 'O espaço do aparelho acabou. Mande o resto depois que estas terminarem.'].filter(Boolean).join(' '); st(s || 'Não consegui abrir os arquivos.', !pus); roda(); return pus;
    }
    const dura = b => new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(b), f = v => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); ok(v); }, t = setTimeout(() => f(0), 8000); a.preload = 'metadata'; a.onloadedmetadata = () => f(isFinite(a.duration) ? a.duration : 0); a.onerror = () => f(0); a.src = u; });
    async function uma(x) {
      if (x.vezes >= 2) return guarda(x, { erro: 'Este arquivo fechou o app duas vezes. Mande pelo computador.' }); await guarda(x, { vezes: x.vezes + 1 });
      const b = (await faz('readonly', s => s.get(x.k)) || {}).b; if (!b) return tira(x); const d = await dura(b), max = celular() ? CEL : PC; if (d > max) return guarda(x, { erro: celular() ? 'Passa de 2 horas. Mande pelo computador.' : 'Passa de 5 horas. Corte em partes menores.' });
      let s = 0; const id = crypto.randomUUID();
      try { s = Math.round(await A.importa(id, new File([b], x.nome, { type: b.type }), { nuvem: 'aparelho' })); } catch (e) { await A.guarda.apaga(id).catch(() => {}); return guarda(x, { erro: e.message === 'arquivo' ? 'Não consegui abrir. Use m4a, mp3, wav, ogg ou webm.' : 'Faltou espaço no aparelho.', vezes: 0 }); }
      const ini = await quando(b, x.nome, x.mod, Date.now()); await lista().catch(() => {}); if (jaTem(atual(), ini, s)) { await A.guarda.apaga(id); await tira(x); st('"' + titulo(x.nome) + '" já estava nas suas reuniões.'); return; }
      await cria({ id, titulo: titulo(x.nome), inicio: new Date(ini).toISOString(), duracao_s: s }).catch(() => {}); await guarda(x, { id, vezes: 0 }); // sem banco agora, ela espera no aparelho e sobe depois
      await lista().catch(() => {}); return id;
    }
    // Com o texto pronto, o arquivo original, bem menor, entra no lugar do áudio aberto. Fica só neste aparelho
    async function encolhe(x) {
      const v = await faz('readonly', s => s.get(x.k)), ps = v && v.b ? await A.guarda.partes(x.id) : []; if (!ps.length || ps.some(p => p.estado !== 'ok')) return; const t = /^audio\//.test(v.b.type) ? v.b.type.replace(/^audio\/(mp4|x-m4a|aac)$/, 'audio/m4a') : '';
      if (!t || v.b.size > 8e7 || !new Audio().canPlayType(v.b.type)) return; await A.guarda.troca(x.id, new Blob([v.b], { type: t }), t);
    }
    // ---------- Madrugada: o áudio compactado espera na nuvem e o servidor transcreve com a cota que sobrou ----------
    const balde = () => sb.storage.from('reunioes-fila');
    async function manda(x) {
      for (const p of (await A.guarda.partes(x.id)).filter(p => p.estado !== 'ok')) {
        const b = await A.guarda.audio(p); if (!b) throw new Error('audio'); const dur = Math.max(1, Math.round((b.size - 44) / 3200) / 10), o = await O.compacta(b), arq = dono() + '/' + x.id + '_' + p.n + '.ogg';
        const { error } = await balde().upload(arq, o, { contentType: 'audio/ogg', upsert: false }); if (error && !/exist|duplicate/i.test(error.message || '')) throw new Error(/row-level|policy|security/i.test(error.message || '') ? 'cheia' : 'nuvem');
        const { data, error: e2 } = await balde().createSignedUrl(arq, 60 * 86400); if (e2 || !data) throw new Error('nuvem');
        const { error: e3 } = await sb.from('reunioes_noite').insert({ r: x.id, n: p.n, comeca: p.t0, dur, arq, url: data.signedUrl }); if (e3 && e3.code !== '23505') throw new Error('nuvem'); await A.guarda.parte({ ...p, estado: 'ok', nuvem: 'aparelho' });
      }
    }
    // Some da nuvem o áudio que já virou texto. O que falhou 3 vezes aparece com um botão
    async function confere() {
      if (!sb || semNet() || !dono()) return; const { data } = await sb.from('reunioes_noite').select('id,r,arq,estado'); if (!data) return; const abertas = new Set((atual() || []).filter(m => m.estado === 'gravando').map(m => m.id)), sai = data.filter(q => q.estado === 'ok' && !abertas.has(q.r) && !data.some(y => y.r === q.r && y.estado !== 'ok'));
      if (sai.length) { const { error } = await balde().remove(sai.map(q => q.arq)); if (!error) for (const q of sai) await sb.from('reunioes_noite').delete().eq('id', q.id); cheia = false; } nuvem = data.filter(q => !sai.includes(q)); desenha();
    }
    const naNoite = r => nuvem.some(q => q.r === r);
    async function deNovo() { for (const q of nuvem.filter(q => q.estado === 'erro')) { const { data } = await balde().createSignedUrl(q.arq, 60 * 86400); await sb.from('reunioes_noite').update({ estado: 'fila', vezes: 0, ...(data ? { url: data.signedUrl } : {}) }).eq('id', q.id); } await confere(); st('Tento de novo na próxima madrugada.'); }
    const escolhe = async v => { for (const y of vivos()) await guarda(y, { noite: v }); cheia = false; desenha(); roda(); };
    async function roda() {
      if (rodando || !dono()) return; rodando = true;
      const vai = async () => {
        if (!leu) await le(); if (!total) total = vivos().length;
        for (;;) {
          const x = vivos()[0]; if (!x) break; if (gravando() || semNet()) { await sono(4000); continue; }
          if (x.noite && podeN) {
            try { if (!x.id && !await uma(x)) { desenha(); continue; } await manda(x); await encolhe(x).catch(() => {}); await tira(x); feitos++; await confere(); } catch (e) { if (e.message === 'cheia') { cheia = true; break; } if (e.message === 'compacta' || e.message === 'audio') await guarda(x, { noite: false }); else await sono(15000); } continue;
          }
          try { if (!x.id && !await uma(x)) { desenha(); continue; } desenha(); processa(x.id); await sono(1500); } catch (e) { await sono(15000); continue; }
          let parado = 0; while (await deve(x.id)) { await sono(2000); if (!ativa(x.id)) { if (++parado > 200) { parado = 0; processa(x.id); } } else parado = 0; }
          await encolhe(x).catch(() => {}); await tira(x); feitos++; desenha();
        }
      };
      try { await (navigator.locks ? navigator.locks.request('fila-importar', { ifAvailable: true }, k => (k ? vai() : null)) : vai()); } catch (e) { /* continua na próxima abertura */ } finally { rodando = false; if (!vivos().length) { if (feitos > 1) st(nuvem.length ? 'Tudo na nuvem. Pode fechar o app: o texto chega de madrugada.' : 'Terminei: ' + feitos + ' gravações viraram texto.'); feitos = 0; total = 0; } desenha(); }
    }
    function tela() {
      const v = vivos(), ruins = l.filter(x => x.erro); const espera = new Set(nuvem.filter(q => q.estado !== 'erro').map(q => q.r)).size, falhou = nuvem.some(q => q.estado === 'erro'); if (!v.length && !ruins.length && !copiando && !nuvem.length) return null; const x = v[0], n = feitos + v.length, no = !!x && x.noite && podeN;
      return h('section.filaim', { 'aria-label': 'Gravações na fila' }, copiando > 0 && h('p', { role: 'status' }, 'Copiando ' + copiando + (copiando === 1 ? ' arquivo' : ' arquivos') + '. Não feche ainda.'),
        x && h('p', { role: 'status' }, h('b', null, (no ? 'Mandando para a nuvem ' : 'Transcrevendo ') + (feitos + 1) + ' de ' + n), h('span', null, titulo(x.nome)), h('small', null, gravando() ? 'Continua quando a gravação de agora terminar.' : semNet() ? 'Continua quando a internet voltar.' : no ? (cheia ? 'A fila da nuvem encheu. O resto sobe quando as primeiras virarem texto: abra o app amanhã.' : 'Deixe o app aberto só até subir. O texto chega de madrugada, sem gastar a cota do seu dia.') : 'Deixe o app aberto. Se fechar, continua quando você abrir de novo.')), x && h('progress', { max: n, value: feitos, 'aria-label': feitos + ' de ' + n + ' prontas' }),
        x && podeN && (no ? bt('Transcrever agora', () => escolhe(false), 'lk') : bt('Deixar para a madrugada', () => escolhe(true), 'lk')), x && ' ',
        espera > 0 && h('p.noite', null, h('b', null, espera === 1 ? '1 gravação espera a madrugada' : espera + ' gravações esperam a madrugada'), h('small', null, 'Pode fechar o app. São até 5 horas de áudio por noite, só com a cota que ia vencer. A do seu dia fica guardada.')),
        falhou && h('p.erro', null, 'Uma parte não virou texto depois de 3 tentativas. ', bt('Tentar de novo', deNovo, 'lk')),
        x && v.length > 1 && bt('Tirar as que faltam', async () => { for (const y of v.slice(1)) await tira(y); st('Tirei as que faltavam. Os arquivos originais continuam no outro aplicativo.'); desenha(); }, 'lk'),
        ruins.map(y => h('p.erro', null, h('b', null, titulo(y.nome) + ': '), y.erro + ' ', bt('Tirar', async () => { await tira(y); desenha(); }, 'lk', { 'aria-label': 'Tirar ' + titulo(y.nome) + ' da fila' }))));
    }
    return { poe, naNoite, roda: async () => { podeN = await veNoite().catch(() => false); if (podeN) confere().catch(() => {}); await le().catch(() => {}); if (l.length) desenha(); return roda(); }, tela, tem: () => vivos().length > 0 };
  }
  const tudo = { dataNome, dataMp4, quando, titulo, jaTem, monta }; if (typeof module === 'object' && module.exports) module.exports = tudo; else window.ReunioesFila = tudo;
})();

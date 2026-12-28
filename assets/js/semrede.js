// Funcionar sem internet: uma peça só para Central, TV, Londres, Treinos, Dados e Inglês.
// - abre na hora com a última cópia deste aparelho, mesmo com a sessão vencida e sem rede para renovar;
// - o que foi mudado sem internet sobe quando ela volta, somado ao que mudou em outro aparelho;
// - um aviso na tela diz de quando é a cópia e quantas mudanças esperam.
// Arquivo público, sem dado pessoal.
(function (G) {
  'use strict';
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  // O banco devolve as chaves em outra ordem: compara sem olhar a ordem
  const cha = x => (Array.isArray(x) ? '[' + x.map(v => cha(v === undefined ? null : v)).join() + ']' : obj(x) ? '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + cha(x[k])).join() + '}' : String(JSON.stringify(x)));
  const igual = (a, b) => cha(a) === cha(b);
  // Três versões: b, a última que os dois conheciam; m, a deste aparelho; d, a da nuvem.
  // Só um lado mudou: vale ele. Os dois mudaram: junta campo a campo; no mesmo campo, vale o mexido por último (eu = este aparelho).
  function junta(b, m, d, eu, soma) {
    if (igual(m, d) || igual(b, d)) return m;
    if (igual(b, m)) return d;
    if (soma && typeof m === 'number' && typeof d === 'number') return m + d - (typeof b === 'number' ? b : 0);
    if (obj(m) && obj(d)) {
      const o = {}, z = obj(b) ? b : {};
      for (const k of new Set([...Object.keys(d), ...Object.keys(m)])) { const v = junta(z[k], m[k], d[k], eu, soma); if (v !== undefined) o[k] = v; }
      return o;
    }
    if (Array.isArray(m) && Array.isArray(d)) {
      const z = Array.isArray(b) ? b : [];
      if (m.length === d.length && z.length === m.length) return m.map((x, i) => junta(z[i], x, d[i], eu, soma));
      const tem = l => { const s = new Set(l.map(cha)); return x => s.has(cha(x)); }, noB = tem(z), noM = tem(m), noD = tem(d);
      return [...d.filter(x => !noB(x) || noM(x)), ...m.filter(x => !noB(x) && !noD(x))];
    }
    return eu ? m : d;
  }

  // ---------- Nuvem ----------
  // Internet que não responde conta como sem internet
  const busca = (u, o) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000), s = o && o.signal; if (s) { if (s.aborted) c.abort(); else s.addEventListener('abort', () => c.abort()); } return fetch(u, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };
  const INTEIRO = /^(agenda_copia|codigo)$/, SOMA = /^q_/; // leitura inteira de cada vez; contadores do dia
  // itens: { id: { meu, base (texto ou undefined), em } }. Devolve o que ficou na nuvem.
  async function manda(sb, uid, itens) {
    const ids = Object.keys(itens), fim = {}, nuvem = {};
    const { data, error } = await sb.from('central_docs').select('id,dados,atualizado_em').in('id', ids);
    if (error) throw error;
    for (const x of data) nuvem[x.id] = x;
    for (const id of ids) {
      const { meu, base, em } = itens[id], n = nuvem[id], eu = !n || !(Date.parse(n.atualizado_em) > em);
      fim[id] = !n ? meu : INTEIRO.test(id) ? (eu ? meu : n.dados) : junta(base === undefined ? undefined : JSON.parse(base), meu, n.dados, eu, SOMA.test(id));
    }
    const r = await sb.from('central_docs').upsert(ids.map(id => ({ user_id: uid, id, dados: fim[id], atualizado_em: new Date().toISOString() })), { onConflict: 'user_id,id' });
    if (r.error) throw r.error;
    return fim;
  }
  // Fila de uma página. o: { sb, le: () => ({ uid, M, pend }) }
  function fila(o) {
    let V = {}, indo = null; const subiu = {};
    const F = {
      // Chegou uma leitura da nuvem, pedida em t0. O que ainda não subiu, ou subiu depois do pedido, vale como está aqui.
      recebe(docs, t0) { const { M, pend } = o.le(), n = { ...docs }, W = {}; for (const k in docs) W[k] = JSON.stringify(docs[k]); for (const k in M) if (k in pend || subiu[k] > t0) { n[k] = M[k]; if (V[k] === undefined) delete W[k]; else W[k] = V[k]; } V = W; return n; },
      abre(c) { V = {}; for (const k in c.M || {}) if (!(k in (c.pend || {}))) V[k] = JSON.stringify(c.M[k]); Object.assign(V, c.base || {}); },
      base() { const { pend } = o.le(), b = {}; for (const k in pend) if (V[k] !== undefined) b[k] = V[k]; return b; },
      n() { return Object.keys(o.le().pend).filter(k => k !== 'agenda_copia').length; },
      // Devolve null se não havia nada, ou { n, mudou }. Sem conexão, lança o erro e a fila continua guardada.
      envia() { return indo || (indo = vai().finally(() => { indo = null; })); }
    };
    async function vai() {
      let n = 0, mudou = false;
      for (let volta = 0; volta < 5; volta++) {
        const { uid, M, pend } = o.le(), lote = { ...pend }, ids = Object.keys(lote).filter(k => M[k] !== undefined), foi = {}, itens = {};
        if (!ids.length || !uid) break;
        for (const id of ids) { foi[id] = JSON.stringify(M[id]); itens[id] = { meu: JSON.parse(foi[id]), base: V[id], em: lote[id] }; }
        const fim = await manda(o.sb, uid, itens), agora = o.le();
        if (agora.uid !== uid) break;
        for (const id of ids) {
          const x = fim[id], outro = !igual(x, JSON.parse(foi[id]));
          if (agora.pend[id] === lote[id]) { delete agora.pend[id]; if (outro) agora.M[id] = x; n++; } else if (outro) agora.M[id] = junta(JSON.parse(foi[id]), agora.M[id], x, true);
          if (outro) mudou = true;
          V[id] = JSON.stringify(x); subiu[id] = Date.now();
        }
      }
      return n ? { n, mudou } : null;
    }
    return F;
  }

  // ---------- Conta ----------
  // Quem está ligado neste aparelho, lido sem internet. Vazio se saiu da conta ou se falta o código das duas etapas.
  const CHS = 'sb-apezjjrpvlglaawvhqoo-auth-token';
  function dono() {
    try {
      const s = JSON.parse(localStorage.getItem(CHS)); if (!s || !s.refresh_token || !s.user) return '';
      const t = JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return (s.user.factors || []).some(f => f.status === 'verified') && t.aal !== 'aal2' ? '' : s.user.id;
    } catch (e) { return ''; }
  }

  // A sessão, renovada se preciso. Lança se não há conexão para renovar; vazio se a conta saiu mesmo.
  async function sessao(sb) { const { data } = await sb.auth.getSession(); if (data && data.session) return data.session; if (dono()) throw new Error('rede'); return null; }
  const erroLogin = e => (navigator.onLine === false || (e && (e.name === 'AuthRetryableFetchError' || e.status >= 500)) ? 'Sem conexão agora. Para entrar na conta é preciso internet.' : 'E-mail ou senha incorretos.');
  const sai = () => { try { localStorage.removeItem(CHS); } catch (e) { /* nada */ } };

  // ---------- Aviso e volta da internet ----------
  const p2 = n => String(n).padStart(2, '0');
  const quando = em => { if (!em) return ''; const d = new Date(em), h = new Date(), hr = p2(d.getHours()) + ':' + p2(d.getMinutes()); return d.toDateString() === h.toDateString() ? 'hoje, ' + hr : p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ', ' + hr; };
  const mud = n => (n === 1 ? '1\u00a0mudança' : n + '\u00a0mudanças');
  // o: { tenta: async () => {} (lança se não conseguiu; false se a conta saiu e é preciso entrar de novo), n: () => quantas esperam, em: () => hora da última cópia, pronto: () => já sincronizou ao abrir }
  function vigia(o) {
    let cx = null, fora = false, tentando = false, some = 0, devia = 0;
    const poe = (t, cls, bot) => {
      if (!cx) { cx = document.createElement('div'); cx.id = 'semrede'; cx.setAttribute('role', 'status'); document.body.append(cx); }
      clearTimeout(some); cx.className = cls; const p = document.createElement('span'); p.textContent = t; cx.replaceChildren(p);
      if (bot) { const b = document.createElement('button'); b.type = 'button'; b.textContent = tentando ? 'Tentando' : 'Tentar'; b.disabled = tentando; b.addEventListener('click', () => R.tenta()); cx.append(b); }
      cx.hidden = false; const r = document.documentElement; r.classList.add('sem-rede'); r.style.setProperty('--sr', cx.offsetHeight + 'px');
    };
    const tira = () => { if (cx) cx.hidden = true; const r = document.documentElement; r.classList.remove('sem-rede'); r.style.removeProperty('--sr'); };
    const mostra = () => { const n = o.n(), q = quando(o.em()); devia = Math.max(devia, n); poe((navigator.onLine === false ? 'Sem internet.' : 'Sem conexão.') + (q ? ' Versão de ' + q + '.' : '') + (n ? ' ' + mud(n) + (n === 1 ? ' guardada.' : ' guardadas.') : q ? ' Pode usar normalmente.' : ''), 'sr-fora', true); };
    const R = {
      caiu() { fora = true; mostra(); },
      // Sincronizou: some com o aviso e, se havia mudança esperando, diz que subiu
      ok() { const era = fora, d = devia; fora = false; devia = 0; if (!era) { if (cx && cx.className === 'sr-fora') tira(); return; } poe('Internet de volta. ' + (d ? mud(d) + (d === 1 ? ' enviada.' : ' enviadas.') : 'Tudo atualizado.'), 'sr-ok'); some = setTimeout(tira, 5000); },
      muda() { if (fora) mostra(); },
      fora: () => fora,
      async tenta() { if (tentando) return; tentando = true; if (fora) mostra(); let deu = false; try { deu = (await o.tenta()) !== false || null; } catch (e) { /* continua sem conexão */ } tentando = false; if (deu) R.ok(); else if (deu === null) { fora = false; devia = 0; tira(); } else R.caiu(); }
    };
    addEventListener('offline', () => R.caiu()); addEventListener('online', () => R.tenta());
    // Internet que não responde: avisa em 8 segundos em vez de deixar a pessoa sem saber
    setTimeout(() => { if (o.pronto && !o.pronto() && o.em()) R.caiu(); }, 8000);
    // Nem todo aparelho avisa que a internet voltou: tenta de novo a cada 30 segundos
    setInterval(() => { if ((fora || o.n()) && document.visibilityState === 'visible' && navigator.onLine !== false) R.tenta(); }, 30000);
    return R;
  }
  const digitando = () => { const f = document.activeElement; return !!(f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && f.type !== 'checkbox'); };
  const liga = (sw, escopo) => { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(sw, { scope: escopo }).catch(() => { /* sem a cópia das telas, o resto funciona */ }); if (dono() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* o navegador decide */ }); };
  const SEM = 'Sem internet, e este aparelho ainda não tem uma cópia. Abra uma vez com internet e ele passa a funcionar sem ela.';
  G.SemRede = { junta, igual, manda, fila, busca, dono, sessao, erroLogin, sai, vigia, digitando, liga, quando, SEM };
})(typeof window === 'undefined' ? globalThis : window);

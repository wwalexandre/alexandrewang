// Treino de inglês (/ingles): login, nuvem, voz, ditado e correção. Nada aqui depende do Claude.
// - progresso: central_docs, um documento por pergunta, resposta e prova, com o id começando em en_;
// - perguntas e respostas prontas: documento privado en_base, com cópia neste aparelho para abrir sem internet;
// - voz e ditado: os do próprio navegador. Sem ditado, vale o microfone do teclado;
// - correção: o assistente gratuito da Central (/api/assistente, modo ingles). Sem ele, compare com a resposta pronta.
(function () {
  'use strict';
  const sb = window.supabase.createClient('https://apezjjrpvlglaawvhqoo.supabase.co', 'sb_publishable_eHbHUKdtoOVlIg87zQZAew_DgD-GK6J', { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: window.SemRede.busca } });
  const $ = i => document.getElementById(i), CB = 'ingles_base', CD = 'ingles_dono', CH = 'ingles_v1', CF = 'ingles_fila';
  const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, poe = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem espaço */ } };
  const tira = () => [CB, CD, CH, CF].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* nada */ } });
  let uid = '', T = null;

  // ---------- O que falta subir sobrevive a fechar a página ----------
  const fila = new Proxy(le(CF) || {}, { set(o, k, v) { o[k] = v; poe(CF, o); return true; }, deleteProperty(o, k) { delete o[k]; poe(CF, o); return true; } });
  const col = { doc: k => ({ async set(v) { const { error } = await sb.from('central_docs').upsert([{ user_id: uid, id: 'en_' + k, dados: v, atualizado_em: new Date().toISOString() }], { onConflict: 'user_id,id' }); if (error) throw error; } }) };

  // ---------- Voz do navegador ----------
  // Sotaque: britânico por padrão, em todas as telas, inclusive nas entrevistas. Quem pergunta e quem responde têm vozes diferentes.
  const ss = window.speechSynthesis, LING = { gb: 'en-GB', us: 'en-US', in: 'en-IN' }, NOMES = { gb: 'britânica', us: 'americana', in: 'indiana' };
  const sotaque = () => ((T && T.ve().meta) || (le(CH) || {}).meta || {}).so || 'gb';
  const vozes = s => { const nota = v => (/natural|premium|enhanced|neural|siri/i.test(v.name) ? 5 : 0) + (/daniel|serena|kate|sonia|ryan|libby|google|samantha|aria|jenny|neerja|rishi|veena/i.test(v.name) ? 2 : 0); return (ss ? ss.getVoices() : []).filter(v => v.lang.replace('_', '-').toLowerCase() === LING[s].toLowerCase()).sort((a, b) => nota(b) - nota(a)); };
  const qual = (s, papel) => { const l = vozes(s); return papel === 'buttery' && l[1] ? l[1] : l[0] || vozes('gb')[0] || vozes('us')[0] || (ss ? ss.getVoices().find(v => /^en/i.test(v.lang)) : null); };
  let vezV = 0;
  const diz = (x, o, eu) => new Promise(ok => {
    if (eu !== vezV) { ok(); return; }
    const s = (o && o.sotaque) || sotaque(), u = new SpeechSynthesisUtterance(x), v = qual(s, o && o.voice); u.lang = v ? v.lang : LING[s]; if (v) u.voice = v; u.rate = (o && o.rate) || 1;
    const teto = setTimeout(ok, 5000 + x.length * 140 / u.rate); u.onend = u.onerror = () => { clearTimeout(teto); ok(); }; ss.speak(u);
  });
  // Aceita uma frase ou uma conversa: [{ text, voice }]
  const voz = ss && {
    speak: async (x, o) => { ss.cancel(); const eu = ++vezV; for (const p of Array.isArray(x) ? x : [{ text: x, voice: o && o.voice }]) await diz(p.text, { ...o, voice: p.voice }, eu); },
    stop: () => { vezV++; ss.cancel(); }
  };
  if (ss) ss.getVoices();
  const semBritanica = () => ss && ss.getVoices().length > 0 && !vozes('gb').length;
  const nomeVoz = () => { const s = sotaque(), v = vozes(s)[0]; return v ? 'Voz ' + NOMES[s] + ' deste aparelho: ' + v.name + '.' : 'Este aparelho não tem voz ' + NOMES[s] + '. Vai usar outra em inglês.'; };

  // ---------- Ditado do navegador ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dit = SR && (() => {
    let r = null, quer = false, parcial = () => {}, final = () => {}, resto = '';
    const liga = lang => new Promise((ok, no) => {
      r = new SR(); r.lang = lang; r.continuous = true; r.interimResults = true; resto = ''; const eu = r;
      r.onstart = () => ok();
      r.onresult = e => { if (r !== eu) return; let p = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) { final({ text: t }); p = ''; } else p += t; } resto = p; if (p) parcial({ text: p }); };
      r.onerror = e => { if (/not-allowed|service-not-allowed/.test(e.error)) { quer = false; no({ code: 'not_granted' }); } };
      // O navegador para sozinho depois de um silêncio: guarda o que ouviu e volta a ouvir
      r.onend = () => { if (r !== eu) return; if (resto) { final({ text: resto }); resto = ''; } if (quer) liga(lang).catch(() => { quer = false; }); };
      try { r.start(); } catch (e) { no(e); }
    });
    return { start: o => { quer = true; if (ss) ss.cancel(); return liga(LING[sotaque()] || 'en-GB'); }, stop: async () => { quer = false; if (r) r.stop(); }, active: () => quer, onPartial: f => { parcial = f; }, onFinal: f => { final = f; } };
  })();

  // Escuta de uma frase só, para a pronúncia. Não mexe no texto das perguntas.
  let soFrase = null, junto = '';
  const escuta = async f => { if (!dit) return false; soFrase = f; junto = ''; try { await dit.start({}); return true; } catch (e) { soFrase = null; return false; } };
  const solta = () => { if (dit) dit.stop(); setTimeout(() => { soFrase = null; if (T) T.redesenha(); }, 900); };

  // ---------- Correção pelo assistente gratuito da Central ----------
  const cla = {
    json: async pergunta => {
      const { data } = await sb.auth.getSession(); if (!data.session) throw { code: 'sessao' };
      const r = await fetch('/api/assistente', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token }, body: JSON.stringify({ modo: 'ingles', pergunta }) }), j = await r.json().catch(() => ({}));
      if (!r.ok) throw { code: j.erro === 'desligado' || j.erro === 'chave' ? 'not_granted' : r.status === 429 ? 'rate_limited' : 'erro' };
      const t = String(j.resposta || ''); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    }
  };

  // ---------- Abrir ----------
  const tela = k => { ['boot', 'login', 'mfa'].forEach(x => { $(x).hidden = x !== k; }); $('fora').hidden = k === 'ok'; $('dentro').hidden = k !== 'ok'; };
  function mostra(B) {
    if (T) return; tela('ok');
    T = window.Ingles(B, { col, cla, voz, dit, fila, nuvem: 'Salvo neste aparelho', semBritanica, nomeVoz, escuta, solta });
    if (dit) {
      const escreve = x => { const a = $('tx'); if (a) { a.value = x; a.dispatchEvent(new Event('input')); } };
      dit.onPartial(({ text }) => { if (soFrase) soFrase((junto + ' ' + text).trim()); else escreve(T.ditado() + text); });
      dit.onFinal(({ text }) => { if (soFrase) { junto = (junto + ' ' + text).trim(); soFrase(junto); } else escreve(T.ditado(text)); });
    }
  }
  async function baixa() {
    const n = {};
    for (let i = 0; ; i += 1000) { const { data, error } = await sb.from('central_docs').select('id,dados').like('id', 'en\\_%').order('id').range(i, i + 999); if (error) throw error; data.forEach(x => { n[x.id.slice(3)] = x.dados; }); if (data.length < 1000) break; }
    return n;
  }
  async function abre(s) {
    try { const { data: n } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (n && n.nextLevel === 'aal2' && n.currentLevel !== 'aal2') { tela('mfa'); $('cod').focus(); return true; } } catch (e) { /* sem internet: segue com a cópia */ }
    uid = s.user.id; if (le(CD) && le(CD) !== uid) { tira(); for (const k of Object.keys(fila)) delete fila[k]; }
    const tem = le(CB); if (tem) mostra(tem);
    try {
      const n = await baixa(), B = n.base; delete n.base;
      if (!B) { if (!tem) { tira(); tela('login'); $('loginErr').textContent = 'Esta conta não tem acesso a esta página.'; return true; } return false; }
      poe(CB, B); poe(CD, uid); poe('ingles_em', Date.now());
      // Junta o aparelho com a nuvem: em cada documento vale o que foi mexido por último
      const M = le(CH) || {}; for (const k in M) if (!n[k] || (M[k].em || 0) > (n[k].em || 0)) { n[k] = M[k]; fila[k] = fila[k] || 1; }
      poe(CH, n); if (T) { T.recebe(n); T.estado('Salvo na nuvem'); } else { mostra(B); T.estado('Salvo na nuvem'); T.recebe(n); }
      junto1 = true; return true;
    } catch (e) { semConexao(); return false; }
  }
  document.addEventListener('submit', async e => {
    e.preventDefault(); const b = e.target.querySelector('button');
    if (e.target.id === 'login') { const er = $('loginErr'); er.textContent = ''; b.disabled = true; let r; try { r = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('se').value }); } catch (x) { r = { error: { name: 'AuthRetryableFetchError' }, data: {} }; } b.disabled = false; if (r.error || !r.data.session) { er.textContent = window.SemRede.erroLogin(r.error); return; } $('se').value = ''; abre(r.data.session); }
    if (e.target.id === 'mfa') { const er = $('mfaErr'), code = $('cod').value.replace(/\D/g, ''); er.textContent = ''; if (code.length !== 6) { er.textContent = 'Digite os 6 números do app.'; return; } b.disabled = true; const { data } = await sb.auth.mfa.listFactors(), fa = data && data.totp && data.totp[0], { error } = fa ? await sb.auth.mfa.challengeAndVerify({ factorId: fa.id, code }) : { error: true }; b.disabled = false; if (error) { er.textContent = 'Código inválido ou vencido. Tente o próximo.'; return; } const { data: d } = await sb.auth.getSession(); abre(d.session); }
  });
  const SN = window.SemRede; let junto1 = false;
  function semConexao() { if (!T) { tela('boot'); $('boot').textContent = SN.SEM; } else T.estado('Sem conexão. Salvo neste aparelho'); RV.caiu(); }
  // Voltou para a página ou para a internet: sobe o que falta e pega o que mudou em outro aparelho
  const RV = SN.vigia({ n: () => Object.keys(fila).length, em: () => le('ingles_em'), pronto: () => junto1, tenta: async () => { const s = await SN.sessao(sb); if (!s) { tela('login'); return false; } if (!(await abre(s))) throw new Error('rede'); for (let i = 0; i < 40 && Object.keys(fila).length; i++) await new Promise(r => setTimeout(r, 250)); if (Object.keys(fila).length) throw new Error('rede'); } });
  document.addEventListener('visibilitychange', () => { if (T && uid && document.visibilityState === 'visible') RV.tenta(); });
  SN.liga('/ingles/sw.js', '/ingles/');
  // Abre na hora com a última cópia e atualiza por trás. Sem internet, fica na cópia.
  const eu = SN.dono(); if (eu && le(CD) === eu && le(CB)) { uid = eu; mostra(le(CB)); } if (eu && navigator.onLine === false) semConexao();
  SN.sessao(sb).then(s => { if (s) abre(s); else tela('login'); }, semConexao);
})();

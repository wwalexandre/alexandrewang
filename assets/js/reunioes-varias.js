// Várias gravações de uma vez (marcar, juntar, copiar, trocar de pasta e apagar) e a ordem dos trechos dentro de uma conversa.
// As contas ficam separadas da tela para poderem ser testadas sem navegador.
(function () {
  'use strict';
  const MAX = 20;
  // Junta na ordem recebida. Cada gravação ganha números de parte só dela, para a pessoa "0-1" de uma não virar a da outra
  function juntar(l, T) {
    const falas = [], nomes = {}, juntou = [], notas = []; let t = 0, n = 0;
    l.forEach((m, i) => {
      const fs = m.falas || [], r = T.rotulos(m), dur = Math.ceil(Math.max(m.duracao_s || 0, ...fs.slice(-40).map(f => f.t + (f.d || 0)))), maior = fs.reduce((x, f) => Math.max(x, f.n || 0), 0);
      for (const f of fs) falas.push({ ...f, n: f.n + n, t: Math.round((f.t + t) * 10) / 10 });
      for (const f of fs) { const c = f.n + '-' + f.p, d = (f.n + n) + '-' + f.p; if (!nomes[d]) nomes[d] = (m.nomes || {})[c] || r[c].replace(/, (parte|gravação).*$/, '') + ', gravação ' + (i + 1) + (/, parte (\d+)$/.test(r[c]) ? ', parte ' + /, parte (\d+)$/.exec(r[c])[1] : ''); }
      for (const j of Array.isArray(m.juntou) ? m.juntou : [{ id: m.id, t: 0, n: 0, d: dur, o: m.titulo }]) juntou.push({ ...j, t: Math.round((j.t + t) * 10) / 10, n: j.n + n });
      if ((m.notas || '').trim()) notas.push(m.titulo + '\n' + m.notas.trim()); t += dur; n = (Math.floor((maior + n) / 1000) + 1) * 1000;
    });
    return { falas, nomes, juntou, notas: notas.join('\n\n').slice(0, 20000), duracao_s: Math.min(86400, Math.round(t)) };
  }
  // Nome dado por quem usa. "Pessoa 1, gravação 2" é só um lugar vazio, e a IA pode preencher
  const reais = nomes => Object.fromEntries(Object.entries(nomes).filter(([, v]) => !/^Pessoa \d/.test(v)));
  const troca = (l, i, d) => { const o = l.slice(), j = i + d; if (j < 0 || j >= o.length) return o;[o[i], o[j]] = [o[j], o[i]]; return o; };
  // Trechos da conversa: sobe, desce ou sai um parágrafo inteiro. A hora de cada fala não muda, para o áudio continuar certo
  const blocos = ps => ps.map(p => p.l.map(x => x.f));
  const moveTrecho = (ps, i, d) => troca(blocos(ps), i, d).flat(), tiraTrecho = (ps, i) => blocos(ps).filter((_, k) => k !== i).flat();
  // As partes de áudio das originais, na linha do tempo da gravação juntada
  const partesDe = (j, ps) => ps.map(p => ({ ...p, n: p.n + j.n, t0: p.t0 + j.t, ...(p.fim ? { fim: p.fim + j.t } : {}) }));

  function monta({ h, bt, st, sb, T, certo, semNet, desenha, pastas, muda, apaga, copia, md, resume, id, dia }) {
    let ligado = false, ordem = null, titulo = '', aviso = false, andando = ''; const S = new Set();
    const sai = () => { ligado = false; ordem = null; aviso = false; andando = ''; S.clear(); }, foca = k => { const n = document.getElementById(k); if (n) n.focus({ preventScroll: true }); };
    const marcadas = l => l.filter(m => S.has(m.id)), diz = n => (n === 1 ? '1 marcada' : n + ' marcadas');
    const inteiras = async ids => { const o = []; for (const i of ids) { const m = certo(await sb.from('reunioes').select('*').eq('id', i).maybeSingle()); if (m) o.push(m); } return o; };
    async function faz(txt, f, erro) { if (andando) return; if (semNet()) return st('Precisa de internet.'); andando = txt; desenha(); try { await f(); } catch (e) { st(e.message === 'rede' ? 'Precisa de internet.' : erro, true); } finally { andando = ''; desenha(); } }
    const caixa = (m, filhos) => h('label.linha', null, h('input', { type: 'checkbox', id: 'mk_' + m.id, checked: S.has(m.id), 'aria-label': 'Marcar ' + m.titulo, change: e => { if (e.target.checked) S.add(m.id); else S.delete(m.id); aviso = false; desenha(); foca('mk_' + m.id); } }), filhos);
    const liga = () => bt(ligado ? 'Cancelar' : 'Selecionar', () => { const v = !ligado; sai(); ligado = v; desenha(); foca('vSel'); }, 'q', { id: 'vSel', 'aria-pressed': String(ligado) });
    function barra(todas, vista) {
      if (!ligado || ordem) return null; const l = marcadas(todas), n = l.length, tudo = vista.length > 0 && vista.every(m => S.has(m.id));
      if (aviso) return h('div.barra', { role: 'group', 'aria-label': 'Apagar gravações' }, h('b', null, 'Apagar ' + (n === 1 ? '1 gravação' : n + ' gravações') + '? O texto, o áudio e as imagens somem. Não dá para desfazer.'), h('div.row', null, bt(andando || 'Apagar ' + n, () => faz('Apagando', async () => { const erro = []; for (const m of l) try { await apaga(m); S.delete(m.id); } catch (e) { erro.push(m); } aviso = false; if (!erro.length) sai(); st(erro.length ? erro.length + ' não apagaram e continuam marcadas. Tente de novo.' : n === 1 ? 'Gravação apagada.' : n + ' gravações apagadas.'); }, 'Não apagou. Tente de novo.'), 'per', { id: 'vApS', disabled: !!andando }), bt('Manter', () => { aviso = false; desenha(); foca('vAp'); }, 'q')));
      return h('div.barra', { role: 'group', 'aria-label': 'O que fazer com as marcadas' }, h('b', { role: 'status' }, andando ? andando + '...' : n ? diz(n) : 'Marque as gravações na lista'), h('div.row', null,
        bt('Juntar', () => { if (n > MAX) return st('Junte até ' + MAX + ' de cada vez.'); ordem = l.slice().sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio)); titulo = ''; desenha(); scrollTo(0, 0); foca('jT'); }, 'rec', { id: 'vJu', disabled: n < 2 || !!andando }),
        bt('Copiar textos', () => faz('Copiando', async () => { const x = (await inteiras(l.map(m => m.id))).map(md).join('\n\n'); await copia(x, n === 1 ? 'Texto copiado.' : 'Os ' + n + ' textos foram copiados.'); }, 'Não copiou. Tente de novo.'), 'q', { disabled: !n || !!andando }),
        h('select', { id: 'vPa', 'aria-label': 'Mudar as marcadas de pasta', disabled: !n || !!andando, change: e => { const p = e.target.value; if (p) faz('Mudando', async () => { for (const m of l) await muda(m.id, { assunto: p, assunto_meu: true }); st('Pasta trocada em ' + (n === 1 ? '1 gravação.' : n + ' gravações.')); }, 'Nem todas mudaram de pasta. Tente de novo.'); } }, h('option', { value: '' }, 'Mudar de pasta'), pastas().map(p => h('option', { value: p.id }, p.n))),
        bt('Apagar', () => { aviso = true; desenha(); foca('vApS'); }, 'q', { id: 'vAp', disabled: !n || !!andando }), bt(tudo ? 'Desmarcar todas' : 'Marcar todas', () => { for (const m of vista) if (tudo) S.delete(m.id); else S.add(m.id); desenha(); }, 'lk', { id: 'vTo' })));
    }
    // A ordem em que os textos entram, com o título da nova
    function painel() {
      if (!ordem) return null; const mexe = (i, d) => { ordem = troca(ordem, i, d); desenha(); const k = 'jM_' + ordem[i + d].id; foca(k + 'c'); foca(k + 'b'); foca(k + (d < 0 ? 'c' : 'b')); };
      return h('section.junta', { 'aria-labelledby': 'jH' }, h('h2', { id: 'jH' }, 'Juntar ' + ordem.length + ' gravações'), h('p.g', null, 'As originais continuam guardadas. A nova leva o texto, as pessoas, as notas e um resumo de tudo. Os prints ficam nas originais.'),
        h('ol', null, ordem.map((m, i) => h('li', null, h('span', null, h('b', null, m.titulo), h('small', null, dia(m))), h('span.mv', null, bt('Subir', () => mexe(i, -1), 'q', { id: 'jM_' + m.id + 'c', disabled: !i, 'aria-label': 'Subir ' + m.titulo }), bt('Descer', () => mexe(i, 1), 'q', { id: 'jM_' + m.id + 'b', disabled: i === ordem.length - 1, 'aria-label': 'Descer ' + m.titulo }))))),
        h('label', { for: 'jT' }, 'Nome da nova'), h('input', { id: 'jT', type: 'text', maxlength: 200, autocomplete: 'off', value: titulo, placeholder: 'Pode deixar em branco', input: e => { titulo = e.target.value; } }),
        h('div.row', null, bt(andando ? andando + '...' : 'Juntar agora', () => faz('Juntando', async () => {
          const l = await inteiras(ordem.map(m => m.id)), sem = l.filter(m => !(m.falas || []).length || m.falas.some(f => f.v)); if (l.length < 2 || l.length !== ordem.length) throw new Error('banco'); if (sem.length) return st('"' + sem[0].titulo + '" ainda não tem a transcrição final. Tire ela da lista ou espere.');
          const j = juntar(l, T); if (l.reduce((s, m) => s + (m.duracao_s || 0), 0) > 86400) return st('Passou de 24 horas. Junte menos gravações.'); const nome = titulo.trim().slice(0, 200), novo = { id: id(), titulo: nome || (l.length + ' gravações: ' + l[0].titulo).slice(0, 200), estado: 'pronta', inicio: l.map(m => m.inicio).sort().pop(), ...j, ...(l[0].assunto ? { assunto: l[0].assunto } : {}) };
          certo(await sb.from('reunioes').insert(novo)); sai(); location.hash = '#/r/' + novo.id; st('Pronto. As originais continuam na lista.'); setTimeout(() => resume(novo, j.nomes), 1500);
        }, 'Não juntou. Nada mudou nas originais.'), 'rec', { id: 'jV', disabled: !!andando }), bt('Voltar', () => { ordem = null; desenha(); foca('vJu'); }, 'q', { disabled: !!andando })));
    }
    return { sai, ligado: () => ligado, caixa, liga, barra, painel };
  }
  const tudo = { MAX, juntar, reais, troca, moveTrecho, tiraTrecho, partesDe, monta }; if (typeof module === 'object' && module.exports) module.exports = tudo; else window.ReunioesVarias = tudo;
})();

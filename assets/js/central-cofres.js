// Dinheiro: um cofre por meta. Mostra quanto custa, quanto já tem e quanto falta por mês até a data.
// Só faz conta com os números que o dono digita. Não é recomendação de investimento. Arquivo público e sem nenhum dado.
(function (raiz) {
  'use strict';
  const num = t => { const v = String(t == null ? '' : t).replace(/[^\d.,]/g, ''); const n = parseFloat(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(v) ? v.replace(/\./g, '') : v); return isFinite(n) ? n : 0; };
  const rs = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  // Meses de guardar até a data, contando o mês atual. Data vencida ou neste mês vale 1.
  const meses = (hoje, ate) => { const [a, b] = hoje.split('-').map(Number), [c, d] = ate.split('-').map(Number); return Math.max(1, (c - a) * 12 + d - b); };
  const conta = (c, hoje) => { const falta = Math.max(0, (c.alvo || 0) - (c.tem || 0)), m = c.ate ? meses(hoje, c.ate) : 0; return { falta, m, mes: falta && m ? falta / m : 0, p: c.alvo ? Math.min(1, (c.tem || 0) / c.alvo) : 0 }; };
  function lista(D, M) { const o = {}; (D.cofres || []).forEach((c, i) => { o['cf_' + c.id] = { n: c.n, alvo: c.alvo, ate: c.ate, obs: c.obs, tem: 0, i }; }); Object.keys(M).filter(k => k.startsWith('cf_')).forEach(k => { o[k] = { i: 99, ...o[k], ...M[k] }; }); return Object.entries(o).filter(x => !x[1].del).map(([k, v]) => ({ k, ...v })).sort((x, y) => x.i - y.i || (x.k < y.k ? -1 : 1)); }
  const junta = (l, hoje) => l.reduce((t, c) => t + conta(c, hoje).mes, 0);
  function tela(o) {
    const { h, bt, det, D, M, hoje, salva } = o, s = window.CentralCenas.s, L = lista(D, M), q = M.conta || {}, pede = junta(L, hoje), tem = q.a || 0, dt = d => d.slice(5, 7) + '/' + d.slice(0, 4);
    const guarda = c => { const { k, i, ...v } = c; return { ...v, at: hoje }; };
    const pote = c => { const p = conta(c, hoje).p, y = 92 - 70 * p; return s('svg', { viewBox: '0 0 80 100', class: 'pote', role: 'img', 'aria-label': Math.round(p * 100) + '% guardado' }, s('clipPath', { id: 'cl' + c.k }, s('path', { d: 'M14 22h52c8 8 8 14 8 22v36c0 8-5 14-13 14H19C11 94 6 88 6 80V44c0-8 0-14 8-22z' })), s('g', { 'clip-path': 'url(#cl' + c.k + ')' }, s('rect', { x: 0, y: 0, width: 80, height: 100, class: 'pv' }), p > 0 && s('path', { d: 'M-80 ' + y + 'q10 -5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V110H-80Z', class: 'pn' })), s('path', { d: 'M14 22h52c8 8 8 14 8 22v36c0 8-5 14-13 14H19C11 94 6 88 6 80V44c0-8 0-14 8-22z', class: 'pb' }), s('path', { d: 'M12 10h56v10H12z', class: 'pt' })); };
    const campos = (id, c) => h('div.duo', null, h('p', null, h('label', { for: 'cn' + id }, 'Para quê'), h('input', { type: 'text', id: 'cn' + id, maxlength: 60, autocomplete: 'off', value: c.n || '' })), h('p', null, h('label', { for: 'ca' + id }, 'Quanto custa (R$)'), h('input', { type: 'text', id: 'ca' + id, inputmode: 'decimal', autocomplete: 'off', value: c.alvo ? String(c.alvo).replace('.', ',') : '' })), h('p', null, h('label', { for: 'cd' + id }, 'Até quando'), h('input', { type: 'month', id: 'cd' + id, value: (c.ate || '').slice(0, 7), min: hoje.slice(0, 7), placeholder: 'AAAA-MM' })));
    const cofre = c => { const x = conta(c, hoje);
      return h('article.cf', null, pote(c), h('div', null, h('h3', null, c.n), c.alvo ? h('p', null, h('b.cfv', null, rs(c.tem || 0)), ' de ' + rs(c.alvo) + (c.ate ? ', até ' + dt(c.ate) : '')) : h('p', null, 'Falta dizer quanto custa.'),
        c.alvo > 0 && h('p.cfm', null, !x.falta ? 'Cofre cheio.' : x.m ? ['Guarde ', h('b', null, rs(x.mes) + ' por mês'), x.m === 1 ? ' neste mês.' : ', por ' + x.m + ' meses.'] : 'Ponha uma data para saber quanto guardar por mês.'), c.obs && h('p.g', null, c.obs),
        c.alvo > 0 && x.falta > 0 && h('form.l', { id: 'fcfg_' + c.k }, h('input', { type: 'text', id: 'cg' + c.k, inputmode: 'decimal', autocomplete: 'off', placeholder: 'Quanto guardou', 'aria-label': 'Quanto guardou para ' + c.n }), h('button', null, 'Guardei')),
        det('cfe' + c.k, c.alvo ? 'Mudar este cofre' : 'Preencher este cofre', h('form', { id: 'fcfe_' + c.k }, campos(c.k, c), h('p', null, h('label', { for: 'ct' + c.k }, 'Já tenho guardado (R$)'), h('input', { type: 'text', id: 'ct' + c.k, inputmode: 'decimal', autocomplete: 'off', value: c.tem ? String(c.tem).replace('.', ',') : '' })), h('div.row', null, h('button', null, 'Salvar'), bt('Tirar este cofre', () => salva(c.k, { ...guarda(c), del: true }), 'lk', { id: 'cx' + c.k })))))); };
    const nm = L.filter(c => conta(c, hoje).mes > 0).length, sobra = tem - pede;
    return h('section.cfs', null, h('h2', null, 'Um cofre por meta'),
      h('div.cfr', null, h('div', null, h('p', null, 'Seus cofres pedem'), h('p.cfg1', null, rs(pede)), h('p', null, 'por mês' + (nm ? ', em ' + (nm === 1 ? '1 cofre' : nm + ' cofres') : ''))), h('form', { id: 'fcfm' }, h('label', { for: 'cfM' }, 'Quanto você consegue guardar por mês (R$)'), h('div.l', null, h('input', { type: 'text', id: 'cfM', inputmode: 'decimal', autocomplete: 'off', value: tem ? String(tem).replace('.', ',') : '' }), h('button', null, 'Salvar')),
        h('p', { role: 'status' }, !tem ? 'Preencha e a Central diz se cabe.' : sobra >= 0 ? ['Cabe. ', sobra > 0 && 'Sobram ' + rs(sobra) + ' por mês.'] : ['Não cabe: faltam ', h('b', null, rs(-sobra) + ' por mês'), '. Mude uma data ou um valor.']))),
      h('div.cfl', null, L.map(cofre)), det('cfn', 'Criar um cofre', h('form', { id: 'fcfn' }, campos('novo', {}), h('button', null, 'Criar'))), h('p.g', null, 'É só uma conta com os números que você digita. Não movimenta dinheiro nem indica investimento. Os valores ficam no seu banco privado.'));
  }
  // Formulários dos cofres. Devolve true quando o formulário é daqui.
  function envia(id, o) {
    const { $, D, M, hoje, salva, abre } = o, L = lista(D, M), pega = k => { const c = L.find(x => x.k === k) || {}, { k: _, i, ...v } = c; return v; }, le = k => { const n = $('cn' + k).value.trim(), a = num($('ca' + k).value), d = $('cd' + k).value; return { n, alvo: a, ate: /^\d{4}-\d\d$/.test(d) ? d + '-28' : '' }; };
    if (id === 'fcfm') { const a = num($('cfM').value); $('cfM').defaultValue = $('cfM').value; salva('conta', { ...M.conta, a, at: hoje }); return true; }
    if (id === 'fcfn') { const v = le('novo'); if (!v.n) { $('cnnovo').focus(); return true; } ['cn', 'ca', 'cd'].forEach(x => { $(x + 'novo').value = ''; }); abre('cfn', false); salva('cf_' + Date.now(), { ...v, tem: 0, at: hoje }); return true; }
    if (id.startsWith('fcfg_')) { const k = id.slice(5), v = num($('cg' + k).value); if (!v) { $('cg' + k).focus(); return true; } $('cg' + k).value = ''; const c = pega(k); salva(k, { ...c, tem: (c.tem || 0) + v, l: [...(c.l || []), { d: hoje, v }].slice(-200), at: hoje }); return true; }
    if (id.startsWith('fcfe_')) { const k = id.slice(5), v = le(k); if (!v.n) { $('cn' + k).focus(); return true; } const tem = num($('ct' + k).value); ['cn', 'ca', 'cd', 'ct'].forEach(x => { $(x + k).defaultValue = $(x + k).value; }); abre('cfe' + k, false); salva(k, { ...pega(k), ...v, tem, at: hoje }); return true; }
    return false;
  }
  const API = { tela, envia, conta, lista, junta, meses, num };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CentralCofres = API;
})(typeof window === 'undefined' ? globalThis : window);

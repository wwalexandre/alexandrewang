// Melhoria contínua por regras: o uso da semana vira um problema, o problema vira uma mudança no site,
// e sete dias depois a medida decide se ela fica ou volta. Não depende de nenhuma IA.
// Arquivo público e sem nenhum dado. Cada mudança é um documento me_<dia>; o que ela liga fica em "ajuste".
(function (raiz) {
  'use strict';
  const DIA = 864e5, dn = d => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) / DIA), iso = n => new Date(n * DIA).toISOString().slice(0, 10), som = (d, n) => iso(dn(d) + n);
  const soma = o => Object.values(o || {}).reduce((a, b) => a + b, 0), v1 = x => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), min = s => Math.round(s / 60) + ' min';
  // [nome, conta, 1 se maior é melhor e -1 se menor é melhor]. r = resumo do uso, n = dias, o = contagens do plano
  const MEDE = {
    faz: ['minutos treinando por dia', (r, n) => r.faz / 60 / n, 1], tot: ['minutos na Central por dia', (r, n) => r.tot / 60 / n, 1], dias: ['dias com uso por semana', (r, n) => Object.keys(r.dias).length * 7 / n, 1],
    rap: ['de cada 100 telas abertas, quantas você deixou em menos de 10 segundos', r => soma(r.rap) / Math.max(1, soma(r.ent)) * 100, -1], feitas: ['atividades feitas por semana', (r, n, f) => f * 7 / n, 1]
  };
  const mede = k => MEDE[k] || [k + ', minutos por dia', (r, n) => (r.tela[k] || 0) / 60 / n, 1];
  // As regras, da que mais pesa nas metas para a que menos pesa
  function regras(u) {
    const l = [], r = u.semana, ent = soma(r.ent), rap = soma(r.rap);
    if (r.tot > 900 && r.faz / r.tot < .35) l.push({ id: 'foco', ch: 'foco', val: 1, med: 'faz', prob: 'Você organiza mais do que treina', prova: min(r.faz) + ' treinando e ' + min(r.tot - r.faz) + ' olhando plano, calendário e mural em 7 dias.', t: 'Hoje abre só com o que fazer', por: 'O resto da tela fica fechado em "Ver o resto do dia". Com menos para olhar, sobra tempo para treinar.' });
    if (ent >= 20 && rap / ent >= .4) l.push({ id: 'barra', ch: 'barra', val: 1, med: 'rap', prob: 'Você pula de aba em aba', prova: rap + ' de ' + ent + ' telas foram abertas e deixadas em menos de 10 segundos.', t: 'A atividade de agora aparece em todas as abas', por: 'Uma linha no topo leva direto ao que fazer, de onde você estiver.' });
    if (u.parado) l.push({ id: 'prim_' + u.parado[0], ch: 'prim', val: u.parado[0], med: 'faz', prob: u.parado[1] + ' ficou parado', prova: u.parado[4] ? 'Ainda não há nenhum registro dele.' : 'Faz ' + u.parado[2] + ' dias sem nenhum registro.', t: u.parado[1] + ' vira o treino do dia', por: 'Ele entra no passo 2 de Hoje até voltar a andar.' });
    if (u.venceram >= 3 && u.feitas === 0) l.push({ id: 'curta', ch: 'curta', val: 1, med: 'feitas', prob: 'Nenhuma atividade foi concluída', prova: u.venceram + ' atividades passaram do dia e nenhuma foi marcada em 7 dias.', t: 'Uma versão de 10 minutos em cada atividade', por: 'Começar pequeno é melhor do que não começar.' });
    return l;
  }
  // Compara antes e depois. Sem antes, não inventa resultado.
  function veredito(m, u) {
    const d = u.hoje, dec = dn(d) - dn(m.ini); if (dec < 7) return null;
    const n = Math.min(14, dec), [nome, f, lado] = mede(m.med), fim = som(m.ini, n - 1), r = u.resumo(m.ini, fim), com = Object.keys(r.dias).length;
    if (com < 3 && dec < 14) return null; // usou pouco: espera mais uma semana
    const na = Math.min(14, dn(m.ini) - dn(u.primeiro || m.ini)), dep = f(r, n, u.feitasEm(m.ini, fim)), ant = na >= 3 ? f(u.resumo(som(m.ini, -na), som(m.ini, -1)), na, u.feitasEm(som(m.ini, -na), som(m.ini, -1))) : null;
    const b = { antes: ant, depois: dep, nome };
    if (com < 3) return { ...b, res: 'voltou', lic: 'Quase não houve uso em 14 dias, então não provou nada. Voltou como era.' };
    if (ant == null) return { ...b, res: 'neutro', lic: 'Não havia medida de antes. Ficou, e agora serve de base: ' + v1(dep) + ' ' + nome + '.' };
    const g = (dep - ant) * lado, rel = ant ? g / ant : (g > 0 ? 1 : 0), de = 'De ' + v1(ant) + ' para ' + v1(dep) + ' ' + nome + '.';
    if (rel >= .15) return { ...b, res: 'ficou', lic: de + ' Melhorou, então ficou.' };
    return { ...b, res: 'voltou', lic: de + (rel <= -.15 ? ' Piorou' : ' Não fez diferença') + ', então voltou como era.' };
  }
  // Roda ao abrir: fecha o teste que venceu e, se não há teste andando, começa outro. Devolve o que gravar.
  function roda(u) {
    const o = {}, l = u.mudancas, at = l.find(x => !x.res); let aj = { ...u.ajuste };
    if (at) {
      const r = veredito(at, u); if (!r) return null;
      const { id, ...x } = at; o[id] = { ...x, res: r.res, lic: r.lic, antes: r.antes, depois: r.depois, fim: u.hoje, quem: 'site' };
      if (r.res === 'voltou' && at.ch) { delete aj[at.ch]; o.ajuste = aj; }
      return o; // a próxima começa no dia seguinte, para não misturar as duas medidas
    }
    if (Object.keys(u.semana.dias).length < 3 || l.some(x => x.ini === u.hoje || x.fim === u.hoje)) return null;
    const ja = new Set(l.filter(x => x.regra && dn(u.hoje) - dn(x.ini) < 60).map(x => x.regra)), c = regras(u).find(x => !ja.has(x.id) && aj[x.ch] == null); if (!c) return null;
    aj[c.ch] = c.val; o.ajuste = aj; o['me_' + u.hoje] = { t: c.t, por: c.por, prob: c.prob, prova: c.prova, med: c.med, regra: c.id, ch: c.ch, g: u.meta || '', ini: u.hoje, auto: 1 };
    return o;
  }
  const RES = { ficou: 'Ficou', voltou: 'Voltou como era', neutro: 'Serviu de base' };
  function tela(o) {
    const { h, bt, br, det, u } = o, l = u.mudancas, at = l.find(x => !x.res), fe = l.filter(x => x.res), pas = (n, t, ...c) => h('li', null, h('b', null, t), h('div', null, ...c));
    let a;
    if (at) {
      const [nome, f] = mede(at.med), n = Math.min(14, dn(u.hoje) - dn(at.ini)), na = Math.min(14, dn(at.ini) - dn(u.primeiro || at.ini)), ant = na >= 3 ? f(u.resumo(som(at.ini, -na), som(at.ini, -1)), na, u.feitasEm(som(at.ini, -na), som(at.ini, -1))) : null, dep = n ? f(u.resumo(at.ini, som(at.ini, n - 1)), n, u.feitasEm(at.ini, som(at.ini, n - 1))) : null, g = u.metas.find(x => x.id === at.g);
      a = h('ol.cic', null, pas(1, 'Problema', h('p', null, at.prob || at.por), at.prova && h('small', null, at.prova)), pas(2, 'Mudança no site', h('p', null, at.t), at.prob && h('small', null, at.por), g && h('small', null, 'Ajuda em: ' + g.n)),
        pas(3, 'Medida', h('p', null, (ant == null ? 'Antes: sem medida. ' : 'Antes: ' + v1(ant) + '. ') + (dep == null ? 'Agora: começa a contar hoje.' : 'Agora: ' + v1(dep) + '.')), h('small', null, nome.replace(/^./, c => c.toUpperCase()) + '.')),
        pas(4, 'Resultado', h('p', null, n < 7 ? 'Sai em ' + br(som(at.ini, 7)) + '. Se não melhorar, volta sozinho como era.' : 'Usou pouco nesta semana. O resultado sai até ' + br(som(at.ini, 14)) + '.'), h('div.row', null, bt('Voltar como era agora', () => o.desfaz(at), 'q', { id: 'ciX' }))));
    } else { const c = regras(u)[0]; a = h('p', null, Object.keys(u.semana.dias).length < 3 ? 'Preciso de 3 dias de uso na semana para achar o que mudar.' : fe.some(x => x.fim === u.hoje) ? 'O teste anterior acabou de fechar. O próximo começa amanhã.' : c ? 'Nenhum teste novo hoje. O que está à vista: ' + c.prob.toLowerCase() + '.' : 'Nada chamou atenção no uso desta semana.'); }
    return h('section.cicl', null, h('h2', { 'data-s': 'Melhoria da semana' }, 'A melhoria desta semana'), h('p.g', null, 'O site olha o seu uso, muda uma coisa por vez e confere se ajudou. Faz isso sozinho, sem IA.'), a,
      fe.length > 0 && det('melh', 'O que já foi testado (' + fe.length + ')', fe.map(x => h('div.par', null, h('b', null, RES[x.res] + ': ' + x.t), x.prob && h('p', null, 'Problema: ' + x.prob + '.'), h('p.g', null, [br(x.ini) + ' a ' + br(x.fim || x.ini), x.lic].filter(Boolean).join('. '))))));
  }
  // Aviso curto em Hoje, nos dois primeiros dias de uma mudança e no dia do resultado
  function aviso(o) {
    const { h, bt, u } = o, at = u.mudancas.find(x => !x.res && x.auto && dn(u.hoje) - dn(x.ini) < 2), fe = u.mudancas.find(x => x.res && x.quem === 'site' && dn(u.hoje) - dn(x.fim) < 2), x = at || fe; if (!x) return null;
    return h('section.notou', null, h('h2', { 'data-s': 'Melhoria da semana' }, at ? 'O site mudou por causa do seu uso' : 'Resultado: ' + RES[x.res].toLowerCase()), h('p', null, at ? x.prob + '. ' + x.prova + ' Mudança: ' + x.t.toLowerCase() + '.' : x.t + '. ' + x.lic), h('div.row', null, bt('Ver a melhoria', () => o.vai('uso'), 'q', { id: 'ciV' }), at && bt('Voltar como era', () => o.desfaz(at), 'lk', { id: 'ciD' })));
  }
  const C = { regras, veredito, roda, tela, aviso };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralCiclo = C;
})(typeof window === 'undefined' ? globalThis : window);

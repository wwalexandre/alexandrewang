// Tarefa concluída não pode sumir nem trocar de nome quando o plano muda. Rodar: node tests/concluidas.mjs
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../assets/js/central-tarefas.js');
let ruim = 0; const eh = (n, a) => { if (!a) { ruim++; console.log('FALHOU: ' + n); } };
const d = '2027-01-05', antes = { dias: [{ d, t: [['Ler A (30 min)'], ['Fazer B (1 h)']] }] }, M = {};
M[d + '_0'] = C.comNome(antes, M, d + '_0', { ok: true, at: d }); M[d + '_1'] = C.comNome(antes, M, d + '_1', { ok: true, at: d });
eh('grava o nome', M[d + '_1'].t === 'Fazer B (1 h)');
const acha = (D, id) => C.todas(D, M).find(x => x.id === id);
eh('tarefa trocada mantém o nome concluído', acha({ dias: [{ d, t: [['Outra coisa'], ['Fazer B (1 h)']] }] }, d + '_0').t === 'Ler A (30 min)');
eh('tarefa que saiu do dia continua', acha({ dias: [{ d, t: [['Ler A (30 min)']] }] }, d + '_1').t === 'Fazer B (1 h)');
eh('dia que saiu do plano continua', C.doDia({ dias: [] }, M, d).length === 2);
eh('sem repetir', C.todas(antes, M).length === 2);
eh('desmarcar não guarda nome', !('t' in C.comNome(antes, M, d + '_0', { ok: false, at: d })));
eh('outros documentos não mudam', !('t' in C.comNome(antes, M, d + '_pouco', { ok: true, at: d })));
M.tn_1700000000000 = { t: 'Nova', d }; M.x_1700000000000 = C.comNome(antes, M, 'x_1700000000000', { ok: true, at: d }); delete M.tn_1700000000000;
eh('atividade nova apagada continua concluída', acha(antes, 'x_1700000000000').t === 'Nova');
eh('marca antiga sem nome segue o plano', C.todas(antes, { [d + '_0']: { ok: true, at: d } })[0].t === 'Ler A (30 min)');
console.log(ruim ? ruim + ' falha(s)' : 'Concluídas: tudo certo.'); process.exit(ruim ? 1 : 0);

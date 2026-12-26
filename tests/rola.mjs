// node tests/rola.mjs : confere como as atividades atrasadas mudam de dia
import { createRequire } from 'node:module';
const { rola } = createRequire(import.meta.url)('../assets/js/central-rola.js');
const soma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const T = (id, d, tt, min, p) => ({ id, d, tt, min, p });
const base = { hoje: '2027-01-05', soma, fora: id => id === 'feita', parado: d => d === '2027-01-07', livre: d => (d === '2027-01-05' ? 60 : 300), prazo: x => x.p || '', mudou: x => (x.id === 'cansada' ? 3 : 0) };
const roda = (tudo, m) => { const r = rola({ ...base, tudo, ...m }); return JSON.stringify([r.mover.map(([x, d]) => x.id + ':' + d.slice(8)), r.largar.map(x => x.id), r.decidir.map(x => x.id), r.aconteceu.map(x => x.id)]); };
const casos = [
  ['uma por dia, pula a folga e respeita o tempo de hoje', roda([T('a', '2027-01-04', 'Ler', 60), T('b', '2027-01-04', 'Escrever', 60), T('c', '2027-01-03', 'Montar', 120)]), '[["c:06","a:05","b:08"],[],[],[]]'],
  ['dia cheio não recebe', roda([T('a', '2027-01-04', 'Ler', 60), T('x', '2027-01-06', 'Cheio', 120), T('y', '2027-01-05', 'Hoje', 30)]), '[["a:08"],[],[],[]]'],
  ['quem tem prazo antes vai primeiro, e não passa do prazo', roda([T('a', '2027-01-03', 'Sem prazo', 30), T('b', '2027-01-04', 'Com prazo', 30, '2027-01-05'), T('c', '2027-01-04', 'Também', 30, '2027-01-05')]), '[["b:05","a:06"],[],["c"],[]]'],
  ['repetida não acumula', roda([T('j1', '2027-01-04', 'Joule: tarefa do dia', 20), T('j2', '2027-01-05', 'Joule: tarefa do dia', 20), T('j3', '2027-01-06', 'Joule: tarefa do dia', 20)]), '[[],["j1"],[],[]]'],
  ['hora marcada pergunta, cansada decide, feita some', roda([T('e', '2027-01-04', 'Entrevista na empresa', 60), T('cansada', '2027-01-04', 'Velha', 20), T('feita', '2027-01-04', 'Pronta', 20)]), '[[],[],["cansada"],["e"]]'],
  ['dia leve tira a última, nunca a principal', roda([T('p', '2027-01-05', 'Principal', 80), T('s', '2027-01-05', 'Segunda', 40)], { leve: true, livre: () => 300 }), '[["s:06"],[],[],[]]']
];
let e = 0; for (const [n, r, q] of casos) if (r !== q) { e++; console.log(n, '\n  veio ', r, '\n  era  ', q); }
console.log(e ? e + ' erro(s)' : 'Mudança de dia: ' + casos.length + ' casos certos.'); process.exit(e ? 1 : 0);

// O áudio do dia: quatro partes mais o inglês, datas faladas por extenso e nada de "undefined".
import assert from 'node:assert'; import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../assets/js/central-ouvir.js');
assert.equal(C.falado('Prova em 23/01, às 10h15, 45 min'), 'Prova em 23 de janeiro, às 10 e 15, 45 minutos'); assert.equal(C.falado('1/02 às 9h'), 'primeiro de fevereiro às 9 horas');
const b = { hora: 8, nome: '', diaTx: 'segunda, 28/12', dura: m => m + ' min', tarefas: [{ t: 'Curso X', min: 120, pq: 'É a ferramenta do cargo.' }, { t: 'SQL' }, { t: 'Ler' }], agenda: [{ h: '09:00', t: 'Entrevista' }, { t: 'Aniversário' }], pilula: ['JOIN', 'Junta duas tabelas.', 'Um exemplo.'], caminho: { obj: 'Obj', parada: 'Prova', dias: 3, frase: 'Se fizer tudo, chega.', por: 'Abre portas' }, datas: [['04/01', 'Reunião']], melhorar: ['Falar devagar', 'Pare ao fim da frase'], folga: '' };
for (const o of [b, { ...b, tarefas: [], agenda: [], caminho: null, melhorar: null, pilula: null, datas: [] }, { ...b, folga: 'Férias', hora: 20 }]) { const r = C.roteiro(o), t = JSON.stringify(r); assert.ok(!/undefined|null|NaN/.test(t), t); assert.ok(r.every(p => p.l.length)); assert.ok(C.minutos(r) <= 5); }
assert.deepEqual(C.roteiro(b).map(x => x.n), ['O que fazer hoje', 'Pílula de conhecimento', 'O seu futuro', 'O que melhorar', 'Em inglês']);
console.log('Ouvir: tudo certo.');

// node tests/sql.mjs : roda as respostas dos exercícios num banco em memória e confere o resultado mostrado na tela.
// Com "grava", refaz assets/js/central-sql-res.js.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
const L = f => readFileSync(new URL('../assets/js/' + f, import.meta.url), 'utf8'), W = {};
const grava = process.argv[2] === 'grava';
if (!grava) new Function('window', L('central-sql-res.js'))(W);
new Function('window', L('central-sql.js'))(W);
const { EX, criar, confere } = W.CentralSQL, db = new DatabaseSync(':memory:'), R = {}; let erros = 0;
db.exec(criar());
for (const x of EX) {
  const l = db.prepare(x.r).all(); if (!l.length) { console.log('vazio', x.n); erros++; }
  R[x.n] = [Object.keys(l[0] || {}), l.map(o => Object.values(o))];
  if (confere(x, x.r).some(c => !c[1])) { console.log('a resposta não passa na correção', x.n, confere(x, x.r)); erros++; }
  if (confere(x, x.e).every(c => c[1])) { console.log('o esqueleto já passa sem fazer nada', x.n); if (!/_{3,}/.test(x.e)) erros++; }
}
if (grava) writeFileSync(new URL('../assets/js/central-sql-res.js', import.meta.url), '// Resultado das consultas dos exercícios, gerado por: node tests/sql.mjs grava\nwindow.CentralSQLRes = ' + JSON.stringify(R) + ';\n');
else if (JSON.stringify(R) !== JSON.stringify(W.CentralSQLRes)) { console.log('resultado diferente do guardado'); erros++; }
console.log(erros ? erros + ' erro(s)' : 'SQL: ' + EX.length + ' exercícios certos.'); process.exit(erros ? 1 : 0);

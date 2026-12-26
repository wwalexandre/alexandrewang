// node tests/sql.mjs : roda as respostas dos exercícios num banco em memória e confere o resultado mostrado na tela.
// Com "grava", refaz assets/js/central-sql-res.js.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync } from 'node:fs';
const L = f => readFileSync(new URL('../assets/js/' + f, import.meta.url), 'utf8'), W = {};
const grava = process.argv[2] === 'grava';
if (!grava) new Function('window', L('central-sql-res.js'))(W);
new Function('window', L('central-sql.js'))(W);
const { EX, CAP, OP, passa, criar, confere } = W.CentralSQL, R = {}; let erros = 0;
for (const x of EX) {
  // Cada exercício roda num banco só dele; os que criam ou gravam mostram o resultado com "ver"
  const roda = s => { const b = new DatabaseSync(':memory:'); b.exec(criar()); if (x.pre) b.exec(x.pre); let r; if (x.ver) { b.exec(s); r = b.prepare(x.ver).all(); } else r = b.prepare(s).all(); b.close(); return r; };
  const l = roda(x.r); if (!l.length) { console.log('vazio', x.n); erros++; }
  R[x.n] = [Object.keys(l[0] || {}), l.map(o => Object.values(o))];
  if (confere(x, x.r).some(c => !c[1])) { console.log('a resposta não passa na correção', x.n, confere(x, x.r)); erros++; }
  if (confere(x, x.e).every(c => c[1])) { console.log('o esqueleto já passa sem fazer nada', x.n); if (!/_{3,}/.test(x.e)) erros++; }
  // Tocar nas palavras: só a combinação certa passa, e ela dá o mesmo resultado da resposta
  const op = OP[x.n], comb = op.reduce((l, o) => l.flatMap(a => o.map((w, i) => [...a, [w, i]])), [[]]);
  if ((x.e.match(/_{3,}/g) || []).length !== op.length) { console.log('espaços e palavras não batem', x.n); erros++; }
  for (const c of comb) { let i = 0; const t = x.e.replace(/_{3,}/g, () => c[i++][0]), certa = c.every(y => !y[1]); if (passa(x, t) !== certa) { console.log('correção errada', x.n, t); erros++; }
    if (certa) { const ord = a => JSON.stringify(a.map(y => JSON.stringify(Object.values(y))).sort()); if (ord(roda(t)) !== ord(l)) { console.log('as palavras certas dão outro resultado', x.n); erros++; } } }
  if (!passa(x, x.r)) { console.log('a resposta escrita livre não passa', x.n); erros++; }
}
const cs = CAP.flatMap(c => c[2]).sort((a, b) => a - b).join(); if (cs !== EX.map(x => x.n).sort((a, b) => a - b).join()) { console.log('há exercício fora da história ou repetido'); erros++; }
if (grava) writeFileSync(new URL('../assets/js/central-sql-res.js', import.meta.url), '// Resultado das consultas dos exercícios, gerado por: node tests/sql.mjs grava\nwindow.CentralSQLRes = ' + JSON.stringify(R) + ';\n');
else if (JSON.stringify(R) !== JSON.stringify(W.CentralSQLRes)) { console.log('resultado diferente do guardado'); erros++; }
console.log(erros ? erros + ' erro(s)' : 'SQL: ' + EX.length + ' exercícios certos.'); process.exit(erros ? 1 : 0);

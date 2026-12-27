// Lê o texto de Word, PowerPoint, Excel, CSV e texto no próprio aparelho, sem biblioteca. PDF e imagem seguem inteiros para a IA.
// O arquivo original não é guardado no site: só o que o dono aprova como cartão. Testado em tests/reunioes.mjs.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesArquivos = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LIM = 80e6, PARTE = 38000, dec = new TextDecoder(), ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const solta = t => t.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(Math.min(0x10ffff, parseInt(e.slice(e[1] === 'x' ? 2 : 1), e[1] === 'x' ? 16 : 10) || 32)) : ent[e] || m));
  async function zip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), arq = {}; let i = u.length - 22; while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) throw new Error('arquivo');
    let p = v.getUint32(i + 16, true); for (let n = v.getUint16(i + 10, true); n > 0; n--) { if (v.getUint32(p, true) !== 0x02014b50) throw new Error('arquivo'); const a = v.getUint16(p + 28, true); arq[dec.decode(u.subarray(p + 46, p + 46 + a))] = { m: v.getUint16(p + 10, true), t: v.getUint32(p + 20, true), o: v.getUint32(p + 42, true) }; p += 46 + a + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    let total = 0; // arquivo malicioso pode abrir em gigabytes: para antes
    return { nomes: Object.keys(arq), async le(n) { const e = arq[n]; if (!e) return ''; const q = e.o + 30 + v.getUint16(e.o + 26, true) + v.getUint16(e.o + 28, true), d = u.subarray(q, q + e.t); if (!e.m) return dec.decode(d);
      const r = new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), l = []; for (;;) { const { done, value } = await r.read(); if (done) break; total += value.length; if (total > LIM) { r.cancel(); throw new Error('grande'); } l.push(value); } return new Blob(l).text(); } };
  }
  const paragrafos = (x, p, t) => (x.match(new RegExp('<' + p + '[ >][\\s\\S]*?</' + p + '>', 'g')) || []).map(y => solta((y.match(new RegExp('<' + t + '(?: [^>]*)?>[^<]*</' + t + '>|<w:tab/>', 'g')) || []).map(z => (z === '<w:tab/>' ? ' ' : z.replace(/<[^>]*>/g, ''))).join('')).trim()).filter(Boolean).join('\n');
  const num = n => +(/(\d+)\.xml$/.exec(n) || [0, 0])[1];
  const coluna = r => [...r.replace(/\d/g, '')].reduce((s, c) => s * 26 + c.charCodeAt(0) - 64, 0);
  async function planilha(z) {
    const comp = ((await z.le('xl/sharedStrings.xml')).match(/<si>[\s\S]*?<\/si>/g) || []).map(s => solta((s.replace(/<rPh[\s\S]*?<\/rPh>/g, '').match(/<t(?: [^>]*)?>[^<]*<\/t>/g) || []).map(t => t.replace(/<[^>]*>/g, '')).join('')));
    const est = await z.le('xl/styles.xml'), fmt = {}; (est.match(/<numFmt [^>]*>/g) || []).forEach(f => { fmt[(/numFmtId="(\d+)"/.exec(f) || [])[1]] = (/formatCode="([^"]*)"/.exec(f) || [0, ''])[1]; });
    const data = ((/<cellXfs[\s\S]*?<\/cellXfs>/.exec(est) || [''])[0].match(/<xf [^>]*>/g) || []).map(x => { const i = +(/numFmtId="(\d+)"/.exec(x) || [0, 0])[1]; return (i >= 14 && i <= 17) || i === 22 || /[dy]/i.test((fmt[i] || '').replace(/\[[^\]]*\]|"[^"]*"|&quot;.*?&quot;/g, '')); }), pct = ((/<cellXfs[\s\S]*?<\/cellXfs>/.exec(est) || [''])[0].match(/<xf [^>]*>/g) || []).map(x => { const i = +(/numFmtId="(\d+)"/.exec(x) || [0, 0])[1]; return i === 9 || i === 10 || /%/.test(fmt[i] || ''); });
    const milhar = ((/<cellXfs[\s\S]*?<\/cellXfs>/.exec(est) || [''])[0].match(/<xf [^>]*>/g) || []).map(x => { const i = +(/numFmtId="(\d+)"/.exec(x) || [0, 0])[1]; return i === 3 || i === 4 || (i >= 37 && i <= 44) || /#,##0/.test(fmt[i] || ''); }), br = n => n.toLocaleString('pt-BR'); // código numérico de produto fica como está
    const rel = {}; ((await z.le('xl/_rels/workbook.xml.rels')).match(/<Relationship [^>]*>/g) || []).forEach(r => { rel[(/ Id="([^"]*)"/.exec(r) || [])[1]] = (/Target="([^"]*)"/.exec(r) || [0, ''])[1].replace(/^\/?(xl\/)?/, 'xl/'); });
    const o = []; let corte = false;
    for (const s of (await z.le('xl/workbook.xml')).match(/<sheet [^>]*>/g) || []) {
      if (/state="(very)?hidden"/i.test(s)) continue; const x = await z.le(rel[(/r:id="([^"]*)"/.exec(s) || [])[1]]), l = x.match(/<row[ >][\s\S]*?<\/row>/g) || []; if (l.length > 1500) corte = true;
      const linhas = l.slice(0, 1500).map(r => { const v = []; for (const c of r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) { const tp = (/^<c [^>]*? t="(\w+)"/.exec(c) || [])[1]?.replace(/^n$/, ''), st = +(/^<c [^>]*? s="(\d+)"/.exec(c) || [0, -1])[1], q = coluna((/ r="([A-Z]+\d+)"/.exec(c) || [0, 'A1'])[1]); let y = (/<v>([^<]*)<\/v>/.exec(c) || [])[1]; if (tp === 's') y = comp[+y]; else if (tp === 'inlineStr') y = solta((c.match(/<t(?: [^>]*)?>[^<]*<\/t>/g) || []).join('').replace(/<[^>]*>/g, '')); else if (y !== undefined && !tp && data[st] && +y > 59 && +y < 80000) y = new Date(Math.round((+y - 25569) * 864e5)).toISOString().slice(0, 10).split('-').reverse().join('/'); else if (y !== undefined && !tp && y !== '' && !isNaN(+y)) y = pct[st] ? br(+(+y * 100).toFixed(2)) + '%' : milhar[st] ? br(+(+y).toFixed(2)) : String(+(+y).toFixed(4)).replace('.', ','); else y = solta(y || ''); if (y && q > 0 && q < 400) v[q - 1] = y; } return Array.from(v, y => y || '').join(' | '); }).filter(y => /[^ |]/.test(y));
      if (linhas.length) o.push('Aba ' + solta((/name="([^"]*)"/.exec(s) || [0, ''])[1]) + '\n' + linhas.join('\n'));
    }
    return { texto: o.join('\n\n'), corte };
  }
  // Cada linha da tabela vira um fato inteiro, com o nome de cada coluna. A IA que estuda o arquivo às vezes pula uma coluna, e era a que trazia a causa
  function linhas(texto, max) {
    const o = []; for (const b of String(texto).split(/\n\n(?=Aba )/)) {
      const aba = (/^Aba ([^\n|]*)\n/.exec(b) || [])[1], l = b.split('\n').slice(aba === undefined ? 0 : 1).filter(Boolean), sep = l.length && [' | ', '\t', ';'].find(x => l[0].split(x).length > 2 || (l[1] || '').split(x).length > 2); if (!sep) continue;
      const v = l.map(x => x.split(sep).map(y => y.trim().replace(/^"|"$/g, ''))), i = v.findIndex(x => x.filter(Boolean).length > 1 && !x.some(y => /^[\d.,%/-]+$/.test(y))); if (i < 0) continue;
      for (const x of v.slice(i + 1)) { const f = x.map((y, k) => (y && v[i][k] ? v[i][k] + ': ' + y : '')).filter(Boolean); if (f.length > 1) o.push((f.join('; ').slice(0, 340) + (aba ? ' (Aba ' + aba + ')' : ''))); if (o.length >= (max || 300)) return o; }
    } return o;
  }
  // Devolve { texto, corte } ou { inteiro: mime } para o que a IA lê sozinha
  async function le(arq) {
    const n = arq.name.toLowerCase(), ext = n.slice(n.lastIndexOf('.') + 1); if (arq.size > 20e6) throw new Error('grande');
    const img = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }[ext]; if (img) return { inteiro: img };
    if (/^(txt|md|csv|tsv|vtt|srt|json)$/.test(ext)) { const b = await arq.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('windows-1252').decode(b); } return { texto: t }; }
    if (!/^(docx|pptx|xlsx|xlsm)$/.test(ext)) throw new Error('tipo'); const z = await zip(await arq.arrayBuffer());
    if (ext === 'docx') return { texto: paragrafos(await z.le('word/document.xml'), 'w:p', 'w:t') };
    if (ext === 'pptx') { const o = []; for (const s of z.nomes.filter(x => /^ppt\/slides\/slide\d+\.xml$/.test(x)).sort((a, b) => num(a) - num(b))) o.push('Slide ' + num(s) + '\n' + paragrafos(await z.le(s), 'a:p', 'a:t')); return { texto: o.join('\n\n') }; }
    return planilha(z);
  }
  // Corta em fim de linha, para uma linha de tabela não ser partida ao meio
  function partes(t, max) { const l = []; let i = 0; while (i < t.length && l.length < (max || 6)) { let f = i + PARTE; if (f < t.length) { const q = t.lastIndexOf('\n', f); if (q > i + PARTE / 2) f = q; } l.push(t.slice(i, f)); i = f; } return { l, sobra: i < t.length }; }
  return { linhas, le, partes };
});

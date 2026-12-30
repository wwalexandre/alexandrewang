// PDF de /reunioes, feito no próprio aparelho: nada sai para serviço nenhum. Escreve o arquivo direto, com as fontes do site.
// cria() é a escrita crua (texto, linha, forma, imagem JPG); imprime() põe o documento na página A4. Testado em tests/reunioes_documento.mjs.
(function (raiz, f) { const o = f(typeof require === 'function' ? require('./reunioes-grafico.js') : raiz.ReunioesGrafico, typeof require === 'function' ? require('./reunioes-documento.js') : raiz.ReunioesDocumento); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesPDF = o; })(typeof self !== 'undefined' ? self : this, function (G, D) {
  'use strict';
  const n2 = x => String(Math.round(x * 100) / 100), LARG = 595.28, ALT = 841.89;
  const cor = c => [1, 3, 5].map(i => n2(parseInt(c.slice(i, i + 2), 16) / 255 * 1000 / 1000)).join(' ');
  const lat = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255), hex = l => '<' + l.map(b => b.toString(16).padStart(2, '0')).join('') + '>';
  // Título e autor aceitam qualquer letra: UTF-16
  const uni = t => '<feff' + [...String(t)].flatMap(c => [...Array(c.length).keys()].map(i => c.charCodeAt(i).toString(16).padStart(4, '0'))).join('') + '>';
  async function aperta(b) { if (typeof CompressionStream !== 'function') return null; try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch (e) { return null; } }

  function cria({ fontes, titulo, criado }) {
    const pags = [], imgs = []; let at = null; const y = v => n2(ALT - v), c = s => at.c.push(s);
    const P = {
      pagina() { at = { c: [], im: new Set(), li: [] }; pags.push(at); return pags.length; }, vai(i) { at = pags[i]; }, total: () => pags.length,
      texto(x, yy, t, f, tam, co, lado) { const b = G.bytes(t); if (!b.length) return; if (lado && lado !== 'i') x -= G.larg(t, f, tam) / (lado === 'm' ? 2 : 1); c('BT /F' + f + ' ' + n2(tam) + ' Tf ' + cor(co) + ' rg ' + n2(x) + ' ' + y(yy) + ' Td ' + hex(b) + ' Tj ET'); },
      ret(x, yy, w, h, co, raio) { const r = Math.min(raio || 0, w / 2, h / 2); if (!r) return c(cor(co) + ' rg ' + [x, ALT - yy - h, w, h].map(n2).join(' ') + ' re f'); const k = r * 0.4477, X = x + w, Y = yy + h, q = (...v) => v.map((z, i) => (i % 2 ? y(z) : n2(z))).join(' '); c(cor(co) + ' rg ' + q(x + r, yy) + ' m ' + q(X - r, yy) + ' l ' + q(X - k, yy, X, yy + k, X, yy + r) + ' c ' + q(X, Y - r) + ' l ' + q(X, Y - k, X - k, Y, X - r, Y) + ' c ' + q(x + r, Y) + ' l ' + q(x + k, Y, x, Y - k, x, Y - r) + ' c ' + q(x, yy + r) + ' l ' + q(x, yy + k, x + k, yy, x + r, yy) + ' c f'); },
      linha(x1, y1, x2, y2, co, esp, trac) { c('q ' + cor(co) + ' RG ' + n2(esp || 1) + ' w ' + (trac ? '[3 3] 0 d ' : '') + n2(x1) + ' ' + y(y1) + ' m ' + n2(x2) + ' ' + y(y2) + ' l S Q'); },
      poli(pt, cheio, borda, esp, fecha, veu) { c('q ' + (veu ? '/V gs ' : '') + (cheio ? cor(cheio) + ' rg ' : '') + (borda ? cor(borda) + ' RG ' + n2(esp || 1) + ' w 1 j ' : '') + pt.map((p, i) => n2(p[0]) + ' ' + y(p[1]) + (i ? ' l' : ' m')).join(' ') + (fecha ? ' h' : '') + (cheio && borda ? ' B' : cheio ? ' f' : ' S') + ' Q'); },
      bola(x, yy, r, cheio, borda, esp) { const k = r * 0.5523, q = (...v) => v.map((z, i) => (i % 2 ? y(z) : n2(z))).join(' '); c('q ' + cor(cheio) + ' rg ' + cor(borda) + ' RG ' + n2(esp) + ' w ' + q(x + r, yy) + ' m ' + q(x + r, yy + k, x + k, yy + r, x, yy + r) + ' c ' + q(x - k, yy + r, x - r, yy + k, x - r, yy) + ' c ' + q(x - r, yy - k, x - k, yy - r, x, yy - r) + ' c ' + q(x + k, yy - r, x + r, yy - k, x + r, yy) + ' c B Q'); },
      imagem(im, x, yy, w, h) { let i = imgs.indexOf(im); if (i < 0) { imgs.push(im); i = imgs.length - 1; } at.im.add(i); c('q ' + n2(w) + ' 0 0 ' + n2(h) + ' ' + n2(x) + ' ' + y(yy + h) + ' cm /I' + i + ' Do Q'); },
      liga(x, yy, w, h, url) { if (/^(https:\/\/|mailto:)[\x21-\x7e]+$/.test(url)) at.li.push([x, yy, w, h, url]); },
      async fim() {
        const pd = [], pos = []; let tam = 0; const poe = b => { const u = typeof b === 'string' ? lat(b) : b; pd.push(u); tam += u.length; }, obj = (i, f) => { pos[i] = tam; poe(i + ' 0 obj\n'); f(); poe('\nendobj\n'); }, fluxo = async (i, b, d, pronto) => { const z = pronto ? null : await aperta(b); obj(i, () => { poe('<<' + (d || '') + (z ? '/Filter/FlateDecode' : '') + '/Length ' + (z || b).length + '>>stream\n'); poe(z || b); poe('\nendstream'); }); };
        poe('%PDF-1.5\n%\xe2\xe3\xcf\xd3\n'); const fk = Object.keys(G.FONTES); let k = 5; const F = {}, I = [], Pg = [];
        for (const f of fk) { const m = G.FONTES[f], nm = 'AAAAA' + f.toUpperCase() + '+' + m.arq, a = k++, b = k++, e = k++; F[f] = a; await fluxo(e, fontes[f], '/Length1 ' + fontes[f].length); obj(b, () => poe('<</Type/FontDescriptor/FontName/' + nm + '/Flags 32/FontBBox[' + m.bb.join(' ') + ']/ItalicAngle 0/Ascent ' + m.asc + '/Descent ' + m.desc + '/CapHeight ' + m.cap + '/StemV 90/FontFile2 ' + e + ' 0 R>>')); obj(a, () => poe('<</Type/Font/Subtype/TrueType/BaseFont/' + nm + '/FirstChar 32/LastChar 255/Widths[' + m.w.join(' ') + ']/Encoding/WinAnsiEncoding/FontDescriptor ' + b + ' 0 R>>')); }
        for (const im of imgs) { const i = k++; I.push(i); await fluxo(i, im.b, '/Type/XObject/Subtype/Image/Width ' + im.w + '/Height ' + im.h + '/ColorSpace/' + (im.cinza ? 'DeviceGray' : 'DeviceRGB') + '/BitsPerComponent 8/Filter/DCTDecode', true); }
        for (const p of pags) { const i = k++, ct = k++, an = p.li.map(() => k++); Pg.push(i); await fluxo(ct, lat(p.c.join('\n'))); p.li.forEach(([x, yy, w, h, u], j) => obj(an[j], () => poe('<</Type/Annot/Subtype/Link/Rect[' + [x, ALT - yy - h, x + w, ALT - yy].map(n2).join(' ') + ']/Border[0 0 0]/A<</S/URI/URI(' + u.replace(/[()\\]/g, '\\$&') + ')>>>>'))); obj(i, () => poe('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + LARG + ' ' + ALT + ']/Resources<</Font<<' + fk.map(f => '/F' + f + ' ' + F[f] + ' 0 R').join('') + '>>/ExtGState<</V<</ca 0.16>>>>' + (p.im.size ? '/XObject<<' + [...p.im].map(q => '/I' + q + ' ' + I[q] + ' 0 R').join('') + '>>' : '') + '>>/Contents ' + ct + ' 0 R' + (an.length ? '/Annots[' + an.map(a => a + ' 0 R').join(' ') + ']' : '') + '>>')); }
        obj(1, () => poe('<</Type/Catalog/Pages 2 0 R/Lang(pt-BR)/ViewerPreferences<</DisplayDocTitle true>>>>')); obj(2, () => poe('<</Type/Pages/Kids[' + Pg.map(i => i + ' 0 R').join(' ') + ']/Count ' + Pg.length + '>>')); const d = (criado || new Date()).toISOString().replace(/[-:T]/g, '').slice(0, 14); obj(3, () => poe('<</Title' + uni(titulo || 'Documento') + '/Producer(Reunioes)/CreationDate(D:' + d + 'Z)>>')); obj(4, () => poe('null'));
        const x = tam; poe('xref\n0 ' + k + '\n0000000000 65535 f \n' + Array.from({ length: k - 1 }, (_, i) => String(pos[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size ' + k + '/Root 1 0 R/Info 3 0 R>>\nstartxref\n' + x + '\n%%EOF\n');
        const o = new Uint8Array(tam); let q = 0; for (const b of pd) { o.set(b, q); q += b.length; } return o;
      }
    };
    return P;
  }
  // Tamanho de um JPG, lido do próprio arquivo. Só JPG entra
  function jpg(b) { if (!b || b[0] !== 0xff || b[1] !== 0xd8) return null; for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { const n = b[i + 9]; return n === 1 || n === 3 ? { b, h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8], cinza: n === 1 } : null; } i += 2 + (b[i + 2] << 8 | b[i + 3]); } return null; }

  // ---------- Página ----------
  // A margem da esquerda é a linha do tempo da gravação: cada item mostra o minuto em que foi dito
  const COR = { tinta: '#0e1828', cinza: '#55617a', linha: '#d3dae6', fundo: '#ffffff', serie: '#1f5fb5', sobe: '#1f5fb5', desce: '#b85c00', total: '#3a4760', bloco: '#eef2f8', forte: '#b85c00', veu: '#1f5fb5' };
  const ME = 92, MD = 547, L = MD - ME, FIMP = 782;
  // fotos: { nome do arquivo: { b, w, h, cinza } }
  function imprime(papel, { fontes, fotos, criado }) {
    const capa = papel.find(b => b.k === 'capa'), P = cria({ fontes, titulo: capa.tipo + ': ' + capa.titulo, criado }); let y = 0;
    const nova = () => { P.pagina(); y = 58; }, cabe = h => { if (y + h > FIMP) nova(); };
    const linhas = (l, x, f, tam, co, alt) => { for (const s of l) { cabe(alt); P.texto(x, y + tam * 0.8, s, f, tam, co); const u = /https?:\/\/[^\s]+/.exec(s); if (u) P.liga(x + G.larg(s.slice(0, u.index), f, tam), y, G.larg(u[0], f, tam), alt, u[0].replace(/[.,;)]+$/, '')); y += alt; } };
    const minuto = (t, yy) => { if (Number.isFinite(t)) P.texto(82, yy, D.curta(t), 'n', 8.5, COR.cinza, 'f'); }, confira = c => (c ? ' (confira o número)' : '');
    // Capa: faixa escura com título e dados
    P.pagina(); const tt = G.corta(G.quebra(capa.titulo, 't', 29, 499), 4), cp = capa.campos.map(([r, v]) => [r, G.corta(G.quebra(v, 'n', 10.5, 400), 3)]), alto = 62 + tt.length * 31 + cp.reduce((s, [, l]) => s + l.length * 14 + 2, 0) + 22;
    P.ret(0, 0, LARG, alto, '#0e1828'); P.ret(48, 36, 26, 4, '#f28c28'); P.texto(82, 42, capa.tipo, 'b', 11, '#ffc98f'); y = 60; for (const s of tt) { P.texto(48, y + 23, s, 't', 29, '#ffffff'); y += 31; } y += 10; for (const [r, l] of cp) { P.texto(48, y + 10, r, 'b', 10.5, '#a9b6ca'); l.forEach((s, i) => P.texto(130, y + 10 + i * 14, s, 'n', 10.5, '#f3f6fb')); y += l.length * 14 + 2; } y = alto + 20;
    const itens = (b, um) => { for (const i of b.l) um(i); };
    papel.forEach((b, ix) => {
      if (b.k === 'h') { const v = papel[ix + 1] || {}, junto = v.k === 'graf' || v.k === 'fluxo' ? G.desenha(v.k === 'graf' ? v.g : { f: 'fluxo', p: v.p }, L).h + 60 : 74; y += y > 70 ? 12 : 0; if (y + Math.min(junto, 320) > FIMP) nova(); P.texto(ME, y + 16, b.t, 't', 19, COR.tinta); y += 27; }
      else if (b.k === 'p') { linhas(G.quebra(b.x, 'n', 11.5, L), ME, 'n', 11.5, COR.tinta, 16.5); y += 4; }
      else if (b.k === 'nota') { cabe(62); P.texto(ME, y + 38, String(b.v).replace('.', ','), 't', 46, COR.serie); const w = G.larg(String(b.v).replace('.', ','), 't', 46); P.texto(ME + w + 6, y + 38, 'de 10', 'n', 13, COR.cinza); G.quebra(b.x, 'n', 9.5, L - w - 60).forEach((s, i) => P.texto(ME + w + 60, y + 18 + i * 12.5, s, 'n', 9.5, COR.cinza)); y += 56; }
      else if (b.k === 'lista') {
        if (b.t) { cabe(44); P.texto(ME, y + 11, b.t, 'b', 12.5, COR.tinta); y += 19; } if (b.nota || b.ia) { linhas(G.quebra(b.nota || 'Sugestões da IA, para você escolher.', 'n', 9.5, L), ME, 'n', 9.5, COR.cinza, 13); y += 4; }
        itens(b, i => { const x = ME + 14, a = G.quebra(i.x + confira(i.c), i.d ? 'b' : 'n', 11, L - 14), d = i.d ? G.quebra(i.d, 'n', 10.5, L - 14) : []; cabe(Math.min(a.length * 15 + d.length * 14, 90)); const pg = P.total(), y0 = y; minuto(i.t, y + 9); if (!b.tom) P.ret(ME, y + 4, 5, 5, COR.serie); linhas(a, x, i.d ? 'b' : 'n', 11, COR.tinta, 15); linhas(d, x, 'n', 10.5, COR.cinza, 14); if (b.tom && P.total() === pg) P.ret(ME, y0, 3, y - y0 - 1, b.tom === 'forte' ? '#f28c28' : COR.cinza); y += 6; }); y += 2;
      } else if (b.k === 'passos') {
        if (b.t) { cabe(70); P.texto(ME, y + 12, b.t, 'b', 13.5, COR.tinta); y += 24; }
        itens(b, i => {
          const x = ME + 32, a = G.quebra(i.x + confira(i.c), 'b', 11.5, L - 32), d = i.d ? G.quebra(i.d, 'n', 10.5, L - 32) : [], s = i.s ? G.quebra('Tela: ' + i.s, 'n', 9.5, L - 32) : []; cabe(Math.min(a.length * 15.5 + d.length * 14 + s.length * 13, 130)); minuto(i.t, y + 12); P.texto(ME + 22, y + 15, String(i.num), 't', 20, COR.forte, 'f'); y += 2;
          linhas(a, x, 'b', 11.5, COR.tinta, 15.5); linhas(d, x, 'n', 10.5, COR.cinza, 14); linhas(s, x, 'n', 9.5, COR.serie, 13);
          for (const im of (i.f || []).map(n => fotos && fotos[n]).filter(Boolean)) { const k = Math.min((L - 32) / im.w, 230 / im.h, 0.75), w = im.w * k, h = im.h * k; y += 5; cabe(h + 6); P.ret(x - 0.7, y - 0.7, w + 1.4, h + 1.4, COR.linha); P.imagem(im, x, y, w, h); y += h + 5; } y += 9; });
      } else if (b.k === 'fotos') {
        for (const f of b.l) { const im = fotos && fotos[f.nome]; if (!im) continue; const k = Math.min(L / im.w, 300 / im.h, 0.75), w = im.w * k, hh = im.h * k; cabe(hh + 24); minuto(f.t, y + 9); P.ret(ME - 0.7, y - 0.7, w + 1.4, hh + 1.4, COR.linha); P.imagem(im, ME, y, w, hh); y += hh + 5; if (f.x) linhas(G.corta(G.quebra(f.x, 'n', 9.5, L), 2), ME, 'n', 9.5, COR.cinza, 13); y += 10; }
      } else if (b.k === 'tabela') {
        const xs = b.larg.map((_, i) => ME + b.larg.slice(0, i).reduce((s, v) => s + v, 0) * L), cab = () => { b.cab.forEach((s, i) => P.texto(xs[i], y + 9, s, 'b', 9.5, COR.cinza)); y += 15; P.linha(ME, y, MD, y, COR.tinta, 1); y += 6; }; cabe(56); cab();
        itens(b, r => { const cs = r.v.map((v, i) => G.quebra(v + (i === r.v.length - 1 ? confira(r.c) : ''), i ? 'n' : 'b', 10.5, b.larg[i] * L - 10)), h = Math.min(700, Math.max(...cs.map(q => q.length)) * 14); if (y + h + 6 > FIMP) { nova(); cab(); } minuto(r.t, y + 9); cs.forEach((q, i) => q.slice(0, 50).forEach((s, j) => P.texto(xs[i], y + 9 + j * 14, s, i ? 'n' : 'b', 10.5, COR.tinta))); y += h + 4; P.linha(ME, y, MD, y, COR.linha, 0.7); y += 5; }); y += 4;
      } else if (b.k === 'graf' || b.k === 'fluxo') {
        const g = b.k === 'graf' ? b.g : { f: 'fluxo', p: b.p }, d = G.desenha(g, L); if (y + d.h + 34 > FIMP) nova(); if (g.t) { P.texto(ME, y + 11, g.t, 'b', 11.5, COR.tinta); y += 22; } const oy = y, k = c => COR[c];
        for (const f of d.o) { if (f[0] === 'r') P.ret(ME + f[1], oy + f[2], f[3], f[4], k(f[5]), f[6]); else if (f[0] === 'l') P.linha(ME + f[1], oy + f[2], ME + f[3], oy + f[4], k(f[5]), f[6], f[7]); else if (f[0] === 'c') P.bola(ME + f[1], oy + f[2], f[3], k(f[4]), k(f[5]), f[6]); else if (f[0] === 'g') P.poli(f[1].map(q => [ME + q[0], oy + q[1]]), f[2] && k(f[2]), f[3] && k(f[3]), f[4], f[5], f[2] === 'veu'); else P.texto(ME + f[1], oy + f[2], f[3], f[4], f[5], k(f[6]), f[7]); }
        y += d.h + 8; if (d.nota) { P.texto(ME, y + 6, d.nota, 'n', 9, COR.cinza); y += 12; } y += 8;
      }
    });
    const n = P.total(), pe = G.corta(G.quebra(capa.tipo + ': ' + capa.titulo, 'n', 8.5, 330), 1)[0], feito = 'Gerado em ' + new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(criado || new Date()) + ', página '; for (let i = 0; i < n; i++) { P.vai(i); P.linha(48, 800, MD, 800, COR.linha, 0.7); P.texto(48, 814, pe, 'n', 8.5, COR.cinza); P.texto(MD, 814, feito + (i + 1) + ' de ' + n, 'n', 8.5, COR.cinza, 'f'); if (!i && papel.some(b => b.l && b.l.some(x => Number.isFinite(x.t)))) P.texto(48, 826, 'O número à esquerda de cada item é o minuto da gravação em que ele foi dito. Texto feito por IA a partir da gravação: confira o que for decisivo.', 'n', 8, COR.cinza); }
    return P.fim();
  }
  return { cria, imprime, jpg };
});

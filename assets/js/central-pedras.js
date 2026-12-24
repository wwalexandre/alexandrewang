// Pedras brutas em 3D e o portal de nebulosa do Atlas. WebGL puro, sem biblioteca e sem imagem: tudo é gerado aqui.
// CentralPedras.liga(caixa, svg, conf) devolve uma função que acorda o desenho, ou null se o aparelho não tiver WebGL.
(function () {
  'use strict';
  const TAU = Math.PI * 2, reduz = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const RUIDO3 = 'float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}' +
    'float n3(vec3 p){vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),u.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),u.x),u.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),u.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),u.x),u.y),u.z);}' +
    'float f3(vec3 p){return n3(p)*.54+n3(p*2.1+3.1)*.29+n3(p*4.3+7.7)*.17;}';

  // ---------- Fundo: nebulosa, riscos de luz e o anel do portal ----------
  const VF = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FF = 'precision highp float;uniform vec2 o,m;uniform float e,t,K,H,R;uniform vec3 g[6];uniform vec3 c[6];uniform float f[6];uniform vec3 la[2];' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}' +
    'float b(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return v;}' +
    'float risco(vec2 d,float N,float v,float s){float l=length(d)/R,a=(atan(d.y,d.x)/6.28318+.5)*N,i=floor(a),x=h(vec2(i,s));float r=log(l+.06)*7.-t*v*4.*(.5+x)+x*17.;float k=floor(r),y=h(vec2(i,k+s));float u=fract(r);' +
    'float w=(fract(a)-.5)*l*R*6.28318/N;return step(.90,y)*(.35+1.3*x)*smoothstep(0.,.55,u)*smoothstep(1.,.72,u)*exp(-w*w*(.55*K/(l*60.+18.)))*smoothstep(.1,.4,l);}' +
    // Discos vizinhos: hologramas verdes ligados ao portal por uma linha de contas
    'vec3 disco(vec2 p,vec3 k){vec2 d=p-k.xy;float l=length(d);if(l>k.z*1.25)return vec3(0.);float x=l-k.z,an=atan(d.y,d.x)/6.28318*k.z*.72,u=fract(an+t*.05)-.5,co=exp(-(u*u*30.+x*x*.10))*(.3+.8*h(vec2(floor(an+t*.05),k.z)));' +
    'vec3 q=vec3(.42,.24,1.)*(exp(-x*x*.010)*.34+co*.8);if(l<k.z){vec2 i=floor(d/7.),z=fract(d/7.)-.5;float on=step(.42,n(vec2(i.x*.9,i.y*.35+floor(t*1.5+h(vec2(i.x,2.))*9.)*.35)));q+=vec3(.01,.12,.11)*(1.-.5*l/k.z)+vec3(.05,.62,.50)*exp(-dot(z,z)*26.)*(.10+.42*on)*smoothstep(1.,.55,l/k.z);}return q;}' +
    'vec3 fio(vec2 p,vec2 a,vec2 z){vec2 d=z-a;float L=length(d);d/=L;float s=dot(p-a,d),y=dot(p-a,vec2(-d.y,d.x));if(s<0.||s>L)return vec3(0.);float u=fract(s/6.5-t*.7)-.5,i=floor(s/6.5-t*.7);return vec3(.42,.24,1.)*(exp(-(u*u*26.+y*y*.16))*(.25+.9*h(vec2(i,7.)))+exp(-y*y*.05)*.10);}' +
    'void main(){vec2 p=o+vec2(gl_FragCoord.x,H-gl_FragCoord.y)*e,d=p-m,s=p/K+31.;float l=length(d)/R;' +
    'vec2 q=vec2(b(s+vec2(t*.03,-t*.02)),b(s+vec2(5.2-t*.02,1.3+t*.03)));float r=b(s*1.5+q*3.+vec2(-t*.03,t*.02)),z=b(s*3.6+q*4.-t*.03);' +
    'float w=smoothstep(.38,.8,r)*(.35+1.1*z);' +
    'vec3 neb=vec3(.006,.022,.05)+vec3(.004,.15,.19)*w*w*1.5+vec3(.004,.05,.17)*smoothstep(.40,.8,q.x)*.6+vec3(.02,.42,.47)*pow(w,3.5)*.75;neb*=1.-.35*smoothstep(.5,0.,l);' +
    'neb+=vec3(.12,.62,.86)*risco(d,170.,.10,3.)*.75+vec3(.28,.34,1.)*risco(d,118.,.07,9.)*.8+vec3(.15,.85,.6)*risco(d,86.,.05,21.)*.45;' +
    'for(int i=0;i<6;i++){vec2 k=p-g[i].xy;float j=length(k)/g[i].z,y=length(k/g[i].z+(q-.47)*2.2);neb+=c[i]*f[i]*(exp(-y*y*1.15)*(.04+w*w)*.30+exp(-j*j*3.)*.24);}' +
    'float dentro=smoothstep(1.003,.992,l);vec3 fora=vec3(.012,.018,.04)+vec3(.05,.03,.12)*b(s*.6+2.)*.5;for(int i=0;i<2;i++){if(la[i].z>1.){fora+=disco(p,la[i]);vec2 v=normalize(la[i].xy-m);fora+=fio(p,m+v*R*1.02,la[i].xy-v*la[i].z);}}' +
    // Anel de contas roxas, com brilho
    'float an=atan(d.y,d.x),x=(l-1.)*R,br=.45+.55*n(vec2(an*22.+t*.25,3.)),co=0.;for(int j=0;j<3;j++){float jf=float(j),N=230.+jf*22.,u=fract(an/6.28318*N+t*(.12-jf*.09)),id=floor(an/6.28318*N+t*(.12-jf*.09));vec2 v=vec2((u-.5)*R*6.28318/N,x-(jf-1.)*4.6*R/318.);co+=exp(-dot(v,v)*.42*(318./R)*(318./R))*(.25+.95*h(vec2(id,jf)));}' +
    'vec3 anel=vec3(.42,.24,1.)*(exp(-x*x*.0045*(318./R)*(318./R))*.42*br+co*br*1.25)+vec3(.85,.75,1.)*co*co*.28*br;' +
    'vec3 col=mix(fora,neb,dentro)+anel;col=1.-exp(-col*1.55);gl_FragColor=vec4(pow(col,vec3(.86)),1.);}';

  // ---------- Pedras: lascas convexas unidas, com superfície áspera e luz por dentro ----------
  const VP = 'attribute vec3 a;attribute float k;uniform mat3 M;uniform vec4 P;varying vec3 v,w;varying float u;void main(){v=a;w=M*a;u=k;gl_Position=vec4(P.x+w.x*P.z,P.y+w.y*P.w,-w.z*.3,1.);}';
  const FP = '#extension GL_OES_standard_derivatives:enable\nprecision highp float;varying vec3 v,w;varying float u;uniform mat3 M;uniform vec3 A,B,C;uniform vec4 Q;uniform float t,s,F;' + RUIDO3 +
    'float veia(vec3 p){float x=abs(f3(p)-.5)*2.;return pow(1.-min(1.,x*2.6),4.);}' +
    'void main(){vec3 N=normalize(cross(dFdx(w),dFdy(w)));if(N.z<0.)N=-N;vec3 p=v*Q.x+s*9.;float e=.05,b=f3(p*2.);' +
    'vec3 gr=vec3(f3((p+vec3(e,0,0))*2.),f3((p+vec3(0,e,0))*2.),f3((p+vec3(0,0,e))*2.))-b;gr=M*gr/e;N=normalize(N-(gr-dot(gr,N)*N)*Q.y);' +
    'vec3 V=vec3(0,0,1),L=normalize(vec3(-.55,.72,.62)),L2=normalize(vec3(.8,-.25,.2));' +
    // luz interna: caminha para dentro da pedra
    'vec3 dir=normalize((vec3(0,0,-1)-N*.45)*M);float lu=0.;for(int i=0;i<6;i++){float j=float(i);vec3 q=v+dir*(.05+j*.12);lu+=(veia(q*2.1*Q.x+s*5.)*1.1+smoothstep(.52,.8,f3(q*2.6+s))*.8)*exp(-j*.24)*smoothstep(1.25,.15,length(q));}' +
    'lu=pow(lu/2.3,1.9)*1.5;float mi=exp(-dot(w.xy-vec2(.08,-.06),w.xy-vec2(.08,-.06))*4.2);float pul=.86+.14*sin(t*1.3+s*4.),fr=pow(1.-max(0.,N.z),2.2),gr2=f3(p*3.7),cav=smoothstep(.12,-.16,u);' +
    'vec3 crosta=mix(A,B,smoothstep(.25,.75,b*.75+gr2*.35))*(.18+1.25*gr2*gr2+.25*gr2);' +
    'float df=max(0.,dot(N,L)),d2=max(0.,dot(N,L2)),sp=pow(max(0.,dot(N,normalize(L+V))),38.),sp2=pow(max(0.,dot(N,normalize(L2+V))),22.);' +
    'vec3 col=crosta*(.05+df*df*1.35+d2*.30*vec3(.25,.7,1.))*(1.-.75*cav);' +
    'float br=(lu*Q.z*(.35+1.0*mi+.6*cav)+Q.w*mi*(.20+.9*lu))*pul*F+veia(v*3.2*Q.x+s*3.)*Q.z*.42*(.35+mi)*pul*F;col+=C*br+(vec3(1.)*.55+C*.45)*pow(br,3.)*.22*min(1.,Q.w*.42);' +
    'col+=(vec3(1.)*.7+C*.3)*(sp*.75+sp2*.30)*(.15+1.3*gr2*gr2);col+=mix(C,vec3(.15,.75,.95),.45)*fr*.26;' +
    'col=1.-exp(-col*1.6);gl_FragColor=vec4(pow(col,vec3(.95)),1.);}';

  const sorte = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  // Raio da pedra em cada direção: a lasca mais longa vence. Cada lasca é cortada por planos, daí as faces e quinas.
  function malha(cfg) {
    const R = sorte(cfg.semente), dir = () => { const z = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // Cada lasca é um bloco facetado com centro próprio. Unidas em volta do meio, formam o torrão.
    const lascas = [...Array(cfg.lascas)].map((_, j) => {
      const e = dir(), af = j ? cfg.alcance[0] + R() * cfg.alcance[1] : 0, c = e.map(x => x * af), tam = cfg.grosso[0] + R() * cfg.grosso[1], g0 = R() * TAU, pl = [];
      for (let i = 0; i < cfg.faces; i++) { const z = 1 - 2 * (i + 0.5) / cfg.faces, a = i * 2.39996 + g0, q = Math.sqrt(1 - z * z), n = [q * Math.cos(a) + (R() - 0.5) * 0.7, z + (R() - 0.5) * 0.7, q * Math.sin(a) + (R() - 0.5) * 0.7], l = Math.hypot(...n); n.forEach((x, y) => { n[y] = x / l; }); pl.push([n, tam * (0.8 + R() * 0.4) + dot(n, c)]); }
      return pl.some(x => x[1] <= 0.03) ? null : pl;
    }).filter(Boolean);
    const NX = 132, NY = 84, pos = [], val = [], H = new Map(), ru = (x, y, z) => { const k = (Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + cfg.semente) * 43758.5453); return k - Math.floor(k); };
    const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = v => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, p) => a + (b - a) * p; return m(m(m(ru(i, j, k), ru(i + 1, j, k), u), m(ru(i, j + 1, k), ru(i + 1, j + 1, k), u), v), m(m(ru(i, j, k + 1), ru(i + 1, j, k + 1), u), m(ru(i, j + 1, k + 1), ru(i + 1, j + 1, k + 1), u), v), w); };
    const raio = d => { let m = 0; for (const pl of lascas) { let x = 9; for (const [n, h] of pl) { const c = dot(n, d); if (c > 0.02) x = Math.min(x, h / c); } if (x < 9 && x > m) m = x; } const a = cfg.aspero; return m * (1 - a * 0.9 + a * 1.1 * n3(d[0] * 3.1 + 9, d[1] * 3.1, d[2] * 3.1) + a * 0.7 * n3(d[0] * 8 + 3, d[1] * 8, d[2] * 8)); };
    const g = []; for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) { const b = y / NY * Math.PI, a = (x % NX) / NX * TAU, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; g.push([d, raio(d)]); }
    let mx = 0; g.forEach(p => { mx = Math.max(mx, p[1]); }); const med = g.reduce((a, p) => a + p[1], 0) / g.length, W = NX + 1;
    // Fresta: quanto o ponto está abaixo da vizinhança
    g.forEach((p, i) => { const y = Math.floor(i / W), x = i % W; let s = 0, n = 0; for (const [a, b] of [[-7, 0], [7, 0], [0, -6], [0, 6], [-5, -5], [5, 5], [-5, 5], [5, -5]]) { const yy = Math.max(0, Math.min(NY, y + b)); s += g[yy * W + (((x + a) % NX) + NX) % NX][1]; n++; } p[2] = (p[1] - s / n) / med; });
    const id = []; g.forEach(p => { pos.push(p[0][0] * p[1] / mx * cfg.fx, p[0][1] * p[1] / mx * cfg.fy, p[0][2] * p[1] / mx); val.push(p[2]); });
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * W + x; id.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    return { pos: new Float32Array(pos), val: new Float32Array(val), id: new Uint16Array(id) };
  }
  // Matéria de cada pedra. A, B: crosta. C: luz de dentro. Q: frequência, aspereza, força das veias, brilho do miolo.
  const PEDRA = {
    roxa: { semente: 4021, lascas: 11, faces: 12, alcance: [0.2, 0.24], grosso: [0.33, 0.14], aspero: 0.2, fx: 1.12, fy: 0.86, A: [0.16, 0.10, 0.24], B: [0.62, 0.52, 0.76], C: [0.72, 0.09, 1.0], Q: [1.35, 0.6, 1.9, 1.15], incl: 0.1 },
    amarela: { semente: 771, lascas: 10, faces: 14, alcance: [0.18, 0.26], grosso: [0.31, 0.16], aspero: 0.24, fx: 0.92, fy: 1.1, A: [0.20, 0.12, 0.02], B: [0.86, 0.68, 0.20], C: [1.0, 0.72, 0.06], Q: [1.5, 0.75, 0.75, 0.32], incl: 0.35 },
    azul: { semente: 9173, lascas: 7, faces: 9, alcance: [0.16, 0.2], grosso: [0.34, 0.14], aspero: 0.1, fx: 1, fy: 1, A: [0.01, 0.04, 0.24], B: [0.10, 0.34, 0.95], C: [0.10, 0.45, 1.0], Q: [1.1, 0.4, 1.7, 2.3], incl: -0.2 },
    vermelha: { semente: 3377, lascas: 9, faces: 9, alcance: [0.2, 0.24], grosso: [0.32, 0.15], aspero: 0.1, fx: 1.12, fy: 0.95, A: [0.16, 0.0, 0.01], B: [0.78, 0.04, 0.05], C: [1.0, 0.05, 0.05], Q: [1.05, 0.42, 1.1, 0.75], incl: 0.5 },
    laranja: { semente: 5519, lascas: 8, faces: 11, alcance: [0.16, 0.22], grosso: [0.33, 0.13], aspero: 0.2, fx: 1.12, fy: 0.84, A: [0.17, 0.05, 0.02], B: [0.70, 0.29, 0.11], C: [1.0, 0.33, 0.05], Q: [1.7, 0.72, 0.85, 0.42], incl: 0.45 },
    verde: { semente: 2203, lascas: 9, faces: 10, alcance: [0.14, 0.2], grosso: [0.35, 0.12], aspero: 0.15, fx: 1, fy: 1.06, A: [0.0, 0.14, 0.06], B: [0.08, 0.66, 0.32], C: [0.08, 1.0, 0.38], Q: [2.3, 0.62, 1.7, 0.6], incl: -0.25 }
  };
  const vezes = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let l = 0; l < 3; l++) o[c * 3 + l] = a[l] * b[c * 3] + a[3 + l] * b[c * 3 + 1] + a[6 + l] * b[c * 3 + 2]; return o; };
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
  // Um só par de telas para toda a visita: compilar a luz das pedras custa caro, então a tela do Atlas reaproveita
  let uno = null;
  function liga(caixa, svg, conf) { if (!uno) uno = monta(conf.pedras); if (!uno) return null; caixa.prepend(uno.ca, uno.cb); uno.ajusta(svg, conf, caixa); return uno.acorda; }

  function monta(nomes) {
    let svg = null, conf = null, caixa = null;
    const tela = cl => { const c = document.createElement('canvas'); c.className = cl; c.setAttribute('aria-hidden', 'true'); return c; }, ca = tela('nebulosa'), cb = tela('pedras');
    const ga = ca.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true }), gb = cb.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true }); if (!ga || !gb || !gb.getExtension('OES_standard_derivatives')) return null;
    const prog = (gl, v, f) => { const p = gl.createProgram(); for (const [k, x] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(k); gl.shaderSource(q, x); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) { console.warn('pedras', gl.getShaderInfoLog(q)); return null; } gl.attachShader(p, q); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p); return p; };
    const pa = prog(ga, VF, FF), pb = prog(gb, VP, FP); if (!pa || !pb) return null;
    const ua = {}, ub = {}; ['o', 'm', 'e', 't', 'K', 'H', 'R', 'g', 'c', 'f', 'la'].forEach(k => { ua[k] = ga.getUniformLocation(pa, k); }); ['M', 'P', 'A', 'B', 'C', 'Q', 't', 's', 'F'].forEach(k => { ub[k] = gb.getUniformLocation(pb, k); });
    ga.bindBuffer(ga.ARRAY_BUFFER, ga.createBuffer()); ga.bufferData(ga.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ga.STATIC_DRAW); const la = ga.getAttribLocation(pa, 'a'); ga.enableVertexAttribArray(la); ga.vertexAttribPointer(la, 2, ga.FLOAT, false, 0, 0);
    const cf = nomes.map(k => PEDRA[k]), ms = cf.map(malha);
    const buf = ms.map(m => { const p = gb.createBuffer(), v = gb.createBuffer(), i = gb.createBuffer(); gb.bindBuffer(gb.ARRAY_BUFFER, p); gb.bufferData(gb.ARRAY_BUFFER, m.pos, gb.STATIC_DRAW); gb.bindBuffer(gb.ARRAY_BUFFER, v); gb.bufferData(gb.ARRAY_BUFFER, m.val, gb.STATIC_DRAW); gb.bindBuffer(gb.ELEMENT_ARRAY_BUFFER, i); gb.bufferData(gb.ELEMENT_ARRAY_BUFFER, m.id, gb.STATIC_DRAW); return [p, v, i, m.id.length]; });
    const l1 = gb.getAttribLocation(pb, 'a'), l2 = gb.getAttribLocation(pb, 'k'); gb.enableVertexAttribArray(l1); gb.enableVertexAttribArray(l2); gb.enable(gb.DEPTH_TEST); gb.clearColor(0, 0, 0, 0);
    ga.uniform3fv(ua.c, cf.flatMap(p => p.C));
    const ajusta = (s, c, x) => { svg = s; conf = c; caixa = x; ga.uniform1f(ua.K, c.fumo); ga.uniform1f(ua.R, c.anel[2]); ga.uniform2f(ua.m, c.anel[0], c.anel[1]); ga.uniform3fv(ua.g, c.c.flatMap((q, k) => [q[0], q[1], c.raio[k] * 1.25])); ga.uniform3fv(ua.la, c.lado || [0, 0, 0, 0, 0, 0]); };
    const at = cf.map(() => 0.2); let q = 0.55, ult = 0, lento = 0, visto = true, vivo = 0, parou = false;
    [ca, cb].forEach(c => c.addEventListener('webglcontextlost', () => { parou = true; uno = null; ca.remove(); cb.remove(); if (caixa) caixa.classList.add('semfumo'); }));
    const mede = (c, gl, larg, b) => { const W = Math.max(2, Math.round(larg)), H = Math.max(2, Math.round(W * b.height / b.width)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; gl.viewport(0, 0, W, H); } return [W, H]; };
    function quadro(t) {
      const m = svg.getScreenCTM(), b = ca.getBoundingClientRect(); if (!m || !b.width) return; const T = t / 1000, ox = (b.left - m.e) / m.a, oy = (b.top - m.f) / m.d, alvo = conf.foco();
      at.forEach((v, k) => { at[k] = reduz() ? alvo[k] : v + (alvo[k] - v) * 0.09; });
      const [W, H] = mede(ca, ga, Math.min(1000, b.width * q), b);
      ga.uniform2f(ua.o, ox, oy); ga.uniform1f(ua.e, b.width / W / m.a); ga.uniform1f(ua.H, H); ga.uniform1f(ua.t, T); ga.uniform1fv(ua.f, at); ga.drawArrays(ga.TRIANGLES, 0, 3);
      mede(cb, gb, Math.min(2200, b.width * Math.min(2, window.devicePixelRatio || 1) * (q > 0.4 ? 1 : 0.7)), b); gb.clear(gb.COLOR_BUFFER_BIT | gb.DEPTH_BUFFER_BIT);
      const lw = b.width / m.a, lh = b.height / m.d;
      cf.forEach((p, k) => {
        const [cx, cy] = conf.c[k], r = conf.gema[k] * (0.94 + 0.06 * Math.min(1.3, at[k])), y = cy + Math.sin(T * 0.8 + k * 1.7) * conf.gema[k] * 0.05;
        if (Math.abs(cx - ox - lw / 2) > lw / 2 + r || Math.abs(y - oy - lh / 2) > lh / 2 + r) return;
        const M = vezes(rz(p.incl), vezes(rx(0.25 + Math.sin(T * 0.23 + k) * 0.22), ry(k * 1.3 + T * 0.16 * (k % 2 ? 1 : -1))));
        gb.uniformMatrix3fv(ub.M, false, M); gb.uniform4f(ub.P, (cx - ox) / lw * 2 - 1, 1 - (y - oy) / lh * 2, r / lw * 2, r / lh * 2); gb.uniform3fv(ub.A, p.A); gb.uniform3fv(ub.B, p.B); gb.uniform3fv(ub.C, p.C); gb.uniform4fv(ub.Q, p.Q); gb.uniform1f(ub.t, T); gb.uniform1f(ub.s, k + 1); gb.uniform1f(ub.F, 0.35 + at[k] * 0.75);
        const [bp, bv, bi, n] = buf[k]; gb.bindBuffer(gb.ARRAY_BUFFER, bp); gb.vertexAttribPointer(l1, 3, gb.FLOAT, false, 0, 0); gb.bindBuffer(gb.ARRAY_BUFFER, bv); gb.vertexAttribPointer(l2, 1, gb.FLOAT, false, 0, 0); gb.bindBuffer(gb.ELEMENT_ARRAY_BUFFER, bi); gb.drawElements(gb.TRIANGLES, n, gb.UNSIGNED_SHORT, 0);
      });
    }
    const passo = t => { vivo = 0; if (parou || !ca.isConnected || !visto || document.hidden) return; if (t - ult > 30) { if (ult && t - ult > 70 && t - ult < 400 && ++lento > 20 && q > 0.26) { q -= 0.13; lento = 0; } ult = t; quadro(t); } vivo = requestAnimationFrame(passo); };
    const acorda = () => { if (reduz()) { if (!parou && ca.isConnected) quadro(24000); return; } if (!vivo) { ult = 0; vivo = requestAnimationFrame(passo); } };
    if (window.IntersectionObserver) new IntersectionObserver(l => { visto = l[l.length - 1].isIntersecting; if (visto) acorda(); }).observe(ca);
    if (window.ResizeObserver) new ResizeObserver(() => { if (reduz()) acorda(); }).observe(ca);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && ca.isConnected) acorda(); });
    return { ca, cb, ajusta, acorda };
  }
  window.CentralPedras = { liga };
})();

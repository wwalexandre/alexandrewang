// Visual do Power BI: o mapa 3D do IBP da Meridara.
// Reaproveita o Three.js e os contornos que o site já hospeda (Natural Earth e IBGE), sem baixar nada novo.
// Duas leituras:
//   - "Local ou UF" com Latitude e Longitude: uma barra por local, altura pelo valor, cor pelo status;
//   - "Local ou UF" com a sigla do estado e sem coordenadas: o estado sobe conforme o valor.
// Clique numa barra ou num estado para filtrar o resto do relatório; clique no vazio para limpar.
"use strict";

import powerbi from "powerbi-visuals-api";
import "./../style/visual.less";
import * as THREE_ from "../../../assets/js/vendor/three-pcp.min.js";
import { TERRA, BRASIL, DIVISAS, FRONTEIRAS, UF_CONTORNO } from "../../../assets/js/pcp-contornos.js";

const THREE: any = THREE_;
type Ponto = { nome: string; lat: number | null; lon: number | null; valor: number; status: number | null; id: powerbi.visuals.ISelectionId; fmt: string };
type Nivel = "auto" | "brasil" | "mundo";

const COR = { mar: 0xc9d8e4, terra: 0xe9edf0, brasil: 0xf4f1ea, borda: 0x9aa8b3, divisa: 0xb9c3cb, barra: 0x0f7d6e, ok: 0x2e9e5b, atencao: 0xe0a526, critico: 0xd64545, apagado: 0xcfd6dc };
const KM = 0.34, KBX = 1.5, KBZ = 1.55;
const pMundo = (lon: number, lat: number, y = 0) => new THREE.Vector3(lon * KM, y, -(lat - 10) * KM);
const pBrasil = (lon: number, lat: number, y = 0) => new THREE.Vector3((lon + 53) * KBX, y, -(lat + 14.5) * KBZ);
const noBrasil = (lat: number, lon: number) => lat > -34.5 && lat < 6 && lon > -74.5 && lon < -33.5;

export class Visual implements powerbi.extensibility.visual.IVisual {
    private host: powerbi.extensibility.visual.IVisualHost;
    private sel: powerbi.extensibility.ISelectionManager;
    private raiz: HTMLElement;
    private aviso: HTMLElement;
    private legenda: HTMLElement;
    private botoes: Record<string, HTMLButtonElement> = {};
    private renderer: any; private cena: any; private camera: any; private controles: any;
    private base: any; private dados: any;
    private pontos: Ponto[] = [];
    private alvos: { obj: any; p: Ponto }[] = [];
    private nivel: Nivel = "auto";
    private nivelAtual: "brasil" | "mundo" = "brasil";
    private escolhidos = new Set<string>();
    private raio = new THREE.Raycaster();

    constructor(opcoes: powerbi.extensibility.visual.VisualConstructorOptions) {
        this.host = opcoes.host;
        this.sel = this.host.createSelectionManager();
        this.raiz = document.createElement("div");
        this.raiz.className = "mapa3d";
        opcoes.element.appendChild(this.raiz);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.raiz.appendChild(this.renderer.domElement);
        this.cena = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 2000);
        this.cena.add(new THREE.HemisphereLight(0xffffff, 0xb8c4cc, 1.6));
        const sol = new THREE.DirectionalLight(0xffffff, 1.4); sol.position.set(-30, 60, 40); this.cena.add(sol);
        this.controles = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controles.enableDamping = false;
        this.controles.maxPolarAngle = Math.PI * 0.47;
        this.controles.addEventListener("change", () => this.desenhar());

        const caixa = document.createElement("div"); caixa.className = "botoes";
        ([["auto", "Auto"], ["brasil", "Brasil"], ["mundo", "Mundo"]] as [Nivel, string][]).forEach(([n, rotulo]) => {
            const b = document.createElement("button"); b.textContent = rotulo;
            b.addEventListener("click", ev => { ev.stopPropagation(); this.nivel = n; this.montar(true); });
            caixa.appendChild(b); this.botoes[n] = b;
        });
        this.raiz.appendChild(caixa);
        this.legenda = document.createElement("div"); this.legenda.className = "legenda"; this.raiz.appendChild(this.legenda);
        this.aviso = document.createElement("div"); this.aviso.className = "aviso"; this.raiz.appendChild(this.aviso);

        this.renderer.domElement.addEventListener("pointermove", (ev: PointerEvent) => this.passar(ev));
        this.renderer.domElement.addEventListener("pointerleave", () => this.host.tooltipService.hide({ immediately: true, isTouchEvent: false }));
        let inicio = { x: 0, y: 0 };
        this.renderer.domElement.addEventListener("pointerdown", (ev: PointerEvent) => { inicio = { x: ev.clientX, y: ev.clientY }; });
        this.renderer.domElement.addEventListener("pointerup", (ev: PointerEvent) => {
            if (Math.abs(ev.clientX - inicio.x) + Math.abs(ev.clientY - inicio.y) < 5) this.clicar(ev);
        });
        this.renderer.domElement.addEventListener("contextmenu", (ev: MouseEvent) => {
            ev.preventDefault();
            const a = this.acertar(ev);
            this.sel.showContextMenu(a ? a.p.id : {}, { x: ev.clientX, y: ev.clientY });
        });
    }

    public update(opcoes: powerbi.extensibility.visual.VisualUpdateOptions) {
        const w = Math.max(10, opcoes.viewport.width), h = Math.max(10, opcoes.viewport.height);
        this.renderer.setSize(w, h);
        this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
        const mudou = this.ler(opcoes.dataViews && opcoes.dataViews[0]);
        this.montar(mudou);
    }

    // lê o dataView: categoria, latitude, longitude, valor e status
    private ler(dv: powerbi.DataView): boolean {
        const antes = this.pontos.map(p => p.nome + p.valor + p.status).join("|");
        this.pontos = [];
        const cat = dv && dv.categorical && dv.categorical.categories && dv.categorical.categories[0];
        if (!cat) return antes !== "";
        const col = (papel: string) => (dv.categorical.values || []).find(v => v.source.roles && v.source.roles[papel]);
        const cLat = col("lat"), cLon = col("lon"), cVal = col("valor"), cSt = col("status");
        const num = (c: any, i: number) => { if (!c) return null; const v = c.values[i]; return v === null || v === undefined || v === "" ? null : Number(v); };
        cat.values.forEach((v, i) => {
            this.pontos.push({
                nome: String(v), lat: num(cLat, i), lon: num(cLon, i), valor: num(cVal, i) || 0, status: num(cSt, i),
                id: this.host.createSelectionIdBuilder().withCategory(cat, i).createSelectionId(),
                fmt: (cVal && cVal.source.format) || "",
            });
        });
        return this.pontos.map(p => p.nome + p.valor + p.status).join("|") !== antes;
    }

    private porUf(): boolean {
        return this.pontos.length > 0 && this.pontos.every(p => p.lat === null && UF_CONTORNO[p.nome.toUpperCase()]);
    }

    private montar(recentrar: boolean) {
        const comCoord = this.pontos.filter(p => p.lat !== null && p.lon !== null);
        const uf = this.porUf();
        if (!this.pontos.length || (!uf && !comCoord.length)) {
            this.aviso.textContent = "Ponha um local com Latitude e Longitude, ou a sigla do estado, e um valor em Altura.";
            this.aviso.style.display = "flex";
        } else this.aviso.style.display = "none";

        const tudoNoBrasil = uf || comCoord.every(p => noBrasil(p.lat as number, p.lon as number));
        const novo = this.nivel === "auto" ? (tudoNoBrasil ? "brasil" : "mundo") : this.nivel;
        if (novo !== this.nivelAtual || !this.base) { recentrar = true; this.nivelAtual = novo; this.montarBase(); }
        Object.keys(this.botoes).forEach(k => this.botoes[k].classList.toggle("ativo", k === this.nivel));
        this.montarDados(uf);
        if (recentrar) this.enquadrar();
        this.desenhar();
    }

    // o chão: mar, terra e linhas, uma vez por nível
    private montarBase() {
        if (this.base) { this.cena.remove(this.base); this.limpar(this.base); }
        const g = new THREE.Group(); this.base = g;
        const brasil = this.nivelAtual === "brasil";
        const P = brasil ? pBrasil : pMundo;
        const mar = new THREE.Mesh(new THREE.PlaneGeometry(brasil ? 260 : 300, brasil ? 220 : 200), new THREE.MeshLambertMaterial({ color: COR.mar }));
        mar.rotation.x = -Math.PI / 2; mar.position.y = -0.05;
        mar.position.copy(brasil ? pBrasil(-52, -15, -0.05) : pMundo(0, 10, -0.05));
        g.add(mar);
        const forma = (anel: number[][]) => {
            const s = new THREE.Shape();
            anel.forEach((pt, i) => { const v = P(pt[0], pt[1]); if (i) s.lineTo(v.x, -v.z); else s.moveTo(v.x, -v.z); });
            return s;
        };
        const placa = (aneis: number[][][], alt: number, cor: number) => {
            const geo = new THREE.ExtrudeGeometry(aneis.map(forma), { depth: alt, bevelEnabled: false });
            geo.rotateX(-Math.PI / 2);
            return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor }));
        };
        const linhas = (aneis: number[][][], y: number, cor: number) => {
            const pts: any[] = [];
            aneis.forEach(a => { for (let i = 1; i < a.length; i++) pts.push(P(a[i - 1][0], a[i - 1][1], y), P(a[i][0], a[i][1], y)); });
            return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: cor }));
        };
        if (brasil) {
            g.add(placa(TERRA.filter((a: number[][]) => a.some(p => p[0] > -95 && p[0] < -25 && p[1] > -60 && p[1] < 15)), 0.25, COR.terra));
            g.add(placa([BRASIL], 0.9, COR.brasil));
            g.add(linhas(DIVISAS, 0.92, COR.divisa));
            g.add(linhas([BRASIL], 0.92, COR.borda));
            g.add(linhas(FRONTEIRAS, 0.27, COR.borda));
        } else {
            g.add(placa(TERRA, 0.15, COR.terra));
            g.add(placa([BRASIL], 0.3, COR.brasil));
            g.add(linhas(TERRA, 0.16, COR.borda));
        }
        this.cena.add(g);
    }

    // as barras ou os estados, a cada atualização de dados ou de seleção
    private montarDados(uf: boolean) {
        if (this.dados) { this.cena.remove(this.dados); this.limpar(this.dados); }
        const g = new THREE.Group(); this.dados = g; this.alvos = [];
        const brasil = this.nivelAtual === "brasil";
        const max = Math.max(1e-9, ...this.pontos.map(p => Math.abs(p.valor)));
        const filtrando = this.escolhidos.size > 0;
        const corDe = (p: Ponto) => {
            if (filtrando && !this.escolhidos.has(p.nome)) return COR.apagado;
            if (p.status === null) return COR.barra;
            return p.status >= 2 ? COR.critico : p.status >= 1 ? COR.atencao : COR.ok;
        };
        if (uf && brasil) {
            this.pontos.forEach(p => {
                // UF_CONTORNO: lista de polígonos, cada um com o anel externo primeiro
                const aneis = UF_CONTORNO[p.nome.toUpperCase()].map((poli: number[][][]) => poli[0]);
                const alt = 0.15 + 4 * Math.abs(p.valor) / max;
                const formas = aneis.map((a: number[][]) => {
                    const s = new THREE.Shape();
                    a.forEach((pt, i) => { const v = pBrasil(pt[0], pt[1]); if (i) s.lineTo(v.x, -v.z); else s.moveTo(v.x, -v.z); });
                    return s;
                });
                const geo = new THREE.ExtrudeGeometry(formas, { depth: alt, bevelEnabled: false });
                geo.rotateX(-Math.PI / 2); geo.translate(0, 0.92, 0);
                // sem status, o tom vai do verde-claro (menor valor) ao verde-escuro (maior)
                const cor = p.status === null && !(filtrando && !this.escolhidos.has(p.nome))
                    ? new THREE.Color(0xbfe3dc).lerp(new THREE.Color(0x0b5f54), Math.abs(p.valor) / max) : new THREE.Color(corDe(p));
                const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor }));
                g.add(m); this.alvos.push({ obj: m, p });
            });
            this.legenda.textContent = "Altura do estado: " + this.rotuloValor();
        } else {
            const P = brasil ? pBrasil : pMundo;
            const topo = brasil ? 0.92 : 0.32;
            const lado = brasil ? 0.9 : 1.1;
            const altMax = brasil ? 9 : 7;
            this.pontos.filter(p => p.lat !== null && p.lon !== null).forEach(p => {
                const alt = 0.2 + altMax * Math.abs(p.valor) / max;
                const geo = new THREE.BoxGeometry(lado, alt, lado); geo.translate(0, alt / 2, 0);
                const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: corDe(p) }));
                m.position.copy(P(p.lon as number, p.lat as number, topo));
                g.add(m); this.alvos.push({ obj: m, p });
                const disco = new THREE.Mesh(new THREE.CircleGeometry(lado * 0.9, 20), new THREE.MeshBasicMaterial({ color: 0x2b3a46, transparent: true, opacity: 0.18 }));
                disco.rotation.x = -Math.PI / 2; disco.position.copy(P(p.lon as number, p.lat as number, topo + 0.01));
                g.add(disco);
            });
            this.legenda.textContent = "Altura da barra: " + this.rotuloValor() + (this.pontos.some(p => p.status !== null) ? " · cor: verde ok, amarelo atenção, vermelho crítico" : "");
        }
        this.cena.add(g);
    }

    private rotuloValor(): string { return this.pontos.length ? "valor de cada local" : ""; }

    // câmera de três quartos sobre o que tem dado
    private enquadrar() {
        const brasil = this.nivelAtual === "brasil";
        const centro = brasil ? pBrasil(-53, -16) : pMundo(10, 18);
        const dist = brasil ? 92 : 128;
        this.camera.position.set(centro.x, dist * 0.72, centro.z + dist * 0.68);
        this.controles.target.copy(centro);
        this.controles.update();
    }

    private formatar(p: Ponto): string {
        const v = p.valor, f = p.fmt || "";
        const n = (casas: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
        if (f.indexOf("R$") >= 0) return Math.abs(v) >= 1e6 ? "R$ " + (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mi" : "R$ " + n(0);
        if (f.indexOf("%") >= 0) return n(1) + "%";
        return Math.abs(v) >= 100 ? n(0) : n(1);
    }

    private acertar(ev: MouseEvent): { obj: any; p: Ponto } | null {
        const r = this.renderer.domElement.getBoundingClientRect();
        const m = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
        this.raio.setFromCamera(m, this.camera);
        const hit = this.raio.intersectObjects(this.alvos.map(a => a.obj), false)[0];
        return hit ? this.alvos.find(a => a.obj === hit.object) || null : null;
    }

    private passar(ev: PointerEvent) {
        const a = this.acertar(ev);
        this.renderer.domElement.style.cursor = a ? "pointer" : "grab";
        if (!a) { this.host.tooltipService.hide({ immediately: true, isTouchEvent: false }); return; }
        const itens = [{ displayName: a.p.nome, value: this.formatar(a.p) }];
        if (a.p.status !== null) itens.push({ displayName: "Status", value: a.p.status >= 2 ? "crítico" : a.p.status >= 1 ? "atenção" : "ok" });
        this.host.tooltipService.show({ coordinates: [ev.clientX, ev.clientY], isTouchEvent: false, dataItems: itens, identities: [a.p.id] });
    }

    private clicar(ev: PointerEvent) {
        const a = this.acertar(ev);
        if (!a) { this.escolhidos.clear(); this.sel.clear(); }
        else {
            const multi = ev.ctrlKey || ev.metaKey;
            if (!multi && this.escolhidos.size === 1 && this.escolhidos.has(a.p.nome)) { this.escolhidos.clear(); this.sel.clear(); }
            else {
                if (!multi) this.escolhidos.clear();
                this.escolhidos.add(a.p.nome);
                this.sel.select(a.p.id, multi);
            }
        }
        this.montarDados(this.porUf());
        this.desenhar();
    }

    private limpar(o: any) {
        o.traverse((x: any) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); });
    }

    private desenhar() { this.renderer.render(this.cena, this.camera); }

    public destroy() { this.renderer.dispose(); }
}

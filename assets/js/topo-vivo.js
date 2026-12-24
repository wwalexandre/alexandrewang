// Topo vivo: atalhos do site em órbita da foto do hero.
// Sete ícones com nome, igualmente espaçados num anel que gira devagar. Cada um é um link de
// verdade (funciona com teclado) para uma parte do site. O giro para com o mouse ou o foco em cima.
// Some em telas estreitas (os cartões do hero já fazem os atalhos) e fica parado para quem pede
// menos movimento. Estilos em style.css (.orbita).
(function topoVivo() {
  const foto = document.querySelector('.hero .hero-photo');
  if (!foto) return;
  const EN = document.documentElement.lang.startsWith('en');

  // ícones de traço, desenhados numa grade de 24 por 24
  const ITENS = [
    ['M4 20V11M10 20V5M16 20v-6M2 20h20', EN ? 'Projects' : 'Projetos', EN ? '#projects' : '#projetos'],
    ['M3 5h18v14H3zM10 9l5 3-5 3z', EN ? 'Publications' : 'Publicações', EN ? '#publications' : '#publicacoes'],
    ['M3 6h18v12H3zM3 7l9 6 9-6', EN ? 'Contact' : 'Contato', EN ? '#contact' : '#contato'],
    ['M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 21h6M10 17h4v4', EN ? 'Achievements' : 'Conquistas', EN ? '#achievements' : '#conquistas'],
    ['M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6', 'Hering', EN ? '#experience' : '#trajetoria', '[data-item="hering"]'],
    ['M4 21V8l8-5 8 5v13M9 21v-5h6v5M8 10h1M15 10h1M8 13h1M15 13h1', 'Sanofi', EN ? '#experience' : '#trajetoria', '[data-item="sanofi"]'],
    ['M3 8h18v12H3zM8 8V5h8v3M3 13h18', EN ? 'Experience' : 'Trajetória', EN ? '#experience' : '#trajetoria']
  ];

  const NS = 'http://www.w3.org/2000/svg';
  const orbita = document.createElement('nav');
  orbita.className = 'orbita';
  orbita.setAttribute('aria-label', EN ? 'Shortcuts' : 'Atalhos');
  const giro = document.createElement('div');
  giro.className = 'orbita-giro';

  ITENS.forEach(([d, nome, href, item], i) => {
    const lugar = document.createElement('span');
    lugar.className = 'orbita-lugar';
    lugar.style.setProperty('--a', (i * 360 / ITENS.length) + 'deg');
    const a = document.createElement('a');
    a.className = 'orbita-item';
    a.href = href;
    const disco = document.createElement('span');
    disco.className = 'orbita-disco';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
    disco.appendChild(svg);
    const rotulo = document.createElement('span');
    rotulo.className = 'orbita-nome';
    rotulo.textContent = nome;
    a.append(disco, rotulo);
    if (item) {
      a.addEventListener('click', e => {
        const alvo = document.querySelector(item);
        if (!alvo) return;
        e.preventDefault();
        if (document.querySelector('.traj-palco.ligado')) {
          document.dispatchEvent(new CustomEvent('traj-ir', { detail: alvo.dataset.item }));
          return;
        }
        const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
        alvo.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' });
      });
    }
    lugar.appendChild(a);
    giro.appendChild(lugar);
  });

  orbita.appendChild(giro);
  foto.appendChild(orbita);
})();

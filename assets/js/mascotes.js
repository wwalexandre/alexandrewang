// Turma de mascotes originais do site. Cada sessão tem um, em rodízio, que aparece no canto,
// no guia da Trajetória e passeando pelo mapa. Todo o desenho é fixo deste arquivo.
(function () {
  if (window.Mascotes) return;
  const lista = {
    caixa: { pt: 'Caixinha', en: 'Boxy', svg: `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <ellipse cx="100" cy="186" rx="56" ry="8" fill="#06101C" opacity=".35"/>
  <g class="av-corpo">
    <rect x="66" y="160" width="22" height="26" rx="10" fill="#B4590D"/>
    <rect x="112" y="160" width="22" height="26" rx="10" fill="#B4590D"/>
  </g>
  <g class="av-cabeca">
    <g class="av-orelhas">
      <rect x="18" y="110" width="30" height="19" rx="9.5" fill="#D96F14" transform="rotate(24 33 120)"/>
      <rect x="152" y="110" width="30" height="19" rx="9.5" fill="#D96F14" transform="rotate(-24 167 120)"/>
    </g>
    <g class="av-tras"></g>
    <g class="av-rosto">
      <rect x="36" y="48" width="128" height="124" rx="30" fill="#F59A38"/>
      <path d="M36 80 V78 C36 61 49 48 66 48 H134 C151 48 164 61 164 78 V80 Z" fill="#FFB866"/>
      <rect x="88" y="48" width="24" height="32" fill="#FFD9A8"/>
    </g>
    <g class="av-feicoes">
      <g class="av-olhos">
        <g class="av-pupilas">
          <ellipse cx="74" cy="104" rx="7.5" ry="10" fill="#0F1C2C"/><ellipse cx="126" cy="104" rx="7.5" ry="10" fill="#0F1C2C"/>
          <circle cx="76.5" cy="100" r="3" fill="#fff"/><circle cx="128.5" cy="100" r="3" fill="#fff"/>
        </g>
      </g>
      <g fill="none" stroke="#0F1C2C" stroke-width="5" stroke-linejoin="round">
        <rect x="55" y="88" width="38" height="32" rx="9"/><rect x="107" y="88" width="38" height="32" rx="9"/>
        <path d="M93 99 Q100 94 107 99 M55 98 L40 94 M145 98 L160 94" stroke-linecap="round"/>
      </g>
      <path d="M88 129 Q100 140 112 129" stroke="#0F1C2C" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="58" cy="132" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/><ellipse cx="142" cy="132" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/>
      <rect x="86" y="154" width="7" height="9" rx="2" fill="#fff"/><rect x="96.5" y="149" width="7" height="14" rx="2" fill="#fff"/><rect x="107" y="144" width="7" height="19" rx="2" fill="#fff"/>
    </g>
    <g class="av-franja">
      <g class="av-capsula" transform="rotate(32 100 34)">
        <rect x="87" y="12" width="26" height="48" rx="13" fill="#fff"/>
        <path d="M87 36 V25 C87 18 93 12 100 12 C107 12 113 18 113 25 V36 Z" fill="#2FD3B5"/>
        <path d="M94 22 V30" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
      </g>
    </g>
  </g>
</svg>` },
    capsula: { pt: 'Cápsula', en: 'Capsule', svg: `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <ellipse cx="100" cy="186" rx="52" ry="8" fill="#06101C" opacity=".35"/>
  <g class="av-corpo"><rect x="68" y="160" width="21" height="26" rx="10" fill="#14806C"/><rect x="111" y="160" width="21" height="26" rx="10" fill="#14806C"/></g>
  <g class="av-cabeca">
    <g class="av-orelhas"><rect x="22" y="112" width="30" height="19" rx="9.5" fill="#1FA98F" transform="rotate(24 37 122)"/><rect x="148" y="112" width="30" height="19" rx="9.5" fill="#1FA98F" transform="rotate(-24 163 122)"/></g>
    <g class="av-tras"></g>
    <g class="av-rosto"><rect x="48" y="26" width="104" height="146" rx="52" fill="#F4F8FB"/><path d="M48 90 V78 C48 49 71 26 100 26 C129 26 152 49 152 78 V90 Z" fill="#2FD3B5"/><path d="M66 70 C66 52 78 42 92 40" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".65"/></g>
    <g class="av-feicoes"><g class="av-olhos"><g class="av-pupilas">
        <ellipse cx="80" cy="114" rx="8.5" ry="11" fill="#0F1C2C"/><ellipse cx="120" cy="114" rx="8.5" ry="11" fill="#0F1C2C"/>
        <circle cx="83" cy="110" r="3.2" fill="#fff"/><circle cx="123" cy="110" r="3.2" fill="#fff"/></g></g><path d="M88 134 Q100 145 112 134" stroke="#0F1C2C" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="64" cy="134" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/><ellipse cx="136" cy="134" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/></g>
    <g class="av-franja"></g>
  </g>
</svg>` },
    dado: { pt: 'Dado', en: 'Data', svg: `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <ellipse cx="100" cy="186" rx="52" ry="8" fill="#06101C" opacity=".35"/>
  <g class="av-corpo"><rect x="68" y="160" width="21" height="26" rx="10" fill="#22344F"/><rect x="111" y="160" width="21" height="26" rx="10" fill="#22344F"/></g>
  <g class="av-cabeca">
    <g class="av-orelhas"><rect x="22" y="112" width="30" height="19" rx="9.5" fill="#3C5A86" transform="rotate(24 37 122)"/><rect x="148" y="112" width="30" height="19" rx="9.5" fill="#3C5A86" transform="rotate(-24 163 122)"/></g>
    <g class="av-tras"></g>
    <g class="av-rosto"><rect x="38" y="52" width="124" height="118" rx="34" fill="#2C4468"/><rect x="50" y="68" width="100" height="78" rx="24" fill="#0B1422"/></g>
    <g class="av-feicoes"><g class="av-olhos"><g class="av-pupilas">
        <ellipse cx="78" cy="102" rx="8.5" ry="11" fill="#7FF3FF"/><ellipse cx="122" cy="102" rx="8.5" ry="11" fill="#7FF3FF"/>
        <circle cx="81" cy="98" r="3.2" fill="#fff"/><circle cx="125" cy="98" r="3.2" fill="#fff"/></g></g><path d="M88 122 Q100 133 112 122" stroke="#7FF3FF" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g class="av-franja"><rect x="76" y="34" width="12" height="18" rx="4" fill="#F08A24"/><rect x="94" y="22" width="12" height="30" rx="4" fill="#2FD3B5"/><rect x="112" y="10" width="12" height="42" rx="4" fill="#FFC46B"/></g>
  </g>
</svg>` },
    faisca: { pt: 'Faísca', en: 'Spark', svg: `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <ellipse cx="100" cy="186" rx="52" ry="8" fill="#06101C" opacity=".35"/>
  <g class="av-corpo"><rect x="68" y="160" width="21" height="26" rx="10" fill="#5C3FB0"/><rect x="111" y="160" width="21" height="26" rx="10" fill="#5C3FB0"/></g>
  <g class="av-cabeca">
    <g class="av-orelhas"><rect x="22" y="112" width="30" height="19" rx="9.5" fill="#7B5BD6" transform="rotate(24 37 122)"/><rect x="148" y="112" width="30" height="19" rx="9.5" fill="#7B5BD6" transform="rotate(-24 163 122)"/></g>
    <g class="av-tras"></g>
    <g class="av-rosto"><path d="M100 28 C118 28 122 46 138 54 C156 60 170 76 164 96 C160 112 172 128 160 146 C148 164 128 156 112 168 C96 178 74 170 62 160 C48 150 28 148 30 126 C32 108 24 92 38 76 C50 62 54 44 72 42 C84 40 86 28 100 28 Z" fill="#9B7BF0"/><path d="M58 76 C66 62 80 56 92 54" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".45"/></g>
    <g class="av-feicoes"><g class="av-olhos"><g class="av-pupilas">
        <ellipse cx="78" cy="104" rx="8.5" ry="11" fill="#0F1C2C"/><ellipse cx="122" cy="104" rx="8.5" ry="11" fill="#0F1C2C"/>
        <circle cx="81" cy="100" r="3.2" fill="#fff"/><circle cx="125" cy="100" r="3.2" fill="#fff"/></g></g><path d="M88 126 Q100 137 112 126" stroke="#0F1C2C" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="58" cy="126" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/><ellipse cx="142" cy="126" rx="9" ry="5.5" fill="#E8556B" opacity=".45"/></g>
    <g class="av-franja"><path d="M106 4 L86 32 H100 L94 50 L118 20 H104 Z" fill="#FFD34D"/></g>
  </g>
</svg>` },
  };
  // um mascote por sessão, em rodízio: a primeira visita vê a Caixinha, a próxima o seguinte
  const ids = Object.keys(lista);
  let atual = ids[0];
  try {
    atual = sessionStorage.getItem('mascote');
    if (!lista[atual]) {
      atual = ids[(ids.indexOf(localStorage.getItem('mascote-ultimo')) + 1) % ids.length];
      sessionStorage.setItem('mascote', atual);
      localStorage.setItem('mascote-ultimo', atual);
    }
  } catch (e) { atual = ids[0]; }
  window.Mascotes = { lista, atual, svg: () => lista[atual].svg };
})();

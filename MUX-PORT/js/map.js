/* =========================================================
   MUX-PORT — peta bandara interaktif (SVG)
   Setiap bangunan = satu misi. Klik / Enter pada bangunan untuk memulai.
   ========================================================= */
(function (MUX) {
  'use strict';

  /* Pesawat tampak atas, menghadap ke kanan, pusat di (0,0) */
  const PLANE = 'M26 0 L8 -3 L-2 -20 L-7 -20 L0 -3 L-15 -3 L-20 -10 L-24 -10 L-21 0 L-24 10 L-20 10 L-15 3 L0 3 L-7 20 L-2 20 L8 3 Z';
  const plane = (x, y, rot, cls = '', s = 1) =>
    `<path class="m-plane ${cls}" d="${PLANE}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"/>`;
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  /** Alasan setiap bangunan dipilih untuk tekniknya (tampil di panel info). */
  const WHY = {
    1: 'Menara ATC berbicara dengan banyak pesawat lewat kanal frekuensi radio yang berbeda.',
    2: 'Pusat Data mengirim data lewat serat optik dengan beberapa warna cahaya sekaligus.',
    3: 'Runway hanya satu, jadi pesawat harus bergiliran memakai slot waktu yang tetap.',
    4: 'Di apron, giliran diberikan hanya kepada pesawat yang sudah siap berangkat.',
    5: 'Pos Radio memakai radio yang berpindah frekuensi mengikuti pola rahasia.',
    6: 'Di terminal, koper dari banyak penumpang dikenali lewat kode uniknya.'
  };

  /* ---------- Bangunan (isi gambar tiap hotspot) ---------- */
  const BODY = {
    /* 03 Runway */
    3: `
      <rect class="m-runway" x="60" y="478" width="880" height="70" rx="6"/>
      ${range(6).map((i) => `<rect class="m-paint-fill" x="72" y="${485 + i * 10}" width="24" height="5"/><rect class="m-paint-fill" x="904" y="${485 + i * 10}" width="24" height="5"/>`).join('')}
      <line class="m-center" x1="140" y1="513" x2="860" y2="513"/>
      <text class="m-rwy" x="120" y="519">09</text>
      <text class="m-rwy" x="880" y="519">27</text>
      ${range(22).map((i) => `<circle class="m-light" cx="${80 + i * 40}" cy="483" r="2" style="animation-delay:${(i % 4) * 0.3}s"/><circle class="m-light" cx="${80 + i * 40}" cy="543" r="2" style="animation-delay:${(i % 4) * 0.3}s"/>`).join('')}
      <g class="anim-takeoff">${plane(0, 0, 0, 'm-plane-run', 1.15)}</g>`,

    /* 04 Apron */
    4: `
      <rect class="m-apron" x="250" y="300" width="500" height="125" rx="10"/>
      ${[320, 430, 570, 680].map((x, i) => {
        const ready = i !== 1 && i !== 3;
        return `<line class="m-yellow" x1="${x}" y1="312" x2="${x}" y2="412"/>
          ${plane(x, 365, -90, ready ? 'm-plane-ready' : 'm-plane-idle', 1.25)}
          <circle class="${ready ? 'm-dot-ok' : 'm-dot-idle'}" cx="${x + 26}" cy="326" r="5"/>`;
      }).join('')}
      <text class="m-label start" x="262" y="418">APRON · ANTREAN</text>`,

    /* 06 Terminal */
    6: `
      ${[378, 494, 610].map((x) => `<rect class="m-bridge" x="${x}" y="234" width="12" height="66" rx="2"/>`).join('')}
      <rect class="m-build" x="330" y="118" width="340" height="118" rx="8"/>
      <path class="m-roof" d="M322 124 Q500 64 678 124 Z"/>
      ${range(11).map((i) => `<rect class="m-glass" x="${346 + i * 29}" y="134" width="20" height="34" rx="2"/>`).join('')}
      <rect class="m-belt" x="350" y="188" width="150" height="18" rx="9"/>
      <g clip-path="url(#beltClip)"><g class="anim-belt">
        ${range(7).map((i) => `<rect class="m-bag b${i % 4}" x="${322 + i * 30}" y="192" width="16" height="10" rx="2"/>`).join('')}
      </g></g>
      <text class="m-label" x="590" y="203">TERMINAL</text>`,

    /* 02 Pusat Data */
    2: `
      <path class="m-fiber f-r" d="M760 142 C728 142 714 156 670 156"/>
      <path class="m-fiber f-g" d="M760 162 C728 162 714 172 670 172"/>
      <path class="m-fiber f-b" d="M760 182 C728 182 714 188 670 188"/>
      <rect class="m-build" x="760" y="114" width="150" height="96" rx="6"/>
      ${range(4).map((i) => `<rect class="m-rack" x="${774 + i * 33}" y="124" width="24" height="56" rx="2"/>
        ${range(4).map((k) => `<circle class="m-led l${(i + k) % 3}" cx="${780 + i * 33}" cy="${133 + k * 12}" r="2.2" style="animation-delay:${((i * 4 + k) % 5) * 0.25}s"/>`).join('')}`).join('')}
      <text class="m-label" x="835" y="200">PUSAT DATA</text>`,

    /* 01 Menara ATC */
    1: `
      <rect class="m-build" x="104" y="252" width="92" height="48" rx="4"/>
      <rect class="m-build2" x="140" y="120" width="20" height="134"/>
      <polygon class="m-build" points="110,122 190,122 180,90 120,90"/>
      <rect class="m-glass strong" x="124" y="96" width="52" height="18" rx="2"/>
      <rect class="m-build2" x="118" y="82" width="64" height="8" rx="2"/>
      <line class="m-antenna" x1="150" y1="82" x2="150" y2="58"/>
      ${[0, 1, 2].map((i) => `<circle class="m-wave" cx="150" cy="56" r="30" style="animation-delay:${i * 0.7}s"/>`).join('')}
      <circle class="m-beacon" cx="150" cy="56" r="3.5"/>
      <text class="m-label" x="150" y="282">MENARA ATC</text>`,

    /* 05 Pos Radio */
    5: `
      <rect class="m-build" x="818" y="384" width="84" height="44" rx="4"/>
      <rect class="m-build2" x="855" y="338" width="10" height="48"/>
      <g class="anim-radar"><rect class="m-dish" x="834" y="329" width="52" height="10" rx="5"/></g>
      <circle class="m-build2" cx="860" cy="334" r="6"/>
      <circle class="m-hop h0" cx="826" cy="310" r="5"/>
      <circle class="m-hop h1" cx="860" cy="300" r="5"/>
      <circle class="m-hop h2" cx="894" cy="310" r="5"/>
      <text class="m-label" x="860" y="412">POS RADIO</text>`
  };

  /* Kotak sorot (hover) & posisi pin label tiap bangunan */
  const SPOT = {
    1: { glow: [92, 20, 116, 292], pin: [150, 330] },
    2: { glow: [748, 100, 174, 124], pin: [835, 86] },
    3: { glow: [50, 468, 900, 90], pin: [180, 468] },
    4: { glow: [240, 292, 520, 142], pin: [500, 452] },
    5: { glow: [796, 286, 128, 152], pin: [860, 455] },
    6: { glow: [312, 62, 376, 180], pin: [500, 44] }
  };
  const ORDER = [3, 4, 6, 2, 1, 5]; // urutan gambar (yang belakang dulu)

  function pin(x, y, m, rec, isNext) {
    const label = `${rec ? '✓ ' : ''}0${m.id} · ${m.code}`;
    const w = Math.round(label.length * 7.4 + 26);
    return `
      <g class="pin ${rec ? 'is-done' : ''} ${isNext ? 'is-next' : ''}" transform="translate(${x} ${y})">
        ${isNext ? `<rect class="pin-pulse" x="${-w / 2}" y="-14" width="${w}" height="28" rx="14"/>` : ''}
        <rect class="pin-bg" x="${-w / 2}" y="-14" width="${w}" height="28" rx="14"/>
        <text class="pin-text" y="5">${label}</text>
      </g>`;
  }

  function hotspot(id, records, nextId) {
    const m = MUX.MISSIONS.find((x) => x.id === id);
    const rec = records[id];
    const [gx, gy, gw, gh] = SPOT[id].glow;
    return `
      <g class="hs" data-start="${id}" data-hs="${id}" tabindex="0" role="button"
         aria-label="${m.place}: mulai Misi 0${id} ${m.code}, ${m.title}${rec ? ', sudah selesai' : ''}">
        <rect class="glow" x="${gx}" y="${gy}" width="${gw}" height="${gh}" rx="14"/>
        <g class="body">${BODY[id]}</g>
        ${pin(SPOT[id].pin[0], SPOT[id].pin[1], m, rec, nextId === id)}
      </g>`;
  }

  /* ---------- Dekorasi (bukan tombol) ---------- */
  const trees = [[40, 60], [72, 92], [36, 130], [250, 70], [276, 104], [960, 70], [930, 104], [968, 250], [944, 286], [42, 360], [78, 392], [40, 430], [205, 420], [960, 380], [970, 590], [30, 590]];
  const DECOR = `
    <rect class="m-ground" x="0" y="0" width="1000" height="600"/>
    <rect class="m-grass" x="16" y="320" width="214" height="140" rx="22"/>
    <rect class="m-grass" x="16" y="560" width="968" height="34" rx="14"/>
    <rect class="m-grass" x="928" y="230" width="60" height="230" rx="18"/>
    <rect class="m-grass" x="16" y="30" width="62" height="270" rx="18"/>
    ${trees.map(([x, y]) => `<circle class="m-tree" cx="${x}" cy="${y}" r="11"/><circle class="m-tree-top" cx="${x - 3}" cy="${y - 3}" r="5"/>`).join('')}
    <rect class="m-road" x="230" y="262" width="540" height="18"/>
    <line class="m-road-line" x1="236" y1="271" x2="764" y2="271"/>
    <rect class="m-road" x="222" y="150" width="80" height="94" rx="6"/>
    ${range(3).map((r) => range(2).map((c) => `<rect class="m-car c${(r + c) % 3}" x="${232 + c * 36}" y="${160 + r * 28}" width="22" height="13" rx="3"/>`).join('')).join('')}
    <text class="m-label sm" x="262" y="258">PARKIR</text>
    <path class="m-taxi" d="M320 425 V478 M680 425 V478"/>
    <path class="m-taxi-line" d="M320 425 V478 M680 425 V478"/>
    <text class="m-title" x="24" y="586">MUX-PORT INTERNATIONAL · PETA OPERASIONAL</text>
    <g transform="translate(940 584)"><circle class="m-compass" r="11"/><path class="m-compass-n" d="M0 -9 L4 2 L-4 2 Z"/><text class="m-label sm" y="-14">U</text></g>`;

  /**
   * Buat SVG peta.
   * @param {{records:Object, nextId:number}} opts
   */
  MUX.renderMap = function (opts) {
    return `
      <svg class="airport" viewBox="0 0 1000 600" role="group" aria-label="Peta bandara. Pilih bangunan untuk memulai misi.">
        <defs><clipPath id="beltClip"><rect x="352" y="188" width="146" height="18" rx="9"/></clipPath></defs>
        ${DECOR}
        ${ORDER.map((id) => hotspot(id, opts.records, opts.nextId)).join('')}
      </svg>`;
  };
  MUX.mapWhy = (id) => WHY[id];
})(window.MUX);

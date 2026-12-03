/* =========================================================
   MUX-PORT — data enam misi
   Prinsip: SATU CERITA per misi.
   - scenario()          → angka acak yang dipakai bersama oleh operasi DAN perhitungan
   - analogy             → kamus "benda di bandara = istilah teknis"
   - makeCalc(scn, op)   → soal hitungan memakai angka yang sama dengan operasi
   ========================================================= */
(function (MUX) {
  'use strict';
  const { pick, randInt, shuffle, num } = MUX.util;

  /** Kode Walsh (baris matriks Hadamard), saling ortogonal. */
  function hadamard(n) {
    let h = [[1]];
    while (h.length < n) h = h.flatMap((r) => [[...r, ...r], [...r, ...r.map((x) => -x)]]);
    return h;
  }

  MUX.MISSIONS = [
    /* ---------------- 01 FDM ---------------- */
    {
      id: 1,
      code: 'FDM',
      place: 'Menara ATC',
      placeIcon: '🗼',
      title: 'Frequency Manager',
      name: 'Frequency Division Multiplexing',
      keyword: 'Frekuensi',
      short: 'Susun pita frekuensi: setiap pesawat dapat kanal sendiri, dipisah guard band.',
      sim: 'fdm',
      opGoal: 'Susun pita frekuensi',
      formula: 'B_total = (N × B_kanal) + (N − 1) × guard',
      analogy: [
        ['✈ Pesawat', 'Sinyal / pengguna'],
        ['📻 Kanal radio pesawat', 'Pita frekuensi (B_kanal)'],
        ['▨ Jarak kosong antar kanal', 'Guard band'],
        ['📏 Panjang pita yang kamu susun', 'Bandwidth total (B_total)']
      ],
      briefing: {
        situasi: 'Beberapa pesawat ingin bicara dengan menara pada waktu yang sama. Kalau frekuensinya sama, suaranya akan bertabrakan.',
        konsep: 'FDM membagi bandwidth menjadi beberapa kanal frekuensi. Setiap sinyal memakai kanalnya sendiri dan semuanya dikirim bersamaan. Di antara dua kanal diberi guard band supaya sinyal tidak saling bocor.',
        analogi: 'Menara memberi setiap pesawat kanal radio yang berbeda, lalu memberi sedikit jarak kosong di antara kanal. Panjang seluruh pita yang terpakai itulah bandwidth total yang akan kamu hitung.'
      },
      scenario() {
        return { n: randInt(3, 5), B: pick([20, 25, 30, 40]), g: pick([5, 10]) };
      },
      makeCalc({ n, B, g }) {
        const total = n * B + (n - 1) * g;
        return {
          question: `Lihat pita yang baru kamu susun: ada <b>${n} kanal pesawat</b> (masing-masing <b>${B} kHz</b>) dan <b>${n - 1} guard band</b> (masing-masing <b>${g} kHz</b>). Berapa total lebar pita (bandwidth) yang dibutuhkan?`,
          answer: total,
          unit: 'kHz',
          tolerance: 0,
          hints: [
            'Jumlahkan lebar semua kotak di pita: semua kanal pesawat + semua guard band.',
            `(${n} × ${B}) + (${n - 1} × ${g}) = …`
          ],
          steps: `(${n} × ${B} kHz) + (${n - 1} × ${g} kHz) = ${n * B} + ${(n - 1) * g} = ${total} kHz`,
          insight: `Pita yang kamu susun tadi memang selebar ${total} kHz. Guard band ikut memakan bandwidth, jadi jangan dipasang berlebihan.`
        };
      },
      summary: [
        'Setiap sinyal mendapat kanal frekuensi sendiri dan semuanya dikirim bersamaan.',
        'Guard band hanya diperlukan di antara dua kanal, dan ikut memakan bandwidth.',
        'B_total = jumlah semua kanal + jumlah semua guard band.'
      ]
    },

    /* ---------------- 02 WDM ---------------- */
    {
      id: 2,
      code: 'WDM',
      place: 'Pusat Data',
      placeIcon: '🖥️',
      title: 'Light Controller',
      name: 'Wavelength Division Multiplexing',
      keyword: 'Panjang gelombang',
      short: 'Pisahkan tiga sinyal cahaya di satu serat optik berdasarkan panjang gelombangnya.',
      sim: 'wdm',
      opGoal: 'Pisahkan sinyal cahaya',
      formula: 'λ = c / f   (c = 3 × 10⁸ m/s)',
      analogy: [
        ['🧵 Pipa cahaya transparan', 'Serat optik (1 media)'],
        ['🌈 Warna cahaya', 'Panjang gelombang (λ)'],
        ['🔺 Prisma pemisah', 'DEMUX optik'],
        ['🚪 Filter di gate', 'Penerima untuk λ tertentu']
      ],
      briefing: {
        situasi: 'Pusat Data mengirim tiga aliran data lewat satu serat optik. Setiap aliran memakai warna cahaya berbeda. Di ujung, cahaya harus dipisah ke gate yang benar.',
        konsep: 'WDM adalah FDM untuk cahaya. Sinyal dibedakan oleh panjang gelombang (λ). Frekuensi dan panjang gelombang berhubungan lewat λ = c / f: makin tinggi frekuensinya, makin pendek panjang gelombangnya.',
        analogi: 'Bayangkan cahaya merah, hijau, dan biru berjalan bersama di satu pipa transparan, lalu dipisahkan oleh prisma. Setiap gate hanya meloloskan rentang λ tertentu.',
        catatan: 'Warna hanya ilustrasi. WDM sungguhan memakai cahaya inframerah (sekitar 1550 nm), bukan lampu runway.'
      },
      scenario() {
        const signals = [
          { id: 'r', name: 'Merah', hex: '#f87171', f: 400, nm: 750 },
          { id: 'g', name: 'Hijau', hex: '#4ade80', f: 600, nm: 500 },
          { id: 'b', name: 'Biru', hex: '#60a5fa', f: 625, nm: 480 }
        ];
        const gates = shuffle([
          { accepts: 'r', range: 'λ lebih dari 600 nm' },
          { accepts: 'g', range: 'λ antara 490–560 nm' },
          { accepts: 'b', range: 'λ kurang dari 490 nm' }
        ]);
        return { signals, gates, target: pick(signals) };
      },
      makeCalc({ gates, target }) {
        const gi = gates.findIndex((g) => g.accepts === target.id);
        const gate = gates[gi];
        const mant = num(target.nm / 100, 2);
        return {
          question: `Sinyal <b>${target.name}</b> yang kamu kirim ke <b>Gate ${'ABC'[gi]}</b> berfrekuensi <b>${target.f} THz</b>. Berapa panjang gelombangnya dalam <b>nanometer (nm)</b>?`,
          answer: target.nm,
          unit: 'nm',
          tolerance: 1,
          hints: [
            'λ = c / f, dengan c = 3 × 10⁸ m/s. Ingat 1 THz = 10¹² Hz dan 1 nm = 10⁻⁹ m.',
            `λ = (3 × 10⁸) / (${target.f} × 10¹²) meter. Hasilnya kalikan 10⁹ supaya jadi nm.`
          ],
          steps: `λ = (3 × 10⁸) / (${target.f} × 10¹²) = ${mant} × 10⁻⁷ m = ${target.nm} nm`,
          insight: `${target.nm} nm memang masuk filter Gate ${'ABC'[gi]} (${gate.range}). Rumus ini membuktikan routing-mu tadi benar.`
        };
      },
      summary: [
        'Beberapa sinyal cahaya dengan λ berbeda berbagi satu serat optik.',
        'Frekuensi tinggi berarti λ pendek, dan sebaliknya (λ = c / f).',
        'DEMUX optik memisahkan cahaya berdasarkan λ-nya.'
      ]
    },

    /* ---------------- 03 Synchronous TDM ---------------- */
    {
      id: 3,
      code: 'SYNC TDM',
      place: 'Runway',
      placeIcon: '🛫',
      title: 'Runway Scheduler',
      name: 'Synchronous Time Division Multiplexing',
      keyword: 'Slot waktu tetap',
      short: 'Susun jadwal runway tetap, lalu hitung kapasitas yang dibutuhkan.',
      sim: 'syncTdm',
      opGoal: 'Susun slot waktu tetap',
      formula: 'R_output = N × R_sumber',
      analogy: [
        ['✈ Pesawat', 'Sumber data'],
        ['🛫 Runway (hanya satu)', 'Link / media bersama'],
        ['🕙 Jam jadwal tetap', 'Slot waktu tetap'],
        ['🔁 Satu putaran jadwal', 'Satu frame'],
        ['⬜ Jam kosong (pesawat tak siap)', 'Slot terbuang']
      ],
      briefing: {
        situasi: 'Runway hanya satu, tetapi beberapa pesawat perlu memakainya. Menara membuat jadwal tetap yang berulang terus.',
        konsep: 'Pada Synchronous TDM, waktu dibagi menjadi slot. Setiap sumber selalu mendapat slot yang sama di setiap frame, walaupun sedang tidak punya data. Karena semua sumber dilayani bergantian, link harus secepat jumlah laju semua sumber.',
        analogi: 'Jadwal runway tetap: pesawat A pukul 10.00, B 10.05, dan seterusnya. Kalau B belum siap, jam 10.05 tetap miliknya dan terbuang.'
      },
      scenario() {
        const N = randInt(3, 5);
        return { N, R: pick([1, 2, 4, 5, 10]), schedule: shuffle(Array.from({ length: N }, (_, i) => i)) };
      },
      makeCalc({ N, R }, op) {
        return {
          question: `Frame yang kamu susun berisi <b>${N} slot</b> untuk ${N} pesawat, dan setiap pesawat mengirim <b>${R} Mbps</b>. Berapa laju data keluaran (output) minimum link runway supaya semua pesawat mendapat jatahnya?`,
          answer: N * R,
          unit: 'Mbps',
          tolerance: 0,
          hints: [
            'Dalam satu frame, link harus mengangkut data dari SEMUA pesawat secara bergantian.',
            `Kalikan jumlah pesawat (slot) dengan laju tiap pesawat: ${N} × ${R}.`
          ],
          steps: `R_output = ${N} × ${R} Mbps = ${N * R} Mbps`,
          insight: `Kapasitas ${N * R} Mbps ini selalu dipesan, termasuk untuk slot kosong. Tadi ada <b>${op.wasted} dari ${op.total} slot</b> terbuang, padahal kapasitasnya tetap terpakai. Itulah kelemahan Synchronous TDM.`
        };
      },
      summary: [
        'Setiap sumber punya slot waktu tetap di setiap frame.',
        'Slot tetap dikirim walau kosong, sehingga kapasitas bisa terbuang.',
        'R_output = jumlah sumber × laju tiap sumber (belum termasuk overhead).'
      ]
    },

    /* ---------------- 04 Statistical TDM ---------------- */
    {
      id: 4,
      code: 'STAT TDM',
      place: 'Apron',
      placeIcon: '✈️',
      title: 'Dynamic Controller',
      name: 'Statistical Time Division Multiplexing',
      keyword: 'Slot waktu dinamis',
      short: 'Beri slot hanya untuk pesawat yang siap, lalu bandingkan utilisasinya.',
      sim: 'statTdm',
      opGoal: 'Isi slot secara dinamis',
      formula: 'Utilisasi = (slot terpakai / total slot) × 100%',
      analogy: [
        ['🅿️ Antrean di apron', 'Antrean data'],
        ['🟢 Pesawat siap', 'Sumber yang punya data'],
        ['⚪ Pesawat belum siap', 'Sumber tanpa data'],
        ['🏷️ Label alamat di slot', 'Header alamat'],
        ['📊 Slot yang benar-benar terisi', 'Utilisasi']
      ],
      briefing: {
        situasi: 'Di apron ada banyak pesawat, tetapi hanya sebagian yang sudah siap. Kali ini kamu bebas memberi slot kepada yang siap saja.',
        konsep: 'Pada Statistical TDM, slot diberikan secara dinamis hanya kepada sumber yang punya data, jadi slot tidak terbuang. Karena slot tidak lagi milik sumber tertentu, setiap slot membawa alamat (header).',
        analogi: 'Antrean runway dinamis: pesawat yang belum siap dilewati, dan gilirannya diberikan ke pesawat lain yang sudah siap.'
      },
      scenario() {
        const n = randInt(5, 8);
        const k = randInt(3, 4);
        return { n, k, ready: shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, k) };
      },
      makeCalc({ n, k }) {
        const pct = Math.round((k / n) * 1000) / 10;
        return {
          question: `Di apron tadi ada <b>${n} pesawat</b>, tetapi hanya <b>${k}</b> yang punya data. Kalau bandara memakai <b>Synchronous TDM</b>, setiap frame tetap menyediakan ${n} slot (satu per pesawat). Berapa persen utilisasi slotnya? <span class="muted">(bulatkan 1 angka di belakang koma)</span>`,
          answer: pct,
          unit: '%',
          tolerance: 0.06,
          hints: [
            'Utilisasi = slot yang berisi data dibagi total slot, lalu dikali 100%.',
            `Slot berisi data = ${k}, total slot = ${n}. Hitung (${k} / ${n}) × 100.`
          ],
          steps: `Utilisasi Sync TDM = (${k} / ${n}) × 100% = ${num(pct, 1)}%`,
          insight: `Dengan Statistical TDM yang kamu jalankan tadi, frame cukup berisi ${k} slot dan semuanya terisi: <b>(${k} / ${k}) × 100% = 100%</b>. Inilah alasan Statistical TDM lebih efisien.`
        };
      },
      summary: [
        'Slot hanya diberikan kepada sumber yang sedang punya data.',
        'Setiap slot membawa alamat agar penerima tahu pemiliknya.',
        'Utilisasi Statistical TDM lebih tinggi daripada Synchronous TDM.'
      ]
    },

    /* ---------------- 05 Spread Spectrum ---------------- */
    {
      id: 5,
      code: 'SPREAD',
      place: 'Pos Radio',
      placeIcon: '📡',
      title: 'Radio Defender',
      name: 'Spread Spectrum (Frequency Hopping)',
      keyword: 'Pola frekuensi',
      short: 'Ikuti pola lompatan frekuensi, lalu hitung berapa kali radio melompat per detik.',
      sim: 'fhss',
      opGoal: 'Ikuti pola frequency hopping',
      formula: 'Lompatan per detik = 1000 / T (ms)',
      analogy: [
        ['📻 Radio petugas', 'Pemancar / penerima'],
        ['🗝️ Pola rahasia', 'Pola hopping (disepakati)'],
        ['↪️ Pindah kanal', 'Frequency hop'],
        ['⏱️ Waktu tiap kanal (T)', 'Interval hopping'],
        ['⚡ Kanal terganggu', 'Interferensi / jamming']
      ],
      briefing: {
        situasi: 'Salah satu frekuensi radio bandara terkena gangguan. Tim darat memakai radio yang terus berpindah frekuensi mengikuti pola rahasia.',
        konsep: 'Pada Frequency Hopping Spread Spectrum (FHSS), pemancar berpindah frekuensi setiap selang waktu T mengikuti pola tertentu. Penerima yang tahu polanya bisa ikut berpindah. Gangguan di satu frekuensi hanya merusak sebagian kecil data.',
        analogi: 'Radio petugas pindah kanal setiap beberapa milidetik sesuai pola yang sudah disepakati. Orang yang tidak tahu polanya sulit mengikuti.',
        catatan: 'Perhitungan di misi ini khusus untuk frequency hopping sederhana. Jumlah kanal saja tidak cukup; interval waktunya (T) harus diketahui.'
      },
      scenario() {
        return { T: pick([10, 20, 25, 50, 100]) };
      },
      makeCalc({ T }) {
        const x = 1000 / T;
        return {
          question: `Di operasi tadi, radio pindah frekuensi setiap <b>${T} ms</b> (lihat label waktu di atas grid: 0, ${T}, ${2 * T} ms, …). Kalau terus berjalan, berapa kali radio berpindah frekuensi dalam <b>1 detik</b>?`,
          answer: x,
          unit: 'kali',
          tolerance: 0,
          hints: [
            '1 detik = 1000 milidetik. Berapa kali selang ' + T + ' ms muat dalam 1000 ms?',
            `Hitung 1000 / ${T}.`
          ],
          steps: `1000 ms / ${T} ms = ${x} lompatan per detik`,
          insight: `Tadi kamu baru melakukan 6 lompatan (${6 * T} ms). Dalam 1 detik penuh, radio melompat ${x} kali. Gangguan di satu frekuensi hanya mengenai sebagian kecil lompatan itu.`
        };
      },
      summary: [
        'Sinyal berpindah-pindah frekuensi mengikuti pola tertentu.',
        'Penerima harus tahu pola dan interval yang sama untuk mengikuti.',
        'Gangguan di satu frekuensi hanya merusak sebagian kecil data.'
      ]
    },

    /* ---------------- 06 CDMA ---------------- */
    {
      id: 6,
      code: 'CDMA',
      place: 'Terminal',
      placeIcon: '🧳',
      title: 'Baggage Identifier',
      name: 'Code Division Multiple Access',
      keyword: 'Kode unik',
      short: 'Kenali pemilik koper dari pola kodenya, lalu hitung processing gain.',
      sim: 'cdma',
      opGoal: 'Cocokkan kode pengguna',
      formula: 'PG = chip rate / data rate',
      analogy: [
        ['🛄 Conveyor yang sama', 'Waktu & frekuensi yang sama'],
        ['🧳 Koper', 'Sinyal milik satu pengguna'],
        ['▦ Pola barcode (+/−)', 'Kode penyebar (chip)'],
        ['🔄 Pola terbalik', 'Pengguna mengirim bit 0'],
        ['🔢 Jumlah kotak per koper', 'Chip per bit = processing gain']
      ],
      briefing: {
        situasi: 'Banyak koper datang bersamaan di conveyor yang sama. Setiap koper membawa pola kode milik pemiliknya.',
        konsep: 'Pada CDMA, semua pengguna memakai waktu dan frekuensi yang sama, tetapi dibedakan oleh kode penyebar yang unik. Setiap 1 bit data diganti menjadi beberapa chip (kotak +/−). Perbandingan chip rate dengan data rate disebut processing gain.',
        analogi: 'Conveyor bagasi membawa banyak koper sekaligus. Setiap koper punya barcode unik sehingga bisa dikenali pemiliknya.',
        catatan: 'Barcode hanya analogi untuk pengenal unik. CDMA sungguhan memisahkan sinyal dengan kode penyebar dan pemrosesan sinyal.'
      },
      scenario() {
        const L = pick([4, 8]);
        const rows = hadamard(L);
        const codes = L === 4 ? rows : shuffle(rows).slice(0, 4);
        return { L, codes, r: pick([8, 10, 16, 20, 25]) };
      },
      makeCalc({ L, r }) {
        const C = L * r;
        return {
          question: `Setiap pengguna mengirim data <b>${r} kbps</b>, sedangkan conveyor mengirim chip dengan laju <b>${C} kcps</b> (kilo-chip per detik). Berapa processing gain-nya?`,
          answer: L,
          unit: 'kali',
          tolerance: 0,
          hints: [
            'PG = chip rate / data rate. Satuan k di keduanya saling coret.',
            `Hitung ${C} / ${r}.`
          ],
          steps: `PG = ${C} kcps / ${r} kbps = ${L}`,
          insight: `Perhatikan: PG = ${L}, sama dengan <b>jumlah kotak chip di setiap koper</b> tadi (1 bit = ${L} chip). Makin panjang kodenya, makin besar PG dan makin tahan gangguan.`
        };
      },
      summary: [
        'Semua pengguna berbagi waktu dan frekuensi yang sama.',
        'Pengguna dibedakan oleh kode penyebar; 1 bit diganti beberapa chip.',
        'PG = chip rate / data rate = jumlah chip per bit.'
      ]
    }
  ];
})(window.MUX);

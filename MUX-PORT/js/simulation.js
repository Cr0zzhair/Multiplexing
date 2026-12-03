/* =========================================================
   MUX-PORT — simulasi interaktif tiap misi
   SIM.nama(root, api, scn) → { check() → {ok, msg, soft?, data?} }
   - scn : skenario dari missions.js (angka yang sama dipakai di soal hitungan)
   - api.mistake(pesan) : catat kesalahan langsung (mis. salah klik pola)
   - data : hasil operasi yang diteruskan ke soal hitungan
   ========================================================= */
(function (MUX) {
  'use strict';
  const { randInt } = MUX.util;
  const SIM = {};
  const LETTERS = 'ABCDEFGH';

  /* ======================= 01 FDM ======================= */
  SIM.fdm = function (root, api, scn) {
    const { n, B, g } = scn;
    const planes = Array.from({ length: n }, (_, i) => `MX-${i + 1}0${i + 1}`);
    const seq = []; // {t:'p', i} atau {t:'g'}
    const placed = (i) => seq.some((s) => s.t === 'p' && s.i === i);

    /** Tandai masalah: 'bad' = kanal menempel, 'extra' = guard band tidak perlu. */
    function marks(final) {
      const m = seq.map(() => '');
      seq.forEach((s, k) => {
        const nx = seq[k + 1];
        if (s.t === 'p' && nx && nx.t === 'p') { m[k] = 'bad'; m[k + 1] = 'bad'; }
        if (s.t === 'g' && (k === 0 || (nx && nx.t === 'g') || (final && !nx))) m[k] = 'extra';
      });
      return m;
    }

    function render() {
      const mk = marks(false);
      root.innerHTML = `
        <p class="instr">Susun pita frekuensi <b>dari kiri ke kanan</b>. Klik pesawat untuk memberinya kanal, lalu klik <b>+ Guard band</b> untuk memberi jarak sebelum pesawat berikutnya. Dua kanal pesawat <b>tidak boleh menempel</b>.</p>
        <div class="facts">
          <span>✈ Setiap kanal pesawat = <b>${B} kHz</b></span>
          <span>▨ Setiap guard band = <b>${g} kHz</b></span>
        </div>
        <div class="sub">Pilih yang mau dimasukkan</div>
        <div class="chips">
          ${planes.map((p, i) => `<button type="button" class="chip c${i % 6} ${placed(i) ? 'is-done' : ''}" data-plane="${i}" ${placed(i) ? 'disabled' : ''}>
            ✈ ${p}<small>${placed(i) ? 'sudah di pita' : B + ' kHz'}</small></button>`).join('')}
          <button type="button" class="chip guard-chip" data-guard>▨ + Guard band<small>${g} kHz</small></button>
        </div>
        <div class="sub">Pita frekuensi yang kamu susun</div>
        <div class="fband-wrap"><div class="fband">${seq.length
          ? seq.map((s, k) => s.t === 'p'
            ? `<div class="fblk p c${s.i % 6} ${mk[k]}" style="flex-grow:${B}"><b>${planes[s.i]}</b><span>${B} kHz</span></div>`
            : `<div class="fblk g ${mk[k]}" style="flex-grow:${g}" title="Guard band ${g} kHz"><span>${g}</span></div>`).join('')
          : '<span class="fband-empty">Pita masih kosong. Mulai dengan klik salah satu pesawat.</span>'}</div></div>
        <div class="fband-axis"><span>frekuensi rendah</span><span>frekuensi tinggi →</span></div>
        <div class="mini-actions">
          <button type="button" class="btn ghost" data-undo ${seq.length ? '' : 'disabled'}>↶ Hapus terakhir</button>
          <button type="button" class="btn ghost" data-clear ${seq.length ? '' : 'disabled'}>Kosongkan</button>
        </div>`;
    }

    root.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.plane !== undefined) seq.push({ t: 'p', i: +b.dataset.plane });
      else if (b.hasAttribute('data-guard')) seq.push({ t: 'g' });
      else if (b.hasAttribute('data-undo')) seq.pop();
      else if (b.hasAttribute('data-clear')) seq.length = 0;
      else return;
      render();
    };
    render();

    return {
      check() {
        if (planes.some((_, i) => !placed(i))) return { ok: false, soft: true, msg: 'Masih ada pesawat yang belum masuk pita.' };
        const mk = marks(true);
        if (mk.includes('bad')) return { ok: false, msg: 'Ada dua kanal pesawat yang menempel (merah). Sisipkan guard band di antaranya supaya sinyal tidak saling bocor.' };
        if (mk.includes('extra')) return { ok: false, msg: 'Ada guard band yang tidak perlu (oranye). Guard band hanya dibutuhkan <b>di antara</b> dua kanal pesawat, bukan di ujung atau berdobel, karena ikut memakan bandwidth.' };
        return { ok: true, msg: `Pita tersusun: <b>${n} kanal pesawat</b> dan <b>${n - 1} guard band</b>. Semua pesawat bisa bicara bersamaan tanpa saling ganggu. Di langkah berikutnya kamu akan menghitung lebar pita ini.` };
      }
    };
  };

  /* ======================= 02 WDM ======================= */
  SIM.wdm = function (root, api, scn) {
    const { signals, gates } = scn;
    const picks = gates.map(() => null);
    const byId = (id) => signals.find((s) => s.id === id);

    function render() {
      root.innerHTML = `
        <p class="instr">Tiga sinyal cahaya tiba bersamaan di <b>satu serat optik</b>. Setiap gate punya filter yang hanya meloloskan rentang panjang gelombang (λ) tertentu. Arahkan setiap sinyal ke gate yang cocok.<br>
        Ingat: <b>makin tinggi frekuensi → makin pendek λ</b> (λ = c / f).</p>
        <div class="sub">Sinyal di serat optik</div>
        <div class="optic">
          ${signals.map((s) => `<span class="sig" style="--col:${s.hex}"><i></i>${s.name} · <b>${s.f} THz</b></span>`).join('')}
          <span class="prism">DEMUX ▸</span>
        </div>
        <div class="sub">Gate tujuan (filter)</div>
        <div class="gates">${gates.map((gt, k) => {
          const p = picks[k] ? byId(picks[k]) : null;
          return `<div class="gate ${p ? 'has-pick' : ''}" style="${p ? '--pick:' + p.hex : ''}">
            <h4>Gate ${'ABC'[k]}</h4>
            <div class="need">Filter: <b>${gt.range}</b></div>
            <div class="beamline"></div>
            <div class="dots" role="group" aria-label="Pilih sinyal untuk Gate ${'ABC'[k]}">${signals.map((s) =>
              `<button type="button" class="dot ${picks[k] === s.id ? 'is-on' : ''}" style="--col:${s.hex}" data-gate="${k}" data-sig="${s.id}" aria-pressed="${picks[k] === s.id}">${s.f} THz</button>`
            ).join('')}</div>
          </div>`;
        }).join('')}</div>`;
    }

    root.onclick = (e) => {
      const b = e.target.closest('[data-gate]');
      if (!b) return;
      const k = +b.dataset.gate;
      const id = b.dataset.sig;
      picks.forEach((p, i) => { if (p === id && i !== k) picks[i] = null; });
      picks[k] = id;
      render();
    };
    render();

    return {
      check() {
        if (picks.includes(null)) return { ok: false, soft: true, msg: 'Masih ada gate yang belum mendapat sinyal.' };
        const wrong = gates.filter((gt, k) => gt.accepts !== picks[k]).length;
        if (wrong) return { ok: false, msg: `${wrong} gate menerima sinyal yang salah. Urutkan dulu: frekuensi paling kecil punya λ paling panjang.` };
        const sorted = signals.slice().sort((a, b) => a.f - b.f);
        return { ok: true, msg: `Benar! ${sorted.map((s) => `${s.f} THz`).join(' &lt; ')}, jadi λ-nya terbalik: ${sorted[0].name.toLowerCase()} paling panjang, ${sorted[2].name.toLowerCase()} paling pendek. Di langkah berikutnya kamu akan menghitung λ salah satu sinyal untuk membuktikannya.` };
      }
    };
  };

  /* =================== 03 Synchronous TDM =================== */
  SIM.syncTdm = function (root, api, scn) {
    const { N, R, schedule } = scn;
    const planes = Array.from({ length: N }, (_, i) => `MX-${LETTERS[i]}`);
    const times = Array.from({ length: N }, (_, i) => `10.${String(i * 5).padStart(2, '0')}`);
    const slots = Array(N).fill(null);
    let selected = 0;
    const slotOf = (p) => slots.indexOf(p);

    function render() {
      root.innerHTML = `
        <p class="instr">Menara sudah membuat <b>jadwal tetap</b>. Pilih pesawat, lalu klik jam slotnya di frame. Klik slot yang terisi untuk mengosongkannya.</p>
        <div class="facts"><span>✈ Ada <b>${N} pesawat</b>, masing-masing mengirim <b>${R} Mbps</b></span><span>🔁 1 frame = ${N} slot</span></div>
        <div class="sub">Jadwal dari menara</div>
        <div class="schedule">${planes.map((p, i) => `<div>✈ ${p} → <b>${times[schedule.indexOf(i)]}</b></div>`).join('')}</div>
        <div class="sub">Pesawat</div>
        <div class="chips">${planes.map((p, i) => {
          const s = slotOf(i);
          return `<button type="button" class="chip c${i} ${selected === i ? 'is-selected' : ''} ${s >= 0 ? 'is-done' : ''}" data-plane="${i}" aria-pressed="${selected === i}">
            ✈ ${p}<small>${R} Mbps · ${s >= 0 ? 'slot ' + times[s] : 'belum dijadwalkan'}</small></button>`;
        }).join('')}</div>
        <div class="sub">Frame runway</div>
        <div class="frame" style="--n:${N}">${slots.map((p, i) => `
          <button type="button" class="tslot ${p !== null ? 'is-used c' + p : ''}" data-slot="${i}">
            <span class="t">${times[i]}</span><span class="who">${p !== null ? planes[p] : 'kosong'}</span>
          </button>`).join('')}</div>`;
    }

    root.onclick = (e) => {
      const plane = e.target.closest('[data-plane]');
      const slot = e.target.closest('[data-slot]');
      if (plane) { selected = +plane.dataset.plane; render(); return; }
      if (!slot) return;
      const i = +slot.dataset.slot;
      if (slots[i] !== null) { selected = slots[i]; slots[i] = null; }
      else if (selected !== null) {
        const old = slotOf(selected);
        if (old >= 0) slots[old] = null;
        slots[i] = selected;
        const nf = planes.findIndex((_, k) => slotOf(k) < 0);
        selected = nf >= 0 ? nf : null;
      }
      render();
    };
    render();

    function framesResult() {
      const total = N * 3;
      let has, wasted;
      do {
        has = planes.map(() => [0, 1, 2].map(() => Math.random() < 0.65));
        wasted = has.flat().filter((x) => !x).length;
      } while (wasted < 2 || wasted > Math.ceil(total / 2));
      const rows = [0, 1, 2].map((f) => `
        <div class="frow"><span>Frame ${f + 1}</span><div class="frame" style="--n:${N}">${slots.map((p) =>
          has[p][f]
            ? `<div class="tslot is-used c${p}"><span class="who">${planes[p]}</span></div>`
            : `<div class="tslot is-empty"><span class="who">${planes[p]}: kosong</span></div>`
        ).join('')}</div></div>`).join('');
      return {
        wasted, total,
        html: `<p>Jadwal benar! Jadwal ini berulang terus. Lihat 3 frame berikutnya:</p><div class="frames">${rows}</div>
          <p><b>${wasted} dari ${total} slot terbuang</b>. Pesawatnya sedang tidak punya data, tetapi slotnya tetap dipesan. Ingat angka ini untuk langkah berikutnya.</p>`
      };
    }

    return {
      check() {
        if (slots.includes(null)) return { ok: false, soft: true, msg: 'Masih ada slot yang kosong. Setiap pesawat wajib punya slot tetap.' };
        const wrong = slots.filter((p, i) => p !== schedule[i]).length;
        if (wrong) return { ok: false, msg: `${wrong} pesawat tidak sesuai jadwal menara. Cek lagi jam setiap pesawat.` };
        const r = framesResult();
        return { ok: true, msg: r.html, data: { wasted: r.wasted, total: r.total } };
      }
    };
  };

  /* =================== 04 Statistical TDM =================== */
  SIM.statTdm = function (root, api, scn) {
    const { n, k, ready } = scn;
    const planes = Array.from({ length: n }, (_, i) => `MX-${LETTERS[i]}`);
    const isReady = (i) => ready.includes(i);
    const slots = []; // {src, ok}
    const inFrame = (i) => slots.some((s) => s.src === i);

    function render() {
      root.innerHTML = `
        <p class="instr">Frame dinamis punya <b>${k} slot</b>. Klik pesawat untuk memasukkannya ke slot berikutnya. Berikan slot <b>hanya kepada pesawat yang punya data</b>. Klik slot untuk membatalkan.</p>
        <div class="facts"><span>✈ <b>${n} pesawat</b> di apron</span><span>🟢 hanya <b>${k}</b> yang punya data</span></div>
        <div class="sub">Antrean pesawat</div>
        <div class="sources">${planes.map((p, i) => `
          <button type="button" class="src c${i % 6} ${isReady(i) ? '' : 'is-idle'}" data-src="${i}">
            <b>✈ ${p}</b><span>${!isReady(i) ? '⚪ Tidak ada data' : inFrame(i) ? '✓ sudah dapat slot' : '🟢 1 paket siap'}</span>
          </button>`).join('')}</div>
        <div class="sub">Frame dinamis (${slots.length}/${k} slot terisi)</div>
        <div class="frame" style="--n:${k}">${Array.from({ length: k }, (_, i) => {
          const s = slots[i];
          if (!s) return `<div class="tslot"><span class="t">Slot ${i + 1}</span><span class="who">kosong</span></div>`;
          return `<button type="button" class="tslot ${s.ok ? 'is-used c' + (s.src % 6) : 'is-bad'}" data-slot="${i}">
            <span class="hdr">alamat: ${LETTERS[s.src]}</span><span class="who">${s.ok ? 'data' : 'tanpa data!'}</span></button>`;
        }).join('')}</div>`;
    }

    root.onclick = (e) => {
      const src = e.target.closest('[data-src]');
      const slot = e.target.closest('[data-slot]');
      if (src) {
        const i = +src.dataset.src;
        if (slots.length >= k || inFrame(i)) return;
        slots.push({ src: i, ok: isReady(i) });
      } else if (slot) {
        slots.splice(+slot.dataset.slot, 1);
      } else return;
      render();
    };
    render();

    return {
      check() {
        if (slots.some((s) => !s.ok)) return { ok: false, msg: 'Ada slot yang diberikan ke pesawat tanpa data (merah). Slot itu terbuang. Klik slot merah untuk membatalkannya.' };
        if (slots.length < k) return { ok: false, soft: true, msg: 'Frame belum penuh. Masih ada pesawat siap yang menunggu.' };
        const syncRow = planes.map((p, i) => isReady(i)
          ? `<div class="tslot is-used c${i % 6}"><span class="who">${LETTERS[i]}</span></div>`
          : `<div class="tslot is-empty"><span class="who">${LETTERS[i]}</span></div>`).join('');
        return {
          ok: true,
          msg: `Semua ${k} slot terisi data. Bandingkan dua cara ini:
            <div class="frames">
              <div class="frow"><span>Stat TDM<br>(punyamu)</span><div class="frame" style="--n:${k}">${slots.map((s) => `<div class="tslot is-used c${s.src % 6}"><span class="who">${LETTERS[s.src]}</span></div>`).join('')}</div></div>
              <div class="frow"><span>Sync TDM</span><div class="frame" style="--n:${n}">${syncRow}</div></div>
            </div>
            Pada Synchronous TDM, frame tetap berisi ${n} slot walau ${n - k} pesawat tidak punya data. Di langkah berikutnya kamu akan menghitung utilisasinya.`
        };
      }
    };
  };

  /* =================== 05 Spread Spectrum (FHSS) =================== */
  SIM.fhss = function (root, api, scn) {
    const { T } = scn;
    const CH = 5;
    const STEPS = 6;
    const jam = randInt(1, CH);
    let pattern;
    do {
      pattern = [];
      for (let i = 0; i < STEPS; i++) {
        let c;
        do { c = randInt(1, CH); } while (c === pattern[i - 1]);
        pattern.push(c);
      }
    } while (pattern.filter((c) => c === jam).length !== 1);
    let step = 0;
    let wrongCell = null;

    function render() {
      const rows = [];
      for (let ch = CH; ch >= 1; ch--) {
        rows.push(`<span class="lab ${ch === jam ? 'jam' : ''}">f${ch}${ch === jam ? ' ⚡' : ''}</span>`);
        for (let t = 0; t < STEPS; t++) {
          const hit = t < step && pattern[t] === ch;
          const now = t === step;
          const isWrong = wrongCell && wrongCell[0] === ch && wrongCell[1] === t;
          rows.push(`<button type="button" class="cell ${ch === jam ? 'jam' : ''} ${now ? 'col-now' : ''} ${hit ? 'hit' : ''} ${isWrong ? 'wrong' : ''}"
            data-ch="${ch}" data-t="${t}" ${now ? '' : 'disabled'} aria-label="Frekuensi f${ch}, waktu ${t * T} ms"></button>`);
        }
      }
      root.innerHTML = `
        <p class="instr">Ikuti <b>pola rahasia</b>. Setiap kolom adalah satu selang waktu; klik kotak frekuensi yang ditunjuk pola. Baris merah ⚡ sedang terkena gangguan.</p>
        <div class="facts"><span>⏱️ Radio pindah frekuensi setiap <b>${T} ms</b></span><span>📻 ${CH} frekuensi tersedia</span></div>
        <div class="sub">Pola rahasia (disepakati pengirim & penerima)</div>
        <div class="pattern">${pattern.map((c, i) => `${i ? '<i>→</i>' : ''}<span class="${i === step ? 'is-now' : i < step ? 'is-past' : ''}">f${c}</span>`).join('')}</div>
        <div class="hop" style="--steps:${STEPS}">
          <span class="lab">waktu</span>${Array.from({ length: STEPS }, (_, t) => `<span class="head ${t === step ? 'is-now' : ''}">${t * T} ms</span>`).join('')}
          ${rows.join('')}
        </div>
        <p class="small muted" style="margin-top:10px">${step < STEPS ? `Lompatan ${step + 1} dari ${STEPS}` : 'Semua lompatan selesai. Tekan <b>Periksa</b>.'}</p>`;
      wrongCell = null;
    }

    root.onclick = (e) => {
      const c = e.target.closest('[data-ch]');
      if (!c || step >= STEPS) return;
      const ch = +c.dataset.ch;
      const t = +c.dataset.t;
      if (t !== step) return;
      if (ch === pattern[step]) step++;
      else {
        wrongCell = [ch, t];
        api.mistake(`Bukan itu. Pada waktu ${step * T} ms, pola menunjuk <b>f${pattern[step]}</b>.`);
      }
      render();
    };
    render();

    return {
      check() {
        if (step < STEPS) return { ok: false, soft: true, msg: 'Ikuti pola sampai lompatan terakhir dulu.' };
        return {
          ok: true,
          msg: `Gangguan di f${jam} hanya mengenai <b>1 dari ${STEPS} lompatan</b> (kotak merah), jadi sebagian besar data tetap aman. Kamu baru saja melakukan ${STEPS} lompatan, masing-masing ${T} ms. Di langkah berikutnya: berapa lompatan dalam 1 detik penuh?`
        };
      }
    };
  };

  /* ======================= 06 CDMA ======================= */
  SIM.cdma = function (root, api, scn) {
    const { L, codes } = scn;
    const users = ['A', 'B', 'C', 'D'];
    const owners = MUX.util.shuffle([0, 1, 2, 3]);
    let bits;
    do { bits = owners.map(() => (Math.random() < 0.5 ? 1 : 0)); } while (!bits.includes(0) || !bits.includes(1));
    const bags = owners.map((o, i) => ({ owner: o, bit: bits[i], chips: codes[o].map((c) => c * (bits[i] ? 1 : -1)) }));
    const picks = [null, null, null, null];

    const chipsHtml = (arr) => `<span class="bits ${L > 4 ? 'long' : ''}">${arr.map((c) => `<span class="bit ${c > 0 ? 'p' : 'm'}">${c > 0 ? '+' : '−'}</span>`).join('')}</span>`;

    function render() {
      root.innerHTML = `
        <p class="instr">Cocokkan pola chip setiap koper dengan kode pengguna. Pola yang <b>terbalik semua</b> (+ jadi −) tetap milik pengguna yang sama, artinya ia sedang mengirim <b>bit 0</b>.</p>
        <div class="facts"><span>▦ Setiap 1 bit data = <b>${L} chip</b> (${L} kotak)</span></div>
        <div class="sub">Kode penyebar pengguna</div>
        <div class="codes">${users.map((u, i) => `<div class="coderow"><b>Pengguna ${u}</b>${chipsHtml(codes[i])}</div>`).join('')}</div>
        <div class="sub">Koper di conveyor</div>
        <div class="conveyor">${bags.map((b, k) => `
          <div class="bag ${picks[k] !== null ? 'has-pick c' + picks[k] : ''}">
            <div class="bag-top"><span>🧳 Koper ${k + 1}</span></div>
            ${chipsHtml(b.chips)}
            <div class="small muted" style="margin-top:8px">Milik siapa?</div>
            <div class="owners" role="group" aria-label="Pemilik koper ${k + 1}">${users.map((u, i) =>
              `<button type="button" class="owner c${i} ${picks[k] === i ? 'is-on' : ''}" data-bag="${k}" data-user="${i}" aria-pressed="${picks[k] === i}">${u}</button>`
            ).join('')}</div>
          </div>`).join('')}</div>`;
    }

    root.onclick = (e) => {
      const b = e.target.closest('[data-bag]');
      if (!b) return;
      picks[+b.dataset.bag] = +b.dataset.user;
      render();
    };
    render();

    return {
      check() {
        if (picks.includes(null)) return { ok: false, soft: true, msg: 'Masih ada koper yang belum ditentukan pemiliknya.' };
        const wrong = bags.filter((b, k) => b.owner !== picks[k]).length;
        if (wrong) return { ok: false, msg: `${wrong} koper belum cocok. Bandingkan chip satu per satu. Ingat, pola yang terbalik semua tetap milik pengguna yang sama.` };
        return {
          ok: true,
          msg: `Semua koper dikenali!<br>${bags.map((b, k) => `Koper ${k + 1} → <b>${users[b.owner]}</b> (bit ${b.bit})`).join(' · ')}<br>
            Setiap koper membawa 1 bit yang "dilebarkan" menjadi <b>${L} chip</b>. Ingat angka ${L} ini untuk langkah berikutnya.`
        };
      }
    };
  };

  MUX.SIM = SIM;
})(window.MUX);

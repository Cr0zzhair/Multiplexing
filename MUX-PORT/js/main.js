/* =========================================================
   MUX-PORT — alur utama: dashboard, misi (4 langkah), laporan
   ========================================================= */
(function (MUX) {
  'use strict';
  const { MISSIONS, Store, Scoring, SIM, util } = MUX;
  const R = Scoring.RULES;

  const app = document.getElementById('app');
  const statsEl = document.getElementById('stats');
  const STEPS = ['Briefing', 'Operasi', 'Perhitungan', 'Mission Report'];

  let mission = null; // misi aktif
  let run = null;     // catatan permainan misi aktif

  /* ---------- Header ---------- */
  function renderStats() {
    const done = Store.completedCount();
    const lv = Scoring.level(done);
    statsEl.innerHTML = `
      <span class="stat"><span class="lbl">Level </span><b>${lv.name}</b></span>
      <span class="stat"><span class="lbl">Total skor </span><b>${util.num(Store.totalScore())}</b></span>`;
  }

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: 'auto' });
    app.focus({ preventScroll: true });
  }

  /* ======================= Peta bandara (beranda) ======================= */
  function renderHome() {
    mission = null;
    run = null;
    const done = Store.completedCount();
    const lv = Scoring.level(done);
    const records = Store.load();
    const next = MISSIONS.find((m) => !records[m.id]) || null;

    app.innerHTML = `
      <section class="intro">
        <div>
          <span class="eyebrow">Peta operasional bandara</span>
          <h1>Selamat bertugas, Controller!</h1>
          <p class="muted">Setiap bangunan menyimpan satu teknik multiplexing. <b>Klik bangunan di peta</b> untuk memulai misinya.</p>
        </div>
        <div class="lv-mini" aria-label="Progres">
          <div class="lv-row"><span class="muted small">Level</span><strong>${lv.name}</strong></div>
          <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${MISSIONS.length}" aria-valuenow="${done}"><span style="width:${(done / MISSIONS.length) * 100}%"></span></div>
          <div class="small muted">${done}/${MISSIONS.length} misi selesai${lv.next ? ` · ${lv.next.min - done} lagi menuju <b>${lv.next.name}</b>` : ''}</div>
        </div>
      </section>

      <section class="card map-card">
        <div class="map-scroll">${MUX.renderMap({ records, nextId: next ? next.id : null })}</div>
        <p class="map-swipe small muted">← Geser peta untuk melihat semua bangunan →</p>
        <div class="map-info" id="mapInfo" aria-live="polite"></div>
      </section>

      <div class="section-title"><h2>Daftar bangunan</h2><span class="small muted">Klik untuk menunjukkan letaknya di peta</span></div>
      <div class="legend">${MISSIONS.map((m) => legendItem(m, records[m.id])).join('')}</div>

      <details class="card what">
        <summary>Apa itu multiplexing?</summary>
        <div class="what-body">
          <p class="muted">Multiplexing menggabungkan banyak aliran data agar bisa berbagi <b>satu media</b> transmisi. Di penerima, <b>demultiplexing</b> memisahkannya lagi ke tujuan masing-masing. Setiap misi berisi: briefing → operasi → perhitungan → laporan.</p>
          ${muxDiagram()}
        </div>
      </details>

      <div class="home-foot">
        <span>Skor maksimal per misi: ${Scoring.MAX_SCORE} poin. Progres tersimpan otomatis di browser ini.</span>
        ${done ? '<button type="button" class="btn ghost" data-reset>Reset progres</button>' : ''}
      </div>`;

    showInfo(next ? next.id : null, true);
    bindMap();
    renderStats();
  }

  function legendItem(m, rec) {
    return `
      <button type="button" class="legend-item ${rec ? 'is-done' : ''}" data-flash="${m.id}">
        <span class="lg-ico" aria-hidden="true">${m.placeIcon}</span>
        <span class="lg-text"><b>${m.place}</b><span>Misi 0${m.id} · ${m.code} · ${m.title}</span></span>
        <span class="lg-status">${rec ? `<span class="stars">${Scoring.stars(rec.stars)}</span>` : 'Baru'}</span>
      </button>`;
  }

  /** Panel info di bawah peta: berubah saat bangunan disorot. */
  function showInfo(id, isDefault) {
    const el = document.getElementById('mapInfo');
    if (!el) return;
    if (!id) {
      el.innerHTML = `<span class="mi-ico" aria-hidden="true">🏆</span>
        <div class="mi-text"><b>Semua misi selesai!</b><span class="muted small">Klik bangunan mana pun untuk bermain lagi dan memperbaiki skor.</span></div>`;
      return;
    }
    const m = MISSIONS.find((x) => x.id === id);
    const rec = Store.get(id);
    el.innerHTML = `
      <span class="mi-ico" aria-hidden="true">${m.placeIcon}</span>
      <div class="mi-text">
        <span class="eyebrow">${isDefault ? 'Disarankan berikutnya · ' : ''}${m.place}</span>
        <b>Misi 0${m.id} · ${m.code}: ${m.title}</b>
        <span class="muted small">${MUX.mapWhy(id)} ${rec ? `· Skor terbaik <b>${rec.best}</b> <span class="stars">${Scoring.stars(rec.stars)}</span>` : ''}</span>
      </div>
      <button type="button" class="btn primary" data-start="${id}">${rec ? '↻ Main lagi' : '▶ Mulai misi'}</button>`;
  }

  function setHot(id, on) {
    app.querySelectorAll(`[data-hs="${id}"], [data-flash="${id}"]`).forEach((n) => n.classList.toggle('is-hot', on));
  }

  function bindMap() {
    const svg = app.querySelector('.airport');
    let last = null;
    const onHover = (e) => {
      const g = e.target.closest('.hs');
      const id = g ? +g.dataset.hs : null;
      if (id === last) return;
      if (last) setHot(last, false);
      last = id;
      if (id) { setHot(id, true); showInfo(id); }
    };
    svg.addEventListener('mouseover', onHover);
    svg.addEventListener('focusin', onHover);
    svg.addEventListener('mouseleave', () => { if (last) setHot(last, false); last = null; });

    app.querySelectorAll('[data-flash]').forEach((b) => {
      const id = +b.dataset.flash;
      b.addEventListener('mouseenter', () => setHot(id, true));
      b.addEventListener('mouseleave', () => setHot(id, false));
      b.addEventListener('click', () => {
        showInfo(id);
        const g = svg.querySelector(`[data-hs="${id}"]`);
        app.querySelector('.map-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
        // geser peta (mode HP) agar bangunan terlihat
        const sc = app.querySelector('.map-scroll');
        const box = g.getBoundingClientRect();
        const sbox = sc.getBoundingClientRect();
        sc.scrollBy({ left: box.left + box.width / 2 - (sbox.left + sbox.width / 2), behavior: 'smooth' });
        g.classList.remove('is-flash');
        void g.getBoundingClientRect();
        g.classList.add('is-flash');
        setTimeout(() => g.classList.remove('is-flash'), 2200);
      });
    });
  }

  function muxDiagram() {
    return `
      <svg viewBox="0 0 360 170" role="img" aria-label="Diagram: tiga sinyal masuk ke MUX, lewat satu media, lalu dipisah oleh DEMUX">
        <path class="mux-line s0" d="M10 40 C50 40 50 70 82 75"/>
        <path class="mux-line s1" d="M10 85 H82"/>
        <path class="mux-line s2" d="M10 130 C50 130 50 100 82 95"/>
        <rect class="mux-box" x="82" y="55" width="60" height="60" rx="10"/>
        <text class="mux-text" x="112" y="90">MUX</text>
        <path class="mux-line s-mix" d="M142 85 H218"/>
        <text class="mux-cap" x="180" y="72">1 media</text>
        <rect class="mux-box" x="218" y="55" width="70" height="60" rx="10"/>
        <text class="mux-text" x="253" y="90">DEMUX</text>
        <path class="mux-line s0" d="M288 75 C318 70 318 40 350 40"/>
        <path class="mux-line s1" d="M288 85 H350"/>
        <path class="mux-line s2" d="M288 95 C318 100 318 130 350 130"/>
        <text class="mux-cap" x="40" y="160">banyak sinyal</text>
        <text class="mux-cap" x="320" y="160">ke tujuan</text>
      </svg>`;
  }

  /* ======================= Misi ======================= */
  function startMission(id) {
    mission = MISSIONS.find((m) => m.id === id);
    run = { step: 0, opMistakes: 0, calcWrong: 0, hints: 0, revealed: false, scn: mission.scenario(), opData: {}, calc: null, sim: null };
    renderMission();
    scrollTop();
  }

  function goStep(step) {
    run.step = step;
    renderMission();
    scrollTop();
  }

  function renderMission() {
    const m = mission;
    app.innerHTML = `
      <div class="mhead">
        <button type="button" class="btn ghost" data-home>← Peta bandara</button>
        <div><span class="eyebrow">Misi 0${m.id} · ${m.placeIcon} ${m.place}</span><h1>${m.title}</h1><span class="small muted">${m.name}</span></div>
      </div>
      <ol class="stepper">${STEPS.map((s, i) =>
        `<li class="${i === run.step ? 'is-active' : i < run.step ? 'is-done' : ''}" ${i === run.step ? 'aria-current="step"' : ''}>${s}</li>`).join('')}</ol>
      <div class="layout">
        <section class="card stage" id="stage"></section>
        <aside class="side">
          <div class="card"><h3>Kunci ingatan</h3><div class="keyword">${m.keyword}</div></div>
          <div class="card"><h3>Kamus analogi</h3>${dictHtml(m)}</div>
          <div class="card"><h3>Rumus</h3><div class="formula">${m.formula}</div></div>
          <div class="card"><h3>Catatan misi</h3><div class="tally" id="tally"></div></div>
        </aside>
      </div>`;
    const stage = document.getElementById('stage');
    [stepBriefing, stepOperation, stepCalc, stepReport][run.step](stage);
    updateTally();
  }

  /** Tabel "benda di bandara = istilah teknis". */
  function dictHtml(m) {
    return `<dl class="dict">${m.analogy.map(([a, t]) => `<dt>${a}</dt><dd>${t}</dd>`).join('')}</dl>`;
  }

  function updateTally() {
    const el = document.getElementById('tally');
    if (!el) return;
    el.innerHTML = `
      <span>Kesalahan operasi</span><b>${run.opMistakes}</b>
      <span>Jawaban salah</span><b>${run.calcWrong}</b>
      <span>Hint dipakai</span><b>${run.hints}</b>`;
  }

  function feedback(el, type, title, html) {
    el.className = `feedback show ${type}`;
    el.innerHTML = `<span class="fb-title">${title}</span><div>${html}</div>`;
  }

  /* ---------- Langkah 1: Briefing ---------- */
  function stepBriefing(stage) {
    const b = mission.briefing;
    stage.innerHTML = `
      <h2>Briefing</h2>
      <div class="brief">
        <div class="brief-item"><span class="ico" aria-hidden="true">📡</span><div><h3>Situasi</h3><p>${b.situasi}</p></div></div>
        <div class="brief-item"><span class="ico" aria-hidden="true">📘</span><div><h3>Konsep ${mission.code}</h3><p>${b.konsep}</p></div></div>
        <div class="brief-item"><span class="ico" aria-hidden="true">✈</span><div><h3>Analogi bandara</h3><p>${b.analogi}</p></div></div>
      </div>
      <h3 class="flow-title">Apa mewakili apa?</h3>
      <div class="analogy-table" role="table">
        <div class="at-row at-head" role="row"><span role="columnheader">Di bandara</span><span aria-hidden="true"></span><span role="columnheader">Istilah teknis</span></div>
        ${mission.analogy.map(([a, t]) => `<div class="at-row" role="row"><span role="cell">${a}</span><span aria-hidden="true">=</span><span role="cell"><b>${t}</b></span></div>`).join('')}
      </div>
      <div class="flow">
        <span><b>1. Operasi</b> kerjakan simulasinya</span><i>→</i>
        <span><b>2. Perhitungan</b> hitung pakai angka dari operasi tadi</span><i>→</i>
        <span><b>3. Laporan</b> lihat skor & ringkasan</span>
      </div>
      ${b.catatan ? `<p class="note">${b.catatan}</p>` : ''}
      <div class="actions"><button type="button" class="btn primary" data-next="1">Mulai Operasi →</button></div>`;
  }

  /* ---------- Langkah 2: Operasi ---------- */
  function stepOperation(stage) {
    stage.innerHTML = `
      <h2>Operasi: ${mission.opGoal}</h2>
      <div class="sim" id="sim"></div>
      <div class="feedback" id="opFb" role="status" aria-live="polite"></div>
      <div class="actions">
        <button type="button" class="btn primary" id="opCheck">Periksa</button>
        <button type="button" class="btn success" id="opNext" data-next="2" hidden>Lanjut ke Perhitungan →</button>
      </div>`;
    const simEl = document.getElementById('sim');
    const fb = document.getElementById('opFb');
    const api = {
      mistake(msg) {
        run.opMistakes++;
        updateTally();
        feedback(fb, 'bad', `Kurang tepat (−${R.opPenalty} poin)`, msg);
      }
    };
    run.sim = SIM[mission.sim](simEl, api, run.scn);

    document.getElementById('opCheck').onclick = (e) => {
      const res = run.sim.check();
      if (res.ok) {
        run.opData = res.data || {};
        feedback(fb, 'good', 'Operasi berhasil!', res.msg);
        simEl.classList.add('locked');
        e.currentTarget.hidden = true;
        const next = document.getElementById('opNext');
        next.hidden = false;
        next.focus();
      } else if (res.soft) {
        feedback(fb, 'info', 'Belum selesai', res.msg);
      } else {
        api.mistake(res.msg);
        e.currentTarget.classList.remove('shake');
        void e.currentTarget.offsetWidth;
        e.currentTarget.classList.add('shake');
      }
    };
  }

  /* ---------- Langkah 3: Perhitungan ---------- */
  function stepCalc(stage) {
    if (!run.calc) run.calc = mission.makeCalc(run.scn, run.opData);
    const c = run.calc;
    stage.innerHTML = `
      <h2>Tantangan Perhitungan</h2>
      <span class="link-tag">🔗 Memakai angka dari operasi yang baru kamu selesaikan</span>
      <p class="question">${c.question}</p>
      <form class="answer-row" id="calcForm" autocomplete="off">
        <label for="ans">Jawabanmu</label>
        <span class="input-wrap"><input id="ans" inputmode="decimal" placeholder="contoh: 12,5" aria-describedby="att"><span class="unit">${c.unit}</span></span>
        <button type="submit" class="btn primary" id="calcCheck">Periksa</button>
        <button type="button" class="btn ghost" id="hintBtn">💡 Hint (−${R.hintPenalty} poin)</button>
      </form>
      <p class="attempts" id="att">Kesempatan: ${R.maxAttempts} kali. Desimal boleh pakai koma.</p>
      <div class="hints" id="hints"></div>
      <div class="feedback" id="calcFb" role="status" aria-live="polite"></div>
      <div class="actions"><button type="button" class="btn success" id="calcNext" data-next="3" hidden>Lihat Mission Report →</button></div>`;

    const input = document.getElementById('ans');
    const fb = document.getElementById('calcFb');
    const hintBtn = document.getElementById('hintBtn');
    const att = document.getElementById('att');
    input.focus();

    function finish() {
      input.disabled = true;
      document.getElementById('calcCheck').disabled = true;
      hintBtn.disabled = true;
      const next = document.getElementById('calcNext');
      next.hidden = false;
      next.focus();
    }

    hintBtn.onclick = () => {
      if (run.hints >= c.hints.length) return;
      document.getElementById('hints').insertAdjacentHTML('beforeend',
        `<div class="hint"><b>Hint ${run.hints + 1}:</b> ${c.hints[run.hints]}</div>`);
      run.hints++;
      updateTally();
      if (run.hints >= c.hints.length) { hintBtn.disabled = true; hintBtn.textContent = 'Hint habis'; }
    };

    document.getElementById('calcForm').onsubmit = (e) => {
      e.preventDefault();
      const val = util.parseNum(input.value);
      if (Number.isNaN(val)) {
        feedback(fb, 'info', 'Isi jawaban dulu', 'Masukkan jawaban berupa angka.');
        return;
      }
      if (Math.abs(val - c.answer) <= c.tolerance + 1e-9) {
        feedback(fb, 'good', 'Benar!', `<p>Langkah perhitungan:</p><div class="steps-box">${c.steps}</div><p class="insight">💡 ${c.insight}</p>`);
        finish();
        return;
      }
      run.calcWrong++;
      updateTally();
      const left = R.maxAttempts - run.calcWrong;
      if (left <= 0) {
        run.revealed = true;
        feedback(fb, 'bad', 'Kesempatan habis', `<p>Jawaban yang benar: <b>${util.num(c.answer)} ${c.unit}</b></p><div class="steps-box">${c.steps}</div><p class="insight">💡 ${c.insight}</p><p class="small" style="margin-top:8px">Tidak apa-apa. Pelajari langkahnya, lalu coba lagi misi ini nanti.</p>`);
        att.textContent = 'Kesempatan habis.';
        finish();
      } else {
        feedback(fb, 'bad', `Belum tepat (−${R.calcPenalty} poin)`, `Jawabanmu <b>${util.num(val)} ${c.unit}</b> belum tepat. Coba lagi${run.hints < c.hints.length ? ' atau gunakan hint' : ''}.`);
        att.textContent = `Sisa kesempatan: ${left} kali.`;
        input.select();
      }
    };
  }

  /* ---------- Langkah 4: Mission Report ---------- */
  function stepReport(stage) {
    const s = Scoring.compute(run);
    const isBest = Store.record(mission.id, s.total, s.stars);
    renderStats();
    const idx = MISSIONS.indexOf(mission);
    const nextM = MISSIONS[idx + 1];

    const review = [];
    if (run.opMistakes) review.push(`Operasi: ${run.opMistakes} kali salah. Baca lagi bagian <b>Konsep</b> di briefing.`);
    if (run.revealed) review.push('Perhitungan: jawaban ditampilkan. Ulangi misi untuk melatih rumus.');
    else if (run.calcWrong || run.hints) review.push(`Perhitungan: ${run.calcWrong} jawaban salah, ${run.hints} hint. Hafalkan rumus <b>${mission.formula}</b>.`);

    stage.innerHTML = `
      <div class="report-top">
        <span class="eyebrow">Mission Report</span>
        <div class="big-stars" aria-label="${s.stars} dari 3 bintang">${Scoring.stars(s.stars)}</div>
        <div class="score">${s.total} <span class="muted" style="font-size:1rem">/ ${Scoring.MAX_SCORE} poin</span></div>
        <span class="badge">Misi selesai${isBest ? ' · Rekor baru!' : ''}</span>
      </div>
      <div class="breakdown">
        <div><b>${s.op}</b><span>Operasi</span></div>
        <div><b>${s.calc}</b><span>Perhitungan</span></div>
        <div><b>${s.bonus}</b><span>Bonus tanpa salah</span></div>
      </div>
      <h3>Ringkasan materi ${mission.code}</h3>
      <ul class="summary">${mission.summary.map((x) => `<li>${x}</li>`).join('')}</ul>
      ${review.length
        ? `<h3 style="margin-top:18px">Perlu diulang</h3><ul class="summary muted">${review.map((x) => `<li>${x}</li>`).join('')}</ul>`
        : '<p class="note" style="border-color:var(--green);background:var(--green-soft)">Sempurna! Tanpa kesalahan dan tanpa hint.</p>'}
      <div class="actions">
        ${nextM ? `<button type="button" class="btn primary" data-start="${nextM.id}">Misi 0${nextM.id}: ${nextM.title} →</button>` : ''}
        <button type="button" class="btn" data-start="${mission.id}">↻ Main lagi</button>
        <button type="button" class="btn ghost" data-home>Kembali ke peta</button>
      </div>`;
  }

  /* ---------- Navigasi global ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-start],[data-home],[data-next],[data-reset]');
    if (!t || t.hasAttribute('data-flash')) return;
    if (t.hasAttribute('data-start')) startMission(+t.dataset.start);
    else if (t.hasAttribute('data-home')) { renderHome(); scrollTop(); }
    else if (t.hasAttribute('data-next')) goStep(+t.dataset.next);
    else if (t.hasAttribute('data-reset')) {
      if (window.confirm('Hapus semua skor dan progres? Tindakan ini tidak bisa dibatalkan.')) { Store.reset(); renderHome(); }
    }
  });

  /* Bangunan di peta adalah elemen SVG: dukung Enter / Spasi */
  document.addEventListener('keydown', (e) => {
    const g = e.target.closest && e.target.closest('.hs');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      startMission(+g.dataset.start);
    }
  });

  renderHome();
})(window.MUX);

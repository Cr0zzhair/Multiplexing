/* =========================================================
   MUX-PORT — utilitas, penyimpanan progres (localStorage), penilaian
   ========================================================= */
window.MUX = window.MUX || {};

(function (MUX) {
  'use strict';

  /* ---------- Utilitas kecil ---------- */
  const util = {
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    randInt: (min, max) => min + Math.floor(Math.random() * (max - min + 1)),
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    /** Format angka gaya Indonesia (koma desimal). */
    num: (x, digits = 3) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: digits }),
    /** Baca input angka: menerima "1,5", "1.5", "120 kHz". */
    parseNum(str) {
      let s = String(str == null ? '' : str).trim().replace(/[^\d.,\-]/g, '');
      if (!s) return NaN;
      if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '');
      s = s.replace(',', '.');
      return Number(s);
    }
  };

  /* ---------- Penyimpanan progres ---------- */
  const KEY = 'muxport.progress.v1';
  let memory = null; // cadangan bila localStorage diblokir

  const Store = {
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        memory = raw ? JSON.parse(raw) : (memory || {});
      } catch (e) {
        memory = memory || {};
      }
      return memory;
    },
    save(data) {
      memory = data;
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* abaikan */ }
    },
    get(id) { return this.load()[id] || null; },
    /** Simpan hasil misi; mengembalikan true bila skor baru adalah rekor. */
    record(id, score, stars) {
      const data = this.load();
      const prev = data[id];
      const isBest = !prev || score > prev.best;
      data[id] = {
        best: isBest ? score : prev.best,
        stars: Math.max(stars, prev ? prev.stars : 0),
        plays: (prev ? prev.plays : 0) + 1
      };
      this.save(data);
      return isBest;
    },
    reset() {
      memory = {};
      try { localStorage.removeItem(KEY); } catch (e) { /* abaikan */ }
    },
    completedCount() { return Object.keys(this.load()).length; },
    totalScore() { return Object.values(this.load()).reduce((sum, r) => sum + (r.best || 0), 0); }
  };

  /* ---------- Aturan skor & level ---------- */
  const RULES = {
    opBase: 100, opPenalty: 25, opMin: 40,
    calcBase: 100, calcPenalty: 25, hintPenalty: 15, calcMin: 20,
    bonus: 50,
    maxAttempts: 3
  };
  const MAX_SCORE = RULES.opBase + RULES.calcBase + RULES.bonus; // 250 per misi

  const LEVELS = [
    { min: 0, name: 'Trainee', desc: 'Kenali nama dan prinsip enam teknik multiplexing.' },
    { min: 2, name: 'Airport Operator', desc: 'Selesaikan simulasi dan perhitungan dasar.' },
    { min: 4, name: 'Senior Controller', desc: 'Kuasai hampir semua teknik.' },
    { min: 6, name: 'Chief Network Controller', desc: 'Semua misi selesai. Bandara aman di tanganmu!' }
  ];

  const Scoring = {
    RULES,
    MAX_SCORE,
    /** Hitung skor satu misi dari catatan permainan. */
    compute(run) {
      const op = Math.max(RULES.opMin, RULES.opBase - RULES.opPenalty * run.opMistakes);
      const calc = run.revealed
        ? 0
        : Math.max(RULES.calcMin, RULES.calcBase - RULES.calcPenalty * run.calcWrong - RULES.hintPenalty * run.hints);
      const perfect = run.opMistakes === 0 && run.calcWrong === 0 && run.hints === 0 && !run.revealed;
      const bonus = perfect ? RULES.bonus : 0;
      const total = op + calc + bonus;
      const stars = total >= 220 ? 3 : total >= 130 ? 2 : 1;
      return { op, calc, bonus, total, stars, perfect };
    },
    level(completed) {
      let current = LEVELS[0];
      LEVELS.forEach((l) => { if (completed >= l.min) current = l; });
      const next = LEVELS.find((l) => l.min > completed) || null;
      return { name: current.name, desc: current.desc, next };
    },
    /** Bintang dalam HTML: penuh berwarna, kosong diredupkan. */
    stars: (n) => '★'.repeat(n) + `<span class="star-off">${'★'.repeat(3 - n)}</span>`
  };

  MUX.util = util;
  MUX.Store = Store;
  MUX.Scoring = Scoring;
})(window.MUX);

// S18 Alat Matematika — RMT Fase II: Konten sebagai Proses (Kinard & Kozulin, 2008, Bab 5).
// Siswa "mengapropriasi" alat psikologis khusus matematika berdasarkan hubungan struktur/fungsinya:
// tabel → garis bilangan → bidang koordinat x-y → bahasa matematika (rumus).
// Seperti contoh y = 3x + 4 di buku: kolom perubahan pada tabel memperlihatkan hubungan fungsional
// SATUAN yang tetap (di barisan aritmetika = beda), dan titik (n, Uₙ) membentuk garis lurus.
import { h, button, screen, stepBar, feedback } from '../ui/components.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getRmt } from '../data/content-repo.js';
import { updateProgress } from '../data/progress-repo.js';
import { COGNITIVE_FUNCTIONS, patternRows } from '../core/rmt.js';
import { nthTerm, generalFormula } from '../core/sequence.js';
import { fmt, sub } from '../core/format.js';
import { shuffle } from '../core/quiz.js';
import { praiseCorrect, praiseFinish, soundWrong, stopVoice } from '../ui/audio.js';

const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, text) {
  const el = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (text !== undefined) el.textContent = text;
  return el;
}

/** Alat 1: tabel n | Uₙ | perubahan. */
function toolTable(rows) {
  return h(
    'table',
    { class: 'ptable rmt-table' },
    h('thead', {}, h('tr', {}, h('th', { class: 'sem-n' }, 'n'), h('th', { class: 'sem-u' }, 'Uₙ'), h('th', { class: 'sem-b' }, 'perubahan Uₙ'))),
    h('tbody', {}, ...rows.map((r) => h('tr', {}, h('td', { class: 'sem-n' }, String(r.n)), h('td', {}, fmt(r.u)), h('td', { class: 'sem-b' }, r.du === null ? '—' : `+${fmt(r.du)}`)))),
  );
}

/** Alat 2: garis bilangan dengan lompatan +b. */
function toolNumberLine(rows) {
  const max = rows[rows.length - 1].u + 1;
  const W = 340;
  const x = (v) => 14 + (v / max) * (W - 28);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} 120`, class: 'viz-svg rmt-svg', role: 'img', 'aria-label': 'Garis bilangan dengan lompatan' });
  svg.append(svgEl('line', { x1: 8, y1: 90, x2: W - 6, y2: 90, class: 'axis' }));
  for (let v = 0; v <= max; v++) {
    svg.append(svgEl('line', { x1: x(v), y1: 86, x2: x(v), y2: 94, class: 'tick' }));
    if (v % 2 === 1 || v === 0) svg.append(svgEl('text', { x: x(v), y: 110, class: 'tick-label', 'text-anchor': 'middle' }, String(v)));
  }
  rows.forEach((r, k) => {
    svg.append(svgEl('circle', { cx: x(r.u), cy: 90, r: 5, class: k === 0 ? 'pt-a' : 'pt-u' }));
    if (k > 0) {
      const x1 = x(rows[k - 1].u);
      const x2 = x(r.u);
      svg.append(svgEl('path', { d: `M ${x1} 84 Q ${(x1 + x2) / 2} 30 ${x2} 84`, class: 'jump-arc' }));
      svg.append(svgEl('text', { x: (x1 + x2) / 2, y: 46, class: 'jump-label', 'text-anchor': 'middle' }, `+${fmt(r.du)}`));
    }
  });
  return svg;
}

/** Alat 3: bidang koordinat (n, Uₙ). */
function toolCoordinate(rows) {
  const W = 320;
  const H = 240;
  const pad = 34;
  const maxN = rows.length + 1;
  const maxU = rows[rows.length - 1].u + 3;
  const X = (n) => pad + (n / maxN) * (W - pad - 10);
  const Y = (u) => H - pad - (u / maxU) * (H - pad - 10);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz-svg rmt-svg', role: 'img', 'aria-label': 'Bidang koordinat n dan Uₙ' });
  for (let n = 1; n <= maxN; n++) svg.append(svgEl('line', { x1: X(n), y1: Y(0), x2: X(n), y2: Y(maxU), class: 'grid' }));
  svg.append(svgEl('line', { x1: X(0), y1: Y(0), x2: X(maxN), y2: Y(0), class: 'axis' }));
  svg.append(svgEl('line', { x1: X(0), y1: Y(0), x2: X(0), y2: Y(maxU), class: 'axis' }));
  svg.append(svgEl('text', { x: X(maxN) - 4, y: Y(0) + 26, class: 'axis-label sem-n', 'text-anchor': 'end' }, 'n'));
  svg.append(svgEl('text', { x: X(0) - 8, y: Y(maxU) + 12, class: 'axis-label sem-u', 'text-anchor': 'end' }, 'Uₙ'));
  for (let n = 1; n < maxN; n++) svg.append(svgEl('text', { x: X(n), y: Y(0) + 16, class: 'tick-label', 'text-anchor': 'middle' }, String(n)));
  const first = rows[0];
  const last = rows[rows.length - 1];
  svg.append(svgEl('line', { x1: X(first.n), y1: Y(first.u), x2: X(last.n), y2: Y(last.u), class: 'trend' }));
  rows.forEach((r) => {
    svg.append(svgEl('circle', { cx: X(r.n), cy: Y(r.u), r: 5, class: 'pt-u' }));
    svg.append(svgEl('text', { x: X(r.n) - 8, y: Y(r.u) - 8, class: 'tick-label', 'text-anchor': 'end' }, String(r.u)));
  });
  return svg;
}

export async function render(root) {
  const { a, b, count } = getRmt().tools;
  const rows = patternRows(a, b, count);
  const f = generalFormula(a, b);
  const U = nthTerm(a, b, count);

  // Satu halaman = satu alat + satu pertanyaan (options[0] = benar)
  const pages = [
    {
      tool: 'Tabel',
      fn: 'keajegan',
      visual: () => toolTable(rows),
      prompt: 'Lihat kolom “perubahan”. Apa yang tetap sama?',
      options: [`Selalu +${fmt(b)}`, `Selalu +${fmt(a)}`, 'Selalu berubah'],
      explain: `Setiap n naik 1, Uₙ naik ${fmt(b)}. Perubahan yang tetap ini adalah hubungan fungsional satuan — di barisan disebut beda, b = ${fmt(b)}.`,
    },
    {
      tool: 'Garis bilangan',
      fn: 'analisisIntegrasi',
      visual: () => toolNumberLine(rows),
      prompt: `Dari suku ke-1 ke suku ke-${count}, ada berapa lompatan?`,
      options: [String(count - 1), String(count), String(count + 1)],
      explain: `Ada ${count} − 1 = ${count - 1} lompatan, masing-masing +${fmt(b)}. Jadi U${sub(count)} = ${fmt(a)} + ${count - 1} × ${fmt(b)} = ${fmt(U)}.`,
    },
    {
      tool: 'Bidang koordinat',
      fn: 'hubunganFungsional',
      visual: () => toolCoordinate(rows),
      prompt: 'Titik-titik (n, Uₙ) membentuk apa?',
      options: ['Garis lurus', 'Garis melengkung', 'Titik acak'],
      explain: `Garis lurus, karena setiap n naik 1, Uₙ selalu naik ${fmt(b)}. Kemiringan garis sama dengan beda.`,
    },
    {
      tool: 'Bahasa matematika',
      fn: 'generalisasi',
      visual: () => h('div', { class: 'card card-3d think-show' }, `“Mulai dari ${fmt(a)}, setiap suku bertambah ${fmt(b)}.”`),
      prompt: 'Ubah kalimat itu menjadi rumus suku ke-n.',
      options: [`Uₙ = ${fmt(a)} + (n − 1) × ${fmt(b)}`, `Uₙ = ${fmt(a)} + n × ${fmt(b)}`, `Uₙ = ${fmt(b)} + (n − 1) × ${fmt(a)}`],
      explain: `Benar: Uₙ = ${fmt(a)} + (n − 1) × ${fmt(b)} = ${f.text}. Satu rumus ini berlaku untuk semua suku.`,
    },
  ];

  let i = 0;

  function paint() {
    const p = pages[i];
    const order = shuffle([0, 1, 2]);
    const fb = h('div');
    const footer = h('div', { class: 'row', style: 'width:100%' }, h('p', { class: 'muted', style: 'margin:0' }, 'Ketuk satu jawaban.'));
    let tries = 0;
    let done = false;
    const btns = order.map((k) => {
      const btn = h('button', { class: 'option', type: 'button' }, p.options[k]);
      btn.addEventListener('click', () => {
        if (done) return;
        tries++;
        const correct = k === 0;
        log('step_answer', { problemId: `ALAT-${i + 1}`, stepId: `rmt_${p.fn}`, input: p.options[k], correct });
        if (correct || tries >= 2) {
          done = true;
          btns.forEach((x, j) => {
            x.disabled = true;
            if (order[j] === 0) x.classList.add('correct');
          });
          if (correct) praiseCorrect();
          else {
            soundWrong();
            btn.classList.add('wrong');
          }
          const fnInfo = COGNITIVE_FUNCTIONS[p.fn];
          fb.replaceChildren(
            feedback(correct ? 'ok' : 'warn',
              h('p', { style: 'margin:0' }, p.explain),
              h('p', { class: 'muted', style: 'margin:6px 0 0' }, `🧠 Fungsi berpikir: ${fnInfo.name} — ${fnInfo.short}`),
            ),
          );
          footer.replaceChildren(button(i === pages.length - 1 ? 'Selesai' : 'Alat berikutnya', next, { variant: 'primary' }));
        } else {
          soundWrong();
          btn.classList.add('wrong');
          fb.replaceChildren(feedback('warn', 'Belum tepat. Lihat alatnya sekali lagi.'));
        }
      });
      return btn;
    });

    const s = screen({
      title: `Alat: ${p.tool}`,
      onBack: () => go('/'),
      body: [
        h('p', { class: 'phase-tag' }, 'Fase 2 · Konten sebagai Proses'),
        stepBar(i, pages.length),
        h('div', { class: 'card card-3d rmt-tool' }, p.visual()),
        h('p', { class: 'instr' }, p.prompt),
        h('div', { class: 'options' }, ...btns),
        fb,
      ],
      footer: [footer],
    });
    root.replaceChildren(s.el);
  }

  function next() {
    stopVoice();
    i++;
    if (i < pages.length) paint();
    else finish();
  }

  async function finish() {
    await updateProgress(getState().profile, (pr) => {
      pr.rmtTools = { done: true };
    });
    praiseFinish();
    const s = screen({
      title: 'Alat Matematika',
      onBack: () => go('/'),
      body: [
        h('div', { class: 'card card-3d quiz-result' },
          h('p', { class: 'instr' }, '✔ Fase 2 selesai!'),
          h('p', {}, 'Kamu menemukan rumus Uₙ = a + (n − 1)b sendiri dengan tabel, garis bilangan, dan bidang koordinat.'),
          h('p', {}, 'Sekarang latih rumus itu pada soal-soal (Fase 3).'),
        ),
      ],
      footer: [button('Ulangi', () => ((i = 0), paint())), button('Ke Fase 3', () => go('/contoh'), { variant: 'primary' })],
    });
    root.replaceChildren(s.el);
  }

  paint();
}

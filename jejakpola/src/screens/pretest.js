// S15 Tes Awal: 8 soal diagnosis untuk menyarankan titik mulai belajar.
// Bukan pretest penelitian (Tabel 2 tetap di kertas). Selama tes tidak ada umpan balik benar/salah
// agar hasilnya murni; pembahasan tampil di akhir.
import { h, button, screen, seqView } from '../ui/components.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getPretest } from '../data/content-repo.js';
import { getProgress, updateProgress } from '../data/progress-repo.js';
import { buildQuestion, quizFacts, shuffle } from '../core/quiz.js';
import { scorePretest, recommend, SKILLS } from '../core/pretest.js';
import { praiseFinish } from '../ui/audio.js';

export async function render(root) {
  const code = getState().profile;
  const items = getPretest();
  let i = 0;
  let answers = {};
  let picked = {};

  async function intro() {
    const p = await getProgress(code);
    const prev = p.pretest;
    const s = screen({
      title: 'Tes Awal',
      onBack: () => go('/'),
      body: [
        h('p', { class: 'instr' }, 'Kerjakan 8 soal untuk mengetahui kemampuan awalmu.'),
        h(
          'div',
          { class: 'card card-3d' },
          h('p', {}, '• Pilih satu jawaban, lalu ketuk Lanjut.'),
          h('p', {}, '• Pembahasan muncul setelah semua soal selesai.'),
          h('p', {}, '• Tidak ada batas waktu. Kerjakan sendiri, ya!'),
        ),
        prev?.done ? h('p', { class: 'muted' }, `Hasil sebelumnya: benar ${prev.score} dari ${prev.total}.`) : null,
      ],
      footer: [button(prev?.done ? 'Ulangi tes' : 'Mulai tes', start, { variant: 'primary' })],
    });
    root.replaceChildren(s.el);
  }

  function start() {
    i = 0;
    answers = {};
    picked = {};
    paint();
  }

  function paint() {
    const item = items[i];
    const q = buildQuestion(item);
    const options = shuffle(q.options);
    const started = Date.now();
    let choice = null;

    const nextBtn = button(i === items.length - 1 ? 'Selesai' : 'Lanjut', () => {
      if (choice === null) return;
      const correct = options[choice] === q.answer;
      answers[item.id] = correct;
      picked[item.id] = options[choice];
      log('step_answer', { problemId: item.id, stepId: 'pretest', input: options[choice], correct, durationMs: Date.now() - started, hintLevel: 0 });
      i++;
      if (i < items.length) paint();
      else finish();
    }, { variant: 'primary', disabled: true });

    const btns = options.map((text, k) => {
      const b = h('button', { class: 'option', type: 'button', 'aria-pressed': 'false' }, item.unit ? `${text} ${item.unit}` : text);
      b.addEventListener('click', () => {
        choice = k;
        btns.forEach((o, j) => {
          o.classList.toggle('selected', j === k);
          o.setAttribute('aria-pressed', String(j === k));
        });
        nextBtn.disabled = false;
      });
      return b;
    });

    const s = screen({
      title: 'Tes Awal',
      onBack: () => go('/'),
      body: [
        h('div', { class: 'quiz-score' }, h('span', {}, `Soal ${i + 1} dari ${items.length}`)),
        h('div', { class: 'quiz-progress', 'aria-hidden': 'true' }, h('span', { style: `width:${(i / items.length) * 100}%` })),
        item.type === 'context' ? null : seqView(quizFacts(item).terms),
        h('p', { class: 'instr' }, item.q),
        h('div', { class: 'options', role: 'radiogroup' }, ...btns),
      ],
      footer: [nextBtn],
    });
    root.replaceChildren(s.el);
  }

  async function finish() {
    const { score, total, bySkill } = scorePretest(items, answers);
    const rec = recommend(bySkill);
    await updateProgress(code, (p) => {
      p.pretest = { done: true, score, total, bySkill };
    });
    log('pretest_finish', { problemId: 'PRETEST', input: String(score) });
    if (score >= total - 1) praiseFinish();

    const skillRows = SKILLS.map((sk) => {
      const s = bySkill[sk.id] || { correct: 0, total: 0 };
      const pct = s.total ? (s.correct / s.total) * 100 : 0;
      return h(
        'div',
        { class: 'skill-row' },
        h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', {}, sk.name), h('b', {}, `${s.correct}/${s.total}`)),
        h('div', { class: 'quiz-progress' }, h('span', { style: `width:${pct}%` })),
      );
    });

    const review = items.map((it) => {
      const q = buildQuestion(it);
      const ok = answers[it.id];
      return h(
        'li',
        { class: ok ? 'ok' : 'warn' },
        h('b', {}, `${ok ? '✔' : '✗'} ${it.q}`),
        h('span', { class: 'muted' }, ok ? q.explain : `Jawabanmu: ${picked[it.id]}. ${q.explain}`),
      );
    });

    const s = screen({
      title: 'Hasil Tes Awal',
      onBack: () => go('/'),
      body: [
        h('div', { class: 'card card-3d quiz-result' }, h('p', { class: 'instr' }, `Benar ${score} dari ${total}`), h('p', {}, rec.skill ? `Saran: mulai dari ${rec.label}.` : 'Hebat! Kamu sudah siap. Uji dirimu di Kuis Seru.')),
        h('div', { class: 'card' }, h('h2', {}, 'Kemampuanmu'), ...skillRows),
        h('div', { class: 'card' }, h('h2', {}, 'Pembahasan'), h('ul', { class: 'review-list' }, ...review)),
      ],
      footer: [button('Beranda', () => go('/')), button(`Ke ${rec.label}`, () => go(rec.path), { variant: 'primary' })],
    });
    root.replaceChildren(s.el);
  }

  await intro();
}

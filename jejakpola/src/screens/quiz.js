// S12 Kuis Seru: 10 soal pilihan ganda acak untuk mengulang materi dengan cara yang menyenangkan.
// Penyeimbang beban kognitif:
// - satu soal per layar, TANPA batas waktu dan tanpa pengurangan nyawa (mengurangi cemas),
// - urutan soal dari mudah ke sulit,
// - pindah soal hanya lewat tombol "Lanjut" (EL04, tanpa auto-advance),
// - jawaban salah tidak diberi suara; langsung ditunjukkan cara yang benar.
import { h, button, screen, seqView } from '../ui/components.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getQuizBank } from '../data/content-repo.js';
import { getProgress, updateProgress } from '../data/progress-repo.js';
import { buildQuestion, pickQuizItems, quizFacts, quizStars, shuffle } from '../core/quiz.js';
import { praiseCorrect, praiseFinish, soundWrong, stopVoice } from '../ui/audio.js';

/** ★★☆ sebagai teks (warna dari token, bukan gambar). */
function starRow(stars, total = 3) {
  return h(
    'div',
    { class: 'stars', 'aria-label': `${stars} dari ${total} bintang` },
    ...Array.from({ length: total }, (_, i) => h('span', { class: i < stars ? 'on' : 'off', 'aria-hidden': 'true' }, '★')),
  );
}

export async function render(root) {
  const code = getState().profile;

  let items = [];
  let i = 0;
  let score = 0;
  let streak = 0;
  let bestStreak = 0;
  let started = Date.now();

  async function intro() {
    const p = await getProgress(code);
    const q = p.quiz || { plays: 0, best: 0, bestStars: 0 };
    const s = screen({
      title: 'Kuis Seru',
      onBack: () => go('/'),
      body: [
        h('p', { class: 'instr' }, 'Jawab 10 soal pilihan ganda. Santai saja, tanpa batas waktu.'),
        h(
          'div',
          { class: 'card card-surface' },
          h('h2', {}, 'Cara main'),
          h('p', {}, 'Ketuk satu jawaban. Setiap jawaban benar memberi satu bintang.'),
          h('p', {}, 'Jawab benar berturut-turut untuk mendapat seruan khusus!'),
        ),
        q.plays
          ? h('div', { class: 'card' }, h('h2', {}, 'Skor terbaikmu'), starRow(q.bestStars), h('p', {}, `Benar ${q.best} dari 10 · sudah main ${q.plays} kali`))
          : null,
      ],
      footer: [button('Mulai kuis', start, { variant: 'primary' })],
    });
    root.replaceChildren(s.el);
  }

  function start() {
    items = pickQuizItems(getQuizBank());
    i = 0;
    score = 0;
    streak = 0;
    bestStreak = 0;
    paintQuestion();
  }

  function paintQuestion() {
    const item = items[i];
    const q = buildQuestion(item);
    const options = shuffle(q.options);
    const { terms } = quizFacts(item);
    started = Date.now();
    let answered = false;

    const fb = h('div');
    const footer = h('div', { class: 'row', style: 'width:100%' });
    const scoreLine = h('div', { class: 'quiz-score', role: 'status' });
    const paintScore = () =>
      scoreLine.replaceChildren(
        h('span', {}, `Soal ${i + 1} dari ${items.length}`),
        h('span', { class: 'quiz-stars' }, `★ ${score}`),
      );
    paintScore();

    const progress = h(
      'div',
      { class: 'quiz-progress', 'aria-hidden': 'true' },
      h('span', { style: `width:${(i / items.length) * 100}%` }),
    );

    const btns = options.map((text) => {
      const b = h('button', { class: 'option', type: 'button' }, item.unit && item.type === 'context' ? `${text} ${item.unit}` : text);
      b.addEventListener('click', () => choose(text, b));
      return b;
    });

    function choose(text, btn) {
      if (answered) return;
      answered = true;
      const correct = text === q.answer;
      log('step_answer', { problemId: item.id, stepId: 'quiz', input: text, correct, durationMs: Date.now() - started, hintLevel: 0 });

      btns.forEach((b, k) => {
        b.disabled = true;
        if (options[k] === q.answer) b.classList.add('correct');
      });

      if (correct) {
        score++;
        streak++;
        bestStreak = Math.max(bestStreak, streak);
        const praise = praiseCorrect();
        const combo = streak >= 3 ? h('p', { class: 'quiz-combo' }, `🔥 ${streak} benar berturut-turut!`) : null;
        fb.replaceChildren(h('div', { class: 'feedback ok', role: 'status' }, h('p', { class: 'instr' }, `✔ ${praise}`), h('p', {}, q.explain), combo));
      } else {
        streak = 0;
        soundWrong();
        btn.classList.add('wrong');
        fb.replaceChildren(
          h('div', { class: 'feedback warn', role: 'status' }, h('p', {}, `Belum tepat. Jawabannya ${q.answer}.`), h('p', {}, q.explain)),
        );
      }
      paintScore();
      footer.replaceChildren(button(i === items.length - 1 ? 'Lihat hasil' : 'Lanjut', next, { variant: 'primary' }));
    }

    const s = screen({
      title: 'Kuis Seru',
      onBack: () => go('/'),
      body: [
        scoreLine,
        progress,
        item.type === 'context' ? null : seqView(terms),
        h('p', { class: 'instr' }, item.q),
        h('div', { class: 'options' }, ...btns),
        fb,
      ],
      footer: [footer],
    });
    footer.replaceChildren(h('p', { class: 'muted', style: 'margin:0' }, 'Ketuk satu jawaban.'));
    root.replaceChildren(s.el);
  }

  function next() {
    stopVoice();
    i++;
    if (i < items.length) paintQuestion();
    else finish();
  }

  async function finish() {
    const stars = quizStars(score, items.length);
    let isBest = false;
    const p = await updateProgress(code, (pr) => {
      const q = pr.quiz || { plays: 0, best: 0, bestStars: 0 };
      isBest = score > q.best;
      pr.quiz = { plays: q.plays + 1, best: Math.max(q.best, score), bestStars: Math.max(q.bestStars, stars) };
    });
    log('quiz_finish', { problemId: 'QUIZ', input: String(score), durationMs: null });
    if (stars >= 2) praiseFinish();

    const message =
      stars === 3
        ? 'Keren sekali! Kamu sudah sangat paham barisan aritmetika.'
        : stars === 2
          ? 'Good job! Sedikit lagi menuju tiga bintang.'
          : stars === 1
            ? 'Lumayan! Coba ulangi Contoh Terbimbing, lalu main lagi.'
            : 'Tidak apa-apa. Pelajari Tangga Pola dulu, lalu coba lagi.';

    const s = screen({
      title: 'Hasil Kuis',
      onBack: () => go('/'),
      body: [
        h('div', { class: 'card quiz-result' }, starRow(stars), h('p', { class: 'instr' }, `Benar ${score} dari ${items.length}`), h('p', {}, message)),
        bestStreak >= 3 ? h('p', {}, `🔥 Rekor beruntunmu: ${bestStreak} soal.`) : null,
        isBest && p.quiz.plays > 1 ? h('p', { class: 'feedback ok' }, '✔ Skor terbaik baru!') : null,
      ],
      footer: [button('Beranda', () => go('/')), button('Main lagi', start, { variant: 'primary' })],
    });
    root.replaceChildren(s.el);
  }

  await intro();
}

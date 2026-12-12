// S17 Latihan Berpikir — RMT Fase I: Pengembangan Kognitif (Kinard & Kozulin, 2008, Bab 4–5).
// Setiap tugas melatih SATU fungsi kognitif. Setelah menjawab, siswa diminta MENYEBUT fungsi berpikir
// yang barusan ia pakai (RMT menuntut siswa sadar & bisa menamai fungsi kognitifnya), lalu mendapat
// mediasi makna (MLE). Satu instruksi utama per layar; pindah hanya lewat tombol.
import { h, button, screen, stepBar, feedback } from '../ui/components.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getRmt } from '../data/content-repo.js';
import { updateProgress } from '../data/progress-repo.js';
import { COGNITIVE_FUNCTIONS } from '../core/rmt.js';
import { shuffle } from '../core/quiz.js';
import { praiseCorrect, praiseFinish, soundWrong, stopVoice } from '../ui/audio.js';

/** Dua fungsi pengecoh untuk pertanyaan "fungsi apa yang kamu pakai?" */
function functionChoices(fnId) {
  const others = Object.keys(COGNITIVE_FUNCTIONS).filter((k) => k !== fnId && COGNITIVE_FUNCTIONS[k].level <= 2);
  return shuffle([fnId, ...shuffle(others).slice(0, 2)]);
}

export async function render(root) {
  const tasks = getRmt().tasks;
  let i = 0;
  let score = 0;

  function optionButtons(labels, onPick) {
    const btns = labels.map((label, k) => {
      const b = h('button', { class: 'option', type: 'button' }, label);
      b.addEventListener('click', () => onPick(k, b, btns));
      return b;
    });
    return { btns, el: h('div', { class: 'options' }, ...btns) };
  }

  // Bagian 1: kerjakan tugas
  function paintTask() {
    const t = tasks[i];
    const order = shuffle(t.options.map((_, k) => k)); // indeks 0 = benar
    let tries = 0;
    let done = false;
    const fb = h('div');
    const footer = h('div', { class: 'row', style: 'width:100%' }, h('p', { class: 'muted', style: 'margin:0' }, 'Ketuk satu jawaban.'));

    const { btns, el } = optionButtons(order.map((k) => t.options[k]), (pos, b) => {
      if (done) return;
      const correct = order[pos] === 0;
      tries++;
      log('step_answer', { problemId: t.id, stepId: `rmt_${t.fn}`, input: t.options[order[pos]], correct });
      if (correct) {
        done = true;
        if (tries === 1) score++;
        b.classList.add('correct');
        const praise = praiseCorrect();
        fb.replaceChildren(feedback('ok', h('p', { class: 'instr', style: 'margin:0' }, `✔ ${praise}`), h('p', { style: 'margin:4px 0 0' }, t.explain)));
      } else {
        soundWrong();
        b.classList.add('wrong');
        if (tries >= 2) {
          done = true;
          btns[order.indexOf(0)].classList.add('correct');
          fb.replaceChildren(feedback('warn', h('p', { style: 'margin:0' }, t.explain)));
        } else {
          fb.replaceChildren(feedback('warn', 'Belum tepat. Periksa lagi pelan-pelan, ya.'));
        }
      }
      if (done) {
        btns.forEach((x) => (x.disabled = true));
        footer.replaceChildren(button('Lanjut', () => paintFunction(), { variant: 'primary' }));
      }
    });

    const s = screen({
      title: 'Latihan Berpikir',
      onBack: () => go('/'),
      body: [
        h('p', { class: 'phase-tag' }, 'Fase 1 · Pengembangan Kognitif'),
        stepBar(i, tasks.length),
        h('div', { class: 'card card-3d think-show' }, t.show),
        h('p', { class: 'instr' }, t.prompt),
        el,
        fb,
      ],
      footer: [footer],
    });
    root.replaceChildren(s.el);
  }

  // Bagian 2: sebut fungsi berpikir yang dipakai (metakognisi)
  function paintFunction() {
    stopVoice();
    const t = tasks[i];
    const ids = functionChoices(t.fn);
    const fb = h('div');
    const footer = h('div', { class: 'row', style: 'width:100%' }, h('p', { class: 'muted', style: 'margin:0' }, 'Pilih satu.'));
    let done = false;

    const { btns, el } = optionButtons(ids.map((id) => COGNITIVE_FUNCTIONS[id].name), (pos, b) => {
      if (done) return;
      done = true;
      const correct = ids[pos] === t.fn;
      log('reflection', { problemId: t.id, stepId: 'name_function', input: ids[pos], correct });
      btns.forEach((x, k) => {
        x.disabled = true;
        if (ids[k] === t.fn) x.classList.add('correct');
      });
      if (!correct) b.classList.add('wrong');
      const f = COGNITIVE_FUNCTIONS[t.fn];
      fb.replaceChildren(
        feedback(correct ? 'ok' : 'warn',
          h('p', { style: 'margin:0' }, h('b', {}, `🧠 ${f.name}: `), f.short),
          h('p', { class: 'muted', style: 'margin:4px 0 0' }, 'Fungsi berpikir ini akan kamu pakai lagi saat menyusun rumus barisan.'),
        ),
      );
      footer.replaceChildren(button(i === tasks.length - 1 ? 'Selesai' : 'Tugas berikutnya', next, { variant: 'primary' }));
    });

    const s = screen({
      title: 'Latihan Berpikir',
      onBack: () => go('/'),
      body: [
        h('p', { class: 'phase-tag' }, 'Fase 1 · Pengembangan Kognitif'),
        stepBar(i, tasks.length),
        h('p', { class: 'instr' }, 'Fungsi berpikir apa yang barusan kamu pakai?'),
        el,
        fb,
      ],
      footer: [footer],
    });
    root.replaceChildren(s.el);
  }

  function next() {
    stopVoice();
    i++;
    if (i < tasks.length) paintTask();
    else finish();
  }

  async function finish() {
    await updateProgress(getState().profile, (p) => {
      p.rmtThink = { done: true, score: Math.max(score, p.rmtThink?.score || 0) };
    });
    praiseFinish();
    const s = screen({
      title: 'Latihan Berpikir',
      onBack: () => go('/'),
      body: [
        h('div', { class: 'card card-3d quiz-result' },
          h('p', { class: 'instr' }, '✔ Fase 1 selesai!'),
          h('p', {}, `Benar pada percobaan pertama: ${score} dari ${tasks.length}.`),
          h('p', {}, 'Kamu sudah melatih 8 fungsi berpikir. Sekarang pakai untuk menemukan pola dengan alat matematika.'),
        ),
      ],
      footer: [button('Ulangi', () => ((i = 0), (score = 0), paintTask())), button('Ke Fase 2', () => go('/alat'), { variant: 'primary' })],
    });
    root.replaceChildren(s.el);
  }

  paintTask();
}

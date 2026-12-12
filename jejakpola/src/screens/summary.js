// S10 Ringkasan (F12): kemajuan per level ditampilkan sebagai kalimat, tanpa peringkat.
import { h, button, screen } from '../ui/components.js';
import { getState } from '../app/store.js';
import { go } from '../app/router.js';
import { getProgress, getProfileName } from '../data/progress-repo.js';
import { getExamples, getPrereq, problemTotals } from '../data/content-repo.js';
import { LEVELS } from '../core/levels.js';
import { levelState } from '../core/progression.js';

export async function render(root) {
  const code = getState().profile;
  const p = await getProgress(code);
  const totals = problemTotals();

  const levelLines = LEVELS.map((lv) => {
    const st = levelState(lv.id, p, totals);
    let text;
    let mark;
    if (st.mastered || st.completed) {
      mark = '✔';
      text = `Kamu sudah bisa ${lv.skill}.`;
    } else if (st.solved > 0) {
      mark = '●';
      text = `Kamu sedang belajar ${lv.skill} (${st.solved} dari ${st.total} soal).`;
    } else {
      mark = '○';
      text = `Belum dicoba: ${lv.skill}.`;
    }
    return h('li', {}, h('span', { 'aria-hidden': 'true' }, mark), h('span', {}, h('b', {}, `${lv.id} `), text));
  });

  const acts = [
    p.warmup.done ? `✔ Pemanasan selesai (benar ${p.warmup.score ?? 0} dari ${getPrereq().length}).` : '○ Pemanasan belum dikerjakan.',
    p.terms.done ? '✔ Kamu sudah mengenal suku, beda, dan suku ke-n.' : '○ Kenali Istilah belum dibuka.',
    p.stairs.done ? '✔ Kamu tahu mengapa dikali (n − 1).' : '○ Tangga Pola belum diselesaikan.',
    `${p.examples.seen.length ? '✔' : '○'} Contoh terbimbing dilihat: ${p.examples.seen.length} dari ${getExamples().length}.`,
    p.quiz?.plays ? `★ Kuis Seru: skor terbaik ${p.quiz.best} dari 10 (${p.quiz.plays} kali main).` : '○ Kuis Seru belum dimainkan.',
  ];

  const s = screen({
    title: `Ringkasan ${await getProfileName(code)}`,
    onBack: () => go('/'),
    body: [
      h('div', { class: 'card' }, h('h2', {}, 'Kegiatan'), h('ul', { class: 'checklist' }, ...acts.map((t) => h('li', {}, t)))),
      h('div', { class: 'card' }, h('h2', {}, 'Latihan'), h('ul', { class: 'checklist' }, ...levelLines)),
    ],
    footer: [button('Ke Latihan', () => go('/latihan'), { variant: 'primary' })],
  });
  root.append(s.el);
}

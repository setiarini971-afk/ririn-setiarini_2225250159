// S2 Pemanasan Prasyarat (F1, IL03): 5 soal selisih. Jika gagal, tampil ulasan singkat.
import { h, button, screen, stepBar, keypad, applyKey, slot, feedback } from '../ui/components.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getPrereq } from '../data/content-repo.js';
import { updateProgress } from '../data/progress-repo.js';
import { fmt, parseNumber, paren } from '../core/format.js';
import { praiseCorrect, praiseFinish, soundWrong, stopVoice } from '../ui/audio.js';

const PASS = 4;

function review() {
  return h(
    'div',
    { class: 'card card-surface' },
    h('h2', {}, 'Ingat lagi'),
    h('p', {}, 'Selisih = angka sesudah − angka sebelum.'),
    h('p', {}, 'Contoh: 14 − 9 = 5. Jika turun: 9 − 14 = −5.'),
  );
}

export async function render(root) {
  const items = getPrereq();
  let i = 0;
  let value = '';
  let tries = 0;
  let solved = false;
  let score = 0;
  let started = Date.now();

  function paintItem() {
    const it = items[i];
    const d = it.y - it.x;
    const display = slot('b', value || '?', { empty: !value, label: 'Jawabanmu' });
    const fb = h('div');

    const check = () => {
      const v = parseNumber(value);
      if (v === null) {
        fb.replaceChildren(feedback('warn', 'Isi jawabannya dengan angka dulu.'));
        return;
      }
      tries++;
      const correct = v === d;
      log('step_answer', { problemId: it.id, stepId: 'diff', input: value.replace('−', '-'), correct, durationMs: Date.now() - started, hintLevel: 0 });
      if (correct) {
        if (tries === 1) score++;
        solved = true;
        const praise = praiseCorrect();
        fb.replaceChildren(feedback('ok', `✔ ${praise} ${fmt(it.y)} − ${paren(it.x)} = ${fmt(d)}.`));
      } else if (tries >= 2) {
        soundWrong();
        solved = true; // tetap boleh lanjut, ulasan ditampilkan
        fb.replaceChildren(feedback('warn', `Jawabannya ${fmt(d)}.`), review());
      } else {
        soundWrong();
        fb.replaceChildren(feedback('warn', 'Belum tepat. Hitung lagi pelan-pelan.'));
      }
      paintFooter();
    };

    const footer = h('div', { class: 'row', style: 'width:100%' });
    function paintFooter() {
      footer.replaceChildren(
        solved
          ? button(i === items.length - 1 ? 'Lihat hasil' : 'Lanjut', next, { variant: 'primary' })
          : button('Periksa', check, { variant: 'primary' }),
      );
    }

    const pad = keypad((k) => {
      if (solved) return;
      value = applyKey(value, k, 4);
      display.textContent = value || '?';
      display.classList.toggle('empty', !value);
    });

    const s = screen({
      title: 'Pemanasan',
      onBack: () => go('/'),
      body: [
        stepBar(i, items.length),
        h('p', { class: 'muted' }, `Dua suku berdekatan: ${fmt(it.x)}, ${fmt(it.y)}`),
        h('p', { class: 'instr' }, 'Berapa selisihnya (suku sesudah − suku sebelum)?'),
        h('div', { class: 'formula' }, h('span', {}, `${fmt(it.y)} − ${paren(it.x)} =`), display),
        fb,
        pad,
      ],
      footer: [footer],
    });
    paintFooter();
    root.replaceChildren(s.el);
  }

  function next() {
    stopVoice();
    i++;
    value = '';
    tries = 0;
    solved = false;
    started = Date.now();
    if (i < items.length) paintItem();
    else finish();
  }

  async function finish() {
    const code = getState().profile;
    await updateProgress(code, (p) => {
      p.warmup = { done: true, score: Math.max(score, p.warmup.score || 0) };
    });
    const passed = score >= PASS;
    if (passed) praiseFinish();
    const s = screen({
      title: 'Pemanasan',
      onBack: () => go('/'),
      body: [
        h('p', { class: 'instr' }, passed ? '✔ Pemanasan selesai!' : 'Pemanasan selesai.'),
        h('p', {}, `Benar pada percobaan pertama: ${score} dari ${items.length}.`),
        passed ? h('p', {}, 'Kamu siap mengenal istilah barisan.') : review(),
      ],
      footer: [
        button('Ulangi', () => {
          i = 0;
          score = 0;
          value = '';
          tries = 0;
          solved = false;
          started = Date.now();
          paintItem();
        }),
        button('Lanjut', () => go('/istilah'), { variant: 'primary' }),
      ],
    });
    root.replaceChildren(s.el);
  }

  paintItem();
}

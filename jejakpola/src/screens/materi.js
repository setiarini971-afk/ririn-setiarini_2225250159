// S14 Materi: ringkasan konsep barisan aritmetika, satu konsep per halaman (EL03).
// Pindah halaman hanya lewat tombol (EL04). Tombol "Bacakan" membantu siswa yang lebih nyaman mendengar.
import { h, button, screen, seqView, slot, stepBar } from '../ui/components.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getMateri } from '../data/content-repo.js';
import { firstTerms, nthTerm } from '../core/sequence.js';
import { fmt, sub } from '../core/format.js';
import { speak, praiseFinish } from '../ui/audio.js';
import { cubeStairs } from '../ui/cubes.js';

function visual(page) {
  if (page.formula) {
    return h(
      'div',
      { class: 'card card-3d' },
      h('div', { class: 'formula' }, h('span', {}, 'Uₙ ='), slot('a', 'a'), h('span', {}, '+ ('), slot('n', 'n'), h('span', {}, '− 1) ×'), slot('b', 'b')),
      h(
        'div',
        { class: 'formula small' },
        h('span', {}, `U${sub(page.n)} =`),
        slot('a', fmt(page.a)),
        h('span', {}, '+ ('),
        slot('n', String(page.n)),
        h('span', {}, '− 1) ×'),
        slot('b', fmt(page.b)),
        h('span', {}, '='),
        slot('u', fmt(nthTerm(page.a, page.b, page.n))),
      ),
    );
  }
  if (page.story) return h('div', { class: 'card card-3d story' }, h('p', {}, page.story));
  const terms = firstTerms(page.a, page.b, 4);
  return h(
    'div',
    { class: 'card card-3d' },
    // Gambar 3D bermakna: kolom ke-k berisi Uₖ kubus (biru = a, oranye = tambahan b)
    page.cubes ? cubeStairs(terms, { a: page.a }) : null,
    seqView(terms, { showJumps: page.show === 'jumps', showIndex: page.show === 'index' ? 'a' : false }),
  );
}

export async function render(root) {
  const pages = getMateri();
  let i = 0;

  function paint() {
    const page = pages[i];
    const last = i === pages.length - 1;
    const s = screen({
      title: 'Materi',
      onBack: () => go('/'),
      body: [
        stepBar(i, pages.length),
        h('h2', { class: 'page-title' }, page.title),
        h('p', { class: 'instr' }, page.text),
        visual(page),
        h('div', { class: 'feedback ok' }, h('p', { style: 'margin:0' }, page.note)),
        button('🔊 Bacakan', () => {
          log('viz_interact', { problemId: page.id, input: 'read_aloud' });
          speak(`${page.text} ${page.note}`.replace(/Uₙ/g, 'U n').replace(/[₀-₉]+/g, (run) => ` ${[...run].map((c) => c.charCodeAt(0) - 8320).join('')}`));
        }, { small: true }),
      ],
      footer: [
        button('Sebelumnya', () => {
          if (i > 0) {
            i--;
            paint();
          } else go('/');
        }),
        button(last ? 'Selesai' : 'Lanjut', () => {
          if (!last) {
            i++;
            paint();
          } else done();
        }, { variant: 'primary' }),
      ],
    });
    root.replaceChildren(s.el);
  }

  function done() {
    praiseFinish();
    const s = screen({
      title: 'Materi',
      onBack: () => go('/'),
      body: [
        h('div', { class: 'card card-3d quiz-result' }, h('p', { class: 'instr' }, '✔ Materi selesai!'), h('p', {}, 'Sekarang coba kerjakan soal, yuk.')),
      ],
      footer: [button('Ulangi materi', () => ((i = 0), paint())), button('Ke Latihan', () => go('/latihan'), { variant: 'primary' })],
    });
    root.replaceChildren(s.el);
  }

  paint();
}

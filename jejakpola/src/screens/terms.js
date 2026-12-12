// S3 Kenali Istilah (F2, EL01): 3 kartu — Suku, Beda, Suku ke-n. Simbol diberi makna konkret.
import { h, button, screen, stepBar, seqView } from '../ui/components.js';
import { richEl } from '../ui/rich.js';
import { getState } from '../app/store.js';
import { go } from '../app/router.js';
import { getTermCards } from '../data/content-repo.js';
import { updateProgress } from '../data/progress-repo.js';
import { fmt, sub } from '../core/format.js';

function visual(card) {
  const t = card.terms;
  if (card.show === 'index') return seqView(t, { showIndex: true });
  if (card.show === 'jumps') {
    return h(
      'div',
      {},
      seqView(t, { showJumps: true }),
      richEl('p', `Beda [[b]] = ${fmt(t[1])} − ${fmt(t[0])} = {b|${fmt(t[1] - t[0])}}`),
    );
  }
  const k = card.highlight;
  return h(
    'div',
    {},
    seqView(t, { showIndex: true, highlight: k }),
    richEl('p', `Suku ke-{n|${k}} ditulis U${sub(k)}. Di sini U${sub(k)} = {u|${fmt(t[k - 1])}}.`),
    richEl('p', 'Suku pertama disebut [[a]], jadi a = U₁.', { class: 'muted' }),
    richEl('p', 'Ketuk simbol untuk melihat artinya: [[a]] [[b]] [[n]] [[u]]', { class: 'muted' }),
  );
}

export async function render(root) {
  const cards = getTermCards();
  let i = 0;

  function paint() {
    const c = cards[i];
    const last = i === cards.length - 1;
    const s = screen({
      title: 'Kenali Istilah',
      onBack: () => go('/'),
      body: [
        stepBar(i, cards.length),
        h('div', { class: 'card' }, h('h2', {}, c.title), h('p', { class: 'instr' }, c.text)),
        h('div', { class: 'card card-surface' }, visual(c)),
      ],
      footer: [
        button('Kembali', () => {
          if (i === 0) go('/');
          else {
            i--;
            paint();
          }
        }),
        button(last ? 'Selesai' : 'Lanjut', async () => {
          if (!last) {
            i++;
            paint();
            return;
          }
          await updateProgress(getState().profile, (p) => {
            p.terms = { done: true };
          });
          go('/tangga');
        }, { variant: 'primary' }),
      ],
    });
    root.replaceChildren(s.el);
  }

  paint();
}

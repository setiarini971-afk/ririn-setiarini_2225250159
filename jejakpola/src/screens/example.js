// S5 Contoh Terbimbing (F4, GL01, EL04): satu baris pengerjaan muncul per ketukan "Lanjut",
// seperti guru menulis di papan. Tempo sepenuhnya diatur siswa.
import { h, button, screen, stepBar } from '../ui/components.js';
import { richEl } from '../ui/rich.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getExamples, getExample } from '../data/content-repo.js';
import { getProgress, updateProgress } from '../data/progress-repo.js';
import { levelById } from '../core/levels.js';

async function renderList(root) {
  const p = await getProgress(getState().profile);
  const s = screen({
    title: 'Contoh Terbimbing',
    onBack: () => go('/'),
    body: [
      h('p', { class: 'instr' }, 'Pilih contoh yang ingin kamu ikuti.'),
      ...getExamples().map((ex) =>
        h(
          'button',
          { class: `menu-card ${p.examples.seen.includes(ex.id) ? 'done' : ''}`, type: 'button', onclick: () => go(`/contoh/${ex.id}`) },
          h('span', { class: 'num' }, p.examples.seen.includes(ex.id) ? '✔' : ex.level),
          h('span', {}, h('span', { class: 'title' }, ex.title), h('span', { class: 'muted' }, `Untuk level ${ex.level}: ${levelById(ex.level)?.name || ''}`)),
        ),
      ),
    ],
    footer: [button('Ke Latihan', () => go('/latihan'), { variant: 'primary' })],
  });
  root.append(s.el);
}

export async function render(root, { id }) {
  if (!id) return renderList(root);
  const ex = getExample(id);
  if (!ex) return go('/contoh');

  let shown = 1;

  function paint() {
    const done = shown >= ex.lines.length;
    const lines = ex.lines.slice(0, shown).map((text, i) =>
      richEl('div', text, { class: `line ${i === shown - 1 ? 'latest' : ''}` }),
    );
    const s = screen({
      title: ex.title,
      onBack: () => go('/contoh'),
      body: [
        stepBar(shown - 1, ex.lines.length),
        h('div', { class: 'example-lines', 'aria-live': 'polite' }, ...lines),
        done ? h('p', { class: 'muted' }, 'Selesai. Coba soal yang mirip di Latihan.') : null,
      ],
      footer: [
        button('Ulangi langkah', () => {
          log('replay_step', { problemId: ex.id, stepId: String(shown) });
          if (shown > 1) shown--;
          paint();
        }, { disabled: shown <= 1 }),
        done
          ? button('Selesai', async () => {
              await updateProgress(getState().profile, (p) => {
                if (!p.examples.seen.includes(ex.id)) p.examples.seen.push(ex.id);
              });
              go(`/latihan`);
            }, { variant: 'primary' })
          : button('Lanjut', () => {
              shown++;
              paint();
            }, { variant: 'primary' }),
      ],
    });
    root.replaceChildren(s.el);
    s.main.lastElementChild?.scrollIntoView?.({ block: 'nearest' });
  }

  paint();
}

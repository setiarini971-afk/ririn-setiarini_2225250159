// S6 Pilih Level (F9): L1–L5 dengan status. Level terbuka setelah level sebelumnya dikuasai/selesai.
import { h, button, screen } from '../ui/components.js';
import { getState } from '../app/store.js';
import { go } from '../app/router.js';
import { getProblems, getExamples, problemTotals } from '../data/content-repo.js';
import { getProgress } from '../data/progress-repo.js';
import { LEVELS } from '../core/levels.js';
import { isUnlocked, levelState } from '../core/progression.js';

/** Soal berikutnya di level: yang belum pernah diselesaikan, atau soal pertama. */
export function nextProblemId(levelId, progress) {
  const done = new Set((progress.levels?.[levelId]?.results || []).map((r) => r.problemId));
  const list = getProblems(levelId);
  return (list.find((p) => !done.has(p.id)) || list[0])?.id;
}

export async function render(root) {
  const progress = await getProgress(getState().profile);
  const totals = problemTotals();

  const cards = LEVELS.map((lv, i) => {
    const st = levelState(lv.id, progress, totals);
    const open = isUnlocked(lv.id, progress, totals);
    const ok = st.mastered || st.completed;
    const status = !open
      ? `🔒 Selesaikan ${LEVELS[i - 1].id} dulu`
      : ok
        ? `✔ Dikuasai · ${st.solved}/${st.total} soal`
        : `${st.solved}/${st.total} soal`;
    const ex = getExamples(lv.id)[0];
    return h(
      'div',
      { class: `card ${ok ? '' : ''}` },
      h('h2', {}, `${lv.id} · ${lv.name}`),
      h('p', { class: 'muted' }, status),
      h(
        'div',
        { class: 'row', style: 'margin-top:8px' },
        ex && open ? button('Lihat contoh', () => go(`/contoh/${ex.id}`), { small: true }) : null,
        button(st.solved ? 'Lanjut' : 'Mulai', () => go(`/latihan/${lv.id}/${nextProblemId(lv.id, progress)}`), {
          variant: 'primary',
          small: true,
          disabled: !open,
        }),
      ),
    );
  });

  const s = screen({
    title: 'Latihan',
    onBack: () => go('/'),
    body: [h('p', { class: 'instr' }, 'Pilih level latihan.'), ...cards],
  });
  root.append(s.el);
}

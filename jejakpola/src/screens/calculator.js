// S16 Kalkulator Barisan: siswa mengisi a, b, n → langkah hitung Uₙ + Tangga Pola 3D (atau 2D di Mode Ringan).
// Visual 3D di sini bermakna (agents.md aturan 6): jumlah kubus = nilai suku, kubus oranye = tambahan b.
import { h, button, screen, keypad, applyKey, slot } from '../ui/components.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getSettings } from '../data/progress-repo.js';
import { createStairs } from '../viz/index.js';
import { preferredMode } from '../viz/perf-probe.js';
import { nthTerm, generalFormula, firstTerms } from '../core/sequence.js';
import { fmt, paren, parseNumber, sub } from '../core/format.js';

const VIZ_MAX_N = 8; // design.md §5: n > 8 kubus terlalu kecil di layar 360 dp
const VIZ_MAX_CUBES = 40;
const MAX_N = 1000;

export async function render(root) {
  const settings = await getSettings();
  const mode = preferredMode(settings.renderMode);
  const values = { a: '2', b: '3', n: '5' };
  let active = 'a';
  let viz = null;
  let vizKey = '';
  let disposed = false;
  let timer = null;

  const slotsRow = h('div', { class: 'calc-slots' });
  const result = h('div', { class: 'card card-3d calc-result', 'aria-live': 'polite' });
  const vizBox = h('div', { class: 'viz', 'aria-label': 'Tangga pola' });
  const vizNote = h('p', { class: 'muted', style: 'margin:0' });
  const resetBtn = button('↺ Kembalikan sudut', () => viz?.resetCamera(), { small: true });

  function paintSlots() {
    const mk = (key, color, label) =>
      h(
        'div',
        { class: 'calc-slot' },
        h('span', { class: `sem-${color}` }, label),
        slot(color, values[key] || '?', {
          focus: active === key,
          empty: !values[key],
          label: `${label}, ketuk untuk mengisi`,
          onClick: () => {
            active = key;
            paintSlots();
          },
        }),
      );
    slotsRow.replaceChildren(mk('a', 'a', 'a (suku ke-1)'), mk('b', 'b', 'b (beda)'), mk('n', 'n', 'n (suku ke-)'));
  }

  function read() {
    const a = parseNumber(values.a);
    const b = parseNumber(values.b);
    const n = parseNumber(values.n);
    return { a, b, n };
  }

  function paintResult() {
    const { a, b, n } = read();
    if (a === null || b === null || n === null) {
      result.replaceChildren(h('p', { class: 'muted' }, 'Isi a, b, dan n dengan angka.'));
      return;
    }
    if (n < 1 || n > MAX_N) {
      result.replaceChildren(h('p', { class: 'muted' }, `n harus antara 1 dan ${MAX_N}.`));
      return;
    }
    const U = nthTerm(a, b, n);
    const terms = firstTerms(a, b, Math.min(5, n));
    result.replaceChildren(
      h('p', { class: 'calc-big' }, h('span', {}, `U${sub(n)} = `), h('span', { class: 'sem-u' }, fmt(U))),
      h(
        'div',
        { class: 'bubble-steps' },
        h('p', {}, `U${sub(n)} = a + (n − 1) × b`),
        h('p', {}, h('span', {}, `U${sub(n)} = `), h('span', { class: 'sem-a' }, fmt(a)), ' + (', h('span', { class: 'sem-n' }, String(n)), ` − 1) × `, h('span', { class: 'sem-b' }, paren(b))),
        h('p', {}, `U${sub(n)} = ${fmt(a)} + ${n - 1} × ${paren(b)}`),
        h('p', {}, `U${sub(n)} = ${fmt(a)} + ${paren((n - 1) * b)} = ${fmt(U)}`),
      ),
      h('p', {}, h('b', {}, 'Rumus: '), `Uₙ = ${generalFormula(a, b).text}`),
      h('p', { class: 'muted' }, `Barisan: ${terms.map(fmt).join(', ')}${n > 5 ? ', …' : ''}`),
    );
  }

  /** Bangun ulang tangga hanya jika a/b berubah; n cukup setN. */
  async function updateViz() {
    const { a, b, n } = read();
    const okViz = a !== null && b !== null && n !== null && a >= 1 && b >= 1 && n >= 1 && n <= VIZ_MAX_N && nthTerm(a, b, n) <= VIZ_MAX_CUBES;
    if (!okViz) {
      viz?.dispose();
      viz = null;
      vizKey = '';
      vizBox.replaceChildren();
      vizBox.style.display = 'none';
      resetBtn.style.display = 'none';
      vizNote.textContent = `Gambar tangga muncul jika a dan b positif, n ≤ ${VIZ_MAX_N}, dan Uₙ ≤ ${VIZ_MAX_CUBES}.`;
      return;
    }
    vizBox.style.display = '';
    vizNote.textContent = mode === '3d' ? '👆 Geser gambar untuk memutar. Kubus biru = a, oranye = tambahan b.' : 'Mode Ringan: gambar 2D.';
    resetBtn.style.display = mode === '3d' ? '' : 'none';
    const key = `${a}|${b}`;
    if (viz && key === vizKey) {
      viz.setN(n);
      return;
    }
    viz?.dispose();
    vizKey = key;
    viz = await createStairs(vizBox, { mode, a, b, n, maxCubeN: VIZ_MAX_N });
    if (disposed) viz.dispose();
  }

  function onChange() {
    paintSlots();
    paintResult();
    clearTimeout(timer);
    timer = setTimeout(() => {
      log('viz_interact', { stepId: 'calculator', input: `${values.a}|${values.b}|${values.n}` });
      updateViz();
    }, 350);
  }

  const pad = keypad((k) => {
    values[active] = applyKey(values[active], k, active === 'n' ? 4 : 5);
    if (active === 'n') values.n = values.n.replace('−', ''); // n selalu positif
    onChange();
  });

  const s = screen({
    title: 'Kalkulator Barisan',
    onBack: () => go('/'),
    body: [
      h('p', { class: 'instr' }, 'Ketuk kotak, lalu isi angkanya.'),
      slotsRow,
      pad,
      result,
      vizBox,
      vizNote,
      resetBtn,
    ],
    footer: [
      button('Kosongkan', () => {
        values.a = '';
        values.b = '';
        values.n = '';
        active = 'a';
        onChange();
      }),
      button('Slot berikutnya', () => {
        active = { a: 'b', b: 'n', n: 'a' }[active];
        paintSlots();
      }, { variant: 'primary' }),
    ],
  });
  root.append(s.el);
  paintSlots();
  paintResult();
  updateViz();

  return () => {
    disposed = true;
    clearTimeout(timer);
    viz?.dispose(); // bebaskan memori three.js (architecture.md §6)
  };
}

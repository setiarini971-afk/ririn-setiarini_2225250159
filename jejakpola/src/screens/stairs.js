// S4 Tangga Pola (F3, F13): siswa melihat bahwa dari suku ke-1 ke suku ke-n ada (n − 1) lompatan.
// Semua interaksi dikendalikan siswa; tidak ada rotasi atau perpindahan otomatis.
import { h, button, screen, keypad, applyKey, slot, feedback } from '../ui/components.js';
import { richEl } from '../ui/rich.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getStairsConfig } from '../data/content-repo.js';
import { getSettings, saveSettings, updateProgress } from '../data/progress-repo.js';
import { nthTerm } from '../core/sequence.js';
import { fmt, parseNumber, sub } from '../core/format.js';
import { createStairs } from '../viz/index.js';
import { preferredMode, MIN_FPS } from '../viz/perf-probe.js';
import { praiseCorrect, praiseFinish, soundWrong } from '../ui/audio.js';

export async function render(root) {
  const cfg = getStairsConfig();
  const { a, b } = cfg;
  const settings = await getSettings();
  let mode = preferredMode(settings.renderMode);
  let n = cfg.startN;
  let viz = null;
  let busy = false;
  let disposed = false;

  const vizBox = h('div', { class: 'viz', 'aria-label': 'Tangga pola' });
  const vizWrap = h('div', { style: 'position:relative' }, vizBox);
  const counter = h('div', { class: 'counter', 'aria-live': 'polite' });
  const result = h('div');
  const slider = h('input', { type: 'range', min: '1', max: String(cfg.maxN), value: String(n), 'aria-label': 'Nomor suku n' });
  const modeBtn = button('', () => switchMode(mode === '3d' ? '2d' : '3d', 'user'), { small: true });
  modeBtn.classList.add('viz-badge');
  const resetBtn = button('Kembalikan sudut', () => {
    viz?.resetCamera();
    log('viz_interact', { input: 'reset_camera' });
  }, { small: true });

  function paintCounter(jumpsShown = null) {
    counter.replaceChildren(
      h('span', { class: 'sem-n' }, `Suku ke-${n}`),
      ' · ',
      h('span', { class: 'sem-b' }, `Lompatan: ${jumpsShown === null ? '?' : jumpsShown}`),
    );
  }

  function paintMode() {
    modeBtn.textContent = mode === '3d' ? 'Ganti ke 2D' : 'Ganti ke 3D';
    resetBtn.style.display = mode === '3d' ? '' : 'none';
  }

  async function buildViz() {
    viz?.dispose();
    viz = await createStairs(vizBox, {
      mode,
      a,
      b,
      n,
      maxCubeN: cfg.maxCubeN,
      onFallback: (reason) => {
        mode = '2d';
        log('render_mode', { input: '2d', errorType: 'NO_WEBGL', stepId: reason.slice(0, 60) });
      },
    });
    if (disposed) {
      viz.dispose();
      return;
    }
    viz.on('interact', (d) => log('viz_interact', { input: d.action }));
    paintMode();
  }

  async function switchMode(next, why) {
    mode = next;
    await saveSettings({ renderMode: next });
    log('render_mode', { input: next, stepId: why });
    await buildViz();
  }

  function setN(next) {
    if (busy) return;
    n = Math.max(1, Math.min(cfg.maxN, next));
    slider.value = String(n);
    viz?.setN(n);
    result.replaceChildren();
    paintCounter();
  }

  async function countJumps() {
    if (busy) return;
    busy = true;
    log('viz_interact', { input: `count_jumps_n${n}` });
    paintCounter(0);
    await viz.highlightJumps((k) => paintCounter(k));
    busy = false;
    paintCounter(n - 1);
    result.replaceChildren(
      richEl(
        'p',
        `Dari suku ke-1 ke suku ke-{n|${n}} ada {b|${n - 1}} lompatan.`,
      ),
      richEl(
        'p',
        `U${sub(n)} = {a|${fmt(a)}} + {b|${n - 1}} × {b|${fmt(b)}} = {u|${fmt(nthTerm(a, b, n))}}`,
        { class: 'formula small' },
      ),
    );
  }

  slider.addEventListener('input', () => {
    setN(Number(slider.value));
    log('viz_interact', { input: `slider_n${n}` });
  });

  // ---------- Fase 1: menjelajah ----------
  const s = screen({
    title: 'Tangga Pola',
    onBack: () => go('/'),
    body: [
      richEl('p', `Balok biru = [[a]] = ${a}. Setiap lompatan menambah [[b]] = ${b} balok oranye.`, { class: 'muted' }),
      h('p', { class: 'instr' }, 'Tambah suku, lalu hitung lompatannya.'),
      vizWrap,
      counter,
      h(
        'div',
        { class: 'row' },
        button('− Suku', () => {
          setN(n - 1);
          log('viz_interact', { input: 'remove_term' });
        }),
        button('+ Suku', () => {
          setN(n + 1);
          log('viz_interact', { input: 'add_term' });
        }),
      ),
      h('label', { class: 'muted' }, 'Geser untuk memilih n', slider),
      h('div', { class: 'row' }, button('Hitung lompatan', countJumps, { variant: 'primary' }), resetBtn),
      result,
      h('p', { class: 'muted' }, 'Putar tampilan 3D dengan dua jari.'),
    ],
    footer: [button('Lanjut', () => question(), { variant: 'primary' })],
  });
  vizWrap.append(modeBtn);
  root.append(s.el);
  paintCounter();
  paintMode();
  await buildViz();

  // Mode Ringan otomatis bila fps < 20 (hanya jika siswa belum memilih sendiri)
  if (!disposed && viz?.probeFps && !settings.renderMode) {
    const fps = await viz.probeFps();
    if (!disposed && fps < MIN_FPS) await switchMode('2d', `auto_fps_${Math.round(fps)}`);
    else if (!disposed) log('render_mode', { input: mode, stepId: `fps_${Math.round(fps)}` });
  }

  // ---------- Fase 2: pertanyaan penutup ----------
  function question() {
    viz?.dispose();
    viz = null;
    const target = cfg.closing.n;
    let value = '';
    let solved = false;
    const started = Date.now();
    const display = slot('b', '?', { empty: true, label: 'Banyak lompatan' });
    const fb = h('div');
    const foot = h('div', { class: 'row', style: 'width:100%' });

    const check = async () => {
      const v = parseNumber(value);
      if (v === null) {
        fb.replaceChildren(feedback('warn', 'Isi jawabannya dengan angka dulu.'));
        return;
      }
      const correct = v === target - 1;
      log('step_answer', {
        problemId: 'S4-closing',
        stepId: 'jumps',
        input: String(v),
        correct,
        errorType: correct ? null : v === target ? 'N_INSTEAD_OF_N_MINUS_1' : 'UNKNOWN',
        durationMs: Date.now() - started,
        hintLevel: 0,
      });
      if (correct) {
        solved = true;
        praiseCorrect();
        fb.replaceChildren(
          feedback('ok', '✔ Betul! Suku ke-1 sudah ada tanpa lompatan.'),
          richEl('p', `Jadi U${sub(target)} = [[a]] + ${target - 1} × [[b]]`, { class: 'formula small' }),
        );
        await updateProgress(getState().profile, (p) => {
          p.stairs = { done: true };
        });
        paintFoot();
      } else if (v === target) {
        soundWrong();
        fb.replaceChildren(feedback('warn', `Hitung panahnya, bukan kolomnya. Suku ke-1 tidak butuh lompatan.`));
      } else {
        soundWrong();
        fb.replaceChildren(feedback('warn', 'Belum tepat. Bayangkan panah dari kolom ke kolom.'));
      }
    };

    function paintFoot() {
      foot.replaceChildren(
        solved
          ? button('Selesai', () => {
              praiseFinish();
              go('/contoh');
            }, { variant: 'primary' })
          : button('Periksa', check, { variant: 'primary' }),
      );
    }

    const q = screen({
      title: 'Tangga Pola',
      onBack: () => go('/'),
      body: [
        h('p', { class: 'instr' }, `Dari suku ke-1 ke suku ke-${target}, ada berapa lompatan?`),
        h('div', { class: 'formula' }, h('span', {}, 'Lompatan ='), display),
        fb,
        keypad((k) => {
          if (solved) return;
          value = applyKey(value, k, 3);
          display.textContent = value || '?';
          display.classList.toggle('empty', !value);
        }, { allowMinus: false }),
      ],
      footer: [foot],
    });
    paintFoot();
    root.replaceChildren(q.el);
  }

  return () => {
    disposed = true;
    viz?.dispose();
    viz = null;
  };
}

// Tangga Pola 2D (SVG) — Mode Ringan (F13). Padanan setara versi 3D.
// Kolom ke-k berisi Uₖ kotak: a kotak biru, tambahan b kotak oranye per lompatan.
import { nthTerm } from '../core/sequence.js';
import { fmt } from '../core/format.js';
import { compactTable, emitter, wait } from './common.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 360;
const H = 300;

function el(tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

export function createStairs2d(container, { a, b, n, maxCubeN = 8 }) {
  const ev = emitter();
  let curN = n;
  let svg = null;
  let table = null;

  const maxU = Math.max(...Array.from({ length: maxCubeN }, (_, i) => nthTerm(a, b, i + 1)));
  const colW = W / maxCubeN;
  const cubeW = Math.min(28, colW - 14);
  const baseY = H - 30;
  const cubeH = Math.min(16, Math.floor((baseY - 50) / maxU));

  function colX(k, count) {
    // kolom dipusatkan sesuai banyak kolom saat ini
    const total = count * colW;
    return (W - total) / 2 + (k - 0.5) * colW;
  }

  function draw() {
    container.replaceChildren();
    svg = null;
    table = null;
    if (curN > maxCubeN) {
      table = compactTable(a, b, curN);
      container.append(table);
      return;
    }
    svg = el('svg', { class: 'viz-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Tangga pola dengan ${curN} kolom` });
    const tops = [];
    for (let k = 1; k <= curN; k++) {
      const u = nthTerm(a, b, k);
      const g = el('g', { class: 'col', 'data-k': k });
      const x = colX(k, curN) - cubeW / 2;
      for (let j = 0; j < u; j++) {
        g.append(el('rect', { class: j < a ? 'cube-a' : 'cube-b', x, y: baseY - (j + 1) * cubeH, width: cubeW, height: cubeH - 1.5, rx: 1.5 }));
      }
      g.append(el('text', { class: 'n-label', x: x + cubeW / 2, y: baseY + 18, 'text-anchor': 'middle' }, `ke-${k}`));
      svg.append(g);
      tops.push({ x: colX(k, curN), y: baseY - u * cubeH });
    }
    for (let k = 1; k < curN; k++) {
      const p = tops[k - 1];
      const q = tops[k];
      const peak = Math.min(p.y, q.y) - 22;
      const g = el('g', { class: 'jump', 'data-k': k });
      g.append(el('path', { d: `M ${p.x} ${p.y - 3} Q ${(p.x + q.x) / 2} ${peak} ${q.x} ${q.y - 3}` }));
      g.append(el('text', { x: (p.x + q.x) / 2, y: peak + 4, 'text-anchor': 'middle' }, `+${fmt(b)}`));
      svg.append(g);
    }
    container.append(svg);
  }

  draw();

  return {
    mode: '2d',
    getN: () => curN,
    setN(next) {
      curN = Math.max(1, next);
      draw();
    },
    /** Sorot panah lompatan satu per satu; onStep(k) dipanggil tiap lompatan. */
    async highlightJumps(onStep) {
      if (!svg) {
        onStep?.(curN - 1);
        return;
      }
      svg.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl'));
      for (let k = 1; k < curN; k++) {
        svg.querySelector(`.jump[data-k="${k}"]`)?.classList.add('hl');
        svg.querySelector(`.col[data-k="${k + 1}"]`)?.classList.add('hl');
        onStep?.(k);
        await wait(600);
      }
    },
    resetCamera() {},
    on: ev.on,
    dispose() {
      ev.clear();
      container.replaceChildren();
    },
  };
}

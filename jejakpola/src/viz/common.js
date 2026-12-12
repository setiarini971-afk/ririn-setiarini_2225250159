// Bagian yang dipakai bersama oleh Tangga Pola 3D dan 2D (antarmuka sama, api.md §5).
import { nthTerm } from '../core/sequence.js';
import { fmt, sub } from '../core/format.js';

/** Baca warna dari token CSS (agar kode heks tidak ditulis di JS). */
export function cssColor(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function prefersReducedMotion() {
  return (
    document.documentElement.classList.contains('lite') ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

export function emitter() {
  const map = new Map();
  return {
    on(evt, cb) {
      if (!map.has(evt)) map.set(evt, new Set());
      map.get(evt).add(cb);
    },
    emit(evt, data) {
      map.get(evt)?.forEach((cb) => cb(data));
    },
    clear() {
      map.clear();
    },
  };
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Tabel ringkas untuk n > 8 agar tetap terbaca di layar potret 360 dp. */
export function compactTable(a, b, n) {
  const rows = n <= 5 ? Array.from({ length: n }, (_, i) => i + 1) : [1, 2, 3, null, n - 1, n];
  const wrap = document.createElement('div');
  wrap.className = 'viz-table';
  const cap = document.createElement('p');
  cap.className = 'muted';
  cap.textContent = 'Kolom terlalu banyak, jadi ditampilkan sebagai tabel.';
  const table = document.createElement('table');
  table.className = 'ptable';
  table.innerHTML =
    '<thead><tr><th class="sem-n">n</th><th>lompatan</th><th class="sem-u">Uₙ</th></tr></thead>';
  const tb = document.createElement('tbody');
  for (const k of rows) {
    const tr = document.createElement('tr');
    if (k === null) {
      tr.innerHTML = '<td>⋮</td><td>⋮</td><td>⋮</td>';
    } else {
      if (k === n) tr.className = 'target';
      const cells = [
        [String(k), 'sem-n'],
        [`${k - 1} × ${fmt(b)}`, 'sem-b'],
        [`U${sub(k)} = ${fmt(nthTerm(a, b, k))}`, ''],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        td.textContent = text;
        if (cls) td.className = cls;
        tr.append(td);
      }
    }
    tb.append(tr);
  }
  table.append(tb);
  wrap.append(cap, table);
  return wrap;
}

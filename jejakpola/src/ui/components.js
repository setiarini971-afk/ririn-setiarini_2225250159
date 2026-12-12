// Komponen UI kecil berbasis fungsi (DOM murni). design.md §3.
import { sub, fmt } from '../core/format.js';

/** Pembuat elemen: h('button', {class:'btn', onclick}, 'Teks') */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // hanya untuk teks statis milik aplikasi
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function button(label, onClick, { variant = '', aria, disabled, small } = {}) {
  return h(
    'button',
    {
      class: `btn ${variant ? `btn-${variant}` : ''} ${small ? 'btn-small' : ''}`.trim(),
      type: 'button',
      onclick: onClick,
      'aria-label': aria,
      disabled,
    },
    label,
  );
}

/** Kerangka layar: header (← judul), isi, footer tombol. */
export function screen({ title, onBack, right, body = [], footer = [] }) {
  const header = h(
    'header',
    { class: 'screen-header' },
    onBack ? h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Kembali', onclick: onBack }, '←') : null,
    h('h1', { tabindex: '-1' }, title),
    right || null,
  );
  const main = h('main', { class: 'screen-body' }, ...body);
  const foot = footer.length ? h('footer', { class: 'screen-footer' }, ...footer) : null;
  return { el: h('div', { class: 'screen' }, header, main, foot), main, footer: foot, header };
}

/** ● ● ○ ○  Langkah 2 dari 4 (IL02: tidak lupa langkah berikutnya) */
export function stepBar(current, total) {
  const dots = Array.from({ length: total }, (_, i) =>
    h('span', { class: `dot ${i < current ? 'done' : ''} ${i === current ? 'now' : ''}`, 'aria-hidden': 'true' }),
  );
  return h('div', { class: 'stepbar', role: 'status' }, ...dots, h('span', { class: 'label' }, `Langkah ${current + 1} dari ${total}`));
}

export function feedback(kind, ...content) {
  return h('div', { class: `feedback ${kind}`, role: 'status' }, ...content);
}

// ---------- Overlay (sheet, dialog, popover) ----------
const overlays = new Set();

export function closeOverlays() {
  overlays.forEach((close) => close());
  overlays.clear();
}

/** Bottom sheet (HintSheet, StepChecklist). center=true → dialog di tengah. */
export function sheet(title, content, { center = false, onClose, actions } = {}) {
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    backdrop.remove();
    overlays.delete(close);
    onClose?.();
  };
  const panel = h(
    'div',
    { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('h2', {}, title),
    ...[content].flat(),
    actions || button('Tutup', close, { variant: 'primary' }),
  );
  const backdrop = h('div', { class: `backdrop ${center ? 'center' : ''}` }, panel);
  backdrop.addEventListener('click', (e) => e.target === backdrop && close());
  document.body.append(backdrop);
  overlays.add(close);
  return { close, panel };
}

/** Popover glosarium satu kalimat di dekat chip (F11). */
export function popover(anchor, ...content) {
  closeOverlays();
  const pop = h('div', { class: 'popover', role: 'tooltip' }, ...content);
  document.body.append(pop);
  const r = anchor.getBoundingClientRect();
  const w = pop.offsetWidth;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  let top = r.bottom + 8;
  if (top + pop.offsetHeight > window.innerHeight - 8) top = r.top - pop.offsetHeight - 8;
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  const close = () => {
    pop.remove();
    document.removeEventListener('pointerdown', onDown, true);
    overlays.delete(close);
  };
  const onDown = (e) => {
    if (!pop.contains(e.target)) close();
  };
  setTimeout(() => document.addEventListener('pointerdown', onDown, true), 0);
  overlays.add(close);
  return close;
}

// ---------- Keypad angka (bisa negatif) ----------
export function keypad(onKey, { allowMinus = true } = {}) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', allowMinus ? '−' : '', '0', '⌫'];
  return h(
    'div',
    { class: 'keypad', role: 'group', 'aria-label': 'Papan angka' },
    ...keys.map((k) =>
      k
        ? h('button', { class: 'btn', type: 'button', 'aria-label': k === '⌫' ? 'Hapus' : k === '−' ? 'Minus' : k, onclick: () => onKey(k) }, k)
        : h('span'),
    ),
  );
}

/** Terapkan satu tombol keypad ke string nilai. */
export function applyKey(value, key, maxLen = 6) {
  if (key === '⌫') return value.slice(0, -1);
  if (key === '−') return value.startsWith('−') ? value.slice(1) : `−${value}`;
  if (value.replace('−', '').length >= maxLen) return value;
  return value + key;
}

/** Slot berwarna: [ 5 ] */
export function slot(color, text, { focus = false, onClick, empty = false, label } = {}) {
  return h(
    onClick ? 'button' : 'span',
    {
      class: `slot slot-${color} ${focus ? 'focus' : ''} ${empty ? 'empty' : ''} ${onClick ? '' : 'filled'}`,
      type: onClick ? 'button' : null,
      onclick: onClick,
      'aria-label': label,
    },
    text,
  );
}

/** Barisan dengan panah beda: 5 ⌒+4⌒ 9 … ; showJumps: false | 'blank' | true */
export function seqView(terms, { showJumps = false, showIndex = false, highlight = null, more = true } = {}) {
  const parts = [];
  terms.forEach((t, i) => {
    if (i > 0 && showJumps) {
      const d = terms[i] - terms[i - 1];
      parts.push(h('span', { class: 'jump', 'aria-hidden': 'true' }, showJumps === 'blank' ? '+?' : d >= 0 ? `+${d}` : fmt(d)));
    }
    parts.push(
      h(
        'span',
        { class: `term ${highlight === i + 1 ? 'sem-u' : ''} ${i === 0 && showIndex === 'a' ? 'sem-a' : ''}` },
        h('span', {}, fmt(t)),
        showIndex ? h('span', { class: 'idx' }, `U${sub(i + 1)}`) : null,
      ),
    );
    if (i < terms.length - 1 && !showJumps) parts.push(h('span', { 'aria-hidden': 'true' }, ','));
  });
  if (more) parts.push(h('span', { 'aria-hidden': 'true' }, ', …'));
  return h('div', { class: 'seq', 'aria-label': `Barisan ${terms.map(fmt).join(', ')}` }, ...parts);
}

/** Tabel pola n / Uₙ (PatternTable, F7). */
export function patternTable(rows, { target = null, b = null } = {}) {
  return h(
    'table',
    { class: 'ptable' },
    h('thead', {}, h('tr', {}, h('th', { class: 'sem-n' }, 'n'), h('th', { class: 'sem-u' }, 'Uₙ'), b !== null ? h('th', { class: 'sem-b' }, 'tambah') : null)),
    h(
      'tbody',
      {},
      ...rows.map((r) =>
        h(
          'tr',
          { class: r.n === target ? 'target' : '' },
          h('td', { class: 'sem-n' }, String(r.n)),
          h('td', {}, fmt(r.value)),
          b !== null ? h('td', { class: 'sem-b' }, r.n === 1 ? '' : `+${fmt(b)}`) : null,
        ),
      ),
    ),
  );
}

/**
 * Dialog isian angka dengan keypad (PIN guru, kode siswa).
 * @returns Promise<string|null> null jika dibatalkan
 */
export function numberDialog(title, { prefix = '', mask = false, minLen = 1, maxLen = 6, note } = {}) {
  return new Promise((resolve) => {
    let value = '';
    let done = false;
    const display = h('div', { class: 'code-display', 'aria-live': 'polite' });
    const msg = h('p', { class: 'muted' }, note || '');
    const paint = () => {
      display.textContent = prefix + (mask ? '•'.repeat(value.length) : value) || ' ';
    };
    const finish = (v) => {
      if (done) return;
      done = true;
      s.close();
      resolve(v);
    };
    const ok = button('OK', () => {
      if (value.length < minLen) {
        msg.textContent = `Isi minimal ${minLen} angka.`;
        return;
      }
      finish(value);
    }, { variant: 'primary' });
    const s = sheet(title, [display, msg, keypad((k) => {
      value = applyKey(value, k, maxLen);
      paint();
    }, { allowMinus: false })], {
      center: true,
      actions: h('div', { class: 'row' }, button('Batal', () => finish(null)), ok),
      onClose: () => !done && ((done = true), resolve(null)),
    });
    paint();
  });
}

/** Dialog konfirmasi ya/tidak. */
export function confirmDialog(title, text, { yes = 'Ya', no = 'Batal' } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      s.close();
      resolve(v);
    };
    const s = sheet(title, [h('p', {}, text)], {
      center: true,
      actions: h('div', { class: 'row' }, button(no, () => finish(false)), button(yes, () => finish(true), { variant: 'primary' })),
      onClose: () => !done && ((done = true), resolve(false)),
    });
  });
}

/** Pesan singkat (mis. hasil ekspor). */
export function notice(title, text) {
  return sheet(title, [h('p', {}, text)], { center: true });
}

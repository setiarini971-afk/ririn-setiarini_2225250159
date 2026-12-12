// Merender markup teks dari src/core/steps.js dan konten:
//   [[a]] [[b]] [[n]] [[u]] → chip simbol yang bisa diketuk (glosarium, F11)
//   {a|5}                   → angka berwarna semantik
// Teks selalu dimasukkan sebagai textNode (aman dari HTML).
import { h, popover } from './components.js';
import { getTerm } from '../data/content-repo.js';
import { log } from '../app/logger.js';

const RE = /\[\[(a|b|n|u)\]\]|\{(a|b|n|u)\|([^}]*)\}/g;

export function glossaryChip(symbol) {
  const term = getTerm(symbol);
  const label = term?.label || symbol;
  const chip = h(
    'button',
    { class: `chip chip-${symbol}`, type: 'button', 'aria-label': `${label}: ${term?.name || ''}. Ketuk untuk penjelasan.` },
    label,
  );
  chip.addEventListener('click', (e) => {
    e.stopPropagation();
    popover(chip, h('b', {}, `${label} = ${term?.name || ''}`), term?.short || '');
    log('glossary_open', { stepId: symbol });
  });
  return chip;
}

export function rich(text) {
  const frag = document.createDocumentFragment();
  let last = 0;
  let m;
  RE.lastIndex = 0;
  while ((m = RE.exec(text))) {
    if (m.index > last) frag.append(text.slice(last, m.index));
    if (m[1]) frag.append(glossaryChip(m[1]));
    else frag.append(h('span', { class: `sem-${m[2]}` }, m[3]));
    last = RE.lastIndex;
  }
  if (last < text.length) frag.append(text.slice(last));
  return frag;
}

/** Elemen <p> atau tag lain berisi teks kaya. */
export function richEl(tag, text, attrs = {}) {
  const el = h(tag, attrs);
  el.append(rich(text));
  return el;
}

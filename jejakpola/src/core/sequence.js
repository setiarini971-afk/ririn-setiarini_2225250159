// Logika barisan aritmetika. Fungsi murni: tanpa DOM, tanpa three.js, tanpa Capacitor.
import { fmt } from './format.js';

/** Suku ke-n barisan aritmetika: Uₙ = a + (n − 1)b */
export function nthTerm(a, b, n) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('n harus bilangan bulat ≥ 1');
  return a + (n - 1) * b;
}

/** Beda dari daftar suku; null jika bukan barisan aritmetika atau suku < 2. */
export function commonDifference(terms) {
  if (!Array.isArray(terms) || terms.length < 2) return null;
  const d = terms[1] - terms[0];
  for (let i = 2; i < terms.length; i++) {
    if (terms[i] - terms[i - 1] !== d) return null;
  }
  return d;
}

/**
 * Bentuk sederhana rumus suku ke-n.
 * a + (n − 1)b = bn + (a − b)  →  { coef: b, const: a − b, text: "4n + 1" }
 */
export function generalFormula(a, b) {
  const coef = b;
  const c = a - b;
  let nPart;
  if (coef === 0) nPart = '';
  else if (coef === 1) nPart = 'n';
  else if (coef === -1) nPart = '−n';
  else nPart = `${fmt(coef)}n`;

  let text;
  if (!nPart) text = fmt(c);
  else if (c === 0) text = nPart;
  else text = `${nPart} ${c > 0 ? '+' : '−'} ${Math.abs(c)}`;
  return { coef, const: c, text };
}

/** count suku pertama. */
export function firstTerms(a, b, count) {
  return Array.from({ length: count }, (_, i) => a + i * b);
}

/** Banyaknya lompatan dari suku ke-i ke suku ke-j. */
export function jumps(i, j) {
  return j - i;
}

// Format angka dan simbol untuk tampilan (tetap murni, bisa diuji).

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

/** 12 → "₁₂" ; "n" → "ₙ" */
export function sub(x) {
  if (x === 'n') return 'ₙ';
  return String(x)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? SUB[Number(ch)] : ch))
    .join('');
}

/** Angka dengan tanda minus tipografis: -4 → "−4" */
export function fmt(x) {
  return x < 0 ? `−${Math.abs(x)}` : String(x);
}

/** Angka negatif diberi kurung agar aman dalam perkalian: -4 → "(−4)" */
export function paren(x) {
  return x < 0 ? `(${fmt(x)})` : String(x);
}

/** Ubah input keypad ("-12", "−12") menjadi angka; null bila tidak valid. */
export function parseNumber(s) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
  if (s == null) return null;
  const t = String(s).trim().replace('−', '-');
  if (!/^-?\d+$/.test(t)) return null;
  return Number(t);
}

/** Hash string sederhana (deterministik) untuk mengacak urutan pilihan. */
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Acak urutan pilihan secara deterministik (sama setiap kali soal dibuka).
 * options[0] dianggap jawaban benar. Mengembalikan { options, correctIndex }.
 */
export function seededShuffle(options, seed) {
  const idx = options.map((_, i) => i);
  let s = hashString(String(seed)) || 1;
  for (let i = idx.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return { options: idx.map((i) => options[i]), correctIndex: idx.indexOf(0) };
}

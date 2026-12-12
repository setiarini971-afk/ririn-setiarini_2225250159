// Petunjuk bertingkat (F6) dan umpan balik tertarget per jenis kesalahan.
// Petunjuk 1 = arah, 2 = langkah parsial, 3 = contoh yang hampir sama (GL03 S01).
// Jumlah petunjuk dipudarkan per level (maxHintsForLevel).

import { maxHintsForLevel } from './levels.js';
import { isBannedPair } from './banned.js';
import { firstTerms, generalFormula, nthTerm } from './sequence.js';
import { fmt, paren, sub } from './format.js';
import { problemFacts } from './steps.js';

/** Barisan "kembar" untuk contoh mirip: beda sama, suku pertama berbeda, bukan butir tes. */
export function twinOf(a, b) {
  let a2 = a + 1;
  while (a2 === b || isBannedPair(a2, b) || a2 === 0) a2++;
  return { a: a2, b };
}

function hintTexts(problem, step) {
  const { a, b, n } = problemFacts(problem);
  const t = twinOf(a, b);
  const tt = firstTerms(t.a, t.b, 4);
  const terms = problem.terms;
  const ctx = Boolean(problem.counter);
  const subtype = step.subtype || step.id;

  switch (step.key || subtype) {
    case 'a':
      return [
        ctx ? `[[a]] adalah nilai pada ${problem.counter} pertama.` : '[[a]] adalah suku pertama: angka paling awal pada barisan.',
        terms ? `Lihat angka paling kiri: ${fmt(terms[0])}, …` : `Cari kalimat yang menyebut "${problem.counter} pertama".`,
        `Contoh mirip: barisan ${tt.map(fmt).join(', ')}, … → a = ${fmt(t.a)}.`,
      ];
    case 'b':
      return [
        '[[b]] adalah selisih dua suku yang berdekatan: suku sesudah − suku sebelum.',
        terms ? `Hitung ${fmt(terms[1])} − ${paren(terms[0])} = ?` : `Cari kata "bertambah" atau "lebih banyak" pada cerita.`,
        `Contoh mirip: ${tt.map(fmt).join(', ')}, … → b = ${fmt(tt[1])} − ${paren(tt[0])} = ${fmt(t.b)}.`,
      ];
    case 'n':
      return [
        '[[n]] adalah nomor suku yang ditanyakan.',
        'Cari kata "ke-…" pada kalimat pertanyaan.',
        'Contoh mirip: "Berapa suku ke-9?" → n = 9.',
      ];
    case 'next': {
      const last = terms[terms.length - 1];
      return [
        'Suku berikutnya = suku terakhir + beda.',
        `${fmt(last)} + ${paren(b)} = ?`,
        `Contoh mirip: ${tt.map(fmt).join(', ')}, … → suku berikutnya = ${fmt(tt[3])} + ${paren(t.b)} = ${fmt(tt[3] + t.b)}.`,
      ];
    }
    case 'formula': {
      const f = generalFormula(t.a, t.b);
      return [
        'Uraikan rumusnya: a + (n − 1) × b = b × n + (a − b).',
        `Angka di depan n adalah b = ${fmt(b)}. Angka di belakang adalah a − b = ${fmt(a)} − ${paren(b)}.`,
        `Contoh mirip: a = ${fmt(t.a)}, b = ${fmt(t.b)} → Uₙ = ${fmt(t.a)} + (n − 1) × ${paren(t.b)} = ${f.text}.`,
      ];
    }
    case 'un': {
      const tu = nthTerm(t.a, t.b, n);
      return [
        'Pakai Uₙ = a + (n − 1) × b. Hitung (n − 1) dulu, lalu kali b, lalu tambah a.',
        `(${n} − 1) × ${paren(b)} = ${n - 1} × ${paren(b)} = ${fmt((n - 1) * b)}. Sekarang tambahkan a = ${fmt(a)}.`,
        `Contoh mirip: a = ${fmt(t.a)}, b = ${fmt(t.b)}, n = ${n} → U${sub(n)} = ${fmt(t.a)} + ${n - 1} × ${paren(t.b)} = ${fmt(tu)}.`,
      ];
    }
    case 'asked':
      return [
        'Baca kalimat terakhir soal. Pertanyaan biasanya ada di sana.',
        'Cari kata "ke-…": itu nomor yang ditanyakan.',
        'Contoh: "Berapa suku ke-7?" berarti yang ditanya U₇.',
      ];
    case 'interpret':
      return ['Pakai hasil hitunganmu, lalu tulis kembali dengan satuan dari cerita.'];
    case 'verdict':
      return ['Bandingkan jawaban di soal dengan hasil hitunganmu sendiri.'];
    case 'why':
      return ['Bayangkan Tangga Pola: dari kolom ke-1 ke kolom ke-n, ada berapa panah lompatan?'];
    default:
      return [];
  }
}

/**
 * Petunjuk berikutnya untuk langkah ini.
 * @param usedLevel banyak petunjuk yang sudah dibuka pada langkah ini (0 = belum)
 * @returns {{level:number, text:string}|null} null jika habis / tidak tersedia
 */
export function nextHint(problem, step, usedLevel) {
  const texts = hintTexts(problem, step);
  const limit = Math.min(texts.length, maxHintsForLevel(problem.level));
  if (usedLevel >= limit) return null;
  return { level: usedLevel + 1, text: texts[usedLevel] };
}

export function hintsAvailable(problem, step) {
  return Math.min(hintTexts(problem, step).length, maxHintsForLevel(problem.level));
}

/** Umpan balik tertarget saat jawaban salah (nada netral, design.md §7). */
export function feedbackFor(errorType, problem, step) {
  const { b, n } = problemFacts(problem);
  switch (errorType) {
    case 'INVALID':
      return step.type === 'choice' ? 'Pilih salah satu jawaban dulu.' : 'Isi jawabannya dengan angka dulu.';
    case 'N_INSTEAD_OF_N_MINUS_1':
      return step.type === 'formula'
        ? 'Hampir! Kamu menulis b × n + a. Ingat: a + (n − 1) × b = b × n + (a − b).'
        : `Hampir! Kamu mengalikan beda dengan ${n}. Dari suku ke-1 ke suku ke-${n} hanya ada ${n - 1} lompatan.`;
    case 'WRONG_DIFFERENCE':
      return 'Coba cek lagi. Beda = suku sesudah − suku sebelum, dari dua suku yang berdekatan.';
    case 'A_IS_DIFFERENCE':
      return step.key === 'b'
        ? 'Itu suku pertama (a). Beda (b) adalah selisih dua suku berdekatan.'
        : step.type === 'formula'
          ? 'Angka di depan n adalah beda (b), bukan suku pertama.'
          : 'Itu nilai beda (b). Suku pertama (a) adalah angka paling awal.';
    case 'OFF_BY_INDEX':
      return step.key === 'n'
        ? 'Perhatikan lagi nomor suku yang ditanyakan.'
        : `Hasilmu bergeser satu suku (selisih ${fmt(Math.abs(b))}). Cek lagi banyaknya lompatan.`;
    case 'ARITHMETIC_SLIP':
      return step.type === 'formula'
        ? 'Angka di depan n sudah benar. Cek lagi angka belakangnya: a − b.'
        : 'Caranya sudah dekat, tetapi ada salah hitung. Hitung ulang pelan-pelan.';
    default:
      return 'Belum tepat. Coba baca lagi, atau buka petunjuk.';
  }
}

// Logika Kuis Seru (pilihan ganda). Fungsi murni: tanpa DOM, bisa diuji Vitest.
// Semua jawaban dihitung lewat sequence.js (agents.md aturan 9).
// Pengecoh (pilihan salah) sengaja dibuat dari miskonsepsi umum,
// mis. memakai n alih-alih (n − 1), supaya kuis tetap melatih penalaran.
import { nthTerm, firstTerms, generalFormula } from './sequence.js';
import { fmt, sub, paren } from './format.js';

export const QUIZ_LENGTH = 10;
export const SHOW_TERMS = 4;

/** Fakta dasar sebuah butir kuis. */
export function quizFacts(item) {
  const terms = firstTerms(item.a, item.b, SHOW_TERMS);
  return { a: item.a, b: item.b, n: item.n ?? null, terms };
}

/** Buang duplikat dan jawaban benar dari daftar pengecoh, ambil 2 yang pertama. */
function pickDistractors(correct, candidates) {
  const seen = new Set([correct]);
  const out = [];
  for (const c of candidates) {
    if (!seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
    if (out.length === 2) break;
  }
  return out;
}

/**
 * Susun pilihan jawaban.
 * @returns {{ answer: string, options: string[] (options[0] = benar), explain: string }}
 */
export function buildQuestion(item) {
  const { a, b, n, terms } = quizFacts(item);
  const last = terms[terms.length - 1];
  let answer;
  let wrong;
  let explain;

  switch (item.type) {
    case 'next': {
      const v = nthTerm(a, b, SHOW_TERMS + 1);
      answer = fmt(v);
      wrong = [v + 1, v - 1, last + a, v + b, v - 2].map(fmt);
      explain = `Beda tiap suku ${fmt(b)}. Jadi ${fmt(last)} + ${paren(b)} = ${fmt(v)}.`;
      break;
    }
    case 'beda': {
      answer = fmt(b);
      wrong = [-b, b + 1, b - 1, a, b * 2].map(fmt);
      explain = `Beda = ${fmt(terms[1])} − ${paren(a)} = ${fmt(b)}.`;
      break;
    }
    case 'jumps': {
      answer = String(n - 1);
      wrong = [n, n + 1, n - 2].map(String);
      explain = `Dari suku ke-1 ke suku ke-${n} ada ${n} − 1 = ${n - 1} lompatan.`;
      break;
    }
    case 'nth':
    case 'context': {
      const v = nthTerm(a, b, n);
      answer = fmt(v);
      // Pengecoh: a + n·b (lupa n − 1), n·b (lupa a), a + (n − 2)b
      wrong = [a + n * b, n * b, a + (n - 2) * b, v + 1].map(fmt);
      explain = `U${sub(n)} = ${fmt(a)} + (${n} − 1) × ${paren(b)} = ${fmt(v)}.`;
      break;
    }
    case 'formula': {
      const f = generalFormula(a, b);
      answer = `Uₙ = ${f.text}`;
      // Pengecoh: bn + a (lupa dikurangi b), an + b (a dan b tertukar), bn + (a + b)
      wrong = [generalFormula(a + b, b), generalFormula(a + b, a), generalFormula(a + 2 * b, b)]
        .map((g) => `Uₙ = ${g.text}`);
      explain = `Uₙ = ${fmt(a)} + (n − 1) × ${paren(b)} = ${f.text}.`;
      break;
    }
    default:
      throw new Error(`Jenis soal kuis tidak dikenal: ${item.type}`);
  }

  return { answer, options: [answer, ...pickDistractors(answer, wrong)], explain };
}

/** Acak urutan array dengan rng (default Math.random). Mengembalikan salinan. */
export function shuffle(arr, rng = Math.random) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Pilih soal kuis: acak, tetapi tersusun dari mudah ke sulit
 * (next/beda → jumps/nth → formula/context) supaya beban tidak melonjak di awal.
 */
const ORDER = { next: 0, beda: 0, jumps: 1, nth: 1, formula: 2, context: 2 };

export function pickQuizItems(bank, count = QUIZ_LENGTH, rng = Math.random) {
  const chosen = shuffle(bank, rng).slice(0, Math.min(count, bank.length));
  return chosen.sort((x, y) => ORDER[x.type] - ORDER[y.type]);
}

/** Bintang hasil kuis: 3 (≥ 90%), 2 (≥ 70%), 1 (≥ 40%), 0 lainnya. */
export function quizStars(score, total) {
  if (!total) return 0;
  const r = score / total;
  if (r >= 0.9) return 3;
  if (r >= 0.7) return 2;
  if (r >= 0.4) return 1;
  return 0;
}

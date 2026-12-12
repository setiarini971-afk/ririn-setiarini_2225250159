// Kuis Seru: jawaban benar secara matematis, pengecoh unik, dan bebas butir Tabel 2.
import { describe, it, expect } from 'vitest';
import bank from '../../src/content/quiz.json';
import { buildQuestion, pickQuizItems, quizStars, shuffle, QUIZ_LENGTH } from '../../src/core/quiz.js';
import { nthTerm, firstTerms, generalFormula } from '../../src/core/sequence.js';
import { fmt } from '../../src/core/format.js';
import { findBannedRuns, findBannedWords, findBannedSequencesInText, isBannedPair } from '../../src/core/banned.js';

describe('bank kuis', () => {
  it.each(bank.map((q) => [q.id, q]))('%s valid', (_id, item) => {
    const q = buildQuestion(item);
    // tepat 3 pilihan, semuanya berbeda, jawaban benar ada di dalamnya
    expect(q.options).toHaveLength(3);
    expect(new Set(q.options).size).toBe(3);
    expect(q.options).toContain(q.answer);

    // jawaban benar dihitung ulang secara mandiri
    const { a, b, n } = item;
    const expected = {
      next: () => fmt(nthTerm(a, b, 5)),
      beda: () => fmt(b),
      jumps: () => String(n - 1),
      nth: () => fmt(nthTerm(a, b, n)),
      context: () => fmt(nthTerm(a, b, n)),
      formula: () => `Uₙ = ${generalFormula(a, b).text}`,
    }[item.type]();
    expect(q.answer).toBe(expected);

    if (n) expect(item.q).toContain(`ke-${n}`);
    expect(item.q.split(/\s+/).length).toBeLessThanOrEqual(item.type === 'context' ? 30 : 15);

    // bebas butir Tabel 2
    expect(isBannedPair(a, b)).toBe(false);
    expect(findBannedRuns(firstTerms(a, b, 12))).toEqual([]);
    expect(findBannedWords(item.q)).toEqual([]);
    expect(findBannedSequencesInText(item.q)).toEqual([]);
  });

  it('id unik dan cukup soal untuk satu kuis', () => {
    expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
    expect(bank.length).toBeGreaterThanOrEqual(QUIZ_LENGTH);
  });

  it('pengecoh suku ke-n memuat kesalahan "n bukan n − 1"', () => {
    const q = buildQuestion({ type: 'nth', a: 3, b: 5, n: 12 });
    expect(q.answer).toBe('58');
    expect(q.options).toContain('63'); // 3 + 12 × 5
  });

  it('barisan turun ditulis dengan minus tipografis', () => {
    const q = buildQuestion({ type: 'beda', a: 40, b: -5 });
    expect(q.answer).toBe('−5');
    expect(q.explain).toBe('Beda = 35 − 40 = −5.');
  });
});

describe('pemilihan dan skor kuis', () => {
  it('memilih 10 soal unik, urut dari mudah ke sulit', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const items = pickQuizItems(bank, QUIZ_LENGTH, rng);
    expect(items).toHaveLength(QUIZ_LENGTH);
    expect(new Set(items.map((x) => x.id)).size).toBe(QUIZ_LENGTH);
    const rank = { next: 0, beda: 0, jumps: 1, nth: 1, formula: 2, context: 2 };
    const ranks = items.map((x) => rank[x.type]);
    expect(ranks).toEqual([...ranks].sort((x, y) => x - y));
  });

  it('shuffle tidak mengubah isi', () => {
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });

  it('bintang', () => {
    expect(quizStars(10, 10)).toBe(3);
    expect(quizStars(9, 10)).toBe(3);
    expect(quizStars(7, 10)).toBe(2);
    expect(quizStars(4, 10)).toBe(1);
    expect(quizStars(3, 10)).toBe(0);
    expect(quizStars(0, 0)).toBe(0);
  });
});

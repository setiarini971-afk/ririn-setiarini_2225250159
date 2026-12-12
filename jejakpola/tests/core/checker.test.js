import { describe, it, expect } from 'vitest';
import { checkStep } from '../../src/core/checker.js';
import { buildSteps } from '../../src/core/steps.js';

const L2 = { id: 'T-L2', level: 'L2', terms: [5, 9, 13, 17], a: 5, b: 4, n: 12 };
const L3 = { id: 'T-L3', level: 'L3', terms: [2, 7, 12, 17], a: 2, b: 5, n: 20 };
const step = (p, id) => buildSteps(p).find((s) => s.id === id);

describe('checker', () => {
  it('jawaban benar', () => {
    expect(checkStep(L2, step(L2, 'un'), '49')).toMatchObject({ correct: true, errorType: null });
    expect(checkStep(L2, step(L2, 'b'), '4').correct).toBe(true);
    expect(checkStep(L3, step(L3, 'formula'), { coef: '5', const: '−3' }).correct).toBe(true);
  });

  it('N_INSTEAD_OF_N_MINUS_1: a + n·b', () => {
    expect(checkStep(L2, step(L2, 'un'), '53').errorType).toBe('N_INSTEAD_OF_N_MINUS_1');
    expect(checkStep(L3, step(L3, 'formula'), { coef: '5', const: '2' }).errorType).toBe('N_INSTEAD_OF_N_MINUS_1');
  });

  it('WRONG_DIFFERENCE: tanda terbalik atau suku tidak berdekatan', () => {
    expect(checkStep(L2, step(L2, 'b'), '-4').errorType).toBe('WRONG_DIFFERENCE');
    expect(checkStep(L2, step(L2, 'b'), '8').errorType).toBe('WRONG_DIFFERENCE');
  });

  it('A_IS_DIFFERENCE', () => {
    expect(checkStep(L2, step(L2, 'a'), '4').errorType).toBe('A_IS_DIFFERENCE');
    expect(checkStep(L2, step(L2, 'b'), '5').errorType).toBe('A_IS_DIFFERENCE');
    expect(checkStep(L3, step(L3, 'formula'), { coef: '2', const: '0' }).errorType).toBe('A_IS_DIFFERENCE');
  });

  it('OFF_BY_INDEX', () => {
    expect(checkStep(L2, step(L2, 'n'), '11').errorType).toBe('OFF_BY_INDEX');
    expect(checkStep(L2, step(L2, 'un'), '45').errorType).toBe('OFF_BY_INDEX');
  });

  it('ARITHMETIC_SLIP memberi skor parsial', () => {
    const r = checkStep(L2, step(L2, 'un'), '50');
    expect(r.errorType).toBe('ARITHMETIC_SLIP');
    expect(r.partialCredit).toBe(0.5);
  });

  it('INVALID dan UNKNOWN', () => {
    expect(checkStep(L2, step(L2, 'un'), '').errorType).toBe('INVALID');
    expect(checkStep(L2, step(L2, 'un'), 'abc').errorType).toBe('INVALID');
    expect(checkStep(L2, step(L2, 'un'), '1000').errorType).toBe('UNKNOWN');
  });

  it('pilihan ganda dan cek pola', () => {
    const asked = step(L2, 'asked');
    expect(checkStep(L2, asked, asked.correctIndex).correct).toBe(true);
    expect(checkStep(L2, asked, (asked.correctIndex + 1) % 3).correct).toBe(false);
    expect(checkStep(L2, step(L2, 'check'), true).correct).toBe(true);
  });
});

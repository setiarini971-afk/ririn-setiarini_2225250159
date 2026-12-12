import { describe, it, expect } from 'vitest';
import { nthTerm, commonDifference, generalFormula, firstTerms, jumps } from '../../src/core/sequence.js';

describe('sequence', () => {
  it('nthTerm memakai Uₙ = a + (n − 1)b', () => {
    expect(nthTerm(5, 4, 1)).toBe(5);
    expect(nthTerm(5, 4, 12)).toBe(49);
    expect(nthTerm(50, -4, 12)).toBe(6);
  });

  it('nthTerm menolak n yang tidak valid', () => {
    expect(() => nthTerm(1, 1, 0)).toThrow(RangeError);
    expect(() => nthTerm(1, 1, 2.5)).toThrow(RangeError);
  });

  it('commonDifference', () => {
    expect(commonDifference([2, 7, 12, 17])).toBe(5);
    expect(commonDifference([20, 17, 14])).toBe(-3);
    expect(commonDifference([1, 2, 4])).toBeNull();
    expect(commonDifference([1])).toBeNull();
  });

  it('generalFormula', () => {
    expect(generalFormula(5, 4)).toEqual({ coef: 4, const: 1, text: '4n + 1' });
    expect(generalFormula(2, 5).text).toBe('5n − 3');
    expect(generalFormula(3, 3).text).toBe('3n');
    expect(generalFormula(2, 1).text).toBe('n + 1');
    expect(generalFormula(50, -4).text).toBe('−4n + 54');
    expect(generalFormula(7, 0).text).toBe('7');
  });

  it('firstTerms dan jumps', () => {
    expect(firstTerms(2, 3, 4)).toEqual([2, 5, 8, 11]);
    expect(jumps(1, 7)).toBe(6);
  });
});

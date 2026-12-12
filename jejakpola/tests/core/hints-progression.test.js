import { describe, it, expect } from 'vitest';
import { nextHint, hintsAvailable, twinOf, feedbackFor } from '../../src/core/hints.js';
import { maxHintsForLevel } from '../../src/core/levels.js';
import { evaluate, isMastered, isUnlocked } from '../../src/core/progression.js';
import { buildSteps } from '../../src/core/steps.js';
import { isBannedPair } from '../../src/core/banned.js';

const mk = (level) => ({ id: `T-${level}`, level, terms: [5, 9, 13, 17], a: 5, b: 4, n: 12 });

describe('hints (fading)', () => {
  it('maxHintsForLevel: L1–L2 = 3, L3 = 2, L4–L5 = 1', () => {
    expect(['L1', 'L2', 'L3', 'L4', 'L5'].map(maxHintsForLevel)).toEqual([3, 3, 2, 1, 1]);
  });

  it('petunjuk dibuka berurutan dan berhenti di batas level', () => {
    const p = mk('L3');
    const b = buildSteps(p).find((s) => s.id === 'b');
    expect(nextHint(p, b, 0).level).toBe(1);
    expect(nextHint(p, b, 1).level).toBe(2);
    expect(nextHint(p, b, 2)).toBeNull();
    expect(hintsAvailable(p, b)).toBe(2);
  });

  it('contoh mirip tidak pernah memakai pasangan butir tes', () => {
    for (let a = -5; a < 20; a++) for (let b = -5; b < 10; b++) expect(isBannedPair(twinOf(a, b).a, b)).toBe(false);
  });

  it('umpan balik n vs n − 1 menyebut banyak lompatan', () => {
    const p = mk('L2');
    const un = buildSteps(p).find((s) => s.id === 'un');
    expect(feedbackFor('N_INSTEAD_OF_N_MINUS_1', p, un)).toContain('11 lompatan');
  });
});

describe('progression', () => {
  const r = (id, hintsUsed, maxHintLevel = hintsUsed) => ({ problemId: id, hintsUsed, maxHintLevel });

  it('naik level setelah 3 soal berturut-turut ≤ 1 petunjuk', () => {
    expect(evaluate({ results: [r('a', 0), r('b', 1), r('c', 0)], total: 6 }).action).toBe('advance');
    expect(isMastered([r('a', 0), r('b', 2), r('c', 0)])).toBe(false);
  });

  it('tawarkan contoh bila 2 soal terakhir butuh petunjuk level 3', () => {
    expect(evaluate({ results: [r('a', 3, 3), r('b', 4, 3)], total: 6 }).action).toBe('offerExample');
  });

  it('naik level jika semua soal sudah dikerjakan', () => {
    expect(evaluate({ results: [r('a', 2), r('b', 2)], total: 2 }).action).toBe('advance');
  });

  it('isUnlocked', () => {
    const totals = { L1: 2, L2: 2 };
    expect(isUnlocked('L1', {}, totals)).toBe(true);
    expect(isUnlocked('L2', { levels: {} }, totals)).toBe(false);
    expect(isUnlocked('L2', { levels: { L1: { results: [r('a', 0), r('b', 0)] } } }, totals)).toBe(true);
  });
});

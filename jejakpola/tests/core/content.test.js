// Memastikan bank soal konsisten secara matematis dan bebas butir Tabel 2.
import { describe, it, expect } from 'vitest';
import problems from '../../src/content/problems.json';
import prereq from '../../src/content/prereq.json';
import stairs from '../../src/content/stairs.json';
import { buildSteps, problemFacts } from '../../src/core/steps.js';
import { commonDifference, nthTerm, firstTerms } from '../../src/core/sequence.js';
import { findBannedRuns, findBannedWords, isBannedPair } from '../../src/core/banned.js';
import { checkStep } from '../../src/core/checker.js';
import { isValidStudentCode, normalizeStudentCode, isValidPin, hashPin } from '../../src/core/profile.js';
import { toCsv, CSV_COLUMNS } from '../../src/core/csv.js';
import { compareVersions, backoffMs } from '../../src/core/version.js';
import { pickPraise, PRAISES, FINISH_PRAISES, speechParts } from '../../src/core/praise.js';

describe('bank soal', () => {
  it.each(problems.map((p) => [p.id, p]))('%s konsisten', (_id, p) => {
    if (p.terms) {
      expect(p.terms[0]).toBe(p.a);
      expect(commonDifference(p.terms)).toBe(p.b);
      // L1 menampilkan barisan sebagai visual, bukan di kalimat soal
      if (p.level !== 'L1') expect(p.stem).toContain(p.terms.join(', '));
    }
    if (p.n) expect(p.stem).toContain(`ke-${p.n}`);
    expect(isBannedPair(p.a, p.b)).toBe(false);
    expect(findBannedRuns(firstTerms(p.a, p.b, 12))).toEqual([]);
    expect(findBannedWords(p.stem)).toEqual([]);

    // setiap langkah punya jawaban yang diterima checker
    const { a, b, n, U } = problemFacts(p);
    for (const s of buildSteps(p)) {
      let input;
      if (s.type === 'choice') input = s.correctIndex;
      else if (s.type === 'formula') input = { coef: String(s.answer.coef), const: String(s.answer.const) };
      else if (s.type === 'check') input = true;
      else input = String(s.answer);
      expect(checkStep(p, s, input).correct).toBe(true);
    }
    expect(U).toBe(nthTerm(a, b, n));
  });

  it('nilai klaim L5 sesuai jenis kesalahannya', () => {
    for (const p of problems.filter((x) => x.claim)) {
      const { a, b, n, U } = problemFacts(p);
      if (p.claim.type === 'correct') expect(p.claim.value).toBe(U);
      if (p.claim.type === 'n_instead') expect(p.claim.value).toBe(a + n * b);
      if (p.claim.type !== 'correct') expect(p.claim.value).not.toBe(U);
    }
  });

  it('setiap level punya minimal 6 soal dan id unik', () => {
    const ids = new Set(problems.map((p) => p.id));
    expect(ids.size).toBe(problems.length);
    for (const L of ['L1', 'L2', 'L3', 'L4', 'L5']) expect(problems.filter((p) => p.level === L).length).toBeGreaterThanOrEqual(6);
  });

  it('pemanasan dan tangga pola valid', () => {
    expect(prereq).toHaveLength(5);
    expect(isBannedPair(stairs.a, stairs.b)).toBe(false);
    expect(findBannedRuns(firstTerms(stairs.a, stairs.b, 20))).toEqual([]);
  });
});

describe('profil, csv, versi, apresiasi', () => {
  it('kode siswa', () => {
    expect(isValidStudentCode('S01')).toBe(true);
    expect(isValidStudentCode('S1')).toBe(false);
    expect(isValidStudentCode('Budi')).toBe(false);
    expect(normalizeStudentCode('s3')).toBe('S03');
    expect(normalizeStudentCode('1234')).toBeNull();
  });

  it('PIN', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('12a4')).toBe(false);
    expect(hashPin('1234', 'x')).toBe(hashPin('1234', 'x'));
    expect(hashPin('1234', 'x')).not.toBe(hashPin('1235', 'x'));
  });

  it('CSV memakai kolom api.md dan meng-escape koma', () => {
    const csv = toCsv([{ v: 1, studentCode: 'S01', input: '4n+1, ya', correct: true }]);
    const [head, row] = csv.split('\n');
    expect(head).toBe(CSV_COLUMNS.join(','));
    expect(row).toContain('"4n+1, ya"');
  });

  it('versi dan backoff', () => {
    expect(compareVersions('0.3.0', '0.2.9')).toBe(1);
    expect(compareVersions('0.1.0', '0.1.0')).toBe(0);
    expect(compareVersions('0.1.0', '0.10.0')).toBe(-1);
    expect(backoffMs(0)).toBe(0);
    expect(backoffMs(1)).toBe(30_000);
    expect(backoffMs(20)).toBe(30 * 60_000);
  });

  it('apresiasi bergiliran', () => {
    expect(pickPraise(0)).toBe(PRAISES[0]);
    expect(pickPraise(PRAISES.length)).toBe(PRAISES[0]);
    expect(PRAISES).toContain('Keren!');
    expect(PRAISES).toContain('Good job!');
    expect(FINISH_PRAISES.length).toBeGreaterThan(0);
  });

  it('"Good job" dibaca berlogat Inggris, sisanya Indonesia', () => {
    expect(speechParts('Keren!')).toEqual([{ text: 'Keren!', lang: 'id-ID' }]);
    expect(speechParts('Good job!')).toEqual([{ text: 'Good job!', lang: 'en-US' }]);
    expect(speechParts('Good job! Kamu berhasil!')).toEqual([
      { text: 'Good job!', lang: 'en-US' },
      { text: 'Kamu berhasil!', lang: 'id-ID' },
    ]);
  });
});

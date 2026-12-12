// Masuk dengan nama: nama dirapikan, data penelitian tetap memakai kode S\d{2,3}.
import { describe, it, expect } from 'vitest';
import { normalizeName, sameName, nextStudentCode, isValidStudentCode } from '../../src/core/profile.js';

describe('nama panggilan (lokal saja)', () => {
  it('merapikan nama', () => {
    expect(normalizeName('  Ririn   Setia  ')).toBe('Ririn Setia');
    expect(normalizeName('<b>Budi</b>')).toBe('bBudib');
    expect(normalizeName('   ')).toBeNull();
    expect(normalizeName(null)).toBeNull();
    expect(normalizeName('A'.repeat(40))).toHaveLength(20);
  });

  it('nama sama tanpa peduli huruf besar/kecil', () => {
    expect(sameName('ririn', ' RIRIN ')).toBe(true);
    expect(sameName('ririn', 'rina')).toBe(false);
    expect(sameName('', '')).toBe(false);
  });

  it('kode otomatis tetap berformat S\\d{2,3}', () => {
    expect(nextStudentCode([])).toBe('S01');
    expect(nextStudentCode(['S01', 'S02', 'S04'])).toBe('S03');
    const full = Array.from({ length: 99 }, (_, i) => `S${String(i + 1).padStart(2, '0')}`);
    expect(nextStudentCode(full)).toBe('S100');
    expect(isValidStudentCode(nextStudentCode(full))).toBe(true);
  });
});

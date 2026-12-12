// Model RMT (Kinard & Kozulin, 2008): pemetaan fungsi kognitif, tabel pola, dan konten Fase 1–2.
import { describe, it, expect } from 'vitest';
import rmt from '../../src/content/rmt.json';
import {
  PHASES,
  COGNITIVE_FUNCTIONS,
  functionForStep,
  meaningForStep,
  transcendence,
  functionsUsed,
  patternRows,
  TRANSCENDENCE,
} from '../../src/core/rmt.js';
import { nthTerm } from '../../src/core/sequence.js';
import { findBannedWords, findBannedSequencesInText, isBannedPair } from '../../src/core/banned.js';
import { providerIdForKey, providerFor } from '../../src/core/ai-prompt.js';

describe('RMT inti', () => {
  it('punya tiga fase berurutan', () => {
    expect(PHASES.map((p) => p.id)).toEqual([1, 2, 3]);
  });

  it('fungsi kognitif terbagi tiga level', () => {
    const levels = new Set(Object.values(COGNITIVE_FUNCTIONS).map((f) => f.level));
    expect([...levels].sort()).toEqual([1, 2, 3]);
  });

  it('setiap langkah latihan dipetakan ke fungsi kognitif dan makna', () => {
    for (const s of ['asked', 'a', 'b', 'n', 'next', 'formula', 'un', 'check', 'why', 'interpret', 'verdict', 'reason']) {
      const f = functionForStep(s);
      expect(f, s).not.toBeNull();
      expect(COGNITIVE_FUNCTIONS[f.id]).toBeDefined();
      expect(meaningForStep(s)).toBeTruthy();
    }
    expect(functionForStep('tidak-ada')).toBeNull();
  });

  it('functionsUsed unik dan urut kemunculan', () => {
    const ids = functionsUsed(['a', 'b', 'check', 'why', 'x']).map((f) => f.id);
    expect(ids).toEqual(['melabeli', 'keajegan', 'buktiLogis']);
  });

  it('transendensi berputar, termasuk indeks negatif', () => {
    expect(transcendence(0)).toBe(TRANSCENDENCE[0]);
    expect(transcendence(TRANSCENDENCE.length)).toBe(TRANSCENDENCE[0]);
    expect(transcendence(-1)).toBe(TRANSCENDENCE[TRANSCENDENCE.length - 1]);
  });

  it('patternRows: perubahan selalu = beda (hubungan fungsional satuan)', () => {
    const rows = patternRows(3, 4, 5);
    expect(rows.map((r) => r.u)).toEqual([3, 7, 11, 15, 19]);
    expect(rows[0].du).toBeNull();
    rows.slice(1).forEach((r) => {
      expect(r.du).toBe(4);
      expect(r.unit).toBe(4);
      expect(r.u).toBe(nthTerm(3, 4, r.n));
    });
  });
});

describe('konten rmt.json', () => {
  it.each(rmt.tasks.map((t) => [t.id, t]))('%s valid', (_id, t) => {
    expect(COGNITIVE_FUNCTIONS[t.fn]).toBeDefined();
    expect(t.options.length).toBeGreaterThanOrEqual(3);
    expect(new Set(t.options).size).toBe(t.options.length);
    const text = [t.prompt, t.show, t.explain, ...t.options].join(' ');
    expect(findBannedWords(text)).toEqual([]);
    expect(findBannedSequencesInText(text)).toEqual([]);
  });

  it('nilai alat Fase 2 bukan butir Tabel 2', () => {
    const { a, b } = rmt.tools;
    expect(isBannedPair(a, b)).toBe(false);
  });

  it('transendensi bebas butir Tabel 2', () => {
    expect(findBannedWords(TRANSCENDENCE.join(' '))).toEqual([]);
  });
});

describe('penyedia AI gratis', () => {
  it('mengenali key Gemini dan Groq', () => {
    expect(providerIdForKey('AIzaSyExample')).toBe('gemini');
    expect(providerIdForKey('gsk_example')).toBe('groq');
    expect(providerIdForKey('sk-or-v1-x')).toBe('openrouter');
    expect(providerIdForKey('')).toBe('free');
    expect(providerFor('AIzaX')).toMatchObject({ id: 'gemini', model: 'gemini-2.5-flash' });
  });
});

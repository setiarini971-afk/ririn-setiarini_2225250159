// Tanya JejakPola: jawaban harus benar secara matematis dan menampilkan langkah.
import { describe, it, expect } from 'vitest';
import faq from '../../src/content/faq.json';
import { answerQuestion, parseQuestion, matchFaq } from '../../src/core/ask.js';
import { findBannedSequencesInText, findBannedWords } from '../../src/core/banned.js';

const ask = (q) => answerQuestion(q, faq);

describe('membaca pertanyaan', () => {
  it('memisahkan nomor suku dari angka barisan', () => {
    expect(parseQuestion('Berapa suku ke-20 dari 3, 7, 11, 15?')).toMatchObject({ ns: [20], numbers: [3, 7, 11, 15] });
    expect(parseQuestion('U₁₂ dari 2,5,8')).toMatchObject({ ns: [12], numbers: [2, 5, 8] });
    expect(parseQuestion('a = 3, b = −4, n = 10')).toMatchObject({ a: 3, b: -4, ns: [10] });
    expect(parseQuestion('20, 17, 14, -1')).toMatchObject({ numbers: [20, 17, 14, -1] });
  });
});

describe('menjawab hitungan', () => {
  it('suku ke-n dengan langkah', () => {
    const r = ask('Berapa suku ke-20 dari 3, 7, 11, 15?');
    expect(r.kind).toBe('sequence');
    expect(r.title).toBe('Suku ke-20 adalah 79.');
    expect(r.lines).toContain('U₂₀ = 3 + (20 − 1) × 4');
    expect(r.lines.at(-1)).toBe('U₂₀ = 79');
  });

  it('barisan turun', () => {
    const r = ask('suku ke-10 dari 50, 46, 42');
    expect(r.title).toBe('Suku ke-10 adalah 14.');
    expect(r.lines).toContain('U₁₀ = 50 + (10 − 1) × (−4)');
  });

  it('rumus suku ke-n', () => {
    expect(ask('Apa rumus suku ke-n dari 5, 8, 11?').title).toBe('Rumusnya Uₙ = 3n + 2.');
    expect(ask('rumus Un untuk 2 4 6 8').title).toBe('Rumusnya Uₙ = 2n.');
  });

  it('suku berikutnya dan beda', () => {
    expect(ask('1, 7, 13, 19 berikutnya berapa?').title).toBe('Suku berikutnya adalah 25.');
    expect(ask('berapa beda 40, 35, 30').title).toBe('Bedanya −5.');
    expect(ask('9, 12, 15').title).toBe('Suku berikutnya adalah 18.');
  });

  it('a dan b ditulis langsung', () => {
    expect(ask('a = 7, b = 3, suku ke-12').title).toBe('Suku ke-12 adalah 40.');
  });

  it('soal cerita sederhana', () => {
    const r = ask('Tia menabung 10 ribu, setiap minggu bertambah 5 ribu. Berapa tabungan minggu ke-8?');
    expect(r.kind).toBe('story');
    expect(r.title).toBe('Suku ke-8 adalah 45.');
    const down = ask('Lilin tingginya 30 cm, setiap jam berkurang 2 cm. Tinggi pada jam ke-9?');
    expect(down.title).toBe('Suku ke-9 adalah 14.');
  });

  it('lompatan', () => {
    expect(ask('dari suku ke-1 ke suku ke-12 ada berapa lompatan?').title).toBe('Ada 11 lompatan.');
    expect(ask('berapa lompatan sampai suku ke-7').title).toBe('Ada 6 lompatan.');
  });

  it('bukan barisan aritmetika', () => {
    const r = ask('2, 4, 8, 16');
    expect(r.kind).toBe('not_arith');
    expect(r.lines[0]).toBe('Selisihnya: 2, 4, 8.');
  });

  it('angka kurang / nomor terlalu besar', () => {
    expect(ask('suku ke-5 dari 3').kind).toBe('need_more');
    expect(ask('suku ke-0 dari 1, 2, 3').kind).toBe('too_big');
  });
});

describe('menjawab konsep', () => {
  it.each([
    ['Apa itu beda?', 'beda'],
    ['apa itu suku', 'suku'],
    ['Kenapa dikali (n − 1)?', 'kenapa'],
    ['kenapa n-1', 'kenapa'],
    ['apa itu Un', 'un'],
    ['bagaimana rumusnya', 'rumus'],
    ['apa itu barisan aritmetika', 'barisan'],
  ])('%s', (q, id) => {
    const r = ask(q);
    expect(r.kind).toBe('faq');
    expect(r.faqId).toBe(id);
  });

  it('pertanyaan lain dijawab dengan contoh cara bertanya', () => {
    expect(ask('siapa presiden indonesia').kind).toBe('unknown');
    expect(ask('').kind).toBe('unknown');
    expect(matchFaq('halo', faq)).toBeNull();
  });

  it('isi FAQ bebas butir Tabel 2', () => {
    for (const f of faq) {
      expect(findBannedWords(f.answer)).toEqual([]);
      expect(findBannedSequencesInText(f.answer)).toEqual([]);
    }
  });
});

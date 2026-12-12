// Tes Awal & Materi: jawaban benar, saran titik mulai, dan bebas butir Tabel 2.
import { describe, it, expect } from 'vitest';
import pretest from '../../src/content/pretest.json';
import materi from '../../src/content/materi.json';
import quiz from '../../src/content/quiz.json';
import { buildQuestion } from '../../src/core/quiz.js';
import { scorePretest, recommend, SKILLS } from '../../src/core/pretest.js';
import { nthTerm, firstTerms } from '../../src/core/sequence.js';
import { findBannedRuns, findBannedWords, findBannedSequencesInText, isBannedPair } from '../../src/core/banned.js';

const clean = (a, b, text) => {
  expect(isBannedPair(a, b)).toBe(false);
  expect(findBannedRuns(firstTerms(a, b, 12))).toEqual([]);
  expect(findBannedWords(text)).toEqual([]);
  expect(findBannedSequencesInText(text)).toEqual([]);
};

describe('Tes Awal', () => {
  it.each(pretest.map((p) => [p.id, p]))('%s valid', (_id, item) => {
    const q = buildQuestion(item);
    expect(new Set(q.options).size).toBe(3);
    expect(SKILLS.map((s) => s.id)).toContain(item.skill);
    clean(item.a, item.b, item.q);
  });

  it('setiap keterampilan punya 2 soal, id tidak bentrok dengan kuis', () => {
    for (const sk of SKILLS) expect(pretest.filter((p) => p.skill === sk.id)).toHaveLength(2);
    const quizIds = new Set(quiz.map((q) => q.id));
    for (const p of pretest) expect(quizIds.has(p.id)).toBe(false);
  });

  it('skor dan saran', () => {
    const all = Object.fromEntries(pretest.map((p) => [p.id, true]));
    const full = scorePretest(pretest, all);
    expect(full.score).toBe(8);
    expect(recommend(full.bySkill).path).toBe('/kuis');

    const weakRumus = { ...all, P05: false };
    const r = scorePretest(pretest, weakRumus);
    expect(r.score).toBe(7);
    expect(r.bySkill.rumus).toEqual({ correct: 1, total: 2 });
    expect(recommend(r.bySkill).path).toBe('/contoh');

    const none = scorePretest(pretest, {});
    expect(recommend(none.bySkill).path).toBe('/materi');
  });
});

describe('Materi', () => {
  it.each(materi.map((m) => [m.id, m]))('%s valid', (_id, m) => {
    clean(m.a, m.b, `${m.text} ${m.note} ${m.story || ''}`);
    expect(m.text.split(/\s+/).length).toBeLessThanOrEqual(15); // NF4: instruksi ≤ 15 kata
  });

  it('gambar kubus 3D hanya untuk barisan naik yang muat di layar', () => {
    for (const m of materi.filter((x) => x.cubes)) {
      expect(m.a).toBeGreaterThan(0);
      expect(m.b).toBeGreaterThan(0);
      expect(nthTerm(m.a, m.b, 4)).toBeLessThanOrEqual(10);
    }
  });

  it('contoh angka pada catatan sesuai rumus', () => {
    const m6 = materi.find((m) => m.id === 'M6');
    expect(m6.note).toContain(`= ${nthTerm(m6.a, m6.b, m6.n)}.`);
    const m7 = materi.find((m) => m.id === 'M7');
    expect(m7.note).toContain(`= ${nthTerm(m7.a, m7.b, m7.n)} ribu`);
  });
});

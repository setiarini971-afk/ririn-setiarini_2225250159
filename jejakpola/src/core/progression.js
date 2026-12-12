// Aturan kemajuan level (api.md §1).
//  - Naik level (advance): 3 soal berturut-turut selesai dengan ≤ 1 petunjuk (mandiri),
//    ATAU semua soal level sudah dikerjakan (siswa tidak pernah terkunci selamanya).
//  - Tawarkan contoh terbimbing (offerExample): 2 soal terakhir sama-sama butuh petunjuk level 3.
//  - Selain itu: ulangi/lanjutkan latihan di level yang sama (repeat).

import { LEVEL_IDS } from './levels.js';

export const MASTERY_STREAK = 3;
export const MAX_HINTS_FOR_INDEPENDENT = 1;

export function isMastered(results) {
  let streak = 0;
  for (const r of results) {
    streak = r.hintsUsed <= MAX_HINTS_FOR_INDEPENDENT ? streak + 1 : 0;
    if (streak >= MASTERY_STREAK) return true;
  }
  return false;
}

/** @param levelStats {{ results: Array<{problemId, hintsUsed, maxHintLevel}>, total: number }} */
export function evaluate(levelStats) {
  const results = levelStats.results || [];
  const solved = new Set(results.map((r) => r.problemId)).size;
  const last2 = results.slice(-2);

  if (last2.length === 2 && last2.every((r) => r.maxHintLevel >= 3)) {
    return { action: 'offerExample', reason: 'Dua soal terakhir memakai petunjuk contoh mirip.' };
  }
  if (isMastered(results)) {
    return { action: 'advance', reason: `${MASTERY_STREAK} soal berturut-turut dikerjakan hampir mandiri.` };
  }
  if (levelStats.total && solved >= levelStats.total) {
    return { action: 'advance', reason: 'Semua soal di level ini sudah dikerjakan.' };
  }
  return { action: 'repeat', reason: 'Lanjutkan latihan di level ini.' };
}

export function levelState(levelId, progress, totals) {
  const results = progress.levels?.[levelId]?.results || [];
  const solved = new Set(results.map((r) => r.problemId)).size;
  const total = totals[levelId] || 0;
  return {
    solved,
    total,
    mastered: isMastered(results),
    completed: total > 0 && solved >= total,
  };
}

export function isUnlocked(levelId, progress, totals) {
  const i = LEVEL_IDS.indexOf(levelId);
  if (i <= 0) return true;
  const prev = levelState(LEVEL_IDS[i - 1], progress, totals);
  return prev.mastered || prev.completed;
}

// Level latihan berjenjang (F9). Urutan mengikuti lonjakan kesulitan yang
// diceritakan S01 (IL04): suku berikutnya → suku ke-n → rumus → cerita → menilai.

export const LEVELS = [
  { id: 'L1', name: 'Suku Berikutnya', skill: 'melanjutkan pola dengan beda', ml: 'Employing' },
  { id: 'L2', name: 'Suku ke-n', skill: 'menentukan suku ke-n dengan rumus', ml: 'Employing' },
  { id: 'L3', name: 'Rumus Suku ke-n', skill: 'menyusun rumus Uₙ dan memakainya', ml: 'Employing' },
  { id: 'L4', name: 'Soal Cerita', skill: 'mengubah cerita menjadi model matematika', ml: 'Formulating' },
  { id: 'L5', name: 'Menilai Jawaban', skill: 'menilai jawaban orang lain dan memberi alasan', ml: 'Reasoning & Interpreting' },
];

export const LEVEL_IDS = LEVELS.map((l) => l.id);

export function levelById(id) {
  return LEVELS.find((l) => l.id === id) || null;
}

/** Fading: jumlah petunjuk berkurang seiring level naik (design.md §6). */
export function maxHintsForLevel(levelId) {
  return { L1: 3, L2: 3, L3: 2, L4: 1, L5: 1 }[levelId] ?? 1;
}

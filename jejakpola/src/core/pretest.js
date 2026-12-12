// Tes Awal di aplikasi: diagnosis singkat untuk menyarankan titik mulai belajar.
// BUKAN pretest penelitian — pretest/posttest Mathematical Literacy tetap memakai Tabel 2 di kertas
// dan butirnya tidak boleh ada di aplikasi (agents.md aturan 1).
// Fungsi murni: tanpa DOM.

export const SKILLS = [
  { id: 'pola', name: 'Melanjutkan pola', path: '/materi', start: 'Materi' },
  { id: 'beda', name: 'Menentukan beda dan lompatan', path: '/istilah', start: 'Kenali Istilah' },
  { id: 'rumus', name: 'Memakai rumus suku ke-n', path: '/contoh', start: 'Contoh Terbimbing' },
  { id: 'cerita', name: 'Menyelesaikan soal cerita', path: '/latihan', start: 'Latihan L4' },
];

/**
 * Hitung skor per keterampilan.
 * @param items   butir tes (punya field skill)
 * @param answers { [id]: boolean } benar/salah
 * @returns {{ score, total, bySkill: { [skill]: { correct, total } } }}
 */
export function scorePretest(items, answers) {
  const bySkill = {};
  let score = 0;
  for (const it of items) {
    const s = (bySkill[it.skill] ||= { correct: 0, total: 0 });
    s.total++;
    if (answers[it.id]) {
      s.correct++;
      score++;
    }
  }
  return { score, total: items.length, bySkill };
}

/**
 * Saran titik mulai: keterampilan pertama (urut SKILLS) yang belum dikuasai penuh.
 * Semua benar → langsung uji diri lewat Kuis Seru.
 */
export function recommend(bySkill) {
  for (const sk of SKILLS) {
    const s = bySkill[sk.id];
    if (s && s.correct < s.total) return { skill: sk, path: sk.path, label: sk.start };
  }
  return { skill: null, path: '/kuis', label: 'Kuis Seru' };
}

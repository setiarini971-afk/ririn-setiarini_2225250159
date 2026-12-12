// Kalimat apresiasi lisan saat jawaban benar (keputusan pemilik proyek, 13 Nov 2026;
// 16 Nov 2026: ditambah "Keren!" dan "Good job!").
// Diputar bergiliran supaya tidak membosankan. Jawaban salah TIDAK diberi suara (design.md §7).

export const PRAISES = ['Keren!', 'Good job!', 'Bagus!', 'Hebat!', 'Mantap!', 'Tepat sekali!'];
export const FINISH_PRAISES = ['Keren, soal selesai!', 'Good job! Kamu berhasil!', 'Luar biasa, soal selesai!', 'Hebat, satu soal selesai!'];

/** Pilih kalimat ke-i secara bergiliran. */
export function pickPraise(i, list = PRAISES) {
  const k = ((i % list.length) + list.length) % list.length;
  return list[k];
}

/**
 * Pecah kalimat menjadi bagian per bahasa, agar "Good job!" dibaca dengan logat Inggris.
 * "Good job! Kamu berhasil!" → [{ text: 'Good job!', lang: 'en-US' }, { text: 'Kamu berhasil!', lang: 'id-ID' }]
 */
export function speechParts(text) {
  const m = /^(good job!?)\s*(.*)$/i.exec(text.trim());
  if (!m) return [{ text, lang: 'id-ID' }];
  const parts = [{ text: m[1], lang: 'en-US' }];
  if (m[2]) parts.push({ text: m[2], lang: 'id-ID' });
  return parts;
}

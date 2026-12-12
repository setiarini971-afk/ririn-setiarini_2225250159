// Butir Tabel 2 Mathematical Literacy adalah instrumen PRETEST/POSTTEST.
// Butir itu TIDAK BOLEH muncul di aplikasi (lihat agents.md aturan 1).
// Pasangan (a, b) dan kata kunci di bawah dipakai oleh scripts/check-items.js,
// unit test konten, dan generator "contoh mirip" pada petunjuk.

export const BANNED_PAIRS = [
  [6, 3], // Soal 1: kursi 6, 9, 12, 15
  [5, 2], // Soal 2: rak buku 5, +2
  [4, 3], // Soal 3: barisan 4, 7, 10, 13
  [8, 4], // Soal 4: bibit 8, +4
];

export const BANNED_WORDS = ['nina', 'rafi', 'pertunjukan', 'rak buku', 'bibit', 'penghijauan'];

export function isBannedPair(a, b) {
  return BANNED_PAIRS.some(([x, y]) => x === a && y === b);
}

/**
 * Apakah daftar suku memuat potongan butir tes? Contoh: [1, 4, 7, 10] memuat 4, 7, 10 (Soal 3).
 * Diperiksa setiap tiga suku berurutan.
 */
export function findBannedRuns(terms) {
  const found = [];
  for (let i = 0; i + 2 < terms.length; i++) {
    const [x, y, z] = [terms[i], terms[i + 1], terms[i + 2]];
    if (y - x === z - y && isBannedPair(x, y - x)) found.push(`${x}, ${y}, ${z}`);
  }
  return found;
}

/** Cari barisan angka "x, y, z, …" di dalam teks (termasuk potongan yang tumpang tindih). */
export function findBannedSequencesInText(text) {
  const found = [];
  const re = /-?\d+(?:\s*,\s*-?\d+){2,}/g;
  let m;
  while ((m = re.exec(text))) {
    const nums = m[0].split(',').map((s) => Number(s.trim()));
    found.push(...findBannedRuns(nums));
  }
  return found;
}

export function findBannedWords(text) {
  const t = text.toLowerCase();
  return BANNED_WORDS.filter((w) => t.includes(w));
}

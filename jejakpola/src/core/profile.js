// Aturan profil siswa (F16). Identitas hanya berupa kode S\d{2,3} (agents.md aturan 2).
import { hashString } from './format.js';

export const STUDENT_CODE_RE = /^S\d{2,3}$/;

export function isValidStudentCode(code) {
  return typeof code === 'string' && STUDENT_CODE_RE.test(code);
}

/** "s3" → "S03"; "S 012" → "S012"; tidak valid → null. */
export function normalizeStudentCode(raw) {
  if (raw == null) return null;
  const digits = String(raw).toUpperCase().replace(/[^0-9]/g, '');
  if (digits.length === 0 || digits.length > 3) return null;
  const code = `S${digits.padStart(2, '0')}`;
  return isValidStudentCode(code) ? code : null;
}

/** PIN guru: 4–6 angka. */
export function isValidPin(pin) {
  return typeof pin === 'string' && /^\d{4,6}$/.test(pin);
}

/** PIN tidak disimpan apa adanya, cukup hash (penghalang sederhana, bukan keamanan tinggi). */
export function hashPin(pin, salt) {
  return `${hashString(`${salt}:${pin}`).toString(16)}${hashString(`${pin}:${salt}`).toString(16)}`;
}

/** Progres kosong untuk profil baru. */
export function emptyProgress() {
  return {
    warmup: { done: false, score: null },
    terms: { done: false },
    stairs: { done: false },
    examples: { seen: [] },
    levels: {},
    effort: {},
    quiz: { plays: 0, best: 0, bestStars: 0 },
  };
}

// ---------- Nama panggilan (16 Nov 2026, permintaan pemilik proyek) ----------
// Siswa masuk dengan mengetik nama. Nama HANYA disimpan di HP untuk sapaan dan TIDAK PERNAH
// masuk ke log, ekspor, atau sinkronisasi; data penelitian tetap memakai kode S\d{2,3}
// yang dibuat otomatis (agents.md aturan 2).

export const NAME_MAX = 20;

/** Rapikan nama: buang spasi berlebih, huruf/angka/spasi/.'- saja, maks. 20 karakter. null bila kosong. */
export function normalizeName(raw) {
  if (raw == null) return null;
  const t = String(raw)
    .replace(/[^\p{L}\p{N} .'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
  return t.length ? t : null;
}

/** Bandingkan nama tanpa memedulikan huruf besar/kecil dan spasi. */
export function sameName(x, y) {
  const k = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  return k(x) === k(y) && k(x) !== '';
}

/** Kode bebas berikutnya: S01, S02, … S99, S100, … S999. null jika penuh. */
export function nextStudentCode(existing) {
  const used = new Set(existing);
  for (let i = 1; i <= 999; i++) {
    const code = `S${String(i).padStart(2, '0')}`;
    if (!used.has(code)) return code;
  }
  return null;
}

// Model pembelajaran Rigorous Mathematical Thinking (RMT) — Kinard & Kozulin (2008),
// "Rigorous Mathematical Thinking: Conceptual Formation in the Mathematics Classroom", Cambridge Univ. Press.
// Fungsi murni: tanpa DOM, bisa diuji Vitest.
//
// Pokok RMT yang dipakai aplikasi:
// 1. Tiga fase proses RMT (Bab 5): (I) Pengembangan Kognitif, (II) Konten sebagai Proses,
//    (III) Praktik Konstruksi Konseptual Kognitif.
// 2. Fungsi kognitif tiga level (Tabel 4.1): umum-kualitatif, kuantitatif-presisi, relasional-abstrak.
//    Setiap fungsi punya komponen konsep, aksi, dan motivasi; siswa diminta MENYEBUT fungsi yang dipakainya.
// 3. Alat psikologis matematika (Bab 5): tabel, garis bilangan, bidang koordinat x-y, simbol, bahasa matematika.
// 4. Mediated Learning Experience (Bab 4): intensionalitas, makna, transendensi, rasa mampu.
// 5. Rigor: bukti logis, presisi, refleksi & evaluasi diri (learning activity, Bab 3).
import { nthTerm } from './sequence.js';

export const PHASES = [
  {
    id: 1,
    name: 'Pengembangan Kognitif',
    short: 'Latih cara berpikir: melabeli, membandingkan, mencari yang tetap sama.',
  },
  {
    id: 2,
    name: 'Konten sebagai Proses',
    short: 'Temukan pola dengan alat matematika: tabel, garis bilangan, bidang koordinat.',
  },
  {
    id: 3,
    name: 'Praktik Konstruksi Konseptual',
    short: 'Pakai alat dan fungsi berpikir untuk menyusun rumus dan memecahkan soal.',
  },
];

/** Fungsi kognitif (Tabel 4.1 Kinard & Kozulin), dipilih yang relevan dengan barisan aritmetika. */
export const COGNITIVE_FUNCTIONS = {
  // Level 1 — berpikir kualitatif umum
  melabeli: { level: 1, name: 'Melabeli–memvisualkan', short: 'Memberi nama sesuai ciri pentingnya, lalu membayangkannya.' },
  membandingkan: { level: 1, name: 'Membandingkan', short: 'Mencari persamaan dan perbedaan dua hal atau lebih.' },
  sistematis: { level: 1, name: 'Mencari secara sistematis', short: 'Mencari informasi dengan teratur agar jelas dan lengkap.' },
  duaSumber: { level: 1, name: 'Memakai lebih dari satu sumber informasi', short: 'Memperhatikan dua hal atau lebih sekaligus.' },
  mengkode: { level: 1, name: 'Mengkode–mendekode', short: 'Memasukkan makna ke simbol, atau membaca makna dari simbol.' },
  // Level 2 — berpikir kuantitatif dengan presisi
  keajegan: { level: 2, name: 'Mempertahankan keajegan', short: 'Menemukan apa yang tetap sama ketika hal lain berubah.' },
  analisisIntegrasi: { level: 2, name: 'Menganalisis–mengintegrasikan', short: 'Memecah keseluruhan menjadi bagian, lalu menyatukannya lagi.' },
  generalisasi: { level: 2, name: 'Menggeneralisasi', short: 'Menyatakan aturan umum tanpa terikat contoh tertentu.' },
  presisi: { level: 2, name: 'Bersikap presisi', short: 'Fokus dan tepat dalam menghitung dan menulis.' },
  // Level 3 — berpikir relasional, logis, abstrak
  pengetahuanAwal: { level: 3, name: 'Mengaktifkan pengetahuan awal', short: 'Memanggil yang sudah kamu tahu untuk masalah baru.' },
  definisiMasalah: { level: 3, name: 'Mendefinisikan masalah', short: 'Melihat lebih dalam untuk tahu tepatnya apa yang harus dikerjakan.' },
  buktiLogis: { level: 3, name: 'Memberi bukti logis', short: 'Memberi alasan matematis yang masuk akal untuk sebuah pernyataan.' },
  hipotetis: { level: 3, name: 'Berpikir inferensial–hipotetis', short: 'Membuat dugaan, lalu mencari bukti untuk menerima atau menolaknya.' },
  proyeksi: { level: 3, name: 'Memproyeksikan hubungan', short: 'Memakai hubungan yang sudah ditemukan untuk hal yang belum terlihat.' },
  hubunganFungsional: { level: 3, name: 'Membentuk hubungan fungsional', short: 'Melihat bagaimana satu nilai berubah mengikuti nilai lain.' },
  hubunganSatuan: { level: 3, name: 'Membentuk hubungan fungsional satuan', short: 'Perubahan hasil untuk setiap kenaikan satu nomor — inilah beda.' },
  induktifDeduktif: { level: 3, name: 'Berpikir induktif–deduktif', short: 'Dari contoh ke aturan umum, lalu dari aturan ke kasus khusus.' },
};

/** Fungsi kognitif utama pada setiap jenis langkah Latihan Soal (src/core/steps.js). */
const STEP_FUNCTION = {
  asked: 'definisiMasalah',
  a: 'melabeli',
  b: 'keajegan',
  n: 'mengkode',
  next: 'proyeksi',
  formula: 'generalisasi',
  un: 'presisi',
  check: 'buktiLogis',
  why: 'buktiLogis',
  interpret: 'analisisIntegrasi',
  verdict: 'hipotetis',
  reason: 'buktiLogis',
};

/** Mediasi makna (MLE): mengapa langkah ini penting. Satu kalimat per langkah. */
const STEP_MEANING = {
  asked: 'Dengan tahu apa yang ditanya, kamu tidak sekadar mengotak-atik angka.',
  a: 'Suku pertama adalah titik awal; semua suku lain dibangun darinya.',
  b: 'Beda adalah hal yang tetap sama di setiap langkah; itulah inti pola.',
  n: 'Nomor suku menunjukkan berapa jauh kita melangkah dari awal.',
  next: 'Kamu memakai hubungan yang tetap untuk memperkirakan yang belum terlihat.',
  formula: 'Rumus adalah aturan umum: satu rumus berlaku untuk semua suku.',
  un: 'Ketelitian membuat jawabanmu bisa dipercaya.',
  check: 'Memeriksa dengan cara lain adalah bukti bahwa jawabanmu benar.',
  why: 'Menjelaskan alasan membuat pemahamanmu kuat dan tidak mudah lupa.',
  interpret: 'Angka baru bermakna setelah dikembalikan ke cerita soalnya.',
  verdict: 'Menilai jawaban orang lain melatihmu berpikir kritis.',
  reason: 'Alasan yang logis membuat pendapatmu bisa diterima.',
};

/** Mediasi transendensi (MLE): pola yang sama di luar soal. Diputar bergiliran. */
export const TRANSCENDENCE = [
  'Pola yang sama ada pada tabungan yang bertambah tetap setiap minggu.',
  'Anak tangga juga naik dengan tinggi yang sama setiap langkah.',
  'Halaman novel yang dibaca bisa bertambah tetap setiap hari.',
  'Tarif ojek yang naik tetap per kilometer juga barisan aritmetika.',
  'Jadwal minum obat setiap 8 jam membentuk pola waktu yang tetap.',
];

/** Fungsi kognitif utama sebuah langkah (null bila tidak dipetakan). */
export function functionForStep(stepId) {
  const id = STEP_FUNCTION[stepId];
  return id ? { id, ...COGNITIVE_FUNCTIONS[id] } : null;
}

export function meaningForStep(stepId) {
  return STEP_MEANING[stepId] || null;
}

export function transcendence(i) {
  const k = ((i % TRANSCENDENCE.length) + TRANSCENDENCE.length) % TRANSCENDENCE.length;
  return TRANSCENDENCE[k];
}

/** Pilihan refleksi akhir soal: fungsi-fungsi yang dipakai dalam langkah-langkah soal itu (unik, urut kemunculan). */
export function functionsUsed(stepIds) {
  const seen = new Set();
  const out = [];
  for (const s of stepIds) {
    const f = functionForStep(s);
    if (f && !seen.has(f.id)) {
      seen.add(f.id);
      out.push(f);
    }
  }
  return out;
}

/**
 * Tabel pola (alat psikologis "tabel", Bab 5): baris n, Uₙ, perubahan Uₙ (ΔU), dan hubungan satuan ΔU/Δn.
 * Dari tabel ini siswa menemukan bahwa ΔU/Δn SELALU sama = beda (keajegan), seperti contoh y = 3x + 4 di buku.
 */
export function patternRows(a, b, count) {
  const rows = [];
  for (let n = 1; n <= count; n++) {
    const u = nthTerm(a, b, n);
    const prev = n > 1 ? rows[n - 2].u : null;
    rows.push({ n, u, du: prev === null ? null : u - prev, unit: prev === null ? null : (u - prev) / 1 });
  }
  return rows;
}

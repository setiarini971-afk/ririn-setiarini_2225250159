# Task — JejakPola (per tahap ADDIE)

Legenda: `[ ]` belum · `[x]` selesai · **P0** wajib MVP · **P1** penting · **P2** opsional

## A — Analysis
- [x] Menyusun pedoman wawancara CLT (K, IL, EL, GL, DS)
- [x] Wawancara informan S01 (06 Nov 2026)
- [x] Menyusun instrumen Mathematical Literacy (Tabel 2, skor maks. 24)
- [ ] **Wawancara informan S02** (variasi kemampuan berbeda dari S01)
- [ ] Merapikan inkonsistensi dokumen wawancara: bagian J menyebut "siswa kelas VIII", sedangkan informan adalah kelas IX
- [ ] Validasi isi pedoman wawancara oleh 2–3 ahli (bagian I pedoman)
- [x] Wawancara perangkat Android ronde 1 (entry-level, kadang online, HP bergantian, APK via WA/Drive)
- [x] Wawancara perangkat ronde 2: Google Sheets (Apps Script), Android 8+, potret saja
- [ ] Siapkan akun Google peneliti + Spreadsheet `JejakPola-Logs` (sheet `logs`, `meta`)
- [ ] Meminjam 1 HP entry-level (RAM 2 GB) sebagai perangkat uji acuan

## D — Design
- [x] PRD, design, architecture, api, agents, README (draf 0.1)
- [ ] Menyusun bank soal L1–L5 (≥ 8 soal per level), **bebas butir Tabel 2**
- [ ] Menyusun 4 contoh terbimbing dan soal kembarnya (untuk petunjuk level 3)
- [ ] Menulis isi kartu istilah (suku, beda, suku ke-n, Uₙ)
- [ ] Wireframe semua layar S0–S11 (kertas/Figma), lalu uji baca pada 1 siswa non-informan
- [ ] Matriks penelusuran: Fitur ↔ kode temuan ↔ indikator ML ↔ cara uji

## D — Development

### Sprint 0 — Fondasi
- [ ] Inisialisasi Vite + struktur folder sesuai architecture.md §3
- [ ] Pasang Vitest, ESLint, dan skrip `check:items`
- [ ] Tambahkan Capacitor + platform Android (`minSdkVersion 26`, potret terkunci); jalankan "Hello" di HP
- [ ] `tokens.css` (warna semantik) dan `base.css`

### Sprint 1 — Logika inti (P0)
- [ ] `sequence.js` + test (nthTerm, commonDifference, generalFormula, jumps)
- [ ] `checker.js` + test untuk setiap `errorType` (terutama N_INSTEAD_OF_N_MINUS_1)
- [ ] `hints.js` + aturan *fading*
- [ ] `progression.js` + test

### Sprint 2 — Layar dasar (P0)
- [ ] Router + store
- [ ] Multi-profil + PIN guru (F16); S0 Pilih Siswa, S1 Beranda dengan "Ganti siswa"
- [ ] S2 Pemanasan Prasyarat (F1)
- [ ] S3 Kenali Istilah (F2) + `GlossaryChip` (F11)

### Sprint 3 — Visual (P0)
- [ ] `stairs2d.js` (SVG) terlebih dahulu sebagai acuan
- [ ] `stairs3d.js` (three.js, InstancedMesh, render-on-demand)
- [ ] `perf-probe.js` + Mode Ringan otomatis (F13)
- [ ] S4 Tangga Pola + pertanyaan penutup

### Sprint 4 — Belajar dan latihan (P0)
- [ ] S5 Contoh Terbimbing (F4)
- [ ] S6 Pilih Level, S7 Pemandu Rumus + `SlotInput` + `HintSheet` (F5, F6, F9)

### Sprint 5 — Penalaran dan data (P1)
- [ ] S8 Cek dengan Pola (F7), S9 Mengapa? (F8)
- [ ] Soal Literasi Konteks L4–L5 (F10)
- [ ] `log-repo.js` (IndexedDB) + ekspor JSON/CSV + PIN guru (F12)
- [ ] S10 Ringkasan, S11 Pengaturan
- [ ] (P2) Skala usaha mental 1–9 (F14)

### Sprint 6 — Rilis uji
- [ ] `server/apps-script/Code.gs` (doPost/doGet, token, LockService, idempoten) + deploy Web App
- [ ] `sync.js` memakai CapacitorHttp + status sinkronisasi di Pengaturan (F15)
- [ ] Uji di HP entry-level RAM 2 GB (fps, memori, waktu buka < 4 detik, APK < 15 MB)
- [ ] Buat keystore dan simpan cadangannya; build APK *release signed*
- [ ] Panduan instal APK bergambar untuk siswa/guru (F17)
- [ ] Validasi ahli materi, media, dan desain pembelajaran

## I — Implementation
- [ ] Uji coba one-to-one (2–3 siswa) + observasi + wawancara singkat
- [ ] Revisi berdasarkan temuan
- [ ] Uji kelompok kecil
- [ ] Pretest ML (Tabel 2) → pemakaian aplikasi → posttest ML

## E — Evaluation
- [ ] Analisis skor pretest–posttest per indikator ML
- [ ] Analisis log: petunjuk per level, errorType yang dominan, pemakaian 3D/2D
- [ ] Wawancara pasca-pakai (EL/GL) + matriks konfirmasi/ketidaksesuaian
- [ ] Laporan jejak keputusan ADDIE (temuan → fitur → hasil uji)

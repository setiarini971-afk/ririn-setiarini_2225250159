# PRD — JejakPola
### Aplikasi Android Belajar Pola Bilangan Aritmetika Berbasis Pengelolaan Cognitive Load

| Atribut | Isi |
|---|---|
| Versi dokumen | 0.1 (draf, tahap ADDIE **Analysis → Design**) |
| Tanggal | 13 November 2026 |
| Pemilik produk | Mahasiswa Pendidikan Matematika (mata kuliah Algoritma dan Pemrograman) |
| Sasaran pengguna | Siswa SMP kelas VIII |
| Materi | Pola Bilangan, khususnya barisan aritmetika (beda, suku ke-n, Uₙ = a + (n − 1)b) |
| Kemampuan target | *Mathematical Literacy* (4 proses: Reasoning, Formulating, Employing, Interpreting) |
| Platform | Android (hybrid web + Capacitor), ilustrasi 3D dengan three.js |
| Status | Menunggu wawancara spesifikasi perangkat Android (lihat §11) |

---

## 1. Latar belakang

Pada tahap Analysis ADDIE, wawancara semiterstruktur dilakukan pada 06 November 2026 dengan informan **S01** (siswa kelas IX yang mempelajari pola bilangan di kelas VIII), selama 30 menit dan dengan persetujuan perekaman. Wawancara mengikuti kerangka Cognitive Load Theory (CLT): *intrinsic*, *extraneous*, dan *germane load*.

Ringkasan temuan:

| Kode | Temuan dari S01 | Jenis beban |
|---|---|---|
| K01, K03 | Ingat pola dari angka berurutan; **ragu menentukan rumus suku ke-n** | Konteks / IL |
| IL01, IL05 | Bingung **memilih rumus** dan **memasukkan angka ke dalam rumus** | IL |
| IL02 | Langkahnya: lihat angka → cari selisih → tentukan rumus; **sering lupa langkah berikutnya** | IL (interaktivitas unsur) |
| IL03 | Prasyarat: penjumlahan/pengurangan untuk mencari selisih | IL (prasyarat) |
| IL04 | Mencari suku berikutnya mudah; **kesulitan melonjak saat diminta U₁₀ / Uₙ** | IL |
| EL01 | Bingung oleh **simbol/rumus yang belum dipahami** | EL |
| EL02 | Terbantu oleh **gambar, tabel, contoh soal** | EL (positif) |
| EL03, DS03 | **Terlalu banyak tulisan/gambar/animasi tidak relevan** mengganggu fokus | EL |
| EL04 | Penjelasan terlalu cepat membuat kurang paham; suka **perlahan dan berurutan** | EL (tempo) |
| EL05 | Soal cerita tidak terlalu sulit; strategi: **baca dulu apa yang ditanyakan** | EL (rendah) |
| GL01 | Paham lewat **contoh soal yang dikerjakan sambil ditulis** | GL |
| GL02 | Memeriksa jawaban dengan **melihat kembali pola** dan menghitung ulang | GL |
| GL03 | Terbantu **petunjuk langkah demi langkah** dan **contoh yang hampir sama** | GL |
| GL04 | Bisa menjelaskan ke orang lain, tetapi masih perlu melihat catatan | GL |
| GL05 | Transfer: membandingkan dengan contoh sebelumnya; jika bingung membaca ulang | GL |
| DS01 | Perlu contoh soal, penjelasan rumus, latihan soal | Desain |
| DS02 | **Mencari beda dan rumus suku ke-n dijelaskan perlahan**; setelah paham, latihan mandiri | Desain |

Instrumen Mathematical Literacy (Tabel 2) memperlihatkan miskonsepsi kunci yang diukur: **menghitung n kali penambahan, padahal seharusnya (n − 1) kali** (Soal 4: 8 + 10 × 4 = 48, padahal benar 44).

## 2. Rumusan masalah

Siswa umumnya bisa melanjutkan pola, tetapi kesulitan ketika harus **menggeneralisasi** (menentukan Uₙ). Ada tiga penyebab:
1. Banyak unsur yang harus diolah sekaligus: a, b, n, rumus, dan substitusi (*intrinsic*).
2. Simbol muncul tanpa makna yang konkret, dan tempo penjelasan terlalu cepat (*extraneous*).
3. Jalur dari contoh yang dikerjakan menuju latihan mandiri kurang terstruktur (*germane*).

## 3. Tujuan produk

| ID | Tujuan | Indikator keberhasilan (diuji pada tahap Implementation/Evaluation) |
|---|---|---|
| G1 | Menurunkan *intrinsic load* dengan memecah tugas menjadi langkah dan menyediakan prasyarat | Siswa menyelesaikan soal Uₙ tanpa melewatkan langkah (log langkah) |
| G2 | Meminimalkan *extraneous load* lewat tampilan sederhana, tempo yang diatur siswa, dan glosarium simbol di tempat | Skor kejelasan tampilan pada wawancara uji coba; jumlah ketukan glosarium menurun seiring waktu |
| G3 | Mengoptimalkan *germane processing* melalui contoh yang dikerjakan → petunjuk yang memudar → latihan mandiri → transfer konteks | Jumlah petunjuk per soal menurun antarlevel |
| G4 | Meningkatkan Mathematical Literacy | Kenaikan skor pretest–posttest menurut Tabel 2 (maks. 24) |
| G5 | Menghasilkan jejak data untuk evaluasi ADDIE | Data log dapat diekspor ke JSON/CSV tanpa identitas siswa |

**Bukan tujuan (non-goals) untuk MVP:** login daring, papan peringkat kompetitif, materi selain pola bilangan aritmetika, chat AI, dan barisan geometri.

## 4. Persona

**Persona utama — "Siswa kelas VIII" (berdasarkan S01)**
- Belajar dari penjelasan guru di papan tulis, lalu mencatat.
- Menyukai tabel, gambar, dan contoh; mudah terdistraksi oleh tulisan panjang dan animasi tidak relevan.
- Butuh tempo pelan dan urutan yang jelas; sering lupa langkah berikutnya.
- Strategi memeriksa jawaban: melihat ulang pola.

**Persona sekunder — Guru / peneliti**
- Membutuhkan ringkasan kemajuan dan ekspor data untuk analisis ADDIE (tanpa nama siswa, hanya kode).

> ⚠️ **Keterbatasan data:** Temuan baru berasal dari **satu** informan (S01). Pedoman wawancara mensyaratkan minimal 2 informan dengan variasi kemampuan. Persona dan fitur di atas bersifat sementara dan perlu dikonfirmasi oleh informan S02 sebelum tahap Design dikunci.

## 5. Prinsip desain berbasis CLT

| Prinsip | Penerapan di JejakPola | Bukti temuan |
|---|---|---|
| Segmentasi | Satu langkah per layar; tombol **Lanjut** dikendalikan siswa | IL02, EL04, DS02 |
| *Pre-training* | Kenalkan istilah *suku*, *beda*, *suku ke-n* sebelum rumus | EL01, IL03 |
| *Worked example* → *completion* → mandiri | Contoh lengkap → soal dengan bagian kosong → soal mandiri | GL01, GL03, DS02 |
| *Fading* | Petunjuk bertingkat (3 level), berkurang seiring level naik | GL03 |
| Kontiguitas spasial | Angka, tabel, dan visual 3D diletakkan berdekatan dan diberi warna yang sama untuk a, b, n | EL02 |
| Koherensi | Tanpa hiasan, maskot, atau animasi dekoratif; 3D hanya bila menjelaskan struktur | EL03, DS03 |
| *Signaling* | Penanda warna yang konsisten: a = biru, b = oranye, n = ungu | EL01, IL05 |
| *Self-explanation* | Pertanyaan "Mengapa (n − 1)?" berupa pilihan alasan | GL02, GL04 |
| *Variability* untuk transfer | Konteks bervariasi (kursi, rak, tanaman, tangga, tabungan) | GL05 |

## 6. Ruang lingkup fitur (MVP)

| ID | Fitur | Deskripsi | Bukti temuan | Prioritas |
|---|---|---|---|---|
| F1 | **Pemanasan Prasyarat** | 5 soal singkat penjumlahan/pengurangan dan selisih; jika gagal, tampil ulasan singkat | IL03 | P0 |
| F2 | **Kenali Istilah** | Kartu pengenalan *suku*, *beda*, *suku ke-n*; simbol diberi makna konkret | EL01 | P0 |
| F3 | **Tangga Pola 3D** | Visual three.js: tumpukan kubus per suku; lompatan (beda) disorot; penghitung "berapa lompatan dari suku ke-1 ke suku ke-n = n − 1" | IL04, Soal 4 | P0 |
| F4 | **Contoh Terbimbing** | *Worked example* langkah demi langkah dengan tempo diatur siswa dan tombol ulang | GL01, EL04 | P0 |
| F5 | **Pemandu Rumus** | Wizard 4 langkah: (1) apa yang ditanyakan, (2) tentukan a, (3) tentukan b, (4) tentukan n → substitusi ke slot berwarna Uₙ = a + (n − 1)b | IL01, IL02, IL05, EL05 | P0 |
| F6 | **Petunjuk Bertingkat** | Petunjuk 1: arah; petunjuk 2: langkah parsial; petunjuk 3: contoh hampir sama. Dicatat ke log | GL03 | P0 |
| F7 | **Cek dengan Pola** | Setelah menjawab, siswa memverifikasi dengan memperpanjang tabel pola | GL02 | P1 |
| F8 | **Mengapa?** | Pertanyaan *self-explanation* pilihan ganda setelah soal kunci | GL04 | P1 |
| F9 | **Latihan Berjenjang** | 5 level: L1 suku berikutnya → L2 suku ke-n kecil → L3 rumus Uₙ → L4 soal kontekstual → L5 menilai jawaban orang lain | IL04, DS02 | P0 |
| F10 | **Literasi Konteks** | Soal cerita yang dipetakan ke 4 proses Mathematical Literacy, dengan penanda "Yang diketahui / Yang ditanyakan" | GL05, EL05 | P1 |
| F11 | **Glosarium di Tempat** | Ketuk simbol (a, b, n, Uₙ) → tooltip satu kalimat | EL01 | P0 |
| F12 | **Ringkasan Kemajuan & Ekspor** | Ringkasan per level; ekspor log anonim JSON/CSV untuk peneliti | G5 | P1 |
| F13 | **Mode Ringan** | Matikan 3D → visual 2D (SVG) untuk perangkat lemah | EL03, kinerja | P0 |
| F14 | Skala usaha mental (opsional) | Skala 1–9 setelah set soal, untuk triangulasi | Evaluasi ADDIE | P2 |

## 7. Alur pengguna utama

```
Buka aplikasi → Masukkan kode siswa (S01, …) → Pemanasan Prasyarat (F1)
  → Kenali Istilah (F2) → Tangga Pola 3D (F3)
  → Contoh Terbimbing (F4) → Latihan L1 … L5 (F9) dengan Pemandu Rumus (F5) + Petunjuk (F6)
  → Cek dengan Pola (F7) → Mengapa? (F8) → Literasi Konteks (F10) → Ringkasan (F12)
```

## 8. Keterkaitan dengan Mathematical Literacy

| Proses ML (Tabel 2) | Aktivitas di aplikasi | Contoh konteks latihan (BUKAN butir tes) |
|---|---|---|
| Reasoning | L5: membandingkan dua klaim dan memilih alasan | Tumpukan kaleng di toko: 4, 7, 10, … klaim suku ke-8 |
| Formulating | F10: mengisi "Diketahui/Ditanya" lalu menyusun model | Tabungan mingguan bertambah tetap |
| Employing | F5 + L3: menentukan rumus Uₙ dan menghitung | Barisan angka murni |
| Interpreting | L5: mencari letak kesalahan (n vs n − 1) dan menafsirkan hasil | Anak tangga, jadwal latihan lari |

> 🚫 **Aturan penting:** Butir Soal 1–4 pada Tabel 2 (kursi pertunjukan 6, 9, 12, …; rak buku 5 + 2; barisan 4, 7, 10, …; bibit 8 + 4) adalah **instrumen pretest/posttest** dan **TIDAK BOLEH** dipakai sebagai soal latihan di aplikasi, agar hasil posttest tidak terkontaminasi. Gunakan konteks dan angka yang berbeda.

## 9. Kebutuhan nonfungsional

| ID | Kebutuhan |
|---|---|
| NF1 | Berjalan **offline** penuh setelah instalasi; internet hanya untuk sinkronisasi opsional (F15) |
| NF2 | 3D ≥ 30 fps pada perangkat sasaran; turun otomatis ke Mode Ringan bila < 20 fps |
| NF3 | Ukuran APK target < 15 MB |
| NF4 | Bahasa Indonesia baku sederhana; satu kalimat instruksi ≤ 15 kata |
| NF5 | Target sentuh ≥ 48 dp; kontras teks memenuhi WCAG AA |
| NF6 | Privasi: tanpa nama, foto, lokasi, atau ID perangkat; hanya kode siswa |
| NF7 | Tanpa iklan; izin hanya INTERNET (untuk sinkronisasi) dan berbagi berkas ekspor |
| NF8 | Berjalan lancar di HP RAM 2 GB: waktu buka < 4 detik, memori WebView < 250 MB |

## 10. Rencana evaluasi (ADDIE)

| Tahap | Kegiatan | Instrumen |
|---|---|---|
| Development | Validasi ahli materi, ahli media, dan ahli CLT | Lembar validasi, Aiken's V (deskriptif) |
| Implementation | Uji coba one-to-one (2–3 siswa) → kelompok kecil → lapangan | Observasi, log aplikasi |
| Evaluation | Pretest–posttest ML (Tabel 2, skor maks. 24) dan wawancara pasca-pakai | Tabel 2, pedoman wawancara |

Setiap fitur diuji sesuai matriks bagian H pada pedoman wawancara (misalnya F3: "Minta siswa menjelaskan mengapa n − 1 setelah memakai Tangga Pola").

## 11. Hasil wawancara perangkat Android (13 Nov 2026, ronde 1)

| Topik | Jawaban | Konsekuensi desain |
|---|---|---|
| Kelas HP siswa | **Entry-level, RAM 2–3 GB** | Anggaran 3D ketat (lihat architecture.md §6); APK < 15 MB; uji wajib di HP kelas ini |
| Internet | **Kadang online** | *Offline-first*; sinkronisasi log **opsional** saat ada internet (F15) |
| Pola pemakaian | **HP dipakai bergantian** | **Multi-profil** dengan kode siswa, tombol "Ganti siswa", data terpisah per kode (F16) |
| Distribusi | **File APK lewat WA/Drive** | APK *release* bertanda tangan, panduan instal *sideload*, nomor versi tampil di Pengaturan (F17) |

Fitur tambahan dari wawancara perangkat:

| ID | Fitur | Prioritas |
|---|---|---|
| F15 | Sinkronisasi log saat online (antrian lokal → unggah saat ada koneksi) | P1 |
| F16 | Multi-profil: daftar kode siswa di satu HP, ganti siswa, PIN guru untuk menambah/menghapus profil | P0 |
| F17 | Info versi + panduan instal APK (dokumen terpisah untuk siswa/guru) | P1 |

### Ronde 2

| Topik | Jawaban | Konsekuensi desain |
|---|---|---|
| Backend sinkronisasi | **Google Sheets lewat Google Apps Script** | Tanpa server berbayar; satu baris per event; langsung siap dianalisis |
| Android minimum | **Android 8 (API 26)** | `minSdkVersion 26`; WebGL diuji di WebView bawaan; Mode 2D menjadi cadangan |
| Orientasi | **Potret saja** | Dikunci potret di `AndroidManifest`; Tangga Pola didesain untuk lebar 360 dp |

### Pertanyaan yang masih terbuka
- [ ] Data informan S02 untuk mengonfirmasi persona
- [ ] Siapa pemegang akun Google untuk Spreadsheet penelitian (sebaiknya akun peneliti/kampus, bukan akun pribadi siswa)

## 12. Risiko

| Risiko | Mitigasi |
|---|---|
| 3D menambah *extraneous load* | 3D hanya di F3, tanpa rotasi otomatis, kamera terkunci default, bisa dimatikan (F13) |
| Perangkat siswa lemah | Mode Ringan 2D, deteksi fps, *lazy-load* three.js |
| Temuan hanya dari 1 informan | Wawancara S02 sebelum desain dikunci |
| Kontaminasi butir tes | Larangan eksplisit di `agents.md` dan pemeriksaan pada daftar tugas |

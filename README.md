# JejakPola

Aplikasi Android untuk belajar **Pola Bilangan Aritmetika** (SMP kelas VIII). Rancangannya mengelola *cognitive load* siswa dan bertujuan meningkatkan **Mathematical Literacy**. Aplikasi ini dikembangkan dengan model **ADDIE** sebagai proyek mata kuliah Algoritma dan Pemrograman (*vibe coding*).

> Status: **Dokumentasi tahap Analysis → Design.** Kode belum dibuat. Spesifikasi perangkat menunggu hasil wawancara (lihat [prd.md §11](prd.md)).

## Ringkasnya

Hasil wawancara menunjukkan siswa bisa melanjutkan pola angka, tetapi bingung ketika harus **menentukan rumus suku ke-n** dan **memasukkan angka ke rumus**. Mereka juga mudah lupa langkah berikutnya. Karena itu JejakPola:

- memecah soal menjadi **satu langkah per layar** dengan tempo yang diatur siswa,
- memakai **contoh terbimbing → petunjuk bertingkat yang memudar → latihan mandiri**,
- memvisualkan "**ada n − 1 lompatan dari suku ke-1 ke suku ke-n**" lewat **Tangga Pola 3D** (three.js),
- menjaga tampilan tetap **sederhana**: tanpa animasi dekoratif dan tanpa teks panjang.

## Dokumen proyek

| File | Isi |
|---|---|
| [prd.md](prd.md) | Kebutuhan produk, temuan wawancara, fitur, dan evaluasi |
| [design.md](design.md) | Desain UI/UX, sistem visual, layar, dan aturan 3D |
| [architecture.md](architecture.md) | Arsitektur teknis, struktur folder, dan alur data |
| [api.md](api.md) | Kontrak modul internal, skema data, dan format ekspor |
| [task.md](task.md) | Daftar tugas per tahap ADDIE |
| [agents.md](agents.md) | Aturan untuk AI coding agent (vibe coding) |

## Teknologi (rencana)

- **Vite + JavaScript (ES Modules)** untuk logika dan antarmuka
- **three.js** untuk ilustrasi 3D (Tangga Pola)
- **Capacitor** untuk membungkus aplikasi web menjadi APK Android
- Penyimpanan lokal (**Capacitor Preferences + IndexedDB**), *offline-first*
- Sinkronisasi log opsional ke **Google Sheets** (Google Apps Script) saat ada internet

**Perangkat sasaran:** Android 8+, HP entry-level RAM 2–3 GB, potret, satu HP dipakai bergantian oleh beberapa siswa (multi-profil), APK dibagikan lewat WA/Drive.

## Menjalankan (setelah kode tersedia)

```bash
npm install
npm run dev            # pratinjau di browser (gunakan DevTools mode mobile 360×800)
npm test               # unit test logika barisan
npm run build          # build web ke /dist
npx cap sync android   # salin build ke proyek Android
npx cap open android   # buka di Android Studio → Run / Build APK
```

Prasyarat: Node.js LTS, Android Studio (dengan SDK dan JDK bawaan), dan HP Android dengan *USB debugging* aktif.

## Etika dan privasi data

- Siswa hanya diidentifikasi dengan **kode** (S01, S02, …), tanpa nama.
- **Jangan** memasukkan transkrip berisi nama, foto, atau rekaman informan ke repositori ini atau ke prompt AI.
- Butir soal pada *Tabel 2 Mathematical Literacy* adalah instrumen pretest/posttest dan **tidak boleh** ada di dalam aplikasi.

## Lisensi

Untuk keperluan akademik. Tentukan lisensi sebelum dipublikasikan.

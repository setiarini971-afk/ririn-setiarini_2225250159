# agents.md — Panduan untuk AI Coding Agent

Dokumen ini dibaca oleh AI (Claude Code, Copilot, dan sejenisnya) sebelum menulis kode JejakPola. Ikuti aturan di sini lebih dulu daripada kebiasaan umum.

## 1. Konteks singkat

- Aplikasi: **JejakPola**, aplikasi Android belajar barisan aritmetika untuk siswa SMP kelas VIII.
- Landasan: **Cognitive Load Theory**. Setiap fitur harus bisa ditelusuri ke kode temuan wawancara (K, IL, EL, GL, DS) di [prd.md](prd.md).
- Tujuan akhir: meningkatkan **Mathematical Literacy** (Reasoning, Formulating, Employing, Interpreting).
- Stack: Vite + JavaScript ES Modules + three.js + Capacitor (Android). Lihat [architecture.md](architecture.md).

## 2. Aturan wajib (jangan dilanggar)

1. **Larangan butir tes.** Jangan pernah memakai soal Tabel 2 di aplikasi, baik konteksnya maupun angkanya:
   - kursi 6, 9, 12, 15 (Nina/Rafi)
   - rak buku 5 dan +2, tingkat ke-9
   - barisan 4, 7, 10, 13, suku ke-15
   - bibit 8 dan +4, bulan ke-10 (48/44)

   Jalankan `npm run check:items` sebelum commit.
2. **Privasi.** Jangan menyimpan nama, foto, lokasi, ID perangkat, atau izin kamera/mikrofon. Identitas hanya berupa kode `S\d{2,3}`.
   - *Pengecualian (keputusan pemilik proyek, 16 Nov 2026):* siswa masuk dengan **nama panggilan**. Nama hanya disimpan lokal (`profiles:names`) untuk sapaan, dan **tidak boleh** masuk ke log, ekspor, sinkronisasi, atau AI. Data penelitian tetap memakai kode otomatis `S\d{2,3}`.
3. **Offline-first.** Semua fitur belajar harus berjalan tanpa internet. Satu-satunya akses jaringan yang diizinkan adalah `src/data/sync.js` (unggah log, cek versi — ke **Supabase** sejak 16 Nov 2026, menggantikan Google Sheets; skema di `jejakpola/server/supabase/schema.sql`, aplikasi hanya boleh INSERT log). Tidak boleh ada CDN saat runtime, analitik pihak ketiga, atau iklan. Semua aset dibundel.
   - *Pengecualian (keputusan pemilik proyek, 16 Nov 2026):* `src/data/ai.js` boleh memanggil API DeepSeek untuk Tanya JejakPola, **hanya** jika guru memasang API key di Area guru. Key disimpan di perangkat, tidak pernah ditulis di kode. Yang dikirim hanya teks pertanyaan (nama sudah dihapus). Hitungan barisan tetap dijawab lokal (`src/core/ask.js`), dan semua fitur lain tetap offline.
   - *Tambahan (1 Des 2026):* boleh memakai DeepSeek **gratis lewat OpenRouter** (key `sk-or-`) dan **key bawaan** dari `jejakpola/.env.local` (`VITE_AI_KEY`) agar AI aktif di semua perangkat. Key bawaan ikut terbundel di link publik, jadi **wajib key gratis tanpa saldo**. `.env.local` tidak boleh diunggah ke GitHub.
   - *Tambahan (1 Des 2026):* bila **tidak ada key**, Tanya JejakPola memakai **AI gratis tanpa key** (Pollinations Classic, `text.pollinations.ai/openai`, model `openai-fast`, bukan DeepSeek). Batas: jeda 45 detik & ± 100 jawaban/hari per alamat internet. Tidak boleh mengirim key apa pun ke layanan ini.
   - *Tambahan (7 Des 2026, tugas dosen):* key **gratis** dari **Google Gemini** (`AIza…`, model `gemini-2.5-flash`) atau **Groq** (`gsk_…`) juga diizinkan; penyedia dikenali dari awalan key (`src/core/ai-prompt.js`). Rekomendasi: Gemini.
12. **Model pembelajaran RMT** (Kinard & Kozulin, 2008). Jalur belajar dibagi 3 fase (lihat [jejakpola/RMT.md](jejakpola/RMT.md)); fungsi kognitif & mediasi makna ada di `src/core/rmt.js`.
10. **Perangkat sasaran: HP entry-level RAM 2–3 GB.** Patuhi anggaran 3D di architecture.md §6. Jangan menambah dependensi besar tanpa alasan.
11. **Multi-profil.** Semua data progres dan log harus dikunci per `studentCode` aktif, karena satu HP dipakai bergantian.
4. **Satu langkah per layar.** Satu layar hanya boleh berisi satu instruksi utama. Jangan menggabungkan "tentukan a, b, dan n" dalam satu input.
5. **Tidak ada auto-advance.** Perpindahan langkah hanya terjadi lewat tombol yang diketuk siswa (EL04).
6. **3D harus bermakna.** three.js hanya dipakai jika visualnya menjelaskan struktur barisan. Ketentuannya: tanpa partikel/latar dekoratif, tanpa rotasi otomatis, dan selalu ada padanan 2D (Mode Ringan).
7. **Warna semantik tetap:** a = biru, b = oranye, n = ungu, Uₙ = hijau. Gunakan token dari `src/ui/tokens.css`; jangan menulis kode heks langsung.
8. **Bahasa UI:** Bahasa Indonesia sederhana, kalimat instruksi ≤ 15 kata, dan sapaan "kamu". Hindari istilah *intrinsic/extraneous/germane* di UI.
9. **Matematika harus benar.** Semua perhitungan barisan lewat `src/core/sequence.js` dan diuji. Rumus: `Uₙ = a + (n − 1)b`.

## 3. Konvensi kode

- JavaScript modern (ES2020+), modul ESM, tanpa framework UI (DOM murni plus komponen fungsi kecil). Tujuannya agar mudah dipahami mahasiswa.
- Nama file `kebab-case.js`; nama fungsi `camelCase`. Komentar dalam Bahasa Indonesia untuk logika pedagogis.
- Logika murni (`src/core/`) **tidak boleh** menyentuh DOM, three.js, atau Capacitor, supaya bisa diuji dengan Vitest.
- Konten soal berada di `src/content/*.json`, tidak ditulis langsung di kode.
- three.js di-*import* secara dinamis (`await import('three')`) hanya di layar Tangga Pola. Bebaskan memori (`dispose()`) saat layar ditutup.

## 4. Perintah

```bash
npm run dev           # server dev
npm test              # vitest (wajib lulus)
npm run lint          # eslint
npm run check:items   # memindai src/content agar bebas butir Tabel 2
npm run build && npx cap sync android
```

## 5. Definition of Done untuk setiap fitur

- [ ] Ditautkan ke ID fitur (F1–F14) dan kode temuan di commit/PR
- [ ] Unit test untuk logika baru di `src/core/`
- [ ] Diuji pada viewport 360×800 dan di HP Android sungguhan / emulator
- [ ] Event log dikirim sesuai [api.md](api.md) §4
- [ ] Tidak menambah teks/animasi di luar spesifikasi [design.md](design.md)
- [ ] `check:items` dan `lint` lulus

## 6. Cara bekerja dengan pemilik proyek

- Pemilik proyek adalah mahasiswa Pendidikan Matematika, bukan programmer profesional. Jelaskan perubahan dengan singkat dan tanpa jargon.
- Bila keputusan pedagogis tidak jelas, **tanyakan**, jangan menebak. Keputusan teknis kecil boleh diambil sendiri, asalkan dicatat.
- Kerjakan dalam potongan kecil sesuai [task.md](task.md) dan centang tugas yang selesai.

# Arsitektur — JejakPola

## 1. Gambaran umum

```
┌──────────────────────── APK Android (Capacitor) ───────────────────────┐
│  WebView                                                               │
│  ┌─────────────────────────────────────────────────────────────────┐  │
│  │  UI Layer (src/ui, src/screens)  — DOM murni, satu langkah/layar │  │
│  │        │                     │                                   │  │
│  │        ▼                     ▼                                   │  │
│  │  Router & State        Viz Layer (src/viz)                       │  │
│  │  (src/app)             ├─ stairs3d.js  (three.js, lazy-load)     │  │
│  │        │               └─ stairs2d.js  (SVG, Mode Ringan)        │  │
│  │        ▼                                                         │  │
│  │  Core / Domain (src/core) — logika murni, teruji                 │  │
│  │  ├─ sequence.js   (barisan aritmetika)                           │  │
│  │  ├─ checker.js    (cek jawaban + diagnosis kesalahan)            │  │
│  │  ├─ hints.js      (petunjuk bertingkat + fading)                 │  │
│  │  └─ progression.js(aturan naik level)                            │  │
│  │        │                                                         │  │
│  │        ▼                                                         │  │
│  │  Data Layer (src/data)                                           │  │
│  │  ├─ content-repo.js  ← src/content/*.json (soal, contoh, istilah)│  │
│  │  ├─ progress-repo.js → Capacitor Preferences                     │  │
│  │  └─ log-repo.js      → IndexedDB → ekspor JSON/CSV (Filesystem+Share)│
│  └─────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
        Tanpa backend pada MVP — semuanya offline.
```

## 2. Alasan pemilihan teknologi

| Keputusan | Alasan |
|---|---|
| Hybrid web + **Capacitor**, bukan Kotlin native | three.js berjalan di web; satu basis kode; mudah di-*vibe code* dan diuji di browser |
| **JavaScript tanpa framework UI** | Kurva belajar rendah untuk mahasiswa; bundle kecil; UI-nya memang sederhana (satu langkah per layar) |
| **Vite** | Dev server cepat dan *code-splitting* otomatis untuk three.js |
| **three.js** di-*lazy-load* | three.js hanya dibutuhkan di F3 sehingga waktu buka aplikasi tetap cepat |
| **Preferences + IndexedDB** | Progres kecil (key-value) dan log event yang bisa banyak |
| **Vitest** | Pengujian logika matematika |

> **Hasil wawancara perangkat:** HP entry-level (RAM 2–3 GB), Android 8+ (`minSdkVersion 26`), orientasi **potret terkunci**, kadang online (sinkronisasi ke Google Sheets), dipakai bergantian (multi-profil), dan didistribusikan sebagai file APK lewat WA/Drive.
>
> Catatan Android 8: WebView di HP lama bisa sudah usang. Minta siswa memperbarui "Android System WebView" di Play Store jika WebGL gagal. Aplikasi otomatis beralih ke Mode 2D bila WebGL tidak tersedia.

## 3. Struktur folder

```
jejakpola/
├─ index.html
├─ package.json
├─ vite.config.js
├─ capacitor.config.json
├─ scripts/
│  └─ check-items.js          # pemindai butir Tabel 2 (lihat agents.md)
├─ server/
│  └─ apps-script/Code.gs     # Web App Google Apps Script (disalin manual ke script.google.com)
├─ src/
│  ├─ main.js                 # bootstrap
│  ├─ app/
│  │  ├─ router.js            # navigasi berbasis hash (#/latihan/L3/2)
│  │  └─ store.js             # state global sederhana (pub/sub)
│  ├─ core/                   # LOGIKA MURNI — tanpa DOM
│  │  ├─ sequence.js
│  │  ├─ checker.js
│  │  ├─ hints.js
│  │  └─ progression.js
│  ├─ data/
│  │  ├─ content-repo.js
│  │  ├─ progress-repo.js
│  │  ├─ log-repo.js
│  │  └─ sync.js              # antrian & unggah log saat online
│  ├─ viz/
│  │  ├─ stairs3d.js
│  │  ├─ stairs2d.js
│  │  └─ perf-probe.js        # ukur fps → pilih 3D/2D
│  ├─ screens/                # satu file per layar (lihat design.md §4)
│  ├─ ui/
│  │  ├─ tokens.css
│  │  ├─ components.js        # Button, StepBar, HintSheet, Glossary, SlotInput
│  │  └─ base.css
│  └─ content/
│     ├─ terms.json
│     ├─ examples.json
│     ├─ problems.json
│     └─ prereq.json
├─ tests/
│  └─ core/*.test.js
└─ android/                   # dibuat oleh `npx cap add android`
```

## 4. Alur data: satu soal latihan

```
ProblemScreen
  → content-repo.getProblem(id)
  → render langkah 1 (Apa yang ditanyakan?)
  → siswa menjawab → checker.checkStep(problem, step, input)
        → {correct, errorType}
  → bila salah: hints.nextHint(problem, step, usedLevel) → tampilkan petunjuk
  → log-repo.append(event)              # lihat api.md §4
  → langkah terakhir benar → progression.evaluate(levelStats)
        → {advance | repeat | offerExample}
  → progress-repo.saveProgress()
```

## 5. Diagnosis kesalahan (checker)

Dari Soal 4 Tabel 2 dan IL05, checker mengenali pola kesalahan berikut:

| `errorType` | Deteksi | Respons |
|---|---|---|
| `N_INSTEAD_OF_N_MINUS_1` | jawaban = a + n·b | Arahkan ke Tangga Pola: "Hitung lompatannya" |
| `WRONG_DIFFERENCE` | b = U₁ − U₂ (tanda terbalik) atau selisih suku yang tidak berurutan | Petunjuk: "beda = suku berikutnya − suku sebelumnya" |
| `A_IS_DIFFERENCE` | a diisi dengan nilai b | Glosarium a vs b |
| `ARITHMETIC_SLIP` | struktur benar, hasil hitung salah | Beri skor parsial; tampilkan ulang perhitungan |
| `OFF_BY_INDEX` | menjawab Uₙ₋₁ atau Uₙ₊₁ | Tabel pola dengan nomor suku |
| `UNKNOWN` | lainnya | Petunjuk bertingkat standar |

## 6. Strategi kinerja 3D

Target perangkat: **HP entry-level RAM 2–3 GB**. Anggarannya sebagai berikut.

| Parameter | Nilai |
|---|---|
| Kubus maksimum di adegan | 200 (n ≤ 8 ditampilkan sebagai kubus; n > 8 berupa tabel ringkas) |
| Draw call | ≤ 10 |
| Pixel ratio | `Math.min(devicePixelRatio, 1.5)`; `antialias: false` |
| Cahaya | 1 `AmbientLight` + 1 `DirectionalLight`, tanpa bayangan |
| Tekstur | Tidak ada; label memakai elemen HTML di atas kanvas, bukan teks 3D |
| three.js | Di-*import* per modul (tree-shaking), dimuat hanya di layar S4 |

1. `perf-probe.js` mengukur fps selama 2 detik pertama di layar Tangga Pola.
2. Jika fps < 20 **atau** `navigator.deviceMemory` ≤ 2, aplikasi beralih ke `stairs2d.js` dan menyimpan preferensi per perangkat.
3. Geometri memakai `InstancedMesh` (satu *draw call* untuk semua kubus). Material `MeshLambertMaterial`.
4. Render hanya saat ada perubahan (*render-on-demand*, bukan loop terus-menerus) untuk menghemat baterai.
5. Saat layar ditutup: `geometry.dispose()`, `material.dispose()`, dan `renderer.dispose()`.

## 7. Multi-profil (HP dipakai bergantian)

- `progress-repo` menyimpan data dengan kunci `profile:{kode}`; daftar kode ada di `profiles:index`.
- Layar S0 menampilkan daftar kode yang tersimpan, ditambah tombol **+ Siswa baru**. Menambah dan menghapus profil memerlukan **PIN guru**.
- Tombol **Ganti siswa** di Beranda mengakhiri sesi (`session_end`) sebelum berpindah profil.
- Setiap event log menyertakan `studentCode` dan `deviceTag` (label acak per pemasangan, bukan ID perangkat).

## 8. Sinkronisasi (kadang online)

```
log-repo.append() → IndexedDB (status: pending)
        │
        ▼  saat aplikasi dibuka / kembali aktif, dan @capacitor/network = online
sync.js → kirim batch ≤ 200 event → server → tandai "synced"
        └ gagal? coba lagi nanti (backoff); data tidak pernah dihapus sebelum terkirim
```
- Aplikasi tetap 100% berfungsi tanpa internet; sinkronisasi hanya untuk pengumpulan data penelitian.
- Ekspor file JSON/CSV tetap tersedia sebagai cadangan.
- Backend: **Google Sheets + Google Apps Script (Web App)**.

```
HP (CapacitorHttp, native → bebas masalah CORS)
   │ POST JSON {classToken, deviceTag, appVersion, events[]}
   ▼
Apps Script doPost(e)
   ├─ cek classToken (disimpan di Script Properties)
   ├─ LockService → cegah tulisan bertabrakan
   ├─ lewati event yang id-nya sudah ada (idempoten)
   └─ appendRow ke sheet "logs" → balas {accepted:[id…]}
```
- Pakai plugin bawaan **CapacitorHttp** (bukan `fetch` dari WebView) karena Apps Script melakukan *redirect* dan tidak mendukung CORS preflight.
- Spreadsheet dimiliki akun Google peneliti. URL Web App dan `classToken` **tidak** ditulis langsung di repositori; keduanya diisi lewat Pengaturan (PIN guru).
- Batas Apps Script (kuota harian dan waktu eksekusi) jauh di atas kebutuhan uji coba satu kelas.

## 9. Distribusi APK (WA/Drive)

- Build `release` ditandatangani dengan keystore milik peneliti. **Simpan keystore dan sandinya dengan aman.** Tanpa keystore yang sama, pembaruan APK tidak bisa dipasang menimpa versi lama.
- Penamaan file: `JejakPola-v{versi}.apk`. `versionCode` naik pada setiap rilis.
- Siapkan panduan instal 1 halaman bergambar (izinkan "Instal aplikasi tak dikenal").
- Saat online, aplikasi dapat memeriksa versi terbaru dan menampilkan pemberitahuan. Aplikasi tidak mengunduh otomatis.

## 10. Keamanan dan privasi

- Izin Android: hanya INTERNET (sinkronisasi). Tidak ada lokasi, kamera, atau kontak.
- Ekspor log memakai Share Sheet, sehingga guru yang memilih tujuan berkas.
- Data hanya berisi kode siswa, ID soal, waktu relatif, dan jawaban.
- Pengiriman memakai HTTPS dan token kelas; tidak ada nama siswa.

## 11. Pengembangan lanjutan (di luar MVP)

- Dasbor guru.
- Materi barisan geometri.

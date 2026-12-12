# Desain — JejakPola

Semua keputusan desain di bawah merujuk ke kode temuan wawancara S01. Prinsip utamanya: **sederhana, pelan, berurutan, dan visual yang bermakna.**

## 1. Prinsip visual

| Prinsip | Aturan | Temuan |
|---|---|---|
| Fokus | Satu instruksi utama per layar; maksimal 40 kata teks per layar | EL03, DS03 |
| Tempo | Tidak ada perpindahan otomatis; tombol **Lanjut** dan **Ulangi langkah** selalu ada | EL04 |
| Kontiguitas | Angka, tabel, dan visual berada di satu layar yang sama, dengan label menempel pada objek | EL02 |
| Penanda | Warna semantik tetap untuk unsur rumus | EL01, IL05 |
| Tanpa hiasan | Tanpa maskot, konfeti, latar bergambar, atau suara latar | DS03 |

## 2. Sistem visual

### 2.1 Warna semantik (tetap di seluruh aplikasi)

| Unsur | Token | Warna | Penggunaan |
|---|---|---|---|
| a (suku pertama) | `--c-a` | Biru `#2563EB` | Angka a, kubus kolom pertama |
| b (beda) | `--c-b` | Oranye `#EA580C` | Selisih, panah lompatan |
| n (nomor suku) | `--c-n` | Ungu `#7C3AED` | Nomor suku, penghitung |
| Uₙ (hasil) | `--c-u` | Hijau `#16A34A` | Hasil akhir |
| Teks | `--c-text` | `#1F2937` | |
| Latar | `--c-bg` | `#FFFFFF` / mode gelap `#111827` | |
| Salah (lembut) | `--c-warn` | `#B45309` | Hindari merah keras agar tidak menimbulkan cemas |

> Warna **tidak pernah** menjadi satu-satunya penanda. Setiap unsur juga diberi label huruf (a, b, n) supaya tetap jelas bagi siswa dengan buta warna.

### 2.2 Tipografi
- Font sistem (Roboto di Android) agar tidak perlu mengunduh font.
- Isi 18 sp, instruksi 20 sp tebal, angka rumus 28 sp *monospace-tabular*.
- Rumus ditulis dengan subskrip yang benar: U<sub>n</sub> = a + (n − 1)b.

### 2.3 Tata letak
- Desain *mobile-first* 360×800 dp, satu kolom, **orientasi potret terkunci**.
- Area sentuh ≥ 48 dp; tombol utama berada di bawah (terjangkau ibu jari).
- Bilah kemajuan langkah di atas: `● ● ○ ○  Langkah 2 dari 4`.

## 3. Komponen

| Komponen | Fungsi | Catatan |
|---|---|---|
| `StepBar` | Menunjukkan posisi langkah | Mengatasi "lupa langkah berikutnya" (IL02) |
| `StepChecklist` | Daftar langkah yang bisa dibuka: ✔ Ditanya → ✔ a → ○ b → ○ n → ○ Hitung | Selalu dapat dilihat |
| `SlotInput` | Rumus dengan slot berwarna: U<sub>[n]</sub> = [a] + ([n] − 1)·[b] | Mengatasi "memasukkan angka ke rumus" (IL05) |
| `HintSheet` | *Bottom sheet* untuk petunjuk 1/2/3 | Petunjuk dibuka satu per satu |
| `GlossaryChip` | Ketuk simbol → tooltip 1 kalimat | EL01 |
| `PatternTable` | Tabel n / Uₙ yang bisa diperpanjang | EL02, GL02 |
| `WhyCard` | Pertanyaan "Mengapa?" dengan 3 pilihan alasan | GL04 |

## 4. Daftar layar

| # | Layar | Isi | Fitur |
|---|---|---|---|
| S0 | Pilih Siswa | Daftar kode siswa tersimpan (tombol besar), **+ Siswa baru** (PIN guru) | F16 |
| S1 | Beranda | 5 kartu: Pemanasan, Kenali Istilah, Tangga Pola, Contoh, Latihan (kartu berikutnya terkunci lembut) | — |
| S2 | Pemanasan Prasyarat | 5 soal selisih; umpan balik singkat | F1 |
| S3 | Kenali Istilah | 3 kartu geser: Suku, Beda, Suku ke-n; tiap kartu berisi visual + 1 kalimat | F2 |
| S4 | Tangga Pola 3D | Lihat §5 | F3 |
| S5 | Contoh Terbimbing | Langkah demi langkah; setiap ketukan "Lanjut" memunculkan 1 baris pengerjaan, seperti guru menulis di papan | F4 |
| S6 | Pilih Level | L1–L5 dengan status | F9 |
| S7 | Soal (Pemandu Rumus) | Wizard 4 langkah + `SlotInput` + petunjuk | F5, F6 |
| S8 | Cek dengan Pola | Perpanjang tabel untuk memverifikasi | F7 |
| S9 | Mengapa? | `WhyCard` | F8 |
| S10 | Ringkasan | Kemajuan per level, ditampilkan sebagai kalimat ("Kamu sudah bisa menentukan beda") dan tanpa peringkat | F12 |
| S11 | Pengaturan | Mode Ringan (2D), ukuran teks, ekspor data dan status sinkronisasi (PIN guru), versi aplikasi | F12, F13, F15, F17 |

Beranda (S1) menampilkan kode siswa aktif di pojok atas ("S03 · Ganti siswa") agar siswa tidak mengerjakan soal di profil temannya.

### 4.1 Wireframe S7 — Pemandu Rumus (langkah 3 dari 4)

```
┌──────────────────────────────┐
│ ←  Latihan L3 · Soal 2       │
│ ● ● ● ○   Langkah 3 dari 4   │
├──────────────────────────────┤
│ Barisan: 5, 9, 13, 17, …     │
│          └+4┘└+4┘└+4┘         │  ← panah oranye
│                              │
│ Berapa beda (b)?             │
│        ┌──────┐              │
│   b =  │  4   │  (oranye)    │
│        └──────┘              │
│                              │
│ [💡 Petunjuk]   [📋 Langkah] │
├──────────────────────────────┤
│        [   Periksa   ]       │
└──────────────────────────────┘
```

### 4.2 Wireframe S7 — langkah 4 (substitusi)

```
U₁₂ = [ 5 ] + ( [12] − 1 ) × [ 4 ]
       biru      ungu          oranye
    = 5 + 11 × 4 = 49
```
Slot terisi otomatis dari langkah sebelumnya. Siswa hanya menghitung, sehingga substitusi menjadi terlihat.

## 5. Spesifikasi Tangga Pola 3D (three.js)

**Tujuan pedagogis:** membuat siswa *melihat* bahwa dari suku ke-1 ke suku ke-n ada **n − 1 lompatan** (miskonsepsi Soal 4 dan kesulitan IL04).

**Adegan:**
- Kolom-kolom kubus berjajar ke kanan. Kolom ke-k berisi Uₖ kubus.
- Kolom 1 berwarna **biru** (a kubus). Tambahan pada setiap kolom berikutnya berwarna **oranye** (b kubus).
- Di bawah setiap kolom ada label nomor suku (**ungu**). Panah lengkung oranye antar kolom diberi label "+b".
- Penghitung di atas: `Lompatan: 0, 1, 2, … → n − 1`.

**Interaksi (dikendalikan siswa):**
1. Tombol **+ Suku** menambah satu kolom; animasi kubus jatuh 300 ms (satu-satunya animasi, karena bermakna).
2. *Slider* n (1–20). Setelah n > 8, kolom dipadatkan dan berganti tampilan "tabel ringkas" agar tetap terbaca di layar potret 360 dp.
3. Tombol **Hitung lompatan** menyorot panah satu per satu.
4. Kamera **terkunci** pada sudut isometrik. Rotasi hanya dengan dua jari, dengan tombol "Kembalikan sudut".
5. Toggle **2D** di pojok untuk beralih ke versi SVG yang setara.

**Yang dilarang:** latar langit/rumput, partikel, rotasi otomatis, bayangan dinamis, suara.

**Pertanyaan penutup layar:** "Dari suku ke-1 ke suku ke-7, ada berapa lompatan?" Jawabannya 6, lalu muncul kalimat "Jadi U₇ = a + 6b".

## 6. Petunjuk bertingkat (*fading*)

| Level latihan | Contoh terbimbing | Petunjuk tersedia | Slot rumus |
|---|---|---|---|
| L1 suku berikutnya | — | 3 | — |
| L2 suku ke-n kecil | Ditampilkan | 3 | Terisi sebagian |
| L3 rumus Uₙ | Bisa dibuka | 2 | Siswa mengisi |
| L4 kontekstual | Tidak ada | 1 | Siswa mengisi |
| L5 menilai jawaban | Tidak ada | 1 | Bebas |

Isi petunjuk:
1. **Arah:** "Lihat selisih dua suku yang berdekatan."
2. **Langkah parsial:** "9 − 5 = ?"
3. **Contoh hampir sama:** soal kembar yang sudah dikerjakan (GL03).

## 7. Umpan balik

- Benar: ✔ dan satu kalimat yang menyebut *mengapa* benar ("Betul, ada 11 lompatan dari suku ke-1 ke suku ke-12").
- Salah: nada netral ("Coba cek lagi") disertai petunjuk yang ditargetkan sesuai `errorType` (lihat architecture.md §5). Tidak ada suara "salah" dan tidak ada pengurangan nyawa.

## 8. Aksesibilitas

- Kontras ≥ 4.5:1; ukuran teks bisa diperbesar sampai 130%.
- Semua tombol memiliki label TalkBack.
- Mode Ringan juga mematikan animasi (menghormati `prefers-reduced-motion`).

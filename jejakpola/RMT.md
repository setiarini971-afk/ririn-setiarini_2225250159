# Kesesuaian JejakPola dengan Model RMT

Rujukan: Kinard, J. T., & Kozulin, A. (2008). *Rigorous Mathematical Thinking: Conceptual Formation in the Mathematics Classroom*. Cambridge University Press.

## 1. Tiga fase RMT pada "Jalur belajar"

| Fase RMT | Fitur di aplikasi | Yang dilakukan siswa |
|---|---|---|
| **I. Pengembangan Kognitif** | Pemanasan, **Latihan Berpikir** (8 tugas), Kenali Istilah | Melatih fungsi berpikir (melabeli, membandingkan, mencari keajegan, dll.), lalu **menyebut fungsi berpikir** yang barusan dipakai |
| **II. Konten sebagai Proses** | Materi, Tangga Pola 3D, **Alat Matematika** | Memakai alat psikologis matematika (tabel, garis bilangan, bidang koordinat x–y, bahasa matematika) untuk **menemukan sendiri** rumus Uₙ = a + (n − 1)b |
| **III. Praktik Konstruksi Konseptual** | Contoh Terbimbing, Latihan Soal (L1–L5), Kuis | Memakai rumus dan fungsi berpikir untuk memecahkan soal, lalu **merefleksi** fungsi yang paling membantu |

## 2. Fungsi kognitif (Tabel 4.1)

Tiga level dipakai: umum-kualitatif, kuantitatif-presisi, dan relasional-abstrak (daftar lengkap ada di `src/core/rmt.js`). Setiap langkah Latihan Soal menampilkan label **🧠 fungsi berpikir**:

| Langkah | Fungsi kognitif |
|---|---|
| Apa yang ditanya? | Mendefinisikan masalah |
| Suku pertama (a) | Melabeli–memvisualkan |
| Beda (b) | Mempertahankan keajegan |
| Nomor suku (n) | Mengkode–mendekode |
| Suku berikutnya | Memproyeksikan hubungan |
| Rumus umum | Menggeneralisasi |
| Hitung Uₙ | Bersikap presisi |
| Cek dengan tabel / Mengapa? / Alasan | Memberi bukti logis |
| Arti jawaban dalam cerita | Menganalisis–mengintegrasikan |
| Menilai jawaban teman | Berpikir inferensial–hipotetis |

## 3. Pengalaman Belajar Termediasi (MLE)

- **Intensionalitas**: satu instruksi jelas per layar, dan pindah langkah hanya lewat tombol.
- **Makna**: setiap jawaban benar diberi kalimat 💡 "mengapa langkah ini penting".
- **Transendensi**: setelah refleksi muncul contoh 🌏 pola yang sama dalam kehidupan sehari-hari (tabungan, anak tangga, tarif ojek).
- **Rasa mampu**: pujian suara ("Keren!", "Good job!"), petunjuk bertingkat, dan dua kesempatan menjawab.

## 4. Ketelitian (rigor) dan refleksi

- Langkah "Cek dengan Pola" dan "Mengapa?" menuntut **bukti logis**, tidak hanya angka.
- Pada **Alat Matematika**, siswa menemukan **hubungan fungsional satuan**: setiap n naik 1, Uₙ naik sebesar b, dan titik (n, Uₙ) membentuk garis lurus. Ini sama dengan contoh y = 3x + 4 di buku.
- Setelah setiap soal ada **evaluasi diri**: "Fungsi berpikir mana yang paling membantumu?" Jawaban dicatat di log dengan event `reflection`.
- **Tanya JejakPola (AI)** berperan sebagai **mediator**. AI tidak langsung memberi jawaban akhir. AI menyebut fungsi berpikir yang dipakai, menjelaskan maknanya, memberi contoh sehari-hari, lalu menutup dengan pertanyaan balik.

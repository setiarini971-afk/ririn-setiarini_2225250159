# Memasang Supabase untuk JejakPola

Supabase menyimpan **log belajar siswa** secara online (menggantikan Google Sheets).
Data yang dikirim hanya **kode siswa** (S01, S02, …), skor, dan jawaban — **tanpa nama**.
Aplikasi tetap berjalan offline; log dikirim otomatis saat ada internet.

## 1. Buat proyek (± 5 menit, gratis)

1. Buka <https://supabase.com> → **Start your project** → masuk dengan akun GitHub/Google.
2. Klik **New project**.
   - **Name:** `jejakpola`
   - **Database Password:** buat kata sandi kuat, **simpan baik-baik** (jangan dibagikan).
   - **Region:** pilih **Southeast Asia (Singapore)** agar cepat dari Indonesia.
3. Klik **Create new project**, tunggu ± 2 menit.

## 2. Buat tabel

1. Di menu kiri, klik **SQL Editor** → **New query**.
2. Buka file `schema.sql` (folder ini), salin **seluruh** isinya, tempel ke editor.
3. Klik **Run**. Harus muncul *Success. No rows returned*.

## 3. Ambil URL dan kunci

1. Klik **Project Settings** (ikon roda gigi) → **API** / **Data API** / **API Keys**.
2. Salin:
   - **Project URL** — contoh `https://abcdefgh.supabase.co`
   - **anon public** key (atau **publishable** key, diawali `sb_publishable_`)
3. ⚠️ **JANGAN** pakai kunci **service_role** / **secret** (`sb_secret_…`).
   Kunci itu membuka seluruh database. Aplikasi akan menolaknya.

## 4. Pasang di aplikasi

1. Buka aplikasi → **Pengaturan** → **Area guru** → masukkan PIN guru.
2. Di **☁️ Sinkronisasi ke Supabase**, tempel **Project URL** dan **anon key** → **Simpan**.
3. Ketuk **Sinkronkan**. Status harus menampilkan *Terkirim … event*.
4. Lakukan langkah ini di **setiap HP** yang dipakai siswa.

## 5. Melihat data

Di Supabase → **Table Editor**:

| Tabel / view | Isi |
|---|---|
| `events` | Semua log (jawaban, petunjuk, layar, waktu) |
| `v_scores` | Skor Kuis Seru & Tes Awal per siswa |
| `v_answers` | Jumlah benar/salah per siswa per langkah + kesalahan terbanyak |

Untuk diunduh: buka tabel → **Export** → **CSV** (bisa dibuka di Excel).

## Keamanan

- Aplikasi **hanya bisa menambah** log; tidak bisa membaca, mengubah, atau menghapus.
- Kunci *anon* memang boleh ada di aplikasi (dirancang publik) karena aturan tabel membatasinya.
- Paket gratis Supabase menghentikan sementara proyek yang tidak dipakai ± 1 minggu.
  Buka dashboard dan klik **Restore** bila itu terjadi; data tetap aman di HP sampai terkirim.

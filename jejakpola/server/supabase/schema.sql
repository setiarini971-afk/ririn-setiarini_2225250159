-- =====================================================================
-- JejakPola — skema Supabase (menggantikan Google Sheets, 16 Nov 2026)
-- Cara pakai: Supabase → SQL Editor → New query → tempel SELURUH isi file ini → Run.
-- Aman dijalankan berulang kali.
--
-- Prinsip keamanan & privasi:
-- * Aplikasi (kunci anon/publishable) HANYA boleh MENAMBAH log. Tidak bisa membaca,
--   mengubah, atau menghapus → siswa tidak bisa melihat data siswa lain.
-- * Tidak ada kolom nama. Identitas hanya kode siswa S01–S999 (agents.md aturan 2).
-- * Guru/peneliti melihat data lewat Dashboard Supabase (Table Editor / SQL Editor).
-- =====================================================================

-- ---------- 1. Tabel log event (skema api.md §4) ----------
create table if not exists public.events (
  id            uuid primary key,
  v             smallint not null default 1,
  student_code  text not null check (student_code ~ '^S[0-9]{2,3}$'),
  session_id    text check (char_length(session_id) <= 64),
  t             bigint,
  type          text not null check (char_length(type) between 1 and 40),
  screen        text check (char_length(screen) <= 8),
  problem_id    text check (char_length(problem_id) <= 40),
  step_id       text check (char_length(step_id) <= 60),
  input         text check (char_length(input) <= 200),
  correct       boolean,
  error_type    text check (char_length(error_type) <= 40),
  hint_level    smallint,
  duration_ms   bigint,
  device_tag    text check (char_length(device_tag) <= 20),
  app_version   text check (char_length(app_version) <= 20),
  received_at   timestamptz not null default now()
);

create index if not exists events_student_idx on public.events (student_code);
create index if not exists events_type_idx on public.events (type);
create index if not exists events_received_idx on public.events (received_at desc);

alter table public.events enable row level security;

-- Aplikasi boleh MENAMBAH saja
drop policy if exists "app_insert_events" on public.events;
create policy "app_insert_events" on public.events
  for insert to anon
  with check (true); -- isi tetap dibatasi oleh CHECK pada kolom di atas

revoke all on public.events from anon, authenticated;
grant insert on public.events to anon;
-- Tanpa grant select/update/delete untuk anon → data tidak bisa dibaca dari aplikasi.

-- ---------- 2. Info versi aplikasi (untuk tombol "Cek versi terbaru") ----------
create table if not exists public.app_meta (
  id       smallint primary key default 1 check (id = 1),
  latest   text not null,
  notes    text,
  apk_url  text
);

insert into public.app_meta (id, latest, notes)
values (1, '0.1.0', 'Versi awal')
on conflict (id) do nothing;

alter table public.app_meta enable row level security;

drop policy if exists "app_read_meta" on public.app_meta;
create policy "app_read_meta" on public.app_meta
  for select to anon
  using (true);

revoke all on public.app_meta from anon, authenticated;
grant select on public.app_meta to anon;

-- ---------- 3. Tampilan ringkas untuk guru/peneliti (dibaca dari Dashboard saja) ----------
-- Hasil Kuis Seru & Tes Awal per siswa (input = skor)
create or replace view public.v_scores
with (security_invoker = true) as
select student_code,
       type,
       input::int as score,
       received_at
from public.events
where type in ('quiz_finish', 'pretest_finish')
  and input ~ '^[0-9]+$';

-- Rekap jawaban per siswa per jenis soal (untuk analisis pola kesalahan, IL)
create or replace view public.v_answers
with (security_invoker = true) as
select student_code,
       coalesce(step_id, '-') as step_id,
       count(*)                               as total,
       count(*) filter (where correct)        as benar,
       count(*) filter (where correct = false) as salah,
       mode() within group (order by error_type) filter (where error_type is not null) as galat_terbanyak
from public.events
where type = 'step_answer'
group by student_code, coalesce(step_id, '-');

revoke all on public.v_scores, public.v_answers from anon, authenticated;

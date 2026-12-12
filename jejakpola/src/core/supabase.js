// Aturan sinkronisasi ke Supabase (menggantikan Google Sheets, keputusan pemilik proyek 16 Nov 2026).
// Fungsi murni: tanpa jaringan/DOM, bisa diuji Vitest.
// Privasi: baris yang dikirim hanya berisi kode siswa (S01 …), TIDAK ada nama (agents.md aturan 2).

/** Rapikan Project URL: "https://abcd.supabase.co/" → "https://abcd.supabase.co". null bila tidak valid. */
export function normalizeSupabaseUrl(raw) {
  const t = String(raw ?? '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(t)) return null;
  return t.toLowerCase();
}

/** Ambil "role" dari kunci berbentuk JWT (kunci anon lama). null bila bukan JWT. */
function jwtRole(key) {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(b64)).role ?? null;
  } catch {
    return null;
  }
}

/**
 * Periksa kunci API. Hanya kunci PUBLIK yang boleh dipasang di aplikasi:
 * - "sb_publishable_…" (format baru), atau JWT dengan role "anon" (format lama).
 * Kunci RAHASIA ("sb_secret_…" / role "service_role") DITOLAK: bila tersebar, seluruh database terbuka.
 * @returns {{ ok: boolean, reason?: 'EMPTY'|'SECRET_KEY'|'BAD_KEY', jwt?: boolean }}
 */
export function checkSupabaseKey(raw) {
  const key = String(raw ?? '').trim();
  if (!key) return { ok: false, reason: 'EMPTY' };
  if (key.startsWith('sb_secret_')) return { ok: false, reason: 'SECRET_KEY' };
  if (key.startsWith('sb_publishable_')) return { ok: true, jwt: false };
  const role = jwtRole(key);
  if (role === 'service_role') return { ok: false, reason: 'SECRET_KEY' };
  if (role === 'anon') return { ok: true, jwt: true };
  return { ok: false, reason: 'BAD_KEY' };
}

/** Header permintaan REST Supabase. Kunci JWT juga dikirim sebagai Bearer; kunci baru cukup "apikey". */
export function supabaseHeaders(key, extra = {}) {
  const k = String(key).trim();
  const headers = { apikey: k, 'Content-Type': 'application/json', ...extra };
  if (checkSupabaseKey(k).jwt) headers.Authorization = `Bearer ${k}`;
  return headers;
}

/** Ubah event log (api.md §4) menjadi baris tabel public.events (snake_case). */
export function toEventRow(event, deviceTag, appVersion) {
  const clip = (v, n) => (v == null ? null : String(v).slice(0, n));
  return {
    id: event.id,
    v: event.v ?? 1,
    student_code: event.studentCode,
    session_id: clip(event.sessionId, 64),
    t: Number.isFinite(event.t) ? Math.round(event.t) : null,
    type: clip(event.type, 40),
    screen: clip(event.screen, 8),
    problem_id: clip(event.problemId, 40),
    step_id: clip(event.stepId, 60),
    input: clip(event.input, 200),
    correct: typeof event.correct === 'boolean' ? event.correct : null,
    error_type: clip(event.errorType, 40),
    hint_level: Number.isInteger(event.hintLevel) ? event.hintLevel : null,
    duration_ms: Number.isFinite(event.durationMs) ? Math.round(event.durationMs) : null,
    device_tag: clip(deviceTag, 20),
    app_version: clip(appVersion, 20),
  };
}

/** Arti kode status HTTP Supabase untuk siswa/guru. */
export function syncErrorFromStatus(status) {
  if (status === 401 || status === 403) return 'BAD_TOKEN';
  if (status === 404) return 'TABLE_MISSING';
  if (status === 429 || status === 503) return 'BUSY';
  return `HTTP_${status}`;
}

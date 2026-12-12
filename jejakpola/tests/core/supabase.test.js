// Sinkronisasi Supabase: URL & kunci divalidasi, kunci rahasia ditolak, baris tanpa nama.
import { describe, it, expect } from 'vitest';
import { normalizeSupabaseUrl, checkSupabaseKey, supabaseHeaders, toEventRow, syncErrorFromStatus } from '../../src/core/supabase.js';

// JWT tiruan (tanpa tanda tangan sah) hanya untuk menguji pembacaan "role"
const fakeJwt = (role) => {
  const enc = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ iss: 'supabase', role })}.signature`;
};

describe('URL proyek', () => {
  it('dirapikan', () => {
    expect(normalizeSupabaseUrl(' https://AbCd123.supabase.co/ ')).toBe('https://abcd123.supabase.co');
    expect(normalizeSupabaseUrl('https://abcd.supabase.co/rest/v1')).toBe('https://abcd.supabase.co');
  });
  it('ditolak bila salah', () => {
    expect(normalizeSupabaseUrl('http://abcd.supabase.co')).toBeNull();
    expect(normalizeSupabaseUrl('https://contoh.com')).toBeNull();
    expect(normalizeSupabaseUrl('')).toBeNull();
  });
});

describe('kunci API', () => {
  it('kunci publik diterima', () => {
    expect(checkSupabaseKey('sb_publishable_abc123')).toEqual({ ok: true, jwt: false });
    expect(checkSupabaseKey(fakeJwt('anon'))).toEqual({ ok: true, jwt: true });
  });
  it('kunci RAHASIA ditolak', () => {
    expect(checkSupabaseKey('sb_secret_abc123').reason).toBe('SECRET_KEY');
    expect(checkSupabaseKey(fakeJwt('service_role')).reason).toBe('SECRET_KEY');
  });
  it('kunci kosong/asal ditolak', () => {
    expect(checkSupabaseKey('').reason).toBe('EMPTY');
    expect(checkSupabaseKey('halo').reason).toBe('BAD_KEY');
  });
  it('header: Bearer hanya untuk kunci JWT', () => {
    expect(supabaseHeaders('sb_publishable_x').Authorization).toBeUndefined();
    const jwt = fakeJwt('anon');
    expect(supabaseHeaders(jwt, { Prefer: 'x' })).toMatchObject({ apikey: jwt, Authorization: `Bearer ${jwt}`, Prefer: 'x' });
  });
});

describe('baris event', () => {
  const ev = {
    id: '11111111-1111-4111-8111-111111111111',
    v: 1,
    studentCode: 'S03',
    sessionId: 'sess',
    t: 1234.6,
    type: 'step_answer',
    screen: 'S7',
    problemId: 'L3-02',
    stepId: 'b',
    input: 'x'.repeat(500),
    correct: true,
    errorType: null,
    hintLevel: 0,
    durationMs: 7420,
    synced: false,
    createdAt: 99,
    name: 'Ririn', // seandainya ada, TIDAK boleh ikut terkirim
  };

  it('snake_case, dipotong, tanpa nama/field lokal', () => {
    const row = toEventRow(ev, 'D-abc', '0.1.0');
    expect(row).toMatchObject({ student_code: 'S03', problem_id: 'L3-02', step_id: 'b', t: 1235, hint_level: 0, duration_ms: 7420, device_tag: 'D-abc' });
    expect(row.input).toHaveLength(200);
    expect(JSON.stringify(row)).not.toContain('Ririn');
    expect(row).not.toHaveProperty('synced');
    expect(row).not.toHaveProperty('createdAt');
  });

  it('arti status HTTP', () => {
    expect(syncErrorFromStatus(401)).toBe('BAD_TOKEN');
    expect(syncErrorFromStatus(404)).toBe('TABLE_MISSING');
    expect(syncErrorFromStatus(500)).toBe('HTTP_500');
  });
});

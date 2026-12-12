// Sinkronisasi log ke SUPABASE (F15). 16 Nov 2026: menggantikan Google Sheets/Apps Script
// atas keputusan pemilik proyek. Modul jaringan untuk log & cek versi (agents.md aturan 3).
// Tabel & aturan keamanan: server/supabase/schema.sql (aplikasi hanya boleh MENAMBAH log, tidak membaca).
// Yang dikirim hanya kode siswa (S01 …), tanpa nama.
import { CapacitorHttp } from '@capacitor/core';
import { normalizeSupabaseUrl, checkSupabaseKey, supabaseHeaders, toEventRow, syncErrorFromStatus } from '../core/supabase.js';
import { Network } from '@capacitor/network';
import { App } from '@capacitor/app';
import { getJSON, setJSON } from './storage.js';
import { getSettings, getDeviceTag } from './progress-repo.js';
import { pending, markSynced, countPending } from './log-repo.js';
import { backoffMs, compareVersions } from '../core/version.js';

const K_STATE = 'sync:state';
const BATCH = 200;
let running = false;

async function state() {
  return getJSON(K_STATE, { lastSyncAt: null, failures: 0, nextAttemptAt: 0, lastError: null });
}

async function isOnline() {
  try {
    return (await Network.getStatus()).connected;
  } catch {
    return navigator.onLine !== false;
  }
}

function parse(data) {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }
  return data;
}

export async function getStatus() {
  const s = await state();
  return { pending: await countPending(), lastSyncAt: s.lastSyncAt, lastError: s.lastError };
}

/** Unggah log yang tertunda, per batch ≤ 200 event. Data lokal tidak pernah dihapus. */
export async function syncNow({ force = false } = {}) {
  if (running) return { sent: 0, pending: await countPending(), error: 'BUSY' };
  const settings = await getSettings();
  const base = normalizeSupabaseUrl(settings.supabaseUrl);
  if (!base || !checkSupabaseKey(settings.supabaseKey).ok) {
    return { sent: 0, pending: await countPending(), error: 'NOT_CONFIGURED' };
  }
  const s = await state();
  if (!force && Date.now() < s.nextAttemptAt) return { sent: 0, pending: await countPending(), error: 'WAIT' };
  if (!(await isOnline())) return { sent: 0, pending: await countPending(), error: 'OFFLINE' };

  running = true;
  let sent = 0;
  try {
    const deviceTag = await getDeviceTag();
    for (;;) {
      const batch = await pending(BATCH);
      if (batch.length === 0) break;
      const rows = batch.map((e) => toEventRow(e, deviceTag, __APP_VERSION__));
      // Idempoten: id sama tidak tersimpan dua kali (on_conflict=id + ignore-duplicates)
      const res = await CapacitorHttp.post({
        url: `${base}/rest/v1/events?on_conflict=id`,
        headers: supabaseHeaders(settings.supabaseKey, { Prefer: 'resolution=ignore-duplicates,return=minimal' }),
        data: rows,
      });
      if (res.status < 200 || res.status >= 300) throw new Error(syncErrorFromStatus(res.status));
      const ids = batch.map((e) => e.id);
      await markSynced(ids);
      sent += ids.length;
    }
    await setJSON(K_STATE, { lastSyncAt: Date.now(), failures: 0, nextAttemptAt: 0, lastError: null });
    return { sent, pending: await countPending() };
  } catch (err) {
    const failures = s.failures + 1;
    await setJSON(K_STATE, {
      ...s,
      failures,
      nextAttemptAt: Date.now() + backoffMs(failures),
      lastError: String(err.message || err),
    });
    return { sent, pending: await countPending(), error: String(err.message || err) };
  } finally {
    running = false;
  }
}

/** Cek versi APK terbaru (hanya pemberitahuan, tidak mengunduh otomatis). */
export async function checkVersion() {
  const settings = await getSettings();
  const base = normalizeSupabaseUrl(settings.supabaseUrl);
  if (!base || !checkSupabaseKey(settings.supabaseKey).ok) return { error: 'NOT_CONFIGURED' };
  if (!(await isOnline())) return { error: 'OFFLINE' };
  try {
    const res = await CapacitorHttp.get({
      url: `${base}/rest/v1/app_meta?id=eq.1&select=latest,notes,apk_url`,
      headers: supabaseHeaders(settings.supabaseKey),
    });
    if (res.status < 200 || res.status >= 300) return { error: syncErrorFromStatus(res.status) };
    const row = (parse(res.data) || [])[0];
    if (!row?.latest) return { error: 'BAD_RESPONSE' };
    return {
      latest: row.latest,
      notes: row.notes,
      apkUrl: row.apk_url,
      hasUpdate: compareVersions(row.latest, __APP_VERSION__) > 0,
    };
  } catch (err) {
    return { error: String(err.message || err) };
  }
}

/** Sinkronisasi otomatis: saat aplikasi dibuka, kembali aktif, dan saat koneksi tersambung. */
export function startAutoSync() {
  const tryLater = () => syncNow().catch(() => {});
  tryLater();
  try {
    App.addListener('appStateChange', ({ isActive }) => isActive && tryLater());
    Network.addListener('networkStatusChange', (st) => st.connected && tryLater());
  } catch {
    /* plugin tidak tersedia di lingkungan ini */
  }
}

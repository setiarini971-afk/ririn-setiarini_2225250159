// Akses AI (DeepSeek, langsung atau GRATIS lewat OpenRouter) untuk Tanya JejakPola.
// PENGECUALIAN aturan 3 (agents.md) atas keputusan pemilik proyek:
// - 16 Nov 2026: guru bisa memasang API key di Area guru (PIN); disimpan di perangkat.
// - 1 Des 2026 : boleh ada KEY BAWAAN dari file .env.local (VITE_AI_KEY) agar AI langsung aktif
//   di semua perangkat. Key bawaan ikut terbundel di aplikasi/link publik → WAJIB key gratis tanpa saldo.
//   File .env.local tidak diunggah ke GitHub (.gitignore).
// - yang dikirim hanya teks pertanyaan (nama siswa sudah dihapus), tanpa kode siswa/log;
// - semua fitur belajar lain tetap berjalan offline.
// Native memakai CapacitorHttp (tanpa masalah CORS); web memakai fetch.
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { getJSON, setJSON, remove } from './storage.js';
import { providerFor, aiErrorFromStatus, cooldownLeft } from '../core/ai-prompt.js';

const K_KEY = 'ai:deepseek-key';
const BUILTIN_KEY = String(import.meta.env?.VITE_AI_KEY ?? '').trim();
const BUILTIN_MODEL = String(import.meta.env?.VITE_AI_MODEL ?? '').trim();

/** Key yang dipakai: key dari Area guru (bila ada), kalau tidak key bawaan aplikasi. */
export async function getAiKey() {
  return (await getJSON(K_KEY, '')) || BUILTIN_KEY;
}

/** Apakah yang aktif adalah key bawaan aplikasi (bukan key yang ditempel guru)? */
export async function isBuiltinKey() {
  return Boolean(BUILTIN_KEY) && !(await getJSON(K_KEY, ''));
}

export async function setAiKey(key) {
  const k = String(key ?? '').trim();
  if (!k) return remove(K_KEY); // kembali ke key bawaan (bila ada)
  return setJSON(K_KEY, k);
}

/** AI selalu tersedia: dengan key (DeepSeek) atau tanpa key (AI gratis Pollinations). */
export async function hasAi() {
  return true;
}

let lastFreeAt = 0; // waktu pertanyaan terakhir ke AI tanpa key (jeda 45 detik)

/** Penyedia & model yang sedang dipakai (untuk ditampilkan di Pengaturan). */
export async function currentProvider() {
  return providerFor(await getAiKey(), BUILTIN_MODEL);
}

/** Tampilkan key tersamar: sk-or…wxyz */
export function maskKey(key) {
  const k = String(key ?? '');
  return k.length > 10 ? `${k.slice(0, 5)}…${k.slice(-4)}` : '••••';
}

/**
 * Kirim pesan ke AI.
 * @returns {Promise<{ text?: string, error?: string }>} error: kunci di AI_ERRORS
 */
export async function askAi(messages, { timeoutMs = 30000, maxTokens = 500 } = {}) {
  const key = await getAiKey();
  if (globalThis.navigator?.onLine === false) return { error: 'OFFLINE' };

  const p = providerFor(key, BUILTIN_MODEL);
  if (p.keyless) {
    const wait = cooldownLeft(lastFreeAt, Date.now(), p.minGapMs);
    if (wait > 0) return { error: 'COOLDOWN', wait };
    lastFreeAt = Date.now();
  }
  const { endpoint, model } = p;
  const body = { model, messages, temperature: 0.3, max_tokens: maxTokens, stream: false };
  const headers = { 'Content-Type': 'application/json' };
  if (!p.keyless) headers.Authorization = `Bearer ${key}`; // AI gratis tanpa key: JANGAN kirim key apa pun
  let status;
  let data;
  try {
    if (Capacitor.isNativePlatform()) {
      const r = await CapacitorHttp.post({ url: endpoint, headers, data: body, connectTimeout: timeoutMs, readTimeout: timeoutMs });
      status = r.status;
      data = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    } else {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), timeoutMs);
      try {
        const r = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal });
        status = r.status;
        data = await r.json().catch(() => null);
      } finally {
        clearTimeout(timer);
      }
    }
  } catch (err) {
    return { error: err?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK' };
  }

  if (!status || status < 200 || status >= 300) {
    return { error: aiErrorFromStatus(status, data?.error?.message || '', p.id) };
  }
  const text = data?.choices?.[0]?.message?.content?.trim();
  return text ? { text } : { error: 'EMPTY' };
}

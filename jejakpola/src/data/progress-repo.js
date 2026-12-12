// Progres per siswa + multi-profil (F16, architecture.md §7).
// Kunci: profiles:index, profile:{kode}, active, teacher:pin, device:settings, device:tag.
import { getJSON, setJSON, remove } from './storage.js';
import { emptyProgress, hashPin, isValidPin, isValidStudentCode, normalizeName, sameName, nextStudentCode } from '../core/profile.js';

const K_INDEX = 'profiles:index';
const K_ACTIVE = 'active';
const K_PIN = 'teacher:pin';
const K_SETTINGS = 'device:settings';
const K_TAG = 'device:tag';
const kProfile = (code) => `profile:${code}`;

function randomId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

// ---------- PIN guru ----------
export async function hasTeacherPin() {
  return Boolean(await getJSON(K_PIN));
}

export async function setTeacherPin(newPin, oldPin = null) {
  if (!isValidPin(newPin)) throw new Error('PIN harus 4–6 angka.');
  if ((await hasTeacherPin()) && !(await verifyPin(oldPin))) throw new Error('PIN lama salah.');
  const salt = randomId();
  await setJSON(K_PIN, { salt, hash: hashPin(newPin, salt) });
}

export async function verifyPin(pin) {
  const rec = await getJSON(K_PIN);
  if (!rec || typeof pin !== 'string') return false;
  return hashPin(pin, rec.salt) === rec.hash;
}

// ---------- Profil ----------
export async function listProfiles() {
  return (await getJSON(K_INDEX, [])).slice().sort();
}

export async function addProfile(code, teacherPin) {
  if (!isValidStudentCode(code)) throw new Error('Kode harus seperti S01.');
  if (!(await verifyPin(teacherPin))) throw new Error('PIN guru salah.');
  const list = await getJSON(K_INDEX, []);
  if (list.includes(code)) throw new Error(`Kode ${code} sudah ada.`);
  list.push(code);
  await setJSON(K_INDEX, list);
  await setJSON(kProfile(code), emptyProgress());
}

export async function removeProfile(code, teacherPin) {
  if (!(await verifyPin(teacherPin))) throw new Error('PIN guru salah.');
  const list = (await getJSON(K_INDEX, [])).filter((c) => c !== code);
  await setJSON(K_INDEX, list);
  await remove(kProfile(code));
  await removeProfileName(code);
  if ((await getActiveProfile()) === code) await remove(K_ACTIVE);
}

export async function getActiveProfile() {
  const code = await getJSON(K_ACTIVE);
  if (!code) return null;
  const list = await getJSON(K_INDEX, []);
  return list.includes(code) ? code : null;
}

export async function setActiveProfile(code) {
  if (code === null) return remove(K_ACTIVE);
  await setJSON(K_ACTIVE, code);
}

export async function getProgress(studentCode) {
  const saved = await getJSON(kProfile(studentCode));
  return { ...emptyProgress(), ...(saved || {}) };
}

export async function saveProgress(studentCode, progress) {
  if (!isValidStudentCode(studentCode)) throw new Error('Kode siswa tidak valid.');
  await setJSON(kProfile(studentCode), progress);
}

/** Ubah progres siswa aktif dengan fungsi mutator, lalu simpan. */
export async function updateProgress(studentCode, mutate) {
  const p = await getProgress(studentCode);
  mutate(p);
  await saveProgress(studentCode, p);
  return p;
}

// ---------- Pengaturan per perangkat (bukan data siswa) ----------
const DEFAULT_SETTINGS = {
  renderMode: null, // null = otomatis, '3d' atau '2d' (Mode Ringan)
  textScale: 1,
  musicOn: true,
  musicVolume: 0.35, // "Sedang" (16 Nov 2026: "Pelan" dinilai terlalu pelan oleh pemilik proyek)
  voiceOn: true,
  wrongSoundOn: true, // bunyi "tetot" saat salah
  supabaseUrl: '', // Project URL Supabase (sinkronisasi log, 16 Nov 2026)
  supabaseKey: '', // anon/publishable key (BUKAN service_role)
};

export async function getSettings() {
  return { ...DEFAULT_SETTINGS, ...(await getJSON(K_SETTINGS, {})) };
}

export async function saveSettings(patch) {
  const s = { ...(await getSettings()), ...patch };
  await setJSON(K_SETTINGS, s);
  return s;
}

/** Label acak per pemasangan (bukan ID perangkat). */
export async function getDeviceTag() {
  let tag = await getJSON(K_TAG);
  if (!tag) {
    tag = `D-${randomId().slice(0, 8)}`;
    await setJSON(K_TAG, tag);
  }
  return tag;
}

// ---------- Nama panggilan (lokal saja, tidak pernah diekspor/disinkronkan) ----------
const K_NAMES = 'profiles:names';

export async function getProfileNames() {
  return getJSON(K_NAMES, {});
}

/** Nama untuk sapaan; jatuh ke kode bila tidak ada nama. */
export async function getProfileName(code) {
  const names = await getProfileNames();
  return names[code] || code;
}

/**
 * Masuk dengan nama: jika nama sudah ada di HP ini → pakai profilnya,
 * jika belum → buat profil baru dengan kode otomatis. Mengembalikan kode siswa.
 */
export async function loginByName(rawName) {
  const name = normalizeName(rawName);
  if (!name) throw new Error('Tulis namamu dulu, ya.');
  const names = await getProfileNames();
  const list = await getJSON(K_INDEX, []);
  const found = list.find((c) => sameName(names[c], name));
  if (found) return found;
  const code = nextStudentCode(list);
  if (!code) throw new Error('Profil di HP ini sudah penuh.');
  list.push(code);
  await setJSON(K_INDEX, list);
  await setJSON(kProfile(code), emptyProgress());
  await setJSON(K_NAMES, { ...names, [code]: name });
  return code;
}

export async function removeProfileName(code) {
  const names = await getProfileNames();
  delete names[code];
  await setJSON(K_NAMES, names);
}

// Log event untuk evaluasi ADDIE (api.md §4), disimpan di IndexedDB.
// Field `synced` (0/1) menandai event yang sudah terunggah (F15).
import { Capacitor } from '@capacitor/core';
import { toCsv } from '../core/csv.js';

const DB_NAME = 'jejakpola';
const STORE = 'events';
let dbPromise = null;
let memory = null; // cadangan bila IndexedDB tidak tersedia

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (!globalThis.indexedDB) {
      memory = [];
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      const store = db.createObjectStore(STORE, { keyPath: 'id' });
      store.createIndex('synced', 'synced');
      store.createIndex('studentCode', 'studentCode');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      memory = [];
      resolve(null);
    };
  });
  return dbPromise;
}

function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(result?.result ?? result);
    t.onerror = () => reject(t.error);
  });
}

function getAll(db) {
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function append(event) {
  const db = await openDb();
  const rec = { ...event, synced: 0 };
  if (!db) {
    memory.push(rec);
    return;
  }
  await tx(db, 'readwrite', (s) => s.put(rec));
}

export async function query({ studentCode, from, to } = {}) {
  const db = await openDb();
  const all = db ? await getAll(db) : memory.slice();
  return all
    .filter((e) => !studentCode || e.studentCode === studentCode)
    .filter((e) => from == null || e.createdAt >= from)
    .filter((e) => to == null || e.createdAt <= to)
    .sort((x, y) => x.createdAt - y.createdAt || x.t - y.t);
}

export async function pending(limit = 200) {
  const all = await query();
  return all.filter((e) => !e.synced).slice(0, limit);
}

export async function countPending() {
  return (await query()).filter((e) => !e.synced).length;
}

export async function markSynced(ids) {
  const set = new Set(ids);
  const db = await openDb();
  if (!db) {
    memory.forEach((e) => set.has(e.id) && (e.synced = 1));
    return;
  }
  const all = await getAll(db);
  await tx(db, 'readwrite', (s) => {
    all.filter((e) => set.has(e.id)).forEach((e) => s.put({ ...e, synced: 1 }));
  });
}

/** Hapus log satu siswa (dipanggil dari area guru, sesudah PIN diperiksa). */
export async function clear(studentCode) {
  const db = await openDb();
  if (!db) {
    memory = memory.filter((e) => e.studentCode !== studentCode);
    return;
  }
  const all = await getAll(db);
  await tx(db, 'readwrite', (s) => {
    all.filter((e) => e.studentCode === studentCode).forEach((e) => s.delete(e.id));
  });
}

/** Bentuk event untuk ekspor: buang field internal. */
function clean(e) {
  const { synced: _s, createdAt: _c, ...rest } = e;
  return rest;
}

/**
 * Ekspor semua log ke JSON/CSV lalu buka Share Sheet (Android)
 * atau unduh berkas (browser). Mengembalikan uri/nama berkas.
 */
export async function exportFile(format) {
  const events = (await query()).map(clean);
  const text = format === 'csv' ? toCsv(events) : JSON.stringify(events, null, 2);
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `jejakpola-log-${stamp}.${format}`;

  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const res = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'Log JejakPola', files: [res.uri] });
    return res.uri;
  }

  const blob = new Blob([text], { type: format === 'csv' ? 'text/csv' : 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return name;
}

// Service worker JejakPola: membuat aplikasi bisa dipasang dan tetap jalan tanpa internet (offline-first).
// Hanya menyimpan file milik aplikasi sendiri. Permintaan ke luar (AI, Supabase) tidak pernah disimpan.
const CACHE = 'jejakpola-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

// Simpan kerangka aplikasi + semua file hasil build (daftar dari asset-list.json, termasuk three.js)
async function precache() {
  const c = await caches.open(CACHE);
  await c.addAll(SHELL);
  try {
    const res = await fetch('./asset-list.json', { cache: 'no-store' });
    const { files } = await res.json();
    await c.addAll(files.map((f) => `./${f}`));
  } catch {
    /* daftar tidak ada (mode dev): file akan disimpan saat pertama dibuka */
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // AI & sinkronisasi: selalu lewat internet

  // Halaman: coba internet dulu (agar versi baru cepat masuk), cadangan dari simpanan
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  // File aplikasi (js, css, gambar): ambil dari simpanan, unduh dan simpan bila belum ada
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

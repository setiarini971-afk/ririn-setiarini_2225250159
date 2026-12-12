// Pasang aplikasi (PWA) di semua perangkat: Android & laptop lewat tombol "Pasang",
// iPhone/iPad lewat Safari → Bagikan → "Tambah ke Layar Utama".
import { Capacitor } from '@capacitor/core';
import { h, button, sheet } from './components.js';

let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Dipanggil sekali saat aplikasi mulai. */
export function setupInstall() {
  if (Capacitor.isNativePlatform()) return; // APK sudah terpasang
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* mis. di dalam bingkai yang melarang service worker: aplikasi tetap jalan */
      });
    });
  }
}

function showGuide() {
  const steps = isIos()
    ? ['Buka link ini di Safari.', 'Ketuk tombol Bagikan (kotak dengan panah ke atas).', 'Pilih “Tambah ke Layar Utama”.', 'Ketuk “Tambah”. Ikon JejakPola muncul di layar.']
    : ['Buka link ini di Chrome atau Edge.', 'Ketuk menu ⋮ di pojok kanan atas.', 'Pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.', 'Ikon JejakPola muncul di layar atau desktop.'];
  sheet('Pasang aplikasi', [h('ol', { class: 'checklist' }, ...steps.map((s) => h('li', {}, s)))]);
}

/** Tombol "Pasang aplikasi"; tidak tampil bila sudah terpasang atau di APK. */
export function installButton() {
  if (Capacitor.isNativePlatform() || isStandalone()) return null;
  const btn = button('📲 Pasang aplikasi', async () => {
    if (!deferredPrompt) return showGuide();
    deferredPrompt.prompt();
    await deferredPrompt.userChoice.catch(() => null);
    deferredPrompt = null;
  }, { small: true });
  return btn;
}

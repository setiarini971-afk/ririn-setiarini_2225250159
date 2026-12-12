// Navigasi berbasis hash, mis. #/latihan/L3/L3-02.
// Setiap layar: export function render(root, params) → fungsi cleanup (opsional).
import { getState, setState } from './store.js';
import { log } from './logger.js';
import { closeOverlays } from '../ui/components.js';
import { stopVoice } from '../ui/audio.js';

import * as selectStudent from '../screens/select-student.js';
import * as home from '../screens/home.js';
import * as warmup from '../screens/warmup.js';
import * as terms from '../screens/terms.js';
import * as stairs from '../screens/stairs.js';
import * as example from '../screens/example.js';
import * as levels from '../screens/levels.js';
import * as problem from '../screens/problem.js';
import * as summary from '../screens/summary.js';
import * as settings from '../screens/settings.js';
import * as quiz from '../screens/quiz.js';
import * as ask from '../screens/ask.js';
import * as materi from '../screens/materi.js';
import * as pretest from '../screens/pretest.js';
import * as calculator from '../screens/calculator.js';
import * as berpikir from '../screens/berpikir.js';
import * as alat from '../screens/alat.js';

const ROUTES = [
  { re: /^\/siswa$/, screen: 'S0', mod: selectStudent, open: true },
  { re: /^\/$/, screen: 'S1', mod: home },
  { re: /^\/pemanasan$/, screen: 'S2', mod: warmup },
  { re: /^\/istilah$/, screen: 'S3', mod: terms },
  { re: /^\/tangga$/, screen: 'S4', mod: stairs },
  { re: /^\/contoh(?:\/([\w-]+))?$/, screen: 'S5', mod: example, keys: ['id'] },
  { re: /^\/latihan$/, screen: 'S6', mod: levels },
  { re: /^\/latihan\/(L[1-5])\/([\w-]+)$/, screen: 'S7', mod: problem, keys: ['level', 'pid'] },
  { re: /^\/ringkasan$/, screen: 'S10', mod: summary },
  { re: /^\/pengaturan$/, screen: 'S11', mod: settings },
  { re: /^\/kuis$/, screen: 'S12', mod: quiz },
  { re: /^\/tanya$/, screen: 'S13', mod: ask },
  { re: /^\/materi$/, screen: 'S14', mod: materi },
  { re: /^\/tes-awal$/, screen: 'S15', mod: pretest },
  { re: /^\/kalkulator$/, screen: 'S16', mod: calculator },
  { re: /^\/berpikir$/, screen: 'S17', mod: berpikir }, // RMT Fase I
  { re: /^\/alat$/, screen: 'S18', mod: alat }, // RMT Fase II
];

let root = null;
let cleanup = null;
let renderToken = 0;

export function go(path) {
  if (location.hash === `#${path}`) handle();
  else location.hash = path;
}

export function back(fallback = '/') {
  go(fallback);
}

async function handle() {
  const path = location.hash.replace(/^#/, '') || '/';
  const route = ROUTES.find((r) => r.re.test(path));
  if (!route) return go('/');
  if (!route.open && !getState().profile) return go('/siswa');

  const m = path.match(route.re);
  const params = {};
  (route.keys || []).forEach((k, i) => (params[k] = m[i + 1]));

  const token = ++renderToken;
  closeOverlays();
  stopVoice(); // jangan ada ucapan pujian yang terlambat di layar berikutnya
  if (cleanup) {
    try {
      await cleanup();
    } catch {
      /* abaikan */
    }
    cleanup = null;
  }
  if (token !== renderToken) return;

  setState({ screen: route.screen });
  root.replaceChildren();
  window.scrollTo(0, 0);
  log('screen_view');
  const result = await route.mod.render(root, params);
  if (token !== renderToken) {
    if (typeof result === 'function') result();
    return;
  }
  cleanup = typeof result === 'function' ? result : null;
  root.querySelector('h1')?.focus?.();
}

export function startRouter(el) {
  root = el;
  window.addEventListener('hashchange', handle);
  handle();
}

/** Muat ulang layar saat ini (mis. setelah ganti pengaturan). */
export function refresh() {
  handle();
}

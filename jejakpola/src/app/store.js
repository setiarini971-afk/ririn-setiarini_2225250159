// State global sederhana (pub/sub). Tanpa framework.

const state = {
  profile: null, // kode siswa aktif, mis. "S03"
  sessionId: null,
  sessionStart: 0,
  screen: null, // kode layar aktif, mis. "S7"
  settings: null,
};

const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

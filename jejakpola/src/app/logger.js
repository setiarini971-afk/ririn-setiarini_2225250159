// Membuat event log sesuai skema api.md §4 dan menyimpannya per siswa.
import { getState, setState } from './store.js';
import { append } from '../data/log-repo.js';

const uuid = () =>
  globalThis.crypto?.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;

/**
 * @param type   jenis event (session_start, step_answer, hint_open, …)
 * @param fields field tambahan: problemId, stepId, input, correct, errorType, hintLevel, durationMs
 */
export function log(type, fields = {}) {
  const st = getState();
  if (!st.profile || !st.sessionId) return Promise.resolve();
  const event = {
    id: uuid(),
    v: 1,
    studentCode: st.profile,
    sessionId: st.sessionId,
    t: Date.now() - st.sessionStart,
    type,
    screen: st.screen,
    problemId: null,
    stepId: null,
    input: null,
    correct: null,
    errorType: null,
    hintLevel: null,
    durationMs: null,
    ...fields,
    createdAt: Date.now(), // hanya untuk urutan lokal; tidak diekspor
  };
  return append(event).catch(() => {});
}

export function startSession(code) {
  setState({ profile: code, sessionId: uuid(), sessionStart: Date.now() });
  log('session_start');
}

export async function endSession() {
  const st = getState();
  if (st.profile && st.sessionId) await log('session_end', { durationMs: Date.now() - st.sessionStart });
  setState({ sessionId: null });
}

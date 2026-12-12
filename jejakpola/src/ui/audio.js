// Suara JejakPola: musik latar + apresiasi lisan saat benar + bunyi "te-tot" saat salah.
// Keputusan pemilik proyek: 13 Nov 2026 (musik & pujian), 16 Nov 2026 ("Keren!"/"Good job!", "te-tot",
// musik yang lebih menyemangati, pujian harus langsung terdengar).
// Penyeimbang beban kognitif (EL03): volume musik kecil, tanpa lirik, melodi hanya separuh waktu,
// bisa dimatikan (tombol 🎵 di Beranda / Pengaturan), dan berhenti saat aplikasi di latar belakang.
// Semua bunyi dibuat oleh Web Audio (tanpa berkas MP3 → offline dan APK tetap kecil).
import { Capacitor } from '@capacitor/core';
import { pickPraise, FINISH_PRAISES } from '../core/praise.js';

let ctx = null;
let master = null;
let musicGain = null;
let noiseBuf = null;
let musicTimer = null;
let musicWanted = false;
let voiceOn = true;
let wrongOn = true;
let musicVolume = 0.35; // 0..1 ("Sedang")
let praiseIndex = 0;
let ttsPlugin = null;
let idVoice = null; // suara Bahasa Indonesia (web), disiapkan di awal agar pujian langsung terdengar

// ---------- Musik latar: "pop ceria" (16 Nov 2026) ----------
// Tempo 104 ketukan/menit, nada mayor, bas memantul, ketukan drum lembut.
// Melodi hanya pada putaran genap → separuh waktu hanya iringan, supaya tidak terus menarik perhatian.
const BPM = 104;
const BEAT = 60 / BPM;
const BAR_SEC = BEAT * 4;

// Frekuensi nada (Hz)
const N = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

// Progresi pop C – G – Am – F (dua kali): [akar bas, akor]
const BARS = [
  [N.C2, [N.C4, N.E4, N.G4]],
  [N.G2, [N.B3, N.D4, N.G4]],
  [N.A2, [N.C4, N.E4, N.A4]],
  [N.F2, [N.C4, N.F4, N.A4]],
  [N.C2, [N.C4, N.E4, N.G4]],
  [N.G2, [N.B3, N.D4, N.G4]],
  [N.A2, [N.C4, N.E4, N.A4]],
  [N.F2, [N.C4, N.F4, N.A4]],
];

// Melodi ceria per bar: [ketukan mulai, nada, panjang (ketukan)] — banyak not ½ ketukan agar "melompat"
const MELODY = [
  [[0, N.E5, 0.5], [0.5, N.G5, 0.5], [1, N.G5, 1], [2.5, N.E5, 0.5], [3, N.D5, 1]],
  [[0, N.D5, 0.5], [0.5, N.G5, 0.5], [1, N.G5, 1], [2.5, N.D5, 0.5], [3, N.B4, 1]],
  [[0, N.C5, 0.5], [0.5, N.E5, 0.5], [1, N.A5, 1], [2.5, N.G5, 0.5], [3, N.E5, 1]],
  [[0, N.F5, 1], [1, N.E5, 0.5], [1.5, N.D5, 0.5], [2, N.C5, 2]],
  [[0, N.E5, 0.5], [0.5, N.G5, 0.5], [1, N.G5, 1], [2.5, N.A5, 0.5], [3, N.G5, 1]],
  [[0, N.D5, 0.5], [0.5, N.G5, 0.5], [1, N.B4, 1], [2.5, N.D5, 0.5], [3, N.G5, 1]],
  [[0, N.E5, 0.5], [0.5, N.C5, 0.5], [1, N.A4, 1], [2, N.C5, 0.5], [2.5, N.E5, 0.5], [3, N.A5, 1]],
  [[0, N.G5, 1], [1, N.F5, 0.5], [1.5, N.E5, 0.5], [2, N.C5, 2]],
];

function ensureCtx() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 1;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.0001;
  // Saringan lolos-bawah: cerah tetapi tidak menusuk telinga
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2600;
  musicGain.connect(lp);
  lp.connect(master);
  // Derau putih pendek untuk bunyi "cik" hi-hat
  noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Nada lembut serbaguna (dipakai juga untuk bunyi "ting"). */
function tone(freq, start, dur, peak, type = 'sine', dest = musicGain) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.03, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(dest);
  o.start(start);
  o.stop(start + dur + 0.05);
}

/** Nada petik (piano/marimba): serangan cepat lalu meluruh. */
function pluck(freq, start, dur, peak, type = 'triangle') {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + 0.008);
  g.gain.exponentialRampToValueAtTime(peak * 0.3, start + Math.min(0.25, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  g.connect(musicGain);
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  o.start(start);
  o.stop(start + dur + 0.05);
}

/** Ketukan bas drum lembut (nada turun cepat). */
function kick(start, peak = 0.22) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(130, start);
  o.frequency.exponentialRampToValueAtTime(45, start + 0.12);
  g.gain.setValueAtTime(peak, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
  o.connect(g);
  g.connect(musicGain);
  o.start(start);
  o.stop(start + 0.2);
}

/** Hi-hat "cik" sangat pelan. */
function hat(start, peak = 0.025) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
  src.connect(hp);
  hp.connect(g);
  g.connect(musicGain);
  src.start(start);
  src.stop(start + 0.06);
}

let bar = 0;
function scheduleBar(at) {
  const k = bar % BARS.length;
  const round = Math.floor(bar / BARS.length);
  const [root, chord] = BARS[k];
  const b = (beat) => at + beat * BEAT;

  // Drum lembut: bas drum di ketukan 1 & 3, hi-hat di setiap "dan"
  kick(b(0));
  kick(b(2), 0.16);
  [0.5, 1.5, 2.5, 3.5].forEach((x) => hat(b(x)));

  // Bas memantul: akar – oktaf – kuint – akar
  pluck(root, b(0), BEAT * 0.9, 0.16, 'triangle');
  pluck(root * 2, b(1.5), BEAT * 0.45, 0.1, 'triangle');
  pluck(root * 1.5, b(2), BEAT * 0.9, 0.13, 'triangle');
  pluck(root * 2, b(3.5), BEAT * 0.45, 0.1, 'triangle');

  // Akor pendek-pendek ("stab") di ketukan 2 dan 4 → rasa ceria
  [1, 3].forEach((x) => chord.forEach((f) => pluck(f, b(x), BEAT * 0.6, 0.03, 'sine')));

  // Melodi marimba hanya pada putaran genap
  if (round % 2 === 1) {
    MELODY[k].forEach(([beat, f, len]) => pluck(f, b(beat), len * BEAT + 0.15, 0.05, 'sine'));
  }
  bar++;
}

let nextBarAt = 0;
function musicLoop() {
  if (!ctx || !musicWanted) return;
  nextBarAt = ctx.currentTime + 0.15;
  // Penjadwal "lihat ke depan": menyiapkan ± 1 bar di depan waktu audio.
  // Aman saat aplikasi di latar belakang (ctx berhenti → jadwal tidak menumpuk).
  const tick = () => {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextBarAt < now) nextBarAt = now + 0.1;
    while (nextBarAt < now + BAR_SEC) {
      scheduleBar(nextBarAt);
      nextBarAt += BAR_SEC;
    }
  };
  tick();
  musicTimer = setInterval(tick, 400);
}

function applyMusicVolume() {
  if (!ctx || !musicGain) return;
  // 16 Nov 2026: pemilik proyek menilai musik terlalu pelan → penguat dinaikkan dari 0,6 ke 1,6
  const target = musicWanted ? Math.max(0.0001, musicVolume * 1.6) : 0.0001;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setTargetAtTime(target, ctx.currentTime, 0.4);
}

/** Rendahkan musik sebentar agar suara lain terdengar jelas. */
function duck(ms) {
  if (!ctx || !musicWanted || !musicGain) return;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setTargetAtTime(Math.max(0.0001, musicVolume * 0.4), ctx.currentTime, 0.03);
  setTimeout(applyMusicVolume, ms);
}

/** Dipanggil setelah ketukan pertama (kebijakan autoplay browser/WebView). */
export function unlockAudio() {
  const c = ensureCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  if (musicWanted && !musicTimer) {
    musicLoop();
    applyMusicVolume();
  }
  warmUpVoice(); // siapkan mesin suara sekarang, bukan saat jawaban benar
}

export function configureAudio({ music, voice, volume, wrong }) {
  if (typeof voice === 'boolean') voiceOn = voice;
  if (typeof wrong === 'boolean') wrongOn = wrong;
  if (typeof volume === 'number') musicVolume = volume;
  if (typeof music === 'boolean') {
    musicWanted = music;
    if (ctx) {
      if (music && !musicTimer) musicLoop();
      if (!music && musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    }
  }
  applyMusicVolume();
}

/** Hentikan sementara saat aplikasi ke latar belakang. */
export function pauseAll() {
  if (ctx && ctx.state === 'running') ctx.suspend();
  stopVoice();
}

export function resumeAll() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

/** Bunyi "ting" dua nada naik, langsung bersamaan dengan ucapan pujian. */
function chime() {
  const c = ensureCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  const t = c.currentTime + 0.01;
  tone(784, t, 0.3, 0.09, 'sine', master);
  tone(1046.5, t + 0.1, 0.4, 0.09, 'sine', master);
}

// ---------- Suara ucapan (TTS) ----------
// Agar pujian LANGSUNG terdengar:
// 1) mesin suara disiapkan di awal (warmUpVoice), 2) tanpa jeda sebelum bicara,
// 3) satu bahasa saja (id-ID) — berganti bahasa membuat Android memuat mesin lain dan terlambat,
// 4) ucapan yang belum mulai dalam 1,2 detik dibatalkan, dan ucapan lama dihentikan saat siswa lanjut.
const STALE_MS = 1200;
let speechSeq = 0;

function pickIdVoice() {
  const voices = globalThis.speechSynthesis?.getVoices?.() || [];
  idVoice = voices.find((v) => /^id(-|_|$)/i.test(v.lang)) || null;
}

function warmUpVoice() {
  if (ttsPlugin !== null) return;
  if (Capacitor.isNativePlatform()) {
    import('@capacitor-community/text-to-speech')
      .then((m) => {
        ttsPlugin = m.TextToSpeech;
      })
      .catch(() => {
        ttsPlugin = false;
      });
    ttsPlugin = undefined; // sedang dimuat
    return;
  }
  if (!globalThis.speechSynthesis) {
    ttsPlugin = false;
    return;
  }
  ttsPlugin = 'web';
  pickIdVoice();
  globalThis.speechSynthesis.addEventListener?.('voiceschanged', pickIdVoice);
}

/** Hentikan ucapan yang sedang/akan diputar (dipanggil saat siswa pindah soal/layar). */
export function stopVoice() {
  speechSeq++;
  try {
    if (ttsPlugin === 'web') globalThis.speechSynthesis.cancel();
    else if (ttsPlugin) ttsPlugin.stop().catch(() => {});
  } catch {
    /* abaikan */
  }
}

function say(text, { rate = 1.1 } = {}) {
  if (ttsPlugin === null) warmUpVoice();
  const seq = ++speechSeq;
  duck(1400);
  try {
    if (ttsPlugin === 'web') {
      const synth = globalThis.speechSynthesis;
      if (synth.speaking || synth.pending) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'id-ID';
      if (idVoice) u.voice = idVoice;
      u.rate = rate;
      u.pitch = 1.15;
      let started = false;
      u.onstart = () => {
        started = true;
      };
      synth.speak(u);
      // Jika mesin suara lambat, lebih baik diam daripada bicara setelah siswa lanjut
      setTimeout(() => {
        if (!started && seq === speechSeq) synth.cancel();
      }, STALE_MS);
      return;
    }
    if (ttsPlugin) {
      ttsPlugin.speak({ text, lang: 'id-ID', rate, pitch: 1.15, volume: 1.0, category: 'ambient' }).catch(() => {});
    }
  } catch {
    /* suara ucapan tidak tersedia: bunyi "ting" sudah cukup */
  }
}

/** Apresiasi lisan untuk satu langkah yang benar. Mengembalikan teks yang ditampilkan. */
export function praiseCorrect() {
  const text = pickPraise(praiseIndex++);
  if (voiceOn) {
    chime();
    say(text, { rate: 1.15 });
  }
  return text;
}

/** Apresiasi saat satu soal/bagian selesai. */
export function praiseFinish() {
  const text = pickPraise(praiseIndex++, FINISH_PRAISES);
  if (voiceOn) {
    chime();
    say(text, { rate: 1.1 });
  }
  return text;
}

/**
 * Bunyi "te-tot" saat jawaban salah (keputusan pemilik proyek, 16 Nov 2026).
 * Pendek (± 0,6 detik), turun dua nada, disaring agar tidak kasar. Bisa dimatikan di Pengaturan.
 */
export function soundWrong() {
  if (!wrongOn) return;
  const c = ensureCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  stopVoice();
  const soft = c.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 900;
  soft.connect(master);
  const t = c.currentTime + 0.01;
  [
    [392, t, 0.18],
    [262, t + 0.22, 0.36],
  ].forEach(([f, start, dur]) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.06, start + 0.02);
    g.gain.setValueAtTime(0.06, start + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(soft);
    o.start(start);
    o.stop(start + dur + 0.05);
  });
  duck(900);
}

/** Untuk tombol 🎵 di Beranda. */
export function isMusicOn() {
  return musicWanted;
}

/** Bacakan teks materi saat siswa mengetuk "Bacakan" (selalu atas permintaan siswa). */
export function speak(text) {
  say(text, { rate: 1 });
}

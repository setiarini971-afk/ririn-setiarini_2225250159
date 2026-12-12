// Menerapkan pengaturan perangkat ke tampilan dan audio.
import { setState } from './app/store.js';
import { configureAudio } from './ui/audio.js';

export function applySettings(s) {
  const root = document.documentElement;
  root.style.setProperty('--text-scale', String(s.textScale || 1));
  root.classList.toggle('lite', s.renderMode === '2d');
  configureAudio({ music: Boolean(s.musicOn), voice: Boolean(s.voiceOn), volume: s.musicVolume, wrong: s.wrongSoundOn !== false });
  setState({ settings: s });
}

// Bootstrap JejakPola.
import './ui/tokens.css';
import './ui/base.css';
import './ui/login.css';
import './ui/rmt.css';
import './ui/theme.css';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { startRouter } from './app/router.js';
import { getState } from './app/store.js';
import { startSession, endSession } from './app/logger.js';
import { getActiveProfile, getSettings } from './data/progress-repo.js';
import { startAutoSync } from './data/sync.js';
import { applySettings } from './main-settings.js';
import { unlockAudio, pauseAll, resumeAll } from './ui/audio.js';
import { setupInstall } from './ui/install.js';

setupInstall();

async function boot() {
  applySettings(await getSettings());

  const code = await getActiveProfile();
  if (code) startSession(code);

  // Audio baru boleh berbunyi setelah ketukan pertama (kebijakan autoplay)
  const unlock = () => unlockAudio();
  document.addEventListener('pointerdown', unlock, { passive: true });

  startRouter(document.getElementById('app'));
  startAutoSync();

  if (Capacitor.isNativePlatform()) {
    App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        resumeAll();
        if (getState().profile && !getState().sessionId) startSession(getState().profile);
      } else {
        pauseAll();
        endSession();
      }
    });
    App.addListener('backButton', () => {
      const path = location.hash.replace(/^#/, '') || '/';
      if (path === '/' || path === '/siswa') App.exitApp();
      else history.back();
    });
  } else {
    document.addEventListener('visibilitychange', () => (document.hidden ? pauseAll() : resumeAll()));
  }
}

boot();

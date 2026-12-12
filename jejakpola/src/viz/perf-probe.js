// Mengukur fps selama ±2 detik pertama di layar Tangga Pola (architecture.md §6).

export function measureFps(renderFrame, durationMs = 2000) {
  return new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();
    function loop(now) {
      renderFrame();
      frames++;
      if (now - start < durationMs) requestAnimationFrame(loop);
      else resolve((frames * 1000) / (now - start));
    }
    requestAnimationFrame(loop);
  });
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Mode awal: pilihan tersimpan → RAM ≤ 2 GB atau tanpa WebGL → 2D, selain itu 3D. */
export function preferredMode(savedMode) {
  if (savedMode === '2d' || savedMode === '3d') return savedMode;
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return '2d';
  return webglAvailable() ? '3d' : '2d';
}

export const MIN_FPS = 20;

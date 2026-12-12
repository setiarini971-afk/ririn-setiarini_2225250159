// Pintu masuk visual Tangga Pola. Layar tidak perlu tahu mode mana yang aktif (api.md §5).

/**
 * @param opts { mode: '3d'|'2d', a, b, n, maxCubeN, onFallback(reason) }
 */
export async function createStairs(container, opts) {
  if (opts.mode === '3d') {
    try {
      const m = await import('./stairs3d.js');
      return await m.createStairs3d(container, opts);
    } catch (err) {
      container.replaceChildren();
      opts.onFallback?.(String(err?.message || err));
    }
  }
  const m = await import('./stairs2d.js');
  return m.createStairs2d(container, opts);
}

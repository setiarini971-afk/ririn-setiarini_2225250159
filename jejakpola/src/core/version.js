// Perbandingan nomor versi "0.3.0" untuk cek pembaruan APK (F17).

export function compareVersions(x, y) {
  const pa = String(x).split('.').map((s) => parseInt(s, 10) || 0);
  const pb = String(y).split('.').map((s) => parseInt(s, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

/** Jeda coba ulang sinkronisasi: 30 dtk, 60 dtk, 120 dtk, …, maksimal 30 menit. */
export function backoffMs(failures) {
  if (!failures || failures < 1) return 0;
  return Math.min(30_000 * 2 ** (failures - 1), 30 * 60_000);
}

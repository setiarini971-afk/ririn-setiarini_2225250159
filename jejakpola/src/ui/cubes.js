// Tangga kubus 3D yang bisa DIPUTAR siswa (CSS 3D, tanpa three.js → ringan di HP RAM 2 GB).
// Bermakna (agents.md aturan 6): kolom ke-k berisi Uₖ kubus; biru = suku pertama (a), oranye = tambahan beda (b).
// Interaksi dikendalikan siswa: geser untuk memutar, tombol "Kembalikan sudut". TIDAK ada rotasi otomatis.
import { h } from './components.js';
import { sub } from '../core/format.js';

const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'];
const DEFAULT_RX = -22; // sudut pandang awal (derajat)
const DEFAULT_RY = -32;

/**
 * @param counts  banyak kubus per kolom, mis. [2, 4, 6, 8]
 * @param opts.a        banyak kubus biru (suku pertama)
 * @param opts.small    versi kecil statis untuk logo
 * @param opts.labels   tampilkan label U₁, U₂, …
 * @param opts.size     ukuran rusuk kubus (px)
 */
export function cubeStairs(counts = [2, 3, 4, 5], { a = counts[0], small = false, labels = true, size } = {}) {
  const s = size ?? (small ? 10 : 22);
  const gap = Math.round(s * 0.45);
  const step = s + gap;
  const width = counts.length * step - gap;
  const height = Math.max(...counts) * s;

  const world = h('div', { class: 'world3d' });
  world.style.setProperty('--s', `${s}px`);
  counts.forEach((count, k) => {
    for (let j = 0; j < count; j++) {
      const cube = h('div', { class: `c3 ${j < a ? 'c3-a' : 'c3-b'}` }, ...FACES.map((f) => h('i', { class: `f ${f}` })));
      // x: kolom ke kanan, y: tumpukan ke atas (pusat dunia di tengah gambar)
      cube.style.transform = `translate3d(${k * step - width / 2}px, ${-(j + 1) * s + height / 2}px, 0px)`;
      world.append(cube);
    }
    if (labels) {
      const lbl = h('span', { class: 'lbl3d' }, `U${sub(k + 1)}`);
      lbl.style.transform = `translate3d(${k * step - width / 2}px, ${height / 2 + 4}px, ${s / 2}px)`;
      world.append(lbl);
    }
  });

  const scene = h('div', { class: `scene3d ${small ? 'small' : ''}`, 'aria-hidden': 'true' }, world);
  scene.style.height = `${height + (labels ? 28 : 8) + (small ? 6 : 40)}px`;

  let rx = DEFAULT_RX;
  let ry = DEFAULT_RY;
  const paint = () => {
    world.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  };
  paint();
  if (small) return scene;

  // Geser (jari/mouse) untuk melihat dari arah lain
  let drag = null;
  scene.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, rx, ry };
    scene.setPointerCapture?.(e.pointerId);
    scene.classList.add('dragging');
  });
  scene.addEventListener('pointermove', (e) => {
    if (!drag) return;
    ry = drag.ry + (e.clientX - drag.x) * 0.6;
    rx = Math.max(-85, Math.min(20, drag.rx - (e.clientY - drag.y) * 0.5));
    paint();
  });
  const end = () => {
    drag = null;
    scene.classList.remove('dragging');
  };
  scene.addEventListener('pointerup', end);
  scene.addEventListener('pointercancel', end);

  const reset = h('button', { class: 'btn btn-small', type: 'button' }, '↺ Kembalikan sudut');
  reset.addEventListener('click', () => {
    rx = DEFAULT_RX;
    ry = DEFAULT_RY;
    paint();
  });

  return h(
    'div',
    { class: 'cube-viewer' },
    scene,
    h('div', { class: 'cube-viewer-bar' }, h('span', { class: 'muted' }, '👆 Geser gambar untuk memutar'), reset),
  );
}

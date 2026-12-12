// Tangga Pola 3D (three.js) — F3, design.md §5.
// Anggaran perangkat entry-level (architecture.md §6): satu InstancedMesh (1 draw call untuk semua balok),
// MeshLambertMaterial, tanpa bayangan/tekstur, pixel ratio ≤ 1.5, render hanya saat ada perubahan.
// Label (nomor suku, +b) memakai elemen HTML/SVG di atas kanvas, bukan teks 3D.
import { nthTerm } from '../core/sequence.js';
import { fmt } from '../core/format.js';
import { compactTable, cssColor, emitter, prefersReducedMotion, wait } from './common.js';
import { measureFps } from './perf-probe.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const GAP_X = 1.6; // jarak antarkolom
const BLOCK_H = 0.5; // tinggi satu balok
const MAX_CUBES = 200;

export async function createStairs3d(container, { a, b, n, maxCubeN = 8 }) {
  const THREE = await import('three');
  const ev = emitter();
  let curN = n;
  let disposed = false;

  // ---------- Kanvas & renderer ----------
  const canvas = document.createElement('canvas');
  const overlay = document.createElement('div');
  overlay.className = 'viz-overlay';
  const arcs = document.createElementNS(SVG_NS, 'svg');
  arcs.setAttribute('width', '100%');
  arcs.setAttribute('height', '100%');
  arcs.style.position = 'absolute';
  arcs.style.inset = '0';
  overlay.append(arcs);
  container.replaceChildren(canvas, overlay);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  } catch {
    container.replaceChildren();
    throw new Error('WebGL tidak tersedia');
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const group = new THREE.Group();
  scene.add(group);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const sun = new THREE.DirectionalLight(0xffffff, 0.85);
  sun.position.set(4, 8, 6);
  scene.add(sun);

  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);

  // ---------- Balok (InstancedMesh) ----------
  let capacity = 0;
  for (let k = 1; k <= maxCubeN; k++) capacity += nthTerm(a, b, k);
  capacity = Math.min(capacity, MAX_CUBES);
  const geometry = new THREE.BoxGeometry(1, BLOCK_H * 0.88, 1);
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);

  const colA = new THREE.Color(cssColor('--c-cube-a'));
  const colB = new THREE.Color(cssColor('--c-cube-b'));
  const colHL = new THREE.Color(cssColor('--c-cube-hl'));
  const tmp = new THREE.Object3D();

  const maxU = Math.max(...Array.from({ length: maxCubeN }, (_, i) => nthTerm(a, b, i + 1)));
  const colX = (k) => (k - (curN + 1) / 2) * GAP_X;

  // Lepas dari atas: offset vertikal kolom terakhir saat animasi 300 ms
  let dropOffset = 0;
  let highlightCol = 0; // kolom yang balok oranye barunya disorot
  let highlightUpTo = 0; // panah 1..k disorot

  function layout() {
    let i = 0;
    for (let k = 1; k <= curN && k <= maxCubeN; k++) {
      const u = nthTerm(a, b, k);
      const prev = k === 1 ? 0 : nthTerm(a, b, k - 1);
      for (let j = 0; j < u && i < capacity; j++, i++) {
        const lift = k === curN ? dropOffset : 0;
        tmp.position.set(colX(k), (j + 0.5) * BLOCK_H + lift, 0);
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
        let c = j < a ? colA : colB;
        if (k === highlightCol && j >= prev) c = colHL;
        mesh.setColorAt(i, c);
      }
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // ---------- Kamera isometrik terkunci + muat pas ----------
  function fitCamera() {
    const w = container.clientWidth || 320;
    const h = container.clientHeight || 300;
    renderer.setSize(w, h, false);
    const totalW = maxCubeN * GAP_X;
    const totalH = maxU * BLOCK_H;
    const center = new THREE.Vector3(0, totalH / 2, 0);
    camera.position.set(center.x + 14, center.y + 12, center.z + 20);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    // proyeksikan sudut kotak pembatas ke ruang kamera, lalu atur frustum
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const v = new THREE.Vector3();
    for (const x of [-totalW / 2, totalW / 2])
      for (const y of [0, totalH + 1.5])
        for (const z of [-0.6, 0.6]) {
          v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
          minX = Math.min(minX, v.x);
          maxX = Math.max(maxX, v.x);
          minY = Math.min(minY, v.y);
          maxY = Math.max(maxY, v.y);
        }
    const pad = 1.6;
    let halfW = (maxX - minX) / 2 + pad;
    let halfH = (maxY - minY) / 2 + pad;
    const aspect = w / h;
    if (halfW / halfH > aspect) halfH = halfW / aspect;
    else halfW = halfH * aspect;
    const cx = (maxX + minX) / 2;
    const cy = (maxY + minY) / 2;
    camera.left = cx - halfW;
    camera.right = cx + halfW;
    camera.top = cy + halfH;
    camera.bottom = cy - halfH;
    camera.updateProjectionMatrix();
  }

  // ---------- Label HTML di atas kanvas ----------
  const proj = new THREE.Vector3();
  function toScreen(x, y, z) {
    proj.set(x, y, z).applyMatrix4(group.matrixWorld).project(camera);
    return { x: ((proj.x + 1) / 2) * container.clientWidth, y: ((1 - proj.y) / 2) * container.clientHeight };
  }

  function updateOverlay() {
    overlay.querySelectorAll('.lbl').forEach((e) => e.remove());
    arcs.replaceChildren();
    if (curN > maxCubeN) return;
    const tops = [];
    for (let k = 1; k <= curN; k++) {
      const u = nthTerm(a, b, k);
      const base = toScreen(colX(k), 0, 0.6);
      const lbl = document.createElement('span');
      lbl.className = 'lbl lbl-n';
      lbl.style.left = `${base.x}px`;
      lbl.style.top = `${base.y + 14}px`;
      lbl.textContent = `ke-${k}`;
      overlay.append(lbl);
      tops.push(toScreen(colX(k), u * BLOCK_H + (k === curN ? dropOffset : 0) + 0.2, 0));
    }
    for (let k = 1; k < curN; k++) {
      const p = tops[k - 1];
      const q = tops[k];
      const peak = Math.min(p.y, q.y) - 24;
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', `M ${p.x} ${p.y} Q ${(p.x + q.x) / 2} ${peak} ${q.x} ${q.y}`);
      if (k <= highlightUpTo) path.setAttribute('class', 'hl');
      arcs.append(path);
      const lbl = document.createElement('span');
      lbl.className = `lbl lbl-b ${k <= highlightUpTo ? 'hl' : ''}`;
      lbl.style.left = `${(p.x + q.x) / 2}px`;
      lbl.style.top = `${peak + 6}px`;
      lbl.textContent = `+${fmt(b)}`;
      overlay.append(lbl);
    }
  }

  // ---------- Tabel ringkas untuk n > 8 ----------
  let tableEl = null;
  function syncTable() {
    tableEl?.remove();
    tableEl = null;
    canvas.style.visibility = curN > maxCubeN ? 'hidden' : 'visible';
    if (curN > maxCubeN) {
      tableEl = compactTable(a, b, curN);
      container.append(tableEl);
    }
  }

  function render() {
    if (disposed) return;
    layout();
    renderer.render(scene, camera);
    updateOverlay();
  }

  // ---------- Putar dengan satu jari (keputusan pemilik proyek, 16 Nov 2026: "bisa dilihat dari berbagai arah") ----------
  // Geser kiri-kanan = putar penuh 360°, geser atas-bawah = miring (dibatasi agar tangga tidak terbalik).
  // Hanya bergerak saat siswa menggeser; tidak ada rotasi otomatis. Tombol "Kembalikan sudut" tetap ada.
  let last = null;
  let emitted = false;
  function onDown(e) {
    last = { x: e.clientX, y: e.clientY };
    emitted = false;
    canvas.setPointerCapture?.(e.pointerId);
  }
  function onMove(e) {
    if (!last) return;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    last = { x: e.clientX, y: e.clientY };
    group.rotation.y += dx * 0.012;
    group.rotation.x = Math.max(-0.5, Math.min(0.9, group.rotation.x + dy * 0.008));
    render();
    if (!emitted) {
      ev.emit('interact', { action: 'rotate' });
      emitted = true;
    }
  }
  function onUp() {
    last = null;
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  const ro = new ResizeObserver(() => {
    fitCamera();
    render();
  });
  ro.observe(container);

  fitCamera();
  syncTable();
  render();

  async function animateDrop() {
    if (prefersReducedMotion()) return;
    const start = performance.now();
    const from = 3;
    await new Promise((resolve) => {
      function step(now) {
        if (disposed) return resolve();
        const t = Math.min(1, (now - start) / 300);
        dropOffset = from * (1 - t) * (1 - t);
        render();
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      }
      requestAnimationFrame(step);
    });
    dropOffset = 0;
    render();
  }

  return {
    mode: '3d',
    getN: () => curN,
    setN(next) {
      const grew = next === curN + 1;
      curN = Math.max(1, next);
      highlightCol = 0;
      highlightUpTo = 0;
      syncTable();
      if (grew && curN <= maxCubeN) animateDrop();
      else render();
    },
    async highlightJumps(onStep) {
      if (curN > maxCubeN) {
        onStep?.(curN - 1);
        return;
      }
      for (let k = 1; k < curN; k++) {
        if (disposed) return;
        highlightUpTo = k;
        highlightCol = k + 1;
        render();
        onStep?.(k);
        await wait(600);
      }
      highlightCol = 0;
      render();
    },
    resetCamera() {
      group.rotation.set(0, 0, 0);
      render();
    },
    /** fps rata-rata selama ±2 detik (untuk Mode Ringan otomatis). */
    probeFps: () => measureFps(() => !disposed && renderer.render(scene, camera)),
    on: ev.on,
    dispose() {
      disposed = true;
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      geometry.dispose();
      material.dispose();
      mesh.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      ev.clear();
      container.replaceChildren();
    },
  };
}

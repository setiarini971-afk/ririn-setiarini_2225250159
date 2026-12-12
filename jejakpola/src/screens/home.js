// S1 Beranda: 5 kegiatan berurutan. Kartu berikutnya "terkunci lembut" (redup, tetap bisa dibuka).
import { h, button, screen } from '../ui/components.js';
import { getState } from '../app/store.js';
import { endSession } from '../app/logger.js';
import { go } from '../app/router.js';
import { getProgress, setActiveProfile, saveSettings, getProfileName } from '../data/progress-repo.js';
import { configureAudio, isMusicOn, unlockAudio } from '../ui/audio.js';
import { problemTotals } from '../data/content-repo.js';
import { levelState } from '../core/progression.js';
import { LEVEL_IDS } from '../core/levels.js';
import { cubeStairs } from '../ui/cubes.js';
import { PHASES } from '../core/rmt.js';
import { installButton } from '../ui/install.js';

export async function switchStudent() {
  await endSession();
  await setActiveProfile(null);
  go('/siswa');
}

/** Logo 3D kecil: tangga kubus 1, 2, 3 (biru = a, oranye = tambahan b). */
function logo() {
  return h('div', { class: 'hero-logo' }, cubeStairs([1, 2, 3], { a: 1, small: true, labels: false }));
}

export async function render(root) {
  const code = getState().profile;
  const p = await getProgress(code);
  const name = await getProfileName(code); // nama hanya untuk sapaan, tidak masuk log
  const totals = problemTotals();
  const levelsDone = LEVEL_IDS.every((id) => {
    const st = levelState(id, p, totals);
    return st.mastered || st.completed;
  });

  // Jalur belajar mengikuti tiga fase Rigorous Mathematical Thinking (Kinard & Kozulin, 2008)
  const items = [
    { phase: 1, title: 'Pemanasan', sub: 'Membandingkan dua angka: selisih', path: '/pemanasan', done: p.warmup.done },
    { phase: 1, title: 'Latihan Berpikir', sub: '8 fungsi berpikir + sebut fungsinya', path: '/berpikir', done: Boolean(p.rmtThink?.done) },
    { phase: 1, title: 'Kenali Istilah', sub: 'Melabeli: suku, beda, suku ke-n', path: '/istilah', done: p.terms.done },
    { phase: 2, title: 'Tangga Pola 3D', sub: 'Temukan lompatan (n − 1)', path: '/tangga', done: p.stairs.done },
    { phase: 2, title: 'Alat Matematika', sub: 'Tabel, garis bilangan, koordinat, rumus', path: '/alat', done: Boolean(p.rmtTools?.done) },
    { phase: 3, title: 'Contoh Terbimbing', sub: 'Ikuti pengerjaan langkah demi langkah', path: '/contoh', done: p.examples.seen.length > 0 },
    { phase: 3, title: 'Latihan', sub: 'Lima level, dari mudah ke menantang', path: '/latihan', done: levelsDone },
  ];
  const nextIdx = items.findIndex((it) => !it.done);

  const cards = [];
  items.forEach((it, i) => {
    if (i === 0 || items[i - 1].phase !== it.phase) {
      const ph = PHASES[it.phase - 1];
      cards.push(h('div', { class: 'phase-head' }, h('span', { class: 'phase-num' }, `Fase ${ph.id}`), h('span', {}, h('b', {}, ph.name), h('span', { class: 'muted phase-sub' }, ph.short))));
    }
    cards.push(card(it, i));
  });

  function card(it, i) {
    const soft = nextIdx >= 0 && i > nextIdx;
    const cls = `menu-card ${it.done ? 'done' : ''} ${i === nextIdx ? 'next' : ''} ${soft ? 'soft-locked' : ''}`;
    return h(
      'button',
      { class: cls, type: 'button', onclick: () => go(it.path), 'aria-label': `${it.title}${it.done ? ', selesai' : ''}` },
      h('span', { class: 'num' }, it.done ? '✔' : String(i + 1)),
      h(
        'span',
        {},
        h('span', { class: 'title' }, it.title),
        h('span', { class: 'muted' }, soft ? `Disarankan setelah ${items[nextIdx].title}` : it.sub),
      ),
    );
  }

  // Ubin fitur (gaya 3D). Bisa dibuka kapan saja, tidak terikat urutan jalur belajar.
  const TILES = [
    { icon: '📝', title: 'Tes Awal', sub: p.pretest?.done ? `Benar ${p.pretest.score}/${p.pretest.total}` : 'Cek kemampuanmu', path: '/tes-awal', tone: 'a' },
    { icon: '📖', title: 'Materi', sub: 'Konsep singkat', path: '/materi', tone: 'n' },
    { icon: '✏️', title: 'Latihan Soal', sub: 'Level 1–5', path: '/latihan', tone: 'b' },
    { icon: '⭐', title: 'Kuis Seru', sub: p.quiz?.plays ? `Terbaik ${p.quiz.best}/10` : 'Kumpulkan bintang', path: '/kuis', tone: 'u' },
    { icon: '🧮', title: 'Kalkulator', sub: 'Hitung Uₙ + 3D', path: '/kalkulator', tone: 'a' },
    { icon: '💬', title: 'Tanya', sub: 'Tanya apa saja', path: '/tanya', tone: 'n' },
  ];
  const tiles = TILES.map((t) =>
    h(
      'button',
      { class: `tile tile-${t.tone}`, type: 'button', onclick: () => go(t.path), 'aria-label': t.title },
      h('span', { class: 'tile-icon', 'aria-hidden': 'true' }, t.icon),
      h('span', { class: 'tile-title' }, t.title),
      h('span', { class: 'tile-sub' }, t.sub),
    ),
  );

  // Tombol musik cepat: siswa bisa langsung mematikan musik jika merasa terganggu
  const musicBtn = h('button', { class: 'btn-icon music-btn', type: 'button' });
  const paintMusic = () => {
    const on = isMusicOn();
    musicBtn.textContent = on ? '🎵' : '🔇';
    musicBtn.setAttribute('aria-label', on ? 'Matikan musik' : 'Nyalakan musik');
  };
  musicBtn.addEventListener('click', async () => {
    const on = !isMusicOn();
    configureAudio({ music: on });
    unlockAudio();
    paintMusic();
    await saveSettings({ musicOn: on });
  });
  paintMusic();

  const s = screen({
    title: 'JejakPola',
    right: button('Ganti siswa', switchStudent, { small: true, aria: `Siswa aktif ${name}. Ganti siswa` }),
    body: [
      h(
        'div',
        { class: 'hero' },
        logo(),
        h('div', { class: 'hero-text' }, h('p', { class: 'hero-hi' }, `Hai, ${name}! 👋`), h('p', { style: 'margin:0' }, 'Ayo belajar pola bilangan.')),
        musicBtn,
      ),
      h('div', { class: 'tile-grid' }, ...tiles),
      h('h2', { class: 'section-title' }, 'Jalur belajar'),
      ...cards,
      h('div', { class: 'row' }, button('Ringkasan', () => go('/ringkasan')), button('Pengaturan', () => go('/pengaturan')), installButton()),
    ],
  });
  root.append(s.el);
}

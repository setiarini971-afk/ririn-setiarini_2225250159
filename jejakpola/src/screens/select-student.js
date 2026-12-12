// S0 Masuk (F16): siswa mengetik NAMA (permintaan pemilik proyek, 16 Nov 2026).
// Nama hanya disimpan di HP ini untuk sapaan. Data penelitian tetap memakai kode otomatis (S01, S02, …),
// sehingga log/ekspor/sinkronisasi tidak pernah berisi nama (agents.md aturan 2).
// Satu HP dipakai bergantian: nama yang pernah masuk muncul sebagai tombol cepat.
import { h, screen, notice } from '../ui/components.js';
import { listProfiles, getProfileNames, loginByName, setActiveProfile } from '../data/progress-repo.js';
import { startSession } from '../app/logger.js';
import { go } from '../app/router.js';
import { NAME_MAX } from '../core/profile.js';
import { unlockAudio } from '../ui/audio.js';
import { cubeStairs } from '../ui/cubes.js';


export async function render(root) {
  const codes = await listProfiles();
  const names = await getProfileNames();

  const enter = async (code) => {
    unlockAudio();
    await setActiveProfile(code);
    startSession(code);
    go('/');
  };

  const input = h('input', {
    class: 'text-input name-input',
    type: 'text',
    maxlength: String(NAME_MAX),
    placeholder: 'Ketik namamu…',
    'aria-label': 'Nama kamu',
    autocomplete: 'off',
    enterkeyhint: 'go',
  });

  const submit = async () => {
    try {
      await enter(await loginByName(input.value));
    } catch (err) {
      notice('Belum bisa masuk', err.message);
    }
  };
  input.addEventListener('keydown', (e) => e.key === 'Enter' && submit());

  const quick = codes.length
    ? h(
        'div',
        { class: 'card' },
        h('h2', {}, 'Sudah pernah masuk?'),
        h('p', { class: 'muted', style: 'margin:0 0 8px' }, 'Ketuk namamu sendiri, ya.'),
        h(
          'div',
          { class: 'name-chips' },
          ...codes.map((c) => h('button', { class: 'name-chip', type: 'button', onclick: () => enter(c) }, `👤 ${names[c] || c}`)),
        ),
      )
    : null;

  const s = screen({
    title: 'Pola Bilangan',
    body: [
      h(
        'div',
        { class: 'welcome' },
        cubeStairs(),
        h('h2', { class: 'welcome-title' }, 'Barisan Aritmatika'),
        h('p', { class: 'welcome-sub' }, 'Belajar pola bilangan dengan seru!'),
      ),
      h(
        'div',
        { class: 'card card-3d' },
        h('label', { class: 'instr', style: 'display:block;margin-bottom:8px' }, 'Siapa namamu?'),
        input,
        h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: submit, style: 'width:100%;margin-top:12px' }, 'Ayo Mulai! 🚀'),
      ),
      quick,
      h('p', { class: 'muted', style: 'text-align:center' }, 'Namamu hanya tersimpan di perangkat ini.'),
    ],
  });
  root.append(s.el);
  setTimeout(() => input.focus(), 50);
}

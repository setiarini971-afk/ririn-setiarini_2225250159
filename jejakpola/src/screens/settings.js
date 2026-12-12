// S11 Pengaturan: Mode Ringan (F13), ukuran teks, suara & musik, versi (F17).
// Area guru (PIN): ekspor log (F12), sinkronisasi (F15), kelola profil (F16).
import { h, button, screen, notice, confirmDialog, numberDialog } from '../ui/components.js';
import { getState } from '../app/store.js';
import { go } from '../app/router.js';
import {
  getSettings,
  saveSettings,
  listProfiles,
  removeProfile,
  setTeacherPin,
  hasTeacherPin,
  verifyPin,
  getProfileNames,
} from '../data/progress-repo.js';
import { exportFile, clear as clearLogs } from '../data/log-repo.js';
import { syncNow, getStatus, checkVersion } from '../data/sync.js';
import { applySettings } from '../main-settings.js';
import { getAiKey, setAiKey, askAi, maskKey, isBuiltinKey, currentProvider } from '../data/ai.js';
import { AI_ERRORS } from '../core/ai-prompt.js';
import { normalizeSupabaseUrl, checkSupabaseKey } from '../core/supabase.js';
import { switchStudent } from './home.js';

/** Minta PIN guru; jika belum ada, guru membuat PIN baru dulu. Mengembalikan PIN atau null. */
async function askTeacherPin() {
  if (!(await hasTeacherPin())) {
    const p1 = await numberDialog('Buat PIN guru', { mask: true, minLen: 4, note: 'PIN 4–6 angka, hanya untuk guru.' });
    if (!p1) return null;
    const p2 = await numberDialog('Ulangi PIN guru', { mask: true, minLen: 4 });
    if (!p2) return null;
    if (p1 !== p2) {
      notice('PIN berbeda', 'Kedua PIN tidak sama. Coba lagi.');
      return null;
    }
    await setTeacherPin(p1);
    return p1;
  }
  const pin = await numberDialog('PIN guru', { mask: true, minLen: 4 });
  if (!pin) return null;
  if (!(await verifyPin(pin))) {
    notice('PIN salah', 'PIN guru tidak cocok.');
    return null;
  }
  return pin;
}

function toggleRow(label, checked, onChange) {
  const input = h('input', { type: 'checkbox', 'aria-label': label });
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'switch-row' }, h('span', {}, label), input);
}

function segmented(label, options, current, onPick) {
  const btns = options.map(([value, text]) => {
    const b = button(text, () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      onPick(value);
    }, { small: true });
    b.setAttribute('aria-pressed', String(value === current));
    return b;
  });
  return h('div', {}, h('p', { class: 'muted' }, label), h('div', { class: 'seg', role: 'group', 'aria-label': label }, ...btns));
}

const ERR_TEXT = {
  NOT_CONFIGURED: 'Project URL dan anon key Supabase belum diisi.',
  OFFLINE: 'Tidak ada internet. Data tetap aman di HP.',
  WAIT: 'Menunggu sebentar sebelum mencoba lagi.',
  BAD_TOKEN: 'Key Supabase salah atau aturan tabel belum dipasang.',
  TABLE_MISSING: 'Tabel belum dibuat. Jalankan schema.sql di Supabase.',
  BUSY: 'Server sibuk. Coba lagi nanti.',
};

const KEY_TEXT = {
  EMPTY: 'Tempel anon key dulu.',
  SECRET_KEY: 'Ini kunci RAHASIA (service_role/secret). Jangan dipakai di aplikasi! Pakai "anon" / "publishable" key.',
  BAD_KEY: 'Key tidak dikenali. Salin "anon public" atau "publishable" key dari Supabase.',
};

export async function render(root) {
  let settings = await getSettings();
  const code = getState().profile;
  const myName = (await getProfileNames())[code] || code;

  const save = async (patch) => {
    settings = await saveSettings(patch);
    applySettings(settings);
  };

  const teacherBox = h('div', { class: 'card' },
    h('h2', {}, 'Area guru'),
    h('p', { class: 'muted' }, 'Ekspor data, sinkronisasi, dan kelola siswa.'),
    button('Buka dengan PIN', async () => {
      const pin = await askTeacherPin();
      if (pin) openTeacher(pin);
    }),
  );

  /** AI gratis untuk Tanya JejakPola (Gemini/Groq/OpenRouter): guru menempelkan API key (disimpan di perangkat saja). */
  async function aiBox() {
    const info = h('p', { class: 'muted', 'aria-live': 'polite' });
    const keyInput = h('input', { class: 'text-input', type: 'password', placeholder: 'Tempel API key (AIza…, gsk_…, sk-or-…)', 'aria-label': 'API key AI', autocomplete: 'off' });
    const paint = async () => {
      const k = await getAiKey();
      const p = await currentProvider();
      if (!k) {
        info.textContent = `AI aktif: ${p.label}. Jeda 45 detik antarpertanyaan. Tempel key Gemini gratis agar lebih cepat.`;
        return;
      }
      const src = (await isBuiltinKey()) ? 'key bawaan aplikasi' : `key guru ${maskKey(k)}`;
      info.textContent = `AI aktif: ${p.label}, ${src}. Model: ${p.model}.`;
    };
    await paint();
    return h('div', {},
      h('p', { style: 'margin-top:12px' }, h('b', {}, '🤖 AI (Tanya JejakPola)')),
      h('p', { class: 'muted' }, 'Gratis: buat key di aistudio.google.com → Get API key (diawali AIza), atau console.groq.com (gsk_). Kosongkan untuk memakai key bawaan.'),
      keyInput,
      h('div', { class: 'row' },
        button('Simpan key', async () => {
          if (!keyInput.value.trim()) return notice('Kosong', 'Tempel API key dulu.');
          await setAiKey(keyInput.value);
          keyInput.value = '';
          info.textContent = 'Menguji koneksi…';
          const r = await askAi([{ role: 'user', content: 'Balas dengan satu kata: siap' }], { maxTokens: 5 });
          await paint();
          info.textContent += r.error ? ` Uji gagal: ${AI_ERRORS[r.error] || r.error}` : ' Uji berhasil ✔';
        }, { variant: 'primary' }),
        button('Hapus key', async () => {
          await setAiKey('');
          await paint();
        }),
        button('Uji AI', async () => {
          info.textContent = 'Menguji AI…';
          const r = await askAi([{ role: 'user', content: 'Balas dengan satu kata: siap' }], { maxTokens: 5 });
          await paint();
          info.textContent += r.error ? ` Uji gagal: ${(AI_ERRORS[r.error] || r.error).replace('{s}', String(r.wait ?? ''))}` : ' Uji berhasil ✔';
        }),
      ),
      info,
    );
  }

  async function openTeacher(pin) {
    const status = h('p', { class: 'muted', 'aria-live': 'polite' });
    const paintStatus = async () => {
      const st = await getStatus();
      const when = st.lastSyncAt ? new Date(st.lastSyncAt).toLocaleString('id-ID') : 'belum pernah';
      status.textContent = `Belum terkirim: ${st.pending} event. Sinkron terakhir: ${when}.`;
    };
    const url = h('input', { class: 'text-input', type: 'url', placeholder: 'Project URL, mis. https://abcd.supabase.co', 'aria-label': 'Project URL Supabase' });
    url.value = settings.supabaseUrl || '';
    const token = h('input', { class: 'text-input', type: 'password', placeholder: 'anon / publishable key', 'aria-label': 'Anon key Supabase', autocomplete: 'off' });
    token.value = settings.supabaseKey || '';

    const profiles = await listProfiles();
    const names = await getProfileNames();
    const profileList = h('div', { class: 'options' },
      ...profiles.map((c) =>
        h('div', { class: 'switch-row' }, h('span', {}, names[c] ? `${names[c]} (${c})` : c), button('Hapus', async () => {
          if (!(await confirmDialog(`Hapus ${names[c] || c}?`, 'Progres siswa ini di HP akan hilang. Log tetap ada sampai dihapus.', { yes: 'Hapus' }))) return;
          await removeProfile(c, pin);
          if (c === code) return switchStudent();
          openTeacher(pin);
        }, { small: true })),
      ),
    );

    teacherBox.replaceChildren(
      h('h2', {}, 'Area guru'),
      h('p', {}, h('b', {}, 'Ekspor log (tanpa nama)')),
      h('div', { class: 'row' },
        button('Ekspor JSON', () => exportFile('json').catch((e) => notice('Gagal', String(e.message || e)))),
        button('Ekspor CSV', () => exportFile('csv').catch((e) => notice('Gagal', String(e.message || e)))),
      ),
      h('p', { style: 'margin-top:12px' }, h('b', {}, '☁️ Sinkronisasi ke Supabase')),
      h('p', { class: 'muted' }, 'Supabase → Project Settings → API (Data API). Salin Project URL dan anon/publishable key.'),
      url,
      token,
      h('div', { class: 'row' },
        button('Simpan', async () => {
          const base = normalizeSupabaseUrl(url.value);
          if (!base) return notice('URL belum benar', 'Contoh yang benar: https://abcd.supabase.co');
          const k = checkSupabaseKey(token.value);
          if (!k.ok) return notice('Key belum benar', KEY_TEXT[k.reason]);
          await save({ supabaseUrl: base, supabaseKey: token.value.trim() });
          url.value = base;
          notice('Tersimpan', 'Project URL dan key disimpan. Ketuk "Sinkronkan" untuk mencoba.');
        }),
        button('Sinkronkan', async () => {
          status.textContent = 'Mengirim…';
          const r = await syncNow({ force: true });
          await paintStatus();
          if (r.error) status.textContent += ` ${ERR_TEXT[r.error] || r.error}`;
          else status.textContent += ` Terkirim ${r.sent} event.`;
        }, { variant: 'primary' }),
      ),
      status,
      await aiBox(),
      h('p', { style: 'margin-top:12px' }, h('b', {}, 'Kelola siswa')),
      profileList,
      h('div', { class: 'row', style: 'margin-top:12px' },
        button(`Hapus log ${code}`, async () => {
          if (!(await confirmDialog('Hapus log?', `Semua log ${code} di HP ini akan dihapus.`, { yes: 'Hapus' }))) return;
          await clearLogs(code);
          paintStatus();
        }, { small: true }),
        button('Ubah PIN', async () => {
          const np = await numberDialog('PIN guru baru', { mask: true, minLen: 4 });
          if (!np) return;
          try {
            await setTeacherPin(np, pin);
            notice('Berhasil', 'PIN guru diubah.');
            pin = np;
          } catch (e) {
            notice('Gagal', e.message);
          }
        }, { small: true }),
      ),
    );
    paintStatus();
  }

  const versionInfo = h('p', { class: 'muted', 'aria-live': 'polite' }, `Versi aplikasi: ${__APP_VERSION__}`);

  const s = screen({
    title: 'Pengaturan',
    onBack: () => go('/'),
    body: [
      h('div', { class: 'card' },
        h('h2', {}, 'Tampilan'),
        toggleRow('Mode Ringan (gambar 2D)', settings.renderMode === '2d', (on) => save({ renderMode: on ? '2d' : '3d' })),
        segmented('Ukuran teks', [[1, '100%'], [1.15, '115%'], [1.3, '130%']], settings.textScale, (v) => save({ textScale: v })),
      ),
      h('div', { class: 'card' },
        h('h2', {}, 'Suara'),
        toggleRow('Suara pujian saat benar', settings.voiceOn, (on) => save({ voiceOn: on })),
        toggleRow('Bunyi "tetot" saat salah', settings.wrongSoundOn !== false, (on) => save({ wrongSoundOn: on })),
        toggleRow('Musik latar', settings.musicOn, (on) => save({ musicOn: on })),
        segmented('Volume musik', [[0.2, 'Pelan'], [0.35, 'Sedang'], [0.55, 'Keras'], [0.75, 'Maks']], settings.musicVolume, (v) => save({ musicVolume: v })),
      ),
      h('div', { class: 'card' },
        h('h2', {}, 'Siswa'),
        h('div', { class: 'switch-row' }, h('span', {}, `Siswa aktif: ${myName} (kode ${code})`), button('Ganti siswa', switchStudent, { small: true })),
      ),
      teacherBox,
      h('div', { class: 'card' },
        h('h2', {}, 'Tentang'),
        versionInfo,
        button('Cek versi terbaru', async () => {
          const r = await checkVersion();
          if (r.error) versionInfo.textContent = `Versi aplikasi: ${__APP_VERSION__}. ${ERR_TEXT[r.error] || 'Tidak bisa cek versi.'}`;
          else if (r.hasUpdate) versionInfo.textContent = `Versi baru ${r.latest} tersedia. Minta APK terbaru ke guru.`;
          else versionInfo.textContent = `Versi aplikasi: ${__APP_VERSION__} (terbaru).`;
        }, { small: true }),
      ),
    ],
  });
  root.append(s.el);
}

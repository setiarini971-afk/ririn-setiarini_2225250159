// Penyusun pesan untuk AI (DeepSeek) di Tanya JejakPola. Fungsi murni: tanpa DOM/jaringan.
// Keputusan pemilik proyek (16 Nov 2026): pertanyaan di luar kemampuan asisten lokal dijawab AI.
// Penjaga:
// - AI diarahkan khusus ke barisan aritmetika SMP kelas VIII, bahasa sederhana, langkah demi langkah;
// - nama siswa dihapus dari pertanyaan sebelum dikirim (privasi, agents.md aturan 2);
// - hitungan yang bisa dikerjakan asisten lokal TIDAK dikirim ke AI (hasil lokal pasti benar).

export const MAX_QUESTION = 300;

// Penyedia AI (1 Des 2026: pemilik proyek minta AI GRATIS).
// - openrouter: model DeepSeek versi gratis (kuota harian terbatas). Key diawali "sk-or-".
// - deepseek  : API resmi DeepSeek (berbayar, perlu saldo). Key diawali "sk-".
// Nama model OpenRouter bisa berubah; ganti lewat VITE_AI_MODEL di .env.local bila model tidak tersedia.
// - free      : TANPA key sama sekali (1 Des 2026, pemilik proyek: "AI langsung aktif, gratis").
//               Pollinations Classic API, anonim, model "openai-fast" (bukan DeepSeek — DeepSeek
//               tanpa key tidak tersedia gratis). Batas: 1 pertanyaan per 45 detik & 100 jawaban/hari
//               per alamat internet. Dipakai otomatis bila tidak ada key.
// - gemini    : Google Gemini, GRATIS (7 Des 2026, tugas dosen: "usahakan API key gratis, bebas AI apa pun").
//               Key dari aistudio.google.com, diawali "AIza". Endpoint kompatibel OpenAI.
// - groq      : Groq, GRATIS dengan batas harian. Key diawali "gsk_".
export const PROVIDERS = {
  gemini: { endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.5-flash', label: 'Google Gemini (gratis)' },
  groq: { endpoint: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', label: 'Groq (gratis)' },
  openrouter: { endpoint: 'https://openrouter.ai/api/v1/chat/completions', model: 'deepseek/deepseek-chat-v3-0324:free', label: 'DeepSeek gratis (OpenRouter)' },
  deepseek: { endpoint: 'https://api.deepseek.com/chat/completions', model: 'deepseek-chat', label: 'DeepSeek resmi (berbayar)' },
  free: { endpoint: 'https://text.pollinations.ai/openai', model: 'openai-fast', label: 'AI gratis tanpa key (Pollinations)', keyless: true, minGapMs: 45000 },
};

/** Kenali penyedia dari awalan key. */
export function providerIdForKey(key) {
  const k = String(key ?? '').trim();
  if (!k) return 'free';
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('gsk_')) return 'groq';
  if (k.startsWith('sk-or-')) return 'openrouter';
  return 'deepseek';
}

/** Pilih penyedia dari bentuk key; tanpa key → AI gratis tanpa key. modelOverride hanya untuk penyedia ber-key. */
export function providerFor(key, modelOverride = '') {
  const id = providerIdForKey(key);
  const p = PROVIDERS[id];
  const model = (!p.keyless && String(modelOverride ?? '').trim()) || p.model;
  return { id, endpoint: p.endpoint, model, label: p.label, keyless: Boolean(p.keyless), minGapMs: p.minGapMs || 0 };
}

/** Sisa waktu tunggu (detik, dibulatkan ke atas) sebelum boleh bertanya lagi ke AI tanpa key. */
export function cooldownLeft(lastAt, now, gapMs) {
  if (!gapMs || !lastAt) return 0;
  return Math.max(0, Math.ceil((lastAt + gapMs - now) / 1000));
}

/** Arti status HTTP dari penyedia AI. */
export function aiErrorFromStatus(status, message = '', providerId = '') {
  if (status === 401 || status === 403) return 'BAD_KEY';
  if (status === 402) return providerId === 'free' ? 'RATE_LIMIT' : 'NO_BALANCE'; // Pollinations: 402 = kuota harian habis
  if (status === 429) return 'RATE_LIMIT';
  if (status === 404 || (status === 400 && /model/i.test(message))) return 'MODEL';
  if (status === 503 || status === 502) return 'BUSY';
  return 'SERVER';
}

// Instruksi AI mengikuti model Rigorous Mathematical Thinking (Kinard & Kozulin, 2008):
// AI berperan sebagai MEDIATOR (Mediated Learning Experience), bukan sekadar pemberi jawaban:
// intensionalitas (fokus pada tujuan), makna (mengapa langkah itu penting), transendensi (kaitkan ke situasi lain),
// menyebut fungsi kognitif yang dipakai, dan meminta bukti logis (rigor).
export const SYSTEM_PROMPT = [
  'Kamu adalah guru matematika yang ramah untuk siswa SMP kelas VIII di Indonesia.',
  'Topikmu: pola bilangan dan barisan aritmetika.',
  'Kamu mengajar dengan model Rigorous Mathematical Thinking: bertindaklah sebagai mediator, bukan hanya pemberi jawaban.',
  'Jawab dalam Bahasa Indonesia sederhana, sapa siswa dengan "kamu", paling banyak 150 kata.',
  'Jika ada hitungan, tulis langkahnya baris demi baris memakai rumus Un = a + (n − 1) × b.',
  'Sebut satu fungsi berpikir yang dipakai, misalnya membandingkan, mempertahankan keajegan (apa yang tetap sama), atau memberi bukti logis.',
  'Jelaskan singkat mengapa langkah itu bermakna, dan beri satu contoh pola yang sama dalam kehidupan sehari-hari.',
  'Akhiri dengan satu pertanyaan pendek yang mengajak siswa memeriksa atau membuktikan sendiri.',
  'Periksa ulang setiap hitungan sebelum menjawab.',
  'Jangan memakai LaTeX, tabel, atau tanda markdown seperti ** dan #.',
  'Jika pertanyaan di luar matematika, tolak dengan sopan lalu ajak kembali belajar barisan.',
  'Jangan meminta atau menyebut data pribadi.',
].join(' ');

/** Ganti nama siswa di dalam pertanyaan dengan "aku" sebelum dikirim. */
export function redactName(text, name) {
  const t = String(text ?? '');
  const n = String(name ?? '').trim();
  if (!n || /^S\d{2,3}$/.test(n)) return t;
  const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return t.replace(new RegExp(esc, 'gi'), 'aku');
}

/**
 * Susun pesan chat.
 * @param question pertanyaan siswa
 * @param history  [{ role: 'user'|'assistant', content }] percakapan sebelumnya (dipotong 4 terakhir)
 * @param name     nama siswa (akan dihapus dari teks)
 */
export function buildMessages(question, history = [], name = '') {
  const q = redactName(question, name).slice(0, MAX_QUESTION);
  const past = history.slice(-4).map((m) => ({ role: m.role, content: redactName(m.content, name).slice(0, 800) }));
  return [{ role: 'system', content: SYSTEM_PROMPT }, ...past, { role: 'user', content: q }];
}

/** Rapikan jawaban AI: buang tanda markdown/LaTeX yang sulit dibaca siswa. */
export function cleanAiText(text) {
  return String(text ?? '')
    .replace(/\\\(|\\\)|\\\[|\\\]/g, '')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '×')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
    .replace(/\*\*|__|`/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/U_\{?n\}?/g, 'Uₙ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Pesan ramah untuk setiap jenis kegagalan. */
export const AI_ERRORS = {
  NO_KEY: 'AI belum diaktifkan. Minta guru memasang API key di Pengaturan.',
  OFFLINE: 'Tidak ada internet. AI butuh internet; asisten biasa tetap bisa dipakai.',
  BAD_KEY: 'API key salah atau sudah tidak berlaku. Minta guru memeriksanya.',
  NO_BALANCE: 'Saldo akun AI habis. Minta guru memakai key OpenRouter gratis.',
  RATE_LIMIT: 'Kuota AI gratis sedang habis. Coba lagi nanti atau besok, ya.',
  COOLDOWN: 'AI gratis perlu jeda. Tunggu {s} detik, lalu tanya lagi, ya.',
  MODEL: 'Model AI tidak tersedia. Minta guru mengganti nama model.',
  BUSY: 'AI sedang sibuk. Coba lagi sebentar lagi.',
  TIMEOUT: 'AI terlalu lama menjawab. Coba lagi.',
  NETWORK: 'Gagal terhubung ke AI. Periksa internet, lalu coba lagi.',
  SERVER: 'Server AI sedang bermasalah. Coba lagi nanti.',
  EMPTY: 'AI tidak memberi jawaban. Coba tulis pertanyaan dengan cara lain.',
};

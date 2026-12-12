// S13 Tanya JejakPola: siswa mengetik pertanyaan, aplikasi menjawab.
// Hibrida (16 Nov 2026):
// 1) Asisten lokal (core/ask.js) menjawab hitungan & istilah — offline, pasti benar.
// 2) Pertanyaan yang tidak dipahami asisten lokal dikirim ke AI: DeepSeek bila ada key,
//    atau AI gratis tanpa key (Pollinations) bila tidak ada key (1 Des 2026).
//    Siswa juga bisa meminta penjelasan AI untuk jawaban lokal.
// Teks pertanyaan TIDAK disimpan ke log (privasi): yang dicatat hanya jenis jawabannya.
import { h, button, screen } from '../ui/components.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getFaq } from '../data/content-repo.js';
import { getProfileName } from '../data/progress-repo.js';
import { hasAi, askAi } from '../data/ai.js';
import { answerQuestion } from '../core/ask.js';
import { buildMessages, cleanAiText, AI_ERRORS } from '../core/ai-prompt.js';

const EXAMPLES = ['Berapa suku ke-20 dari 3, 7, 11, 15?', 'Apa rumus suku ke-n dari 5, 8, 11?', 'Apa itu beda?', 'Kenapa dikali (n − 1)?'];
// Jawaban lokal yang "kurang yakin" → serahkan ke AI bila tersedia
const LOCAL_UNSURE = new Set(['unknown', 'need_more']);

export async function render(root) {
  const aiOn = await hasAi();
  const name = await getProfileName(getState().profile);
  const history = []; // percakapan untuk AI (hanya di memori)
  let busy = false;

  const chat = h('div', { class: 'chat', 'aria-live': 'polite' });
  const input = h('input', {
    class: 'text-input',
    type: 'text',
    maxlength: '300',
    placeholder: 'Tulis pertanyaanmu…',
    'aria-label': 'Pertanyaanmu',
    enterkeyhint: 'send',
    autocomplete: 'off',
  });

  function bubble(who, ...children) {
    const el = h('div', { class: `bubble ${who}` }, ...children);
    chat.append(el);
    el.scrollIntoView({ block: 'end', behavior: 'smooth' });
    return el;
  }

  /** Teks AI → paragraf (tanpa innerHTML, aman). */
  function aiParagraphs(text) {
    return h('div', { class: 'ai-text' }, ...cleanAiText(text).split(/\n+/).map((line) => h('p', {}, line)));
  }

  async function runAi(question) {
    if (busy) return;
    busy = true;
    const wait = bubble('bot ai', h('span', { class: 'ai-badge' }, '🤖 AI'), h('p', { class: 'muted' }, 'Sedang berpikir…'));
    const started = Date.now();
    const res = await askAi(buildMessages(question, history, name));
    busy = false;
    log('ask_question', { stepId: res.error ? `ai_${res.error}` : 'ai', durationMs: Date.now() - started });
    if (res.error) {
      const msg = (AI_ERRORS[res.error] || AI_ERRORS.SERVER).replace('{s}', String(res.wait ?? ''));
      wait.replaceChildren(h('span', { class: 'ai-badge' }, '🤖 AI'), h('p', {}, msg));
      return;
    }
    history.push({ role: 'user', content: question }, { role: 'assistant', content: res.text });
    wait.replaceChildren(
      h('span', { class: 'ai-badge' }, '🤖 Jawaban AI'),
      aiParagraphs(res.text),
      h('p', { class: 'muted', style: 'margin-top:6px' }, 'AI bisa keliru. Cek lagi dengan rumus Uₙ = a + (n − 1)b.'),
    );
    wait.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }

  function send(text) {
    const q = String(text ?? input.value).trim();
    if (!q || busy) return;
    input.value = '';
    bubble('me', q);
    const r = answerQuestion(q, getFaq());

    if (aiOn && LOCAL_UNSURE.has(r.kind)) {
      runAi(q);
      return;
    }
    log('ask_question', { stepId: r.kind, correct: r.kind !== 'unknown' });
    bubble(
      'bot',
      h('p', { class: 'bubble-title' }, r.title),
      r.lines.length ? h('div', { class: 'bubble-steps' }, ...r.lines.map((l) => h('p', {}, l))) : null,
      aiOn && r.kind !== 'unknown'
        ? button('🤖 Jelaskan dengan AI', (e) => {
            e.currentTarget.remove();
            runAi(`${q}\n(Jelaskan dengan bahasa sederhana. Jawaban yang benar: ${r.title})`);
          }, { small: true })
        : null,
    );
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') send();
  });

  bubble(
    'bot',
    h('p', { class: 'bubble-title' }, `Hai, ${name}! Tanyakan apa saja tentang barisan aritmetika.`),
    h('p', { class: 'muted' }, aiOn ? 'Hitungan kujawab langsung. Pertanyaan lain dijawab AI 🤖.' : 'Aku akan menjawab beserta langkah hitungnya.'),
  );

  const chips = h(
    'div',
    { class: 'ask-examples' },
    ...EXAMPLES.map((ex) => h('button', { class: 'chip', type: 'button', onclick: () => send(ex) }, ex)),
  );

  const s = screen({
    title: aiOn ? 'Tanya JejakPola 🤖' : 'Tanya JejakPola',
    onBack: () => go('/'),
    body: [
      chat,
      h('p', { class: 'muted', style: 'margin:0' }, 'Contoh pertanyaan:'),
      chips,
      aiOn ? h('p', { class: 'muted', style: 'margin:0' }, '⚠️ Pertanyaan lain dikirim ke layanan AI di internet. Jangan tulis data pribadi.') : null,
    ],
    footer: [h('div', { class: 'ask-bar' }, input, button('Kirim', () => send(), { variant: 'primary' }))],
  });
  root.append(s.el);
}

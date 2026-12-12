// AI DeepSeek: nama siswa tidak ikut terkirim, pesan berstruktur benar, jawaban dirapikan.
import { describe, it, expect } from 'vitest';
import { buildMessages, redactName, cleanAiText, SYSTEM_PROMPT, MAX_QUESTION, AI_ERRORS, providerFor, aiErrorFromStatus, PROVIDERS, cooldownLeft } from '../../src/core/ai-prompt.js';

describe('privasi', () => {
  it('nama siswa diganti "aku"', () => {
    expect(redactName('Halo, aku Ririn. Ririn bingung soal beda', 'Ririn')).toBe('Halo, aku aku. aku bingung soal beda');
    expect(redactName('Halo', '')).toBe('Halo');
    expect(redactName('S01 tanya', 'S01')).toBe('S01 tanya');
  });

  it('pesan tidak memuat nama, termasuk di riwayat', () => {
    const msgs = buildMessages('Kenapa Budi harus pakai n − 1?', [{ role: 'user', content: 'aku Budi' }], 'Budi');
    expect(JSON.stringify(msgs)).not.toContain('Budi');
  });
});

describe('struktur pesan', () => {
  it('system → riwayat (maks. 4) → pertanyaan', () => {
    const hist = Array.from({ length: 6 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }));
    const msgs = buildMessages('apa itu suku?', hist);
    expect(msgs[0]).toEqual({ role: 'system', content: SYSTEM_PROMPT });
    expect(msgs).toHaveLength(6);
    expect(msgs.at(-1)).toEqual({ role: 'user', content: 'apa itu suku?' });
    expect(msgs[1].content).toBe('m2');
  });

  it('pertanyaan dipotong', () => {
    expect(buildMessages('x'.repeat(1000)).at(-1).content).toHaveLength(MAX_QUESTION);
  });

  it('instruksi memuat rumus dan batas topik', () => {
    expect(SYSTEM_PROMPT).toContain('Un = a + (n − 1) × b');
    expect(SYSTEM_PROMPT).toContain('barisan aritmetika');
  });
});

describe('penyedia AI', () => {
  it('key sk-or- → OpenRouter gratis, selain itu DeepSeek resmi', () => {
    expect(providerFor('sk-or-v1-abc')).toMatchObject({ id: 'openrouter', endpoint: PROVIDERS.openrouter.endpoint });
    expect(providerFor('sk-or-v1-abc').model).toMatch(/:free$/);
    expect(providerFor('sk-abc')).toMatchObject({ id: 'deepseek', model: 'deepseek-chat' });
  });
  it('tanpa key → AI gratis tanpa key, tanpa ganti model', () => {
    const p = providerFor('', 'deepseek/apa-saja');
    expect(p).toMatchObject({ id: 'free', keyless: true, model: 'openai-fast', minGapMs: 45000 });
    expect(aiErrorFromStatus(402, '', 'free')).toBe('RATE_LIMIT');
  });
  it('jeda 45 detik', () => {
    expect(cooldownLeft(0, 1000, 45000)).toBe(0);
    expect(cooldownLeft(1000, 11000, 45000)).toBe(35);
    expect(cooldownLeft(1000, 47000, 45000)).toBe(0);
  });
  it('nama model bisa diganti', () => {
    expect(providerFor('sk-or-x', ' deepseek/lain:free ').model).toBe('deepseek/lain:free');
  });
  it('arti status HTTP', () => {
    expect(aiErrorFromStatus(401)).toBe('BAD_KEY');
    expect(aiErrorFromStatus(402)).toBe('NO_BALANCE');
    expect(aiErrorFromStatus(429)).toBe('RATE_LIMIT');
    expect(aiErrorFromStatus(404)).toBe('MODEL');
    expect(aiErrorFromStatus(400, 'model is not a valid model ID')).toBe('MODEL');
    expect(aiErrorFromStatus(500)).toBe('SERVER');
  });
});

describe('merapikan jawaban AI', () => {
  it('membuang markdown dan LaTeX', () => {
    expect(cleanAiText('## Jawaban\n**U_n** = 3 \\times 4')).toBe('Jawaban\nUₙ = 3 × 4');
    expect(cleanAiText('\\(a + b\\)')).toBe('a + b');
    expect(cleanAiText('a\n\n\n\nb')).toBe('a\n\nb');
  });

  it('setiap kode galat punya pesan', () => {
    for (const k of ['NO_KEY', 'OFFLINE', 'BAD_KEY', 'NO_BALANCE', 'RATE_LIMIT', 'MODEL', 'BUSY', 'TIMEOUT', 'NETWORK', 'SERVER', 'EMPTY']) {
      expect(AI_ERRORS[k]).toBeTruthy();
    }
  });
});

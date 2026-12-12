// Menyusun langkah-langkah soal (Pemandu Rumus, F5) dari data soal.
// Satu langkah = satu instruksi utama per layar (agents.md aturan 4).
//
// Markup teks (dirender oleh ui/rich.js):
//   [[a]] [[b]] [[n]] [[u]]  → chip simbol yang bisa diketuk (glosarium, F11)
//   {a|5}                    → angka berwarna semantik (a biru, b oranye, n ungu, u hijau)

import { nthTerm, generalFormula } from './sequence.js';
import { fmt, paren, sub, seededShuffle } from './format.js';

export const STEP_TITLES = {
  asked: 'Ditanya',
  a: 'Suku pertama (a)',
  b: 'Beda (b)',
  n: 'Nomor suku (n)',
  next: 'Suku berikutnya',
  formula: 'Rumus Uₙ',
  un: 'Hitung',
  check: 'Cek dengan pola',
  why: 'Mengapa?',
  interpret: 'Simpulkan',
  verdict: 'Nilai jawaban',
  reason: 'Alasan',
};

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Fakta inti soal: a, b, n, dan Uₙ yang benar. */
export function problemFacts(p) {
  const n = p.level === 'L1' ? p.terms.length + 1 : p.n;
  return { a: p.a, b: p.b, n, U: nthTerm(p.a, p.b, n) };
}

function choice(p, id, prompt, optionsCorrectFirst, explain, { shuffle = true } = {}) {
  const { options, correctIndex } = shuffle
    ? seededShuffle(optionsCorrectFirst, `${p.id}:${id}`)
    : { options: optionsCorrectFirst, correctIndex: 0 };
  return { id, type: 'choice', title: STEP_TITLES[id], prompt, options, correctIndex, explain };
}

export function buildSteps(p) {
  const { a, b, n, U } = problemFacts(p);
  const ctx = Boolean(p.counter);
  const counter = p.counter;
  const unit = p.unit;
  const terms = p.terms || null;

  const make = {
    asked: () =>
      choice(
        p,
        'asked',
        'Apa yang ditanyakan soal ini?',
        ctx
          ? [`Banyak ${unit} pada ${counter} ke-${n}`, `Pertambahan ${unit} setiap ${counter}`, `Banyak ${unit} pada ${counter} pertama`]
          : [`Suku ke-${n} (U${sub(n)})`, 'Beda barisan (b)', 'Suku pertama (a)'],
        `Betul, yang ditanyakan adalah ${ctx ? `${counter} ke-${n}` : `suku ke-${n}`}.`,
      ),

    a: () => ({
      id: 'a',
      type: 'number',
      key: 'a',
      title: STEP_TITLES.a,
      prompt: ctx ? `Berapa nilai pada ${counter} pertama? Itulah [[a]].` : 'Berapa suku pertama [[a]]?',
      label: 'a',
      color: 'a',
      answer: a,
      explain: ctx ? `Betul, nilai awalnya ${fmt(a)}, jadi a = ${fmt(a)}.` : `Betul, a = ${fmt(a)} karena itu suku pertama.`,
    }),

    b: () => ({
      id: 'b',
      type: 'number',
      key: 'b',
      title: STEP_TITLES.b,
      prompt: ctx ? `Bertambah berapa setiap ${counter}? Itulah [[b]].` : 'Berapa beda [[b]] barisan ini?',
      label: 'b',
      color: 'b',
      answer: b,
      explain:
        terms && terms.length >= 2
          ? `Betul, b = ${fmt(terms[1])} − ${paren(terms[0])} = ${fmt(b)}.`
          : `Betul, setiap ${counter || 'kali'} bertambah ${fmt(b)}, jadi b = ${fmt(b)}.`,
    }),

    n: () => ({
      id: 'n',
      type: 'number',
      key: 'n',
      title: STEP_TITLES.n,
      prompt: ctx ? `${cap(counter)} ke berapa yang ditanyakan? Itulah [[n]].` : 'Suku ke berapa yang ditanyakan? Itulah [[n]].',
      label: 'n',
      color: 'n',
      answer: n,
      explain: `Betul, n = ${n}.`,
    }),

    next: () => {
      const last = terms[terms.length - 1];
      return {
        id: 'next',
        type: 'number',
        key: 'next',
        title: STEP_TITLES.next,
        prompt: `Berapa suku berikutnya (suku ke-${n})?`,
        label: `U${sub(n)}`,
        color: 'u',
        answer: U,
        explain: `Betul, ${fmt(last)} + ${paren(b)} = ${fmt(U)}.`,
      };
    },

    formula: () => {
      const f = generalFormula(a, b);
      return {
        id: 'formula',
        type: 'formula',
        key: 'formula',
        title: STEP_TITLES.formula,
        prompt: 'Lengkapi rumus suku ke-n. Ingat [[u]] = a + (n − 1) × b.',
        answer: { coef: f.coef, const: f.const },
        explain: `Betul, Uₙ = ${fmt(a)} + (n − 1) × ${paren(b)} = ${f.text}.`,
      };
    },

    un: () => ({
      id: 'un',
      type: 'substitute',
      key: 'un',
      title: STEP_TITLES.un,
      prompt: `Masukkan angka ke rumus, lalu hitung suku ke-${n}.`,
      label: `U${sub(n)}`,
      color: 'u',
      answer: U,
      explain: `Betul! Dari suku ke-1 ke suku ke-${n} ada ${n - 1} lompatan, jadi U${sub(n)} = ${fmt(a)} + ${n - 1} × ${paren(b)} = ${fmt(U)}.`,
    }),

    check: () => ({
      id: 'check',
      type: 'check',
      title: STEP_TITLES.check,
      prompt: `Cek jawabanmu: perpanjang tabel pola sampai suku ke-${n}.`,
      answer: U,
      explain: `Hasil tabel sama dengan hitungan rumus: U${sub(n)} = ${fmt(U)}.`,
    }),

    why: () => ({
      ...choice(
        p,
        'why',
        `Mengapa b dikali (${n} − 1), bukan ${n}?`,
        [
          `Karena dari suku ke-1 ke suku ke-${n} ada ${n - 1} lompatan`,
          'Karena rumusnya memang begitu, tidak perlu alasan',
          `Karena suku ke-${n} harus dikurangi 1`,
        ],
        `Betul. Suku pertama sudah ada tanpa lompatan, jadi lompatannya hanya ${n - 1}.`,
      ),
      subtype: 'why',
    }),

    interpret: () =>
      choice(
        p,
        'interpret',
        'Kalimat mana yang tepat sebagai jawaban soal?',
        [
          `Pada ${counter} ke-${n} ada ${fmt(U)} ${unit}.`,
          `Pada ${counter} ke-${n} ada ${fmt(U + b)} ${unit}.`,
          `Pada ${counter} ke-${n} ada ${fmt(U - b)} ${unit}.`,
        ],
        `Betul, jawaban akhir dikembalikan ke cerita: ${fmt(U)} ${unit}.`,
      ),

    verdict: () => {
      const right = p.claim.type === 'correct';
      return choice(
        p,
        'verdict',
        `Apakah jawaban ${p.claim.name} benar?`,
        right ? ['Benar', 'Salah'] : ['Salah', 'Benar'],
        right
          ? `Betul, jawaban ${p.claim.name} sama dengan hasilmu: ${fmt(U)}.`
          : `Betul, jawaban ${p.claim.name} (${fmt(p.claim.value)}) berbeda dengan hasilmu (${fmt(U)}).`,
        { shuffle: false },
      );
    },

    reason: () => {
      const name = p.claim.name;
      if (p.claim.type === 'correct') {
        return {
          ...choice(
            p,
            'reason',
            `Mengapa jawaban ${name} benar?`,
            [`Dari suku ke-1 ke suku ke-${n} ada ${n - 1} lompatan sebesar ${fmt(b)}`, 'Karena hasilnya bilangan besar', `Karena beda dikali ${n}`],
            'Betul, alasannya adalah banyaknya lompatan.',
          ),
          subtype: 'why',
        };
      }
      const all = {
        n_instead: `${name} mengalikan beda dengan ${n}, seharusnya dengan (${n} − 1)`,
        wrong_b: `${name} salah menentukan beda`,
        wrong_a: `${name} salah menentukan suku pertama`,
      };
      const correct = all[p.claim.type];
      const others = Object.entries(all)
        .filter(([k]) => k !== p.claim.type)
        .map(([, v]) => v);
      return {
        ...choice(p, 'reason', `Di mana letak kesalahan ${name}?`, [correct, ...others], `Betul. ${correct}.`),
        subtype: 'why',
      };
    },
  };

  const plan = {
    L1: ['b', 'next'],
    L2: ['asked', 'a', 'b', 'n', 'un', 'check', ...(p.why ? ['why'] : [])],
    L3: ['a', 'b', 'formula', 'un', ...(p.why ? ['why'] : [])],
    L4: ['asked', 'a', 'b', 'n', 'un', 'interpret'],
    L5: ['a', 'b', 'n', 'un', 'verdict', 'reason'],
  }[p.level];

  if (!plan) throw new Error(`Level tidak dikenal: ${p.level}`);
  return plan.map((id) => make[id]());
}

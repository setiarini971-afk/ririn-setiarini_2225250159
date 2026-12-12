// "Tanya JejakPola": asisten tanya-jawab OFFLINE berbasis aturan (tanpa AI online, agents.md aturan 3).
// Fungsi murni: tanpa DOM. Semua angka dihitung lewat sequence.js, jadi jawabannya pasti benar.
// Asisten selalu menuliskan apa yang ia baca (a, b, n) dan langkah hitungnya, agar siswa bisa memeriksa
// dan belajar caranya, bukan hanya menyalin hasil (GL01 contoh terbimbing).
import { nthTerm, commonDifference, generalFormula, jumps } from './sequence.js';
import { fmt, sub, paren } from './format.js';

const SUB_DIGITS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₙ': 'n' };
const MAX_N = 100000;

const UP_WORDS = /(bertambah|lebih banyak|tambah|naik|lebih tinggi|lebih panjang)/;
const DOWN_WORDS = /(berkurang|lebih sedikit|kurang|turun|lebih pendek|lebih rendah|dikurangi)/;

/** Rapikan teks: huruf kecil, minus seragam, subskrip jadi angka biasa. */
export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[₀-₉ₙ]/g, (c) => SUB_DIGITS[c])
    .replace(/[−–—]/g, '-')
    .replace(/×/g, 'x')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Baca angka-angka penting dari pertanyaan.
 * @returns {{ ns: number[], a: number|null, b: number|null, numbers: number[] }}
 */
export function parseQuestion(raw) {
  let t = normalize(raw);
  const ns = [];
  let a = null;
  let b = null;

  // "a = 3", "b = -4", "n = 10"
  t = t.replace(/\ba\s*=\s*(-?\d+)/g, (_, v) => ((a = Number(v)), ' '));
  t = t.replace(/\bb\s*=\s*(-?\d+)/g, (_, v) => ((b = Number(v)), ' '));
  t = t.replace(/\bn\s*=\s*(\d+)/g, (_, v) => (ns.push(Number(v)), ' '));
  // "suku ke-20", "minggu ke 12", "u20", "u_20"
  t = t.replace(/\bke\s*-?\s*(\d+)/g, (_, v) => (ns.push(Number(v)), ' '));
  t = t.replace(/\bu\s*_?\s*(\d+)/g, (_, v) => (ns.push(Number(v)), ' '));
  // "(n − 1)" adalah bagian rumus, bukan angka soal
  t = t.replace(/n\s*-\s*1(?!\d)/g, ' ');
  // sisa angka; "-" dianggap tanda negatif hanya jika tidak menempel pada huruf/angka sebelumnya
  const numbers = [...t.matchAll(/(?:^|[\s,;:(/])(-?\d+)/g)].map((m) => Number(m[1]));
  return { ns, a, b, numbers };
}

/** Cocokkan pertanyaan konsep dengan FAQ: kunci terpanjang yang muncul di teks menang. */
export function matchFaq(raw, faq) {
  const t = normalize(raw).replace(/[?!.,]/g, ' ');
  let best = null;
  let bestLen = 0;
  for (const item of faq) {
    for (const key of item.keys) {
      const k = normalize(key);
      const re = new RegExp(`(^|\\s)${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(nya)?($|\\s)`); // "rumusnya" cocok dengan "rumus"
      if (re.test(t) && k.length > bestLen) {
        best = item;
        bestLen = k.length;
      }
    }
  }
  return best;
}

/** Langkah hitung Uₙ = a + (n − 1)b, satu baris per langkah. */
function nthLines(a, b, n) {
  const U = nthTerm(a, b, n);
  return [
    `n = ${n}`,
    `U${sub(n)} = a + (n − 1) × b`,
    `U${sub(n)} = ${fmt(a)} + (${n} − 1) × ${paren(b)}`,
    `U${sub(n)} = ${fmt(a)} + ${n - 1} × ${paren(b)}`,
    `U${sub(n)} = ${fmt(a)} + ${paren((n - 1) * b)}`,
    `U${sub(n)} = ${fmt(U)}`,
  ];
}

function formulaLine(a, b) {
  return `Rumus: Uₙ = ${fmt(a)} + (n − 1) × ${paren(b)} = ${generalFormula(a, b).text}`;
}

const HELP = [
  'Coba tanyakan seperti ini:',
  '• Berapa suku ke-20 dari 3, 7, 11, 15?',
  '• Apa rumus suku ke-n dari 5, 8, 11?',
  '• Apa itu beda?',
  '• Kenapa dikali (n − 1)?',
];

/**
 * Jawab pertanyaan siswa.
 * @returns {{ kind: 'sequence'|'story'|'facts'|'not_arith'|'faq'|'need_more'|'unknown'|'too_big', title: string, lines: string[], facts?: {a,b,n} }}
 */
export function answerQuestion(raw, faq = []) {
  const t = normalize(raw);
  if (!t) return { kind: 'unknown', title: 'Tulis pertanyaanmu dulu, ya.', lines: HELP };

  const { ns, a: aGiven, b: bGiven, numbers } = parseQuestion(raw);
  const wantsFormula = /rumus/.test(t);
  const wantsNext = /(berikutnya|selanjutnya|setelahnya|lanjutan)/.test(t);
  const wantsJumps = /lompatan/.test(t);
  const wantsBeda = /(beda|selisih)/.test(t);

  if (ns.some((n) => n < 1 || n > MAX_N)) {
    return { kind: 'too_big', title: `Nomor suku harus antara 1 dan ${MAX_N}.`, lines: [] };
  }

  // Pertanyaan lompatan murni: "dari suku ke-3 ke suku ke-10 ada berapa lompatan?"
  if (wantsJumps && ns.length && numbers.length < 2) {
    const [i, j] = ns.length >= 2 ? [ns[0], ns[1]] : [1, ns[0]];
    const k = jumps(i, j);
    return {
      kind: 'facts',
      title: `Ada ${k} lompatan.`,
      lines: [`Dari suku ke-${i} ke suku ke-${j}: ${j} − ${i} = ${k} lompatan.`, 'Setiap lompatan menambah satu beda (b).'],
    };
  }

  let a = null;
  let b = null;
  let kind = null;
  let lines = [];
  let terms = null;

  if (aGiven !== null && bGiven !== null) {
    a = aGiven;
    b = bGiven;
    kind = 'facts';
    lines.push(`a = ${fmt(a)} (suku pertama)`, `b = ${fmt(b)} (beda)`);
  } else if (numbers.length >= 3) {
    terms = numbers;
    const d = commonDifference(terms);
    if (d === null) {
      const diffs = terms.slice(1).map((x, k) => fmt(x - terms[k]));
      return {
        kind: 'not_arith',
        title: 'Itu bukan barisan aritmetika.',
        lines: [`Selisihnya: ${diffs.join(', ')}.`, 'Pada barisan aritmetika, selisih dua suku berdekatan selalu sama.', 'Periksa lagi angka yang kamu tulis, ya.'],
      };
    }
    a = terms[0];
    b = d;
    kind = 'sequence';
    lines.push(`Barisan: ${terms.map(fmt).join(', ')}, …`, `a = ${fmt(a)} (suku pertama)`, `b = ${fmt(terms[1])} − ${paren(terms[0])} = ${fmt(b)} (beda)`);
  } else if (numbers.length === 2 && (UP_WORDS.test(t) || DOWN_WORDS.test(t))) {
    // Soal cerita: angka pertama = nilai awal, angka kedua = tambahan tetap
    a = numbers[0];
    b = DOWN_WORDS.test(t) && !UP_WORDS.test(t) ? -Math.abs(numbers[1]) : numbers[1];
    kind = 'story';
    lines.push(
      'Aku membaca soal ceritamu begini:',
      `a = ${fmt(a)} (nilai awal)`,
      `b = ${fmt(b)} (${b < 0 ? 'berkurang' : 'bertambah'} tetap setiap kali)`,
    );
  } else if (numbers.length > 0) {
    // Ada nomor suku → ini soal hitungan, bukan pertanyaan konsep
    const hitFaq = ns.length ? null : matchFaq(raw, faq);
    if (hitFaq) return { kind: 'faq', title: hitFaq.answer, lines: [], faqId: hitFaq.id };
    return {
      kind: 'need_more',
      title: 'Angkanya belum cukup.',
      lines: ['Tulis minimal 3 suku barisan, misalnya: 3, 7, 11.', 'Atau tulis a dan b, misalnya: a = 3, b = 4, suku ke-10.'],
    };
  }

  if (kind) {
    const n = ns.length ? ns[ns.length - 1] : null;
    let title;
    if (n) {
      lines.push(...nthLines(a, b, n));
      title = `Suku ke-${n} adalah ${fmt(nthTerm(a, b, n))}.`;
      if (wantsFormula) lines.push(formulaLine(a, b));
    } else if (wantsFormula) {
      lines.push(formulaLine(a, b));
      title = `Rumusnya Uₙ = ${generalFormula(a, b).text}.`;
    } else if (wantsBeda && !wantsNext) {
      title = `Bedanya ${fmt(b)}.`;
    } else {
      const k = terms ? terms.length + 1 : 2;
      const prev = nthTerm(a, b, k - 1);
      const nextVal = nthTerm(a, b, k);
      lines.push(`Suku berikutnya = ${fmt(prev)} + ${paren(b)} = ${fmt(nextVal)}`);
      if (!wantsNext) lines.push(formulaLine(a, b));
      title = `Suku berikutnya adalah ${fmt(nextVal)}.`;
    }
    if (kind === 'story') lines.push('Kalau aku salah membaca, tulis dengan a = … dan b = … ya.');
    return { kind, title, lines, facts: { a, b, n } };
  }

  const hit = matchFaq(raw, faq);
  if (hit) return { kind: 'faq', title: hit.answer, lines: [], faqId: hit.id };

  return { kind: 'unknown', title: 'Maaf, aku belum paham pertanyaan itu.', lines: HELP };
}

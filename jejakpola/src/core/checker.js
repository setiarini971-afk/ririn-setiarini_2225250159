// Memeriksa jawaban satu langkah dan mendiagnosis jenis kesalahan
// (architecture.md §5). Kesalahan utama yang dilacak berasal dari Soal 4
// Tabel 2 dan wawancara S01 (IL05): mengalikan beda dengan n, bukan (n − 1).

import { parseNumber } from './format.js';
import { problemFacts } from './steps.js';

export const ERROR_TYPES = [
  'N_INSTEAD_OF_N_MINUS_1',
  'WRONG_DIFFERENCE',
  'A_IS_DIFFERENCE',
  'ARITHMETIC_SLIP',
  'OFF_BY_INDEX',
  'INVALID',
  'UNKNOWN',
];

const ok = () => ({ correct: true, errorType: null, partialCredit: 1 });
const bad = (errorType, partialCredit = 0) => ({ correct: false, errorType, partialCredit });

/**
 * @param problem data soal
 * @param step    objek langkah dari buildSteps()
 * @param input   string angka (number/substitute), {coef, const} (formula), indeks (choice), true (check)
 */
export function checkStep(problem, step, input) {
  const { a, b, n } = problemFacts(problem);

  if (step.type === 'check') return input === true ? ok() : bad('INVALID');

  if (step.type === 'choice') {
    if (!Number.isInteger(input)) return bad('INVALID');
    return input === step.correctIndex ? ok() : bad('UNKNOWN');
  }

  if (step.type === 'formula') {
    const coef = parseNumber(input?.coef);
    const c = parseNumber(input?.const);
    if (coef === null || c === null) return bad('INVALID');
    if (coef === step.answer.coef && c === step.answer.const) return ok();
    if (coef === b && c === a && b !== 0) return bad('N_INSTEAD_OF_N_MINUS_1'); // menulis bn + a
    if (coef === a && a !== b) return bad('A_IS_DIFFERENCE');
    if (coef === b) return bad('ARITHMETIC_SLIP', 0.5); // bagian n benar, konstanta salah hitung
    return bad('UNKNOWN');
  }

  // number / substitute
  const v = parseNumber(input);
  if (v === null) return bad('INVALID');
  if (v === step.answer) return ok();

  switch (step.key) {
    case 'a':
      if (v === b && a !== b) return bad('A_IS_DIFFERENCE');
      return bad('UNKNOWN');

    case 'b': {
      if (v === -b && b !== 0) return bad('WRONG_DIFFERENCE'); // tanda terbalik
      if (v === 2 * b && b !== 0) return bad('WRONG_DIFFERENCE'); // selisih suku tidak berdekatan
      if (v === a && a !== b) return bad('A_IS_DIFFERENCE');
      return bad('UNKNOWN');
    }

    case 'n':
      if (v === n - 1 || v === n + 1) return bad('OFF_BY_INDEX');
      return bad('UNKNOWN');

    case 'un':
    case 'next': {
      const expected = step.answer;
      // a + n·b sama dengan suku ke-(n+1); pada langkah 'un' ini hampir selalu karena memakai n, bukan (n − 1)
      if (step.key === 'un' && v === a + n * b && b !== 0) return bad('N_INSTEAD_OF_N_MINUS_1');
      if (b !== 0 && (v === expected + b || v === expected - b)) return bad('OFF_BY_INDEX');
      const tol = Math.max(3, Math.round(Math.abs(expected) * 0.1));
      if (Math.abs(v - expected) <= tol) return bad('ARITHMETIC_SLIP', 0.5);
      return bad('UNKNOWN');
    }

    default:
      return bad('UNKNOWN');
  }
}

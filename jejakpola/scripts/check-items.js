// Memindai konten aplikasi agar bebas butir Tabel 2 (instrumen pretest/posttest).
// Jalankan: npm run check:items  (wajib sebelum commit, agents.md aturan 1)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBannedRuns, findBannedSequencesInText, findBannedWords, isBannedPair } from '../src/core/banned.js';
import { firstTerms } from '../src/core/sequence.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const DIRS = ['src/content', 'src/screens', 'src/ui'];
const problems = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(json|js|html)$/.test(name)) scan(p);
  }
}

function report(file, msg) {
  problems.push(`${relative(root, file)}: ${msg}`);
}

function scan(file) {
  const text = readFileSync(file, 'utf8');
  for (const w of findBannedWords(text)) report(file, `kata terlarang "${w}"`);
  for (const s of findBannedSequencesInText(text)) report(file, `barisan butir tes "${s}"`);

  if (!file.endsWith('.json')) return;
  const data = JSON.parse(text);
  const items = Array.isArray(data) ? data : [data];
  for (const it of items) {
    if (typeof it?.a === 'number' && typeof it?.b === 'number') {
      if (isBannedPair(it.a, it.b)) report(file, `${it.id || 'item'}: pasangan a=${it.a}, b=${it.b} sama dengan butir tes`);
      for (const s of findBannedRuns(firstTerms(it.a, it.b, 12))) report(file, `${it.id || 'item'}: memuat "${s}"`);
    }
    if (Array.isArray(it?.terms)) {
      for (const s of findBannedRuns(it.terms)) report(file, `${it.id || 'item'}: suku memuat "${s}"`);
    }
  }
}

for (const d of DIRS) walk(join(root, d));

if (problems.length) {
  console.error('✖ Ditemukan butir Tabel 2 di konten aplikasi:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log('✔ check:items lulus — konten bebas butir Tabel 2.');

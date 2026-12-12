// S7 Soal — Pemandu Rumus (F5) + Petunjuk Bertingkat (F6) + Cek dengan Pola (F7/S8)
// + Mengapa? (F8/S9) + Literasi Konteks (F10). Satu langkah = satu instruksi per layar.
// Perpindahan langkah hanya lewat tombol "Lanjut" (EL04, tanpa auto-advance).
import { h, button, screen, stepBar, keypad, applyKey, slot, feedback, sheet, seqView, patternTable } from '../ui/components.js';
import { rich, richEl } from '../ui/rich.js';
import { getState } from '../app/store.js';
import { log } from '../app/logger.js';
import { go } from '../app/router.js';
import { getProblem, getProblems, getExamples, problemTotals } from '../data/content-repo.js';
import { getProgress, updateProgress } from '../data/progress-repo.js';
import { buildSteps, problemFacts, STEP_TITLES } from '../core/steps.js';
import { checkStep } from '../core/checker.js';
import { nextHint, hintsAvailable, feedbackFor } from '../core/hints.js';
import { evaluate, isUnlocked, levelState } from '../core/progression.js';
import { LEVEL_IDS, levelById } from '../core/levels.js';
import { nthTerm } from '../core/sequence.js';
import { fmt, paren, sub } from '../core/format.js';
import { praiseCorrect, praiseFinish, soundWrong, stopVoice } from '../ui/audio.js';
import { nextProblemId } from './levels.js';
import { functionForStep, meaningForStep, transcendence, functionsUsed } from '../core/rmt.js';

export async function render(root, { level, pid }) {
  const p = getProblem(pid);
  const code = getState().profile;
  const progress = await getProgress(code);
  const totals = problemTotals();
  if (!p || p.level !== level || !isUnlocked(level, progress, totals)) return go('/latihan');

  const steps = buildSteps(p);
  const facts = problemFacts(p);
  const number = getProblems(level).findIndex((x) => x.id === p.id) + 1;
  const hintsUsed = steps.map(() => 0);
  const hintTexts = steps.map(() => []);
  const answered = {}; // nilai yang sudah benar, untuk ditampilkan kembali (a, b, n)
  let i = 0;
  let correctNow = false;
  let wrongAttempts = 0;
  let stepStart = Date.now();

  // nilai isian langkah aktif
  let value = '';
  let formula = { coef: '', const: '', focus: 'coef' };
  let selected = null;
  let tableRows = [];

  function resetInput() {
    value = '';
    formula = { coef: '', const: '', focus: 'coef' };
    selected = null;
    tableRows = (p.terms || []).map((v, k) => ({ n: k + 1, value: v }));
    correctNow = false;
    stepStart = Date.now();
  }

  // ---------- Bagian layar ----------
  function problemCard(step) {
    const card = h('div', { class: 'card card-surface' });
    card.append(richEl('p', p.stem));
    if (p.terms) {
      const knowB = 'b' in answered;
      const jumps = knowB ? true : step.key === 'b' ? 'blank' : false;
      card.append(h('div', { style: 'margin-top:8px' }, seqView(p.terms, { showJumps: jumps })));
    }
    if (p.claim) {
      card.append(h('p', { style: 'margin-top:8px' }, h('b', {}, `Jawaban ${p.claim.name}: `), p.claim.text));
    }
    return card;
  }

  function knownRow() {
    const items = [];
    if ('a' in answered) items.push(h('span', { class: 'sem-a' }, `a = ${fmt(answered.a)}`));
    if ('b' in answered) items.push(h('span', { class: 'sem-b' }, `b = ${fmt(answered.b)}`));
    if ('n' in answered) items.push(h('span', { class: 'sem-n' }, `n = ${answered.n}`));
    if (!items.length) return null;
    return h('div', { class: 'row', 'aria-label': 'Yang sudah diketahui', style: 'gap:16px' }, h('span', { class: 'muted' }, 'Diketahui:'), ...items);
  }

  // Area isian sesuai jenis langkah
  function inputArea(step, refreshFooter) {
    const area = h('div', { style: 'display:flex;flex-direction:column;gap:12px' });

    if (step.type === 'choice') {
      const opts = step.options.map((text, k) => {
        const b = h('button', { class: `option ${selected === k ? 'selected' : ''}`, type: 'button', 'aria-pressed': String(selected === k) }, text);
        b.addEventListener('click', () => {
          if (correctNow) return;
          selected = k;
          opts.forEach((o, j) => {
            o.classList.toggle('selected', j === k);
            o.setAttribute('aria-pressed', String(j === k));
          });
        });
        return b;
      });
      area.append(h('div', { class: 'options', role: 'radiogroup' }, ...opts));
      return area;
    }

    if (step.type === 'check') {
      const target = facts.n;
      const table = h('div');
      const info = h('div');
      const addBtn = button('', () => {
        const last = tableRows[tableRows.length - 1];
        tableRows.push({ n: last.n + 1, value: last.value + facts.b });
        log('viz_interact', { problemId: p.id, stepId: 'check', input: `add_row_${last.n + 1}` });
        paintTable();
      });
      function paintTable() {
        table.replaceChildren(patternTable(tableRows, { target, b: facts.b }));
        const lastN = tableRows[tableRows.length - 1].n;
        addBtn.textContent = `+ Tambah suku ke-${lastN + 1}`;
        addBtn.style.display = lastN >= target ? 'none' : '';
        if (lastN >= target) {
          const v = tableRows[tableRows.length - 1].value;
          info.replaceChildren(richEl('p', `Tabel: U${sub(target)} = {u|${fmt(v)}}. Rumus: U${sub(target)} = {u|${fmt(answered.un ?? facts.U)}}.`));
        } else info.replaceChildren();
        refreshFooter?.();
      }
      area.append(table, addBtn, info);
      paintTable();
      return area;
    }

    if (step.type === 'formula') {
      const coefSlot = slot('b', formula.coef || '?', {
        focus: formula.focus === 'coef',
        empty: !formula.coef,
        label: 'Angka di depan n',
        onClick: () => {
          formula.focus = 'coef';
          paintSlots();
        },
      });
      const constSlot = slot('u', formula.const || '?', {
        focus: formula.focus === 'const',
        empty: !formula.const,
        label: 'Angka di belakang',
        onClick: () => {
          formula.focus = 'const';
          paintSlots();
        },
      });
      function paintSlots() {
        coefSlot.textContent = formula.coef || '?';
        constSlot.textContent = formula.const || '?';
        coefSlot.classList.toggle('focus', formula.focus === 'coef');
        constSlot.classList.toggle('focus', formula.focus === 'const');
        coefSlot.classList.toggle('empty', !formula.coef);
        constSlot.classList.toggle('empty', !formula.const);
      }
      area.append(
        richEl('p', `Uₙ = {a|${fmt(facts.a)}} + (n − 1) × {b|${paren(facts.b)}}`, { class: 'formula small' }),
        h('div', { class: 'formula' }, h('span', {}, 'Uₙ ='), coefSlot, h('span', {}, 'n +'), constSlot),
        h('p', { class: 'muted' }, 'Ketuk kotak untuk memilih. Tekan − untuk angka negatif.'),
        keypad((k) => {
          if (correctNow) return;
          formula[formula.focus] = applyKey(formula[formula.focus], k, 5);
          paintSlots();
        }),
      );
      return area;
    }

    // number / substitute
    const color = step.color || 'u';
    const display = slot(color, value || '?', { empty: !value, label: `Jawaban ${step.label}` });
    if (step.type === 'substitute') {
      const nVal = facts.n;
      area.append(
        h(
          'div',
          { class: 'formula small' },
          h('span', {}, `U${sub(nVal)} =`),
          slot('a', fmt(facts.a)),
          h('span', {}, '+ ('),
          slot('n', String(nVal)),
          h('span', {}, '− 1) ×'),
          slot('b', paren(facts.b)),
        ),
      );
      // Fading slot rumus (design.md §6): L2 masih dibantu hasil (n − 1)
      if (p.level === 'L2') {
        area.append(richEl('p', `= {a|${fmt(facts.a)}} + {n|${nVal - 1}} × {b|${paren(facts.b)}}`, { class: 'formula small' }));
      }
    }
    area.append(h('div', { class: 'formula' }, h('span', {}, `${step.label} =`), display));
    area.append(
      keypad((k) => {
        if (correctNow) return;
        value = applyKey(value, k, 6);
        display.textContent = value || '?';
        display.classList.toggle('empty', !value);
      }),
    );
    return area;
  }

  // ---------- Petunjuk (HintSheet, F6) ----------
  function openHints() {
    const step = steps[i];
    const list = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
    const more = h('div');
    function paint() {
      list.replaceChildren(
        ...hintTexts[i].map((t, k) => h('div', { class: 'card' }, h('b', {}, `Petunjuk ${k + 1}`), h('p', {}, rich(t)))),
      );
      const nh = nextHint(p, step, hintsUsed[i]);
      more.replaceChildren(
        nh
          ? button(`Buka petunjuk ${nh.level}`, () => {
              hintsUsed[i] = nh.level;
              hintTexts[i].push(nh.text);
              log('hint_open', { problemId: p.id, stepId: step.id, hintLevel: nh.level });
              paint();
              paintScreen();
            }, { variant: hintTexts[i].length ? '' : 'primary' })
          : h('p', { class: 'muted' }, hintTexts[i].length ? 'Petunjuk sudah habis. Kamu pasti bisa!' : 'Tidak ada petunjuk untuk langkah ini.'),
      );
    }
    paint();
    sheet('Petunjuk', [list, more]);
  }

  // ---------- Daftar langkah (StepChecklist) ----------
  function openChecklist() {
    const items = steps.map((s, k) => {
      const mark = k < i || (k === i && correctNow) ? '✔' : k === i ? '●' : '○';
      return h('li', { class: k === i ? 'now' : '' }, h('span', { 'aria-hidden': 'true' }, mark), STEP_TITLES[s.id] || s.title);
    });
    sheet('Langkah-langkah', [h('ol', { class: 'checklist' }, ...items)]);
  }

  // ---------- Periksa jawaban ----------
  function currentInput(step) {
    if (step.type === 'choice') return selected;
    if (step.type === 'formula') return { coef: formula.coef, const: formula.const };
    if (step.type === 'check') return tableRows[tableRows.length - 1].n >= facts.n ? true : null;
    return value;
  }

  function inputForLog(step, input) {
    if (step.type === 'choice') return input === null ? null : String(input);
    if (step.type === 'formula') return `${input.coef}n+${input.const}`.replace(/−/g, '-');
    if (step.type === 'check') return String(input);
    return String(input).replace('−', '-');
  }

  let fbNode = null;

  function check() {
    const step = steps[i];
    const input = currentInput(step);
    if (step.type === 'check' && input !== true) {
      fbNode = feedback('warn', `Tambah baris tabel sampai suku ke-${facts.n}.`);
      paintScreen();
      return;
    }
    const res = checkStep(p, step, input);
    if (res.errorType === 'INVALID') {
      fbNode = feedback('warn', feedbackFor('INVALID', p, step));
      paintScreen();
      return;
    }
    const fields = {
      problemId: p.id,
      stepId: step.id,
      input: inputForLog(step, input),
      correct: res.correct,
      errorType: res.errorType,
      hintLevel: hintsUsed[i],
      durationMs: Date.now() - stepStart,
    };
    log('step_answer', fields);
    if (step.subtype === 'why') log('why_answer', fields);

    if (res.correct) {
      correctNow = true;
      if (step.key === 'a') answered.a = facts.a;
      if (step.key === 'b') answered.b = facts.b;
      if (step.key === 'n') answered.n = facts.n;
      if (step.key === 'un') answered.un = facts.U;
      const praise = praiseCorrect();
      // RMT/MLE: mediasi makna — mengapa langkah ini penting
      const meaning = meaningForStep(step.id);
      fbNode = feedback('ok', `✔ ${praise} `, rich(step.explain), meaning ? h('p', { class: 'muted', style: 'margin:4px 0 0' }, `💡 ${meaning}`) : null);
    } else {
      wrongAttempts++;
      soundWrong();
      fbNode = feedback('warn', feedbackFor(res.errorType, p, step));
    }
    paintScreen();
  }

  function nextStep() {
    stopVoice();
    i++;
    fbNode = null;
    resetInput();
    if (i >= steps.length) finish();
    else paintScreen();
  }

  function replayStep() {
    log('replay_step', { problemId: p.id, stepId: steps[i].id });
    // Simpan nilai yang sudah benar, tetapi siswa boleh mengerjakan ulang langkah ini
    fbNode = null;
    resetInput();
    paintScreen();
  }

  // ---------- Gambar layar langkah ----------
  function paintScreen() {
    const step = steps[i];
    const footRow = h('div', { class: 'row', style: 'width:100%' });
    const refreshFooter = () => {
      footRow.replaceChildren(
        ...(correctNow
          ? [button('Ulangi langkah', replayStep), button(i === steps.length - 1 ? 'Selesai' : 'Lanjut', nextStep, { variant: 'primary' })]
          : [button('Periksa', check, { variant: 'primary' })]),
      );
    };
    const avail = hintsAvailable(p, step);
    const left = avail - hintsUsed[i];
    // RMT: siswa sadar fungsi berpikir yang sedang dipakai pada langkah ini
    const fn = functionForStep(step.id);
    const s = screen({
      title: `Latihan ${level} · Soal ${number}`,
      onBack: () => go('/latihan'),
      body: [
        stepBar(i, steps.length),
        problemCard(step),
        knownRow(),
        fn ? h('span', { class: 'fn-chip', title: fn.short }, `🧠 ${fn.name}`) : null,
        richEl('p', step.prompt, { class: 'instr' }),
        inputArea(step, refreshFooter),
        fbNode,
        h(
          'div',
          { class: 'row' },
          button(`💡 Petunjuk${avail ? ` (${left})` : ''}`, openHints, { disabled: avail === 0, small: true }),
          button('📋 Langkah', openChecklist, { small: true }),
        ),
      ],
      footer: [footRow],
    });
    refreshFooter();
    root.replaceChildren(s.el);
    if (fbNode) fbNode.scrollIntoView?.({ block: 'nearest' });
  }

  // ---------- Soal selesai ----------
  async function finish() {
    const result = {
      problemId: p.id,
      hintsUsed: hintsUsed.reduce((s, x) => s + x, 0),
      maxHintLevel: Math.max(0, ...hintsUsed),
      wrong: wrongAttempts,
      at: Date.now(),
    };
    const before = levelState(level, progress, totals);
    const updated = await updateProgress(code, (pr) => {
      pr.levels[level] = pr.levels[level] || { results: [] };
      pr.levels[level].results.push(result);
    });
    const stats = { results: updated.levels[level].results, total: totals[level] };
    const decision = evaluate(stats);
    const after = levelState(level, updated, totals);
    const justFinishedLevel = !(before.mastered || before.completed) && (after.mastered || after.completed);
    const nextLevel = LEVEL_IDS[LEVEL_IDS.indexOf(level) + 1];
    const praise = praiseFinish();

    let message;
    let primary;
    if (decision.action === 'offerExample') {
      const ex = getExamples(level)[0];
      message = 'Coba lihat contoh terbimbing dulu, ya. Setelah itu lanjut lagi.';
      primary = ex ? button('Lihat contoh', () => go(`/contoh/${ex.id}`), { variant: 'primary' }) : null;
    } else if (justFinishedLevel && nextLevel) {
      message = `Hebat! Level ${nextLevel} (${levelById(nextLevel).name}) sudah terbuka.`;
      primary = button(`Ke ${nextLevel}`, () => go(`/latihan/${nextLevel}/${nextProblemId(nextLevel, updated)}`), { variant: 'primary' });
    } else if (justFinishedLevel) {
      message = 'Luar biasa! Kamu sudah menyelesaikan semua level.';
      primary = button('Lihat ringkasan', () => go('/ringkasan'), { variant: 'primary' });
    } else {
      message = 'Lanjutkan ke soal berikutnya.';
    }
    if (!primary) {
      const nextId = nextProblemId(level, updated);
      primary = button('Soal berikutnya', () => go(`/latihan/${level}/${nextId === p.id ? getProblems(level)[0].id : nextId}`), { variant: 'primary' });
    }

    // Skala usaha mental 1–9 (F14, opsional) sekali per level
    const effortBox = h('div');
    if (justFinishedLevel && !updated.effort?.[level]) {
      const buttons = Array.from({ length: 9 }, (_, k) =>
        button(String(k + 1), async () => {
          log('effort_rating', { problemId: level, input: String(k + 1) });
          await updateProgress(code, (pr) => {
            pr.effort = { ...(pr.effort || {}), [level]: k + 1 };
          });
          effortBox.replaceChildren(h('p', { class: 'muted' }, 'Terima kasih!'));
        }),
      );
      effortBox.append(
        h('div', { class: 'card' },
          h('p', {}, 'Seberapa berat usaha berpikirmu di level ini?'),
          h('div', { class: 'scale', style: 'margin-top:8px' }, ...buttons),
          h('div', { class: 'row muted', style: 'justify-content:space-between;margin-top:4px' }, h('span', {}, '1 = sangat ringan'), h('span', {}, '9 = sangat berat')),
          h('p', { class: 'muted' }, 'Boleh dilewati.'),
        ),
      );
    }

    // RMT: refleksi & evaluasi diri — siswa menamai fungsi berpikir yang paling membantunya
    const used = functionsUsed(steps.map((s) => s.id)).slice(0, 4);
    const reflectBox = h('div');
    if (used.length) {
      const opts = used.map((f) =>
        button(`🧠 ${f.name}`, () => {
          log('reflection', { problemId: p.id, stepId: 'most_helpful_function', input: f.id });
          reflectBox.replaceChildren(
            h('div', { class: 'card' },
              h('p', { style: 'margin:0' }, h('b', {}, `${f.name}: `), f.short),
              h('p', { class: 'muted', style: 'margin:6px 0 0' }, `🌏 ${transcendence(number)}`),
            ),
          );
        }, { small: true }),
      );
      reflectBox.append(
        h('div', { class: 'card' },
          h('p', { style: 'margin:0 0 8px' }, 'Fungsi berpikir mana yang paling membantumu?'),
          h('div', { class: 'reflect-list' }, ...opts),
          h('p', { class: 'muted', style: 'margin:6px 0 0' }, 'Boleh dilewati.'),
        ),
      );
    }

    const U = nthTerm(facts.a, facts.b, facts.n);
    const s = screen({
      title: `Latihan ${level} · Soal ${number}`,
      onBack: () => go('/latihan'),
      body: [
        h('div', { class: 'feedback ok', role: 'status' }, h('p', { class: 'instr' }, `✔ ${praise}`)),
        p.level === 'L1' ? null : richEl('p', `Jawaban akhir: U${sub(facts.n)} = {u|${fmt(U)}}`),
        h('p', {}, result.hintsUsed === 0 ? 'Kamu mengerjakannya tanpa petunjuk.' : `Kamu memakai ${result.hintsUsed} petunjuk.`),
        h('p', {}, message),
        reflectBox,
        effortBox,
      ],
      footer: [button('Pilih level', () => go('/latihan')), primary],
    });
    root.replaceChildren(s.el);
  }

  resetInput();
  paintScreen();
}

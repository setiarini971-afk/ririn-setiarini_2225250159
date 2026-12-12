// Akses konten soal, contoh, istilah (api.md §2). Konten dibundel → offline.
import terms from '../content/terms.json';
import termCards from '../content/term-cards.json';
import examples from '../content/examples.json';
import problems from '../content/problems.json';
import prereq from '../content/prereq.json';
import stairs from '../content/stairs.json';
import quiz from '../content/quiz.json';
import faq from '../content/faq.json';
import materi from '../content/materi.json';
import pretest from '../content/pretest.json';
import rmt from '../content/rmt.json';
import { LEVEL_IDS } from '../core/levels.js';

export const getTerms = () => terms;
export const getTerm = (symbol) => terms.find((t) => t.symbol === symbol) || null;
export const getTermCards = () => termCards;
export const getPrereq = () => prereq;
export const getStairsConfig = () => stairs;
export const getQuizBank = () => quiz;
export const getFaq = () => faq;
export const getMateri = () => materi;
export const getPretest = () => pretest;
export const getRmt = () => rmt;

export function getExamples(levelId) {
  return levelId ? examples.filter((e) => e.level === levelId) : examples;
}

export const getExample = (id) => examples.find((e) => e.id === id) || null;

export function getProblems(levelId) {
  return problems.filter((p) => p.level === levelId);
}

export const getProblem = (id) => problems.find((p) => p.id === id) || null;

/** Banyak soal per level: { L1: 6, … } */
export function problemTotals() {
  return Object.fromEntries(LEVEL_IDS.map((id) => [id, getProblems(id).length]));
}

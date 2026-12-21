// Quiz checks, shared by the browser and tools/check.mjs.
import { TYPES } from './types/index.js';

export const MIN_REFERENCES = 2;

export function validateQuiz(quiz) {
  const errors = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  if (!quiz || typeof quiz !== 'object') return ['quiz file is empty or not a mapping'];
  if (!quiz.title) err('quiz', 'needs a title');
  if (!Array.isArray(quiz.rounds) || !quiz.rounds.length) err('quiz', 'needs rounds');
  if (!Array.isArray(quiz.questions)) err('quiz', 'needs questions');
  if (errors.length) return errors;

  const roundIds = new Map();
  for (const r of quiz.rounds) {
    if (!r.id || !r.title) err(`round ${r.id ?? '?'}`, 'needs id and title');
    if (!TYPES[r.type]) err(`round ${r.id}`, `unknown type "${r.type}" (known: ${Object.keys(TYPES).join(', ')})`);
    if (roundIds.has(r.id)) err(`round ${r.id}`, 'duplicate id');
    roundIds.set(r.id, r);
  }

  const seen = new Set();
  for (const q of quiz.questions) {
    const where = `question ${q.id ?? '(no id)'}`;
    if (!q.id) err(where, 'needs an id');
    else if (seen.has(q.id)) err(where, 'duplicate id');
    seen.add(q.id);
    const round = roundIds.get(q.round);
    if (!round) { err(where, `unknown round "${q.round}"`); continue; }
    if (!q.prompt) err(where, 'needs a prompt');
    if (!q.explanation) err(where, 'needs an explanation');
    const refs = Array.isArray(q.references) ? q.references : [];
    if (refs.length < MIN_REFERENCES) err(where, `needs ${MIN_REFERENCES} or more references, has ${refs.length}`);
    refs.forEach((ref, i) => {
      if (!ref || !ref.title) err(where, `reference ${i + 1} needs a title`);
      if (!ref || !/^https?:\/\//.test(ref.url ?? '')) err(where, `reference ${i + 1} needs an http(s) url`);
    });
    if (q.image) {
      for (const k of ['src', 'alt', 'credit']) if (!q.image[k]) err(where, `image needs ${k}`);
    }
    const type = TYPES[round.type];
    if (type) for (const m of type.validate(q)) err(where, m);
  }
  return errors;
}

// Quiz checks, shared by the browser and tools/check.mjs.
import { TYPES } from './types/index.js';
import { kindOf } from './game.js';

export const MIN_REFERENCES = 2;
export const MAX_QUOTE = 300;
const KINDS = [...Object.keys(TYPES), 'picture'];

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
    if (r.mix != null) {
      if (r.type != null) err(`round ${r.id}`, 'a mixed round has mix, not type');
      if (!Array.isArray(r.mix) || !r.mix.length) err(`round ${r.id}`, 'mix must be a list of {kind, count}');
      else for (const m of r.mix) {
        if (!KINDS.includes(m?.kind)) err(`round ${r.id}`, `unknown kind "${m?.kind}" in mix (known: ${KINDS.join(', ')})`);
        else if (TYPES[m.kind]?.roundEnd) err(`round ${r.id}`, `kind "${m.kind}" scores itself at the end of a round: give it its own round, not a place in a mix`);
        if (!(Number.isInteger(m?.count) && m.count >= 1)) err(`round ${r.id}`, `mix count for ${m?.kind} must be a whole number, 1 or more`);
      }
    } else if (!TYPES[r.type]) err(`round ${r.id}`, `unknown type "${r.type}" (known: ${Object.keys(TYPES).join(', ')})`);
    if (roundIds.has(r.id)) err(`round ${r.id}`, 'duplicate id');
    if (r.confidence != null && !(r.confidence > 0 && r.confidence < 1)) err(`round ${r.id}`, 'confidence must be between 0 and 1, for example 0.9');
    if (r.count != null && !(Number.isInteger(r.count) && r.count >= 1)) err(`round ${r.id}`, 'count must be a whole number, 1 or more');
    roundIds.set(r.id, r);
  }

  const seen = new Set();
  for (const q of quiz.questions) {
    const where = `question ${q.id ?? '(no id)'}`;
    if (!q.id) err(where, 'needs an id');
    else if (seen.has(q.id)) err(where, 'duplicate id');
    seen.add(q.id);
    let typeName;
    if (q.round != null) {
      const round = roundIds.get(q.round);
      if (!round) { err(where, `unknown round "${q.round}"`); continue; }
      if (round.mix) { err(where, `round "${q.round}" is mixed: give the question a type and no round`); continue; }
      if (q.type != null) err(where, 'give a question a round or a type, not both');
      typeName = round.type;
    } else if (q.type != null) {
      if (!TYPES[q.type]) { err(where, `unknown type "${q.type}"`); continue; }
      typeName = q.type;
      if (!quiz.rounds.some((r) => r.mix?.some((m) => m.kind === kindOf(q, q.type)))) err(where, `no mixed round asks for kind "${kindOf(q, q.type)}"`);
    } else { err(where, 'needs a round (single-type rounds) or a type (mixed rounds)'); continue; }
    if (!q.prompt) err(where, 'needs a prompt');
    if (!q.explanation) err(where, 'needs an explanation');
    const refs = Array.isArray(q.references) ? q.references : [];
    if (refs.length < MIN_REFERENCES) err(where, `needs ${MIN_REFERENCES} or more references, has ${refs.length}`);
    refs.forEach((ref, i) => {
      if (!ref || !ref.title) err(where, `reference ${i + 1} needs a title`);
      if (!ref || !/^https?:\/\//.test(ref.url ?? '')) err(where, `reference ${i + 1} needs an http(s) url`);
      if (ref?.quote != null && (typeof ref.quote !== 'string' || !ref.quote.trim() || ref.quote.length > MAX_QUOTE)) err(where, `reference ${i + 1}: quote must be text of ${MAX_QUOTE} characters at most`);
    });
    for (const [name, img] of imagesOf(q)) {
      if (!img || typeof img !== 'object') { err(where, `${name} must be {src, alt, credit}`); continue; }
      for (const k of ['src', 'alt', 'credit']) if (!img[k]) err(where, `${name} needs ${k}`);
      if (img.show != null && (img.show !== 'reveal' || name !== 'image')) err(where, `${name}: show can only be "reveal", on the question's own image`);
    }
    const type = TYPES[typeName];
    // The app draws these figures; a second picture would land on top of them.
    if (q.image && ['timeline', 'map', 'chart'].includes(typeName)) err(where, `a ${typeName} draws its own figure: leave image out`);
    if (type) {
      const typeErrors = type.validate(q);
      for (const m of typeErrors) err(where, m);
      if (!typeErrors.length) for (const m of leaks(q, type)) err(where, m);
    }
  }
  if (quiz.sets != null) checkSets(quiz, err);
  return errors;
}

// Fixed sets: each one follows the mix of the single mixed round, and no question repeats.
function checkSets(quiz, err) {
  if (!Array.isArray(quiz.sets) || !quiz.sets.length || !quiz.sets.every(Array.isArray)) return err('sets', 'must be a list of question id lists');
  if (quiz.rounds.length !== 1 || !Array.isArray(quiz.rounds[0].mix)) return err('sets', 'needs exactly one round, with a mix');
  const kinds = quiz.rounds[0].mix.flatMap((m) => Array(m.count).fill(m.kind));
  const byId = new Map(quiz.questions.map((q) => [q.id, q])), used = new Set();
  quiz.sets.forEach((ids, i) => {
    if (ids.length !== kinds.length) err(`set ${i + 1}`, `has ${ids.length} questions, the mix has ${kinds.length}`);
    ids.forEach((id, k) => {
      const q = byId.get(id);
      if (!q) err(`set ${i + 1}`, `unknown question "${id}"`);
      else if (kindOf(q, q.type) !== kinds[k]) err(`set ${i + 1}`, `position ${k + 1} needs kind "${kinds[k]}", not "${kindOf(q, q.type)}"`);
      if (used.has(id)) err(`set ${i + 1}`, `question "${id}" is used twice`);
      used.add(id);
    });
  });
}

// Every picture of a question, as [name, image]: the question's own `image`, picture
// options (choice), picture items (order) and the pictures of a `compare`.
export function imagesOf(q) {
  const out = [];
  if (q.image) out.push(['image', q.image]);
  if (Array.isArray(q.image_options)) q.image_options.forEach((im, i) => out.push([`image option ${i + 1}`, im]));
  if (Array.isArray(q.items)) q.items.forEach((it, i) => { if (it && typeof it === 'object') out.push([`item ${i + 1} picture`, it]); });
  if (Array.isArray(q.images)) q.images.forEach((im, i) => out.push([`picture ${'AB'[i] ?? i + 1}`, im]));
  return out;
}

// A leak: text that must stay hidden until the reveal (the answer, an order's dates)
// appears in text that shows before it (the prompt, the picture's alt text or file
// name, mystery clues, order items). Whole-word, case-insensitive.
export function leaks(q, type) {
  // Secrets shorter than 2 characters are skipped, except a one-digit number of a type that
  // sets shortNumbers (fermi, bayes: an answer of 9 people must not show in the prompt).
  const hidden = (type.hidden?.(q) ?? []).map(String).filter((t) => t.trim().length >= 2 || (type.shortNumbers && /^\d$/.test(t.trim())));
  if (!hidden.length) return [];
  const shown = [
    ['prompt', q.prompt],
    ...imagesOf(q).filter(([, img]) => img?.show !== 'reveal').flatMap(([name, img]) => [[`${name} alt`, img?.alt], [`${name} file name`, img?.src]]),
    ...(type.shown?.(q) ?? []).map((t, i) => [`item ${i + 1}`, t]),
  ].filter(([, t]) => t != null);
  const out = [];
  for (const secret of hidden) {
    const forms = new Set([secret]);
    if (/^\d+$/.test(secret)) forms.add(Number(secret).toLocaleString('en-GB'));
    for (const form of forms) {
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, 'iu');
      for (const [where, text] of shown) {
        if (re.test(String(text))) out.push(`leak: "${secret}" (hidden until the reveal) appears in the ${where}`);
      }
    }
  }
  return [...new Set(out)];
}

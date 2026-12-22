// Pure game logic: question selection. Players keep their own scores on paper.
// No DOM, so node can test it.
import { shuffled } from './rng.js';

// A question's kind: its type, except that a multiple-choice question with an image (or
// with pictures as its options) is a "picture". An image that only illustrates the question
// (`illustrates: true`) or shows only on the reveal (`show: reveal`) does not change the kind.
// Mixed rounds ask for questions by kind.
const aboutImage = (img) => img && !img.illustrates && img.show !== 'reveal';
export const kindOf = (q, type) => (type === 'choice' && (aboutImage(q.image) || q.image_options) ? 'picture' : type);

// The type of a question: its own `type` (questions for mixed rounds), else its round's type.
export const typeOf = (quiz, q) => q.type ?? quiz.rounds.find((r) => r.id === q.round)?.type;

// Game N takes the N-th slice of a fixed, seeded deck. Consecutive games never repeat a
// question until the deck runs out; then the next cycle reshuffles.
// Same quiz + game number => same game on every device.
function slice(ids, n, gameNo, seed) {
  ids = [...ids].sort();
  n = Math.min(n, ids.length);
  if (n === 0) return [];
  const gamesPerCycle = Math.floor(ids.length / n);
  const idx = gameNo - 1;
  const cycle = Math.floor(idx / gamesPerCycle);
  const deck = shuffled(ids, `${seed}|${cycle}`);
  const slot = idx % gamesPerCycle;
  return deck.slice(slot * n, slot * n + n);
}

// Two kinds of round:
// - single-type: `type`; asks round.count (default perRound) of the questions with `round: <id>`.
// - mixed: `mix: [{kind, count}, ...]`; takes questions that have their own `type` (and no
//   `round`), in the order of the list. Each kind has one deck for the whole quiz, so the
//   rounds of one game never share a question.
// A pack with one mixed round may fix its sets: `sets`, a list of question id lists, one per
// game, each in the order of the mix. Games past the last one start again at the first.
export function pickGame(quiz, gameNo, perRound) {
  if (quiz.sets?.length) return [{ roundId: quiz.rounds[0].id, questionIds: [...quiz.sets[(gameNo - 1) % quiz.sets.length]] }];
  const need = new Map(); // kind -> questions per game across all mixed rounds
  for (const round of quiz.rounds) for (const m of round.mix ?? []) need.set(m.kind, (need.get(m.kind) ?? 0) + m.count);
  const taken = new Map(); // kind -> this game's ids, consumed round by round
  for (const [kind, n] of need) {
    const ids = quiz.questions.filter((q) => !q.round && q.type && kindOf(q, q.type) === kind).map((q) => q.id);
    taken.set(kind, slice(ids, n, gameNo, `${quiz.id}|kind:${kind}`));
  }
  const rounds = [];
  for (const round of quiz.rounds) {
    let questionIds;
    if (round.mix) {
      questionIds = round.mix.flatMap((m) => taken.get(m.kind).splice(0, m.count));
    } else {
      const ids = quiz.questions.filter((q) => q.round === round.id).map((q) => q.id);
      questionIds = slice(ids, round.count ?? perRound, gameNo, `${quiz.id}|${round.id}`);
    }
    if (questionIds.length) rounds.push({ roundId: round.id, questionIds });
  }
  return rounds;
}

// How many different question sets (games) the quiz holds before questions repeat.
export function setCount(quiz, perRound) {
  if (quiz.sets?.length) return quiz.sets.length;
  const need = new Map();
  for (const round of quiz.rounds) for (const m of round.mix ?? []) need.set(m.kind, (need.get(m.kind) ?? 0) + m.count);
  const counts = [];
  for (const [kind, n] of need) counts.push(Math.floor(quiz.questions.filter((q) => !q.round && q.type && kindOf(q, q.type) === kind).length / n));
  for (const round of quiz.rounds) {
    if (round.mix) continue;
    const pool = quiz.questions.filter((q) => q.round === round.id).length;
    if (pool) counts.push(Math.floor(pool / Math.min(round.count ?? perRound, pool)));
  }
  return counts.length ? Math.min(...counts) : 0;
}

// Questions needed to pass: the pass mark of the total, rounded up.
export const passScore = (total, passMark) => Math.ceil(total * passMark - 1e-9);

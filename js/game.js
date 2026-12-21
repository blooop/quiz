// Pure game logic: question selection. Players keep their own scores on paper.
// No DOM, so node can test it.
import { shuffled } from './rng.js';

// Each round asks round.count questions (default: perRound).
// Game N takes the N-th slice of a fixed, seeded deck for each round.
// Consecutive games never repeat a question until the round's pool runs out;
// then the next cycle reshuffles. Same quiz + game number => same game on every device.
export function pickGame(quiz, gameNo, perRound) {
  const rounds = [];
  for (const round of quiz.rounds) {
    const ids = quiz.questions.filter((q) => q.round === round.id).map((q) => q.id).sort();
    const n = Math.min(round.count ?? perRound, ids.length);
    if (n === 0) continue;
    const gamesPerCycle = Math.floor(ids.length / n);
    const idx = gameNo - 1;
    const cycle = Math.floor(idx / gamesPerCycle);
    const slot = idx % gamesPerCycle;
    const deck = shuffled(ids, `${quiz.id}|${round.id}|${cycle}`);
    rounds.push({ roundId: round.id, questionIds: deck.slice(slot * n, slot * n + n) });
  }
  return rounds;
}

// Questions needed to pass: the pass mark of the total, rounded up.
export const passScore = (total, passMark) => Math.ceil(total * passMark - 1e-9);

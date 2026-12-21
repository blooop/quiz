// Pure game logic: question selection, players, host rotation and scoring.
// No DOM, so node can test it.
import { shuffled } from './rng.js';

// Game N takes the N-th slice of a fixed, seeded deck for each round.
// Consecutive games never repeat a question until the round's pool runs out;
// then the next cycle reshuffles. Same quiz + game number => same game on every device.
export function pickGame(quiz, gameNo, perRound) {
  const rounds = [];
  for (const round of quiz.rounds) {
    const ids = quiz.questions.filter((q) => q.round === round.id).map((q) => q.id).sort();
    const n = Math.min(perRound, ids.length);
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

export function newGame({ quizId, gameNo, perRound, names, hostMode, rounds }) {
  return {
    quizId, gameNo, perRound, hostMode,
    players: names.map((name, i) => ({ id: i + 1, name, active: true })),
    nextPlayerId: names.length + 1,
    rounds: rounds.map((r) => ({ ...r, host: null })),
    results: {}, // "r.q" -> { present: [ids], right: [ids] }
    pos: { r: 0, q: 0, phase: 'intro', step: 1 },
  };
}

export const active = (game) => game.players.filter((p) => p.active);

export function addPlayer(game, name) {
  game.players.push({ id: game.nextPlayerId++, name, active: true });
}

export function setActive(game, id, on) {
  const p = game.players.find((x) => x.id === id);
  if (p) p.active = on;
}

// Pick the host for round r: the next active player after the previous host.
// Called when the round starts, so players who join or leave are taken into account.
export function assignHost(game, r) {
  const round = game.rounds[r];
  const act = active(game);
  if (game.hostMode !== 'rotate' || act.length < 2) {
    round.host = null;
    return null;
  }
  const prev = r > 0 ? game.rounds[r - 1].host : null;
  const order = game.players;
  let start = prev == null ? -1 : order.findIndex((p) => p.id === prev);
  for (let k = 1; k <= order.length; k++) {
    const p = order[(start + k + order.length) % order.length];
    if (p.active) {
      round.host = p.id;
      return p.id;
    }
  }
  round.host = null;
  return null;
}

// The players who answer the current question: active and not hosting.
export function answering(game, r) {
  const host = game.rounds[r].host;
  return active(game).filter((p) => p.id !== host);
}

export function record(game, r, q, rightIds) {
  game.results[`${r}.${q}`] = {
    present: answering(game, r).map((p) => p.id),
    right: rightIds.slice(),
  };
}

export function scores(game) {
  const out = new Map(game.players.map((p) => [p.id, { id: p.id, name: p.name, points: 0, possible: 0 }]));
  for (const res of Object.values(game.results)) {
    for (const id of res.present) {
      const s = out.get(id);
      s.possible += 1;
      if (res.right.includes(id)) s.points += 1;
    }
  }
  return [...out.values()].filter((s) => s.possible > 0 || game.players.find((p) => p.id === s.id).active);
}

export function passed(score, passMark) {
  return score.possible > 0 && score.points / score.possible >= passMark;
}

export const pct = (s) => (s.possible ? Math.round((100 * s.points) / s.possible) : 0);

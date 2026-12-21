#!/usr/bin/env node
// Unit tests for the pure game logic. Run: node tools/test-game.mjs
import assert from 'node:assert/strict';
import { pickGame, newGame, assignHost, record, scores, addPlayer, setActive, answering } from '../js/game.js';

const quiz = { id: 'q', rounds: [{ id: 'a' }, { id: 'b' }],
  questions: [...Array(9)].map((_, i) => ({ id: `a${i}`, round: 'a' })).concat([...Array(4)].map((_, i) => ({ id: `b${i}`, round: 'b' }))) };

// Same game number -> same game; consecutive games do not repeat within a cycle.
assert.deepEqual(pickGame(quiz, 2, 3), pickGame(quiz, 2, 3));
const a = [1, 2, 3].flatMap((n) => pickGame(quiz, n, 3)[0].questionIds);
assert.equal(new Set(a).size, 9, 'games 1-3 use all 9 round-a questions once');
assert.equal(pickGame(quiz, 4, 3)[0].questionIds.length, 3, 'game 4 starts a new cycle');
assert.equal(pickGame(quiz, 1, 10)[1].questionIds.length, 4, 'per-round capped at pool size');

// Host rotation, joiners, leavers and fair percentages.
const g = newGame({ quizId: 'q', gameNo: 1, perRound: 2, names: ['Ann', 'Bob', 'Cat'], hostMode: 'rotate',
  rounds: [{ roundId: 'a', questionIds: ['a0', 'a1'] }, { roundId: 'b', questionIds: ['b0', 'b1'] }, { roundId: 'a', questionIds: ['a2'] }] });
assert.equal(assignHost(g, 0), 1);
assert.deepEqual(answering(g, 0).map((p) => p.name), ['Bob', 'Cat']);
record(g, 0, 0, [2, 3]); record(g, 0, 1, [2]);
addPlayer(g, 'Dee');            // joins before round 2
setActive(g, 3, false);         // Cat leaves
assert.equal(assignHost(g, 1), 2, 'host moves to Bob');
assert.deepEqual(answering(g, 1).map((p) => p.name), ['Ann', 'Dee']);
record(g, 1, 0, [4]); record(g, 1, 1, [1, 4]);
assert.equal(assignHost(g, 2), 4, 'Cat is skipped; Dee hosts');
const s = Object.fromEntries(scores(g).map((x) => [x.name, `${x.points}/${x.possible}`]));
assert.deepEqual(s, { Ann: '1/2', Bob: '2/2', Cat: '1/2', Dee: '2/2' });

const solo = newGame({ quizId: 'q', gameNo: 1, perRound: 1, names: ['Ann'], hostMode: 'rotate', rounds: [{ roundId: 'a', questionIds: ['a0'] }] });
assert.equal(assignHost(solo, 0), null, 'one player: nobody hosts');

console.log('game logic: all tests passed');

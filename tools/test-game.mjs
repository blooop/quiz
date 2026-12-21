#!/usr/bin/env node
// Unit tests for the pure game logic. Run: node tools/test-game.mjs
import assert from 'node:assert/strict';
import { pickGame, passScore } from '../js/game.js';

const quiz = { id: 'q', rounds: [{ id: 'a' }, { id: 'b' }],
  questions: [...Array(9)].map((_, i) => ({ id: `a${i}`, round: 'a' })).concat([...Array(4)].map((_, i) => ({ id: `b${i}`, round: 'b' }))) };

assert.deepEqual(pickGame(quiz, 2, 3), pickGame(quiz, 2, 3), 'same game number -> same game');
const a = [1, 2, 3].flatMap((n) => pickGame(quiz, n, 3)[0].questionIds);
assert.equal(new Set(a).size, 9, 'games 1-3 use all 9 round-a questions once');
assert.equal(pickGame(quiz, 4, 3)[0].questionIds.length, 3, 'game 4 starts a new cycle');
assert.equal(pickGame(quiz, 1, 10)[1].questionIds.length, 4, 'questions per round capped at the pool size');

const counted = { ...quiz, rounds: [{ id: 'a', count: 1 }, { id: 'b' }] };
assert.deepEqual(pickGame(counted, 1, 3).map((r) => r.questionIds.length), [1, 3], 'round count overrides the default');
assert.equal(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => pickGame(counted, n, 3)[0].questionIds[0])).size, 9, 'count 1: nine games, nine different questions');

assert.equal(passScore(24, 0.75), 18, 'Life in the UK: 18 of 24');
assert.equal(passScore(21, 0.75), 16);
assert.equal(passScore(4, 0.75), 3);

console.log('game logic: all tests passed');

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

assert.equal(passScore(24, 0.75), 18, 'Life in the UK: 18 of 24');
assert.equal(passScore(21, 0.75), 16);
assert.equal(passScore(4, 0.75), 3);

console.log('game logic: all tests passed');

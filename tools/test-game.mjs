#!/usr/bin/env node
// Unit tests for the pure game logic. Run: node tools/test-game.mjs
import assert from 'node:assert/strict';
import { pickGame, passScore, setCount } from '../js/game.js';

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

// Mixed rounds: each round takes kinds in list order; rounds of one game never share a question.
const mq = (kind, n) => [...Array(n)].map((_, i) => ({ id: `${kind}${i}`, type: kind === 'picture' ? 'choice' : kind, ...(kind === 'picture' ? { image: {} } : {}) }));
const mixed = { id: 'm', rounds: [
  { id: 'r1', mix: [{ kind: 'choice', count: 2 }, { kind: 'mystery', count: 1 }] },
  { id: 'r2', mix: [{ kind: 'choice', count: 2 }, { kind: 'picture', count: 1 }] }],
  questions: [...mq('choice', 8), ...mq('mystery', 2), ...mq('picture', 2)] };
const g1 = pickGame(mixed, 1, 3);
assert.deepEqual(g1.map((r) => r.questionIds.map((id) => id.replace(/\d+$/, ''))), [['choice', 'choice', 'mystery'], ['choice', 'choice', 'picture']], 'mixed rounds keep the order of the mix; pictures are their own kind');
assert.equal(new Set(g1.flatMap((r) => r.questionIds)).size, 6, 'no question twice in one game');
const g2 = pickGame(mixed, 2, 3);
assert.equal(new Set([...g1, ...g2].flatMap((r) => r.questionIds)).size, 12, 'games 1 and 2 share no question');
assert.deepEqual(pickGame(mixed, 2, 3), g2, 'mixed: same game number -> same game');

assert.equal(setCount(quiz, 3), 1, 'single-type rounds: the smallest pool sets the count (4 questions, 3 per game)');
assert.equal(setCount(mixed, 3), 2, 'mixed: 8 choice / 4 per game = 2, mystery 2/1, picture 2/1');

assert.equal(passScore(24, 0.75), 18, 'Life in the UK: 18 of 24');
assert.equal(passScore(21, 0.75), 16);
assert.equal(passScore(4, 0.75), 3);

console.log('game logic: all tests passed');

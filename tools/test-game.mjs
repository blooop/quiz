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
const fixed = { rounds: [{ id: 'r1', mix: [{ kind: 'choice', count: 1 }, { kind: 'mystery', count: 1 }] }], questions: mixed.questions, sets: [['choice3', 'mystery1'], ['choice0', 'mystery0']] };
assert.deepEqual([1, 2, 3].map((n) => pickGame(fixed, n, 3)[0].questionIds), [fixed.sets[0], fixed.sets[1], fixed.sets[0]], 'fixed sets deal their own questions, then start again');
assert.equal(setCount(fixed, 3), 2, 'fixed sets set the count');
assert.equal(setCount(mixed, 3), 2, 'mixed: 8 choice / 4 per game = 2, mystery 2/1, picture 2/1');

assert.equal(passScore(24, 0.75), 18, 'Life in the UK: 18 of 24');
assert.equal(passScore(21, 0.75), 16);
assert.equal(passScore(4, 0.75), 3);

// Scoring helpers of the new formats.
const { fermiPoints, fermiBands } = await import('../js/types/fermi.js');
assert.deepEqual(fermiBands(10000).map((b) => [b.points, b.lo, b.hi]), [[3, 5000, 20000], [2, 1000, 100000], [1, 100, 1000000]], 'fermi bands as plain numbers');
assert.equal(fermiPoints(10000, 10000), 3);
assert.equal(fermiPoints(5000, 10000), 3, 'x2 edge is in');
assert.equal(fermiPoints(4999, 10000), 2);
assert.equal(fermiPoints(100000, 10000), 2, 'x10 edge is in');
assert.equal(fermiPoints(150, 10000), 1);
assert.equal(fermiPoints(99, 10000), 0);
assert.equal(fermiPoints(0, 10000), 0, 'zero scores nothing');
assert.equal(fermiPoints(1.6e9, 3e9), 3, 'big numbers');
assert.deepEqual(fermiBands(37500)[0], { points: 3, lo: 19000, hi: 75000 }, 'band edges round to 2 significant figures');

const { bayesAnswer, bayesCounts, bayesPoints, bayesBands } = await import('../js/types/bayes.js');
const bq = { population: 1000, base_rate: 0.01, sensitivity: 0.9, false_positive_rate: 0.05 };
assert.equal(bayesAnswer(bq), 9, '9 true positives');
assert.deepEqual(bayesCounts(bq), { sick: 10, well: 990, tp: 9, fn: 1, fp: 50, tn: 940 });
assert.equal(bayesAnswer({ population: 1000, base_rate: 0.2, sensitivity: 0.8, false_positive_rate: 0.1 }), 160);
assert.deepEqual(bayesBands(160).map((b) => b.range), [[144, 176], [120, 200]], 'bands in whole people');
assert.deepEqual(bayesBands(9).map((b) => b.range), [[9, 9], [7, 11]]);
assert.equal(bayesPoints(176, 160), 3); assert.equal(bayesPoints(177, 160), 1);
assert.equal(bayesPoints(120, 160), 1); assert.equal(bayesPoints(119, 160), 0);
assert.equal(bayesPoints(50, 9), 0, 'the base-rate-neglect answer scores 0');

const { gridPoints, parseSquare } = await import('../js/types/map.js');
assert.deepEqual(parseSquare('c4'), [2, 3]);
assert.equal(parseSquare('Z9'), null);
assert.equal(gridPoints('C4', 'C4'), 3);
assert.equal(gridPoints('D5', 'C4'), 2, 'diagonal counts as next to');
assert.equal(gridPoints('A4', 'C4'), 1, 'two away');
assert.equal(gridPoints('E6', 'C4'), 1, 'two away on the diagonal');
assert.equal(gridPoints('F4', 'C4'), 0);
assert.equal(gridPoints('', 'C4'), 0);

// Myth or fact: a right MYTH or FACT counts 1 to the pass mark; how sure is a bonus.
const { mythfactScore } = await import('../js/types/mythfact.js');
const myth = { answer: 'myth' }, fact = { answer: 'fact' };
assert.deepEqual(mythfactScore(myth, 0), { side: 'myth', level: 50, right: true, pass: 1, bonus: 0 }, 'cell 0: MYTH 50%');
assert.deepEqual(mythfactScore(myth, 2), { side: 'myth', level: 70, right: true, pass: 1, bonus: 3 }, 'MYTH 70% right: +3 bonus');
assert.deepEqual(mythfactScore(myth, 11), { side: 'fact', level: 100, right: false, pass: 0, bonus: -15 }, 'FACT 100% wrong: −15');
assert.deepEqual(mythfactScore(fact, 6), { side: 'fact', level: 50, right: true, pass: 1, bonus: 0 }, 'cell 6: FACT 50%');
assert.deepEqual(mythfactScore(fact, 5), { side: 'myth', level: 100, right: false, pass: 0, bonus: -15 });
assert.equal(mythfactScore(fact, 10).bonus, 5, 'FACT 90% right: +5 (4.8 rounds up)');

const { mysteryPoints } = await import('../js/types/mystery.js');
assert.equal(mysteryPoints(1, 4), 4, 'clue 1 of 4 scores 4');
assert.equal(mysteryPoints(4, 4), 1, 'the last clue scores 1');

const { placePoints } = await import('../js/types/timeline.js');
assert.equal(placePoints('B A C', 'BAC'), 3);
assert.equal(placePoints('1 B, 2 C, 3 A', 'BAC'), 1);
assert.equal(placePoints('ABC', 'BAC'), 1);

// Visual formats: pure helpers.
{
  const { kindOf } = await import('../js/game.js');
  assert.equal(kindOf({ image_options: [] }, 'choice'), 'picture', 'picture options are kind picture');
  assert.equal(kindOf({ options: [] }, 'choice'), 'choice');
  assert.equal(kindOf({ options: [], image: { src: 'a' } }, 'choice'), 'picture', 'a question about its image is a picture');
  assert.equal(kindOf({ options: [], image: { src: 'a', illustrates: true } }, 'choice'), 'choice', 'an illustration keeps the kind');
  assert.equal(kindOf({ options: [], image: { src: 'a', show: 'reveal' } }, 'choice'), 'choice', 'a picture for the reveal keeps the kind');
  const { pictureStepCount, zoomTransform, blurAmount, pixelBlocks } = await import('../js/types/picture.js');
  const z = { zoom_steps: [{ x: 0, y: 1, scale: 4 }, { x: 0.5, y: 0.5, scale: 2 }, { x: 0.5, y: 0.5, scale: 1.5 }] };
  assert.equal(pictureStepCount(z), 4, 'three crops and the whole picture');
  assert.equal(mysteryPoints(1, pictureStepCount(z)), 4, 'picture step 1 of 4 scores 4');
  assert.equal(mysteryPoints(4, pictureStepCount(z)), 1, 'the whole picture scores 1');
  assert.equal(zoomTransform(z, 0), 'scale(4) translate(37.500%, -37.500%)', 'a crop at the corner is clamped inside the picture');
  assert.equal(zoomTransform(z, 1), 'scale(2) translate(0.000%, 0.000%)');
  assert.equal(zoomTransform(z, 3), 'none', 'the last step is the whole picture');
  const b = { reveal: 'blur', reveal_steps: 3 };
  assert.equal(pictureStepCount(b), 4);
  assert.ok(blurAmount(b, 0) > blurAmount(b, 1) && blurAmount(b, 2) > 0 && blurAmount(b, 3) === 0, 'blur falls to sharp');
  assert.deepEqual([0, 1, 2, 3].map((st) => pixelBlocks(b, st)), [8, 23, 64, Infinity], 'pixel blocks grow to the sharp picture');
  const { pearsonR, bestFit, chartR, rBands, rPoints, rOption } = await import('../js/types/chart.js');
  assert.ok(Math.abs(pearsonR([[1, 2], [2, 4], [3, 6]]) - 1) < 1e-12, 'a rising line: r = 1');
  assert.ok(Math.abs(pearsonR([[1, 6], [2, 4], [3, 2]]) + 1) < 1e-12, 'a falling line: r = -1');
  assert.deepEqual(bestFit([[0, 1], [1, 3], [2, 5]]), { a: 1, b: 2 });
  assert.deepEqual(rBands(0.95), [{ points: 3, lo: 0.85, hi: 1 }, { points: 1, lo: 0.75, hi: 1 }], 'bands stop at 1');
  assert.equal(rPoints('0.5', 0.45), 3); assert.equal(rPoints('0.6', 0.45), 1); assert.equal(rPoints('0.7', 0.45), 0);
  assert.equal(rPoints('−0.4', -0.45), 3, 'a typed minus sign counts');
  assert.equal(rPoints('', 0.45), 0, 'no answer scores 0');
  const sc = { series: [{ points: [[1, 1], [2, 2], [3, 2.5], [4, 4.2]] }], options: [0, 0.5, 0.95] };
  assert.equal(rOption(sc), 0.95, 'the option nearest r is right');
  assert.equal(chartR(sc), Math.round(pearsonR(sc.series[0].points) * 100) / 100);
}

console.log('game logic: all tests passed');

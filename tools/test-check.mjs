#!/usr/bin/env node
// Tests for the quiz check, mostly the answer-leak rules. Run: node tools/test-check.mjs
import assert from 'node:assert/strict';
import { validateQuiz } from '../js/validate.js';

const refs = [{ title: 'A', url: 'https://example.org/a' }, { title: 'B', url: 'https://example.org/b' }];
const base = { explanation: 'x', references: refs };
const rounds = ['choice', 'mythfact', 'order', 'number', 'mystery', 'bluff', 'range', 'timeline', 'map'].map((t) => ({ id: t, title: t, type: t }));
const check = (q) => validateQuiz({ title: 't', rounds, questions: [{ id: 'q', ...base, ...q }] });
const leaky = (q) => check(q).some((e) => e.includes('leak'));

// Clean questions pass.
assert.deepEqual(check({ round: 'choice', prompt: 'Which bug?', options: ['Kissing bug', 'Bed bug'], answer: 'Kissing bug' }), []);
assert.deepEqual(check({ round: 'order', prompt: 'Order them.', items: ['Plague', 'Cholera', 'Flu'], labels: ['1347', '1854', '1918'] }), []);
assert.deepEqual(check({ round: 'number', prompt: 'How many died in 1665?', answer: 100000 }), []);

// Leaks are caught.
assert.ok(leaky({ round: 'order', prompt: 'Order them.', items: ['Plague of 1347', 'Cholera', 'Flu'], labels: ['1347', '1854', '1918'] }), 'date in an order item');
assert.ok(leaky({ round: 'mystery', prompt: 'Name it.', clues: ['Spread by fleas', 'Also called the Black Death'], answer: 'Black Death' }), 'answer in a clue');
assert.ok(leaky({ round: 'choice', prompt: 'Which bug?', options: ['Kissing bug', 'Bed bug'], answer: 'Kissing bug',
  image: { src: 'img/kissing-bug.jpg', alt: 'A bug', credit: 'c' } }) === false, 'file name with hyphens is not the answer text');
assert.ok(leaky({ round: 'choice', prompt: 'Which bug?', options: ['Kissing bug', 'Bed bug'], answer: 'Kissing bug',
  image: { src: 'img/x.jpg', alt: 'A kissing bug on a leaf', credit: 'c' } }), 'answer in the alt text');
assert.ok(leaky({ round: 'number', prompt: 'About 100,000 died. How many died?', answer: 100000 }), 'number with commas in the prompt');
assert.ok(!leaky({ round: 'number', prompt: 'How many died in 1665?', answer: 16 }), '16 is not a leak inside 1665');

// Timeline and map.
const ev = [{ year: 1347, label: 'Black Death' }, { year: 1918, label: 'Flu' }];
assert.deepEqual(check({ round: 'timeline', prompt: 'When?', events: ev, options: [1400, 1600, 1800], answer: 1600 }), []);
assert.ok(check({ round: 'timeline', prompt: 'When?', events: ev, options: [1600, 1610, 1800], answer: 1600 }).some((e) => e.includes('too close')), 'close positions');
assert.ok(check({ round: 'timeline', prompt: 'When?', events: [{ year: 1600, label: 'x' }, ...ev], options: [1400, 1600, 1800], answer: 1600 }).some((e) => e.includes('leak')), 'answer year on the axis');
const pins = [{ name: 'London', lat: 51.5, lon: -0.1 }, { name: 'Paris', lat: 48.9, lon: 2.35 }];
assert.deepEqual(check({ round: 'map', prompt: 'Where?', pins, answer: 'Paris' }), []);
assert.ok(leaky({ round: 'map', prompt: 'Which pin is Paris?', pins, answer: 'Paris' }), 'place named in the prompt');
assert.ok(check({ round: 'map', prompt: 'Where?', pins, answer: 'Paris', region: [-1, 51, 0, 52] }).some((e) => e.includes('too small')), 'tiny region on the outline');
assert.deepEqual(check({ round: 'map', prompt: 'Where?', pins, answer: 'Paris', basemap: 'streets', region: [-1, 51, 0, 52] }), []);

// Confidence round: points peak at the expected hit count.
import('../js/types/range.js').then(({ calibrationTable }) => {
  const t = Object.fromEntries(calibrationTable(10, 0.9).map((r) => [r.hits, r.points]));
  assert.equal(t[9], 3, '9 of 10 at 90%: best');
  assert.equal(t[10], 2, 'all 10: ranges too wide');
  assert.equal(t[8], 2); assert.equal(t[7], 1); assert.equal(t[6], undefined);
  assert.equal(Object.entries(Object.fromEntries(calibrationTable(5, 0.8).map((r) => [r.hits, r.points]))).find(([, p]) => p === 3)[0], '4', '80% of 5: 4 hits best');
  assert.ok(check({ round: 'range', prompt: 'How tall?', answer: 5 }).length === 0);
  console.log('quiz check: all tests passed');
});

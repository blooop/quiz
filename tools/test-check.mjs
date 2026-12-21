#!/usr/bin/env node
// Tests for the quiz check, mostly the answer-leak rules. Run: node tools/test-check.mjs
import assert from 'node:assert/strict';
import { validateQuiz } from '../js/validate.js';

const refs = [{ title: 'A', url: 'https://example.org/a' }, { title: 'B', url: 'https://example.org/b' }];
const base = { explanation: 'x', references: refs };
const rounds = ['choice', 'mythfact', 'order', 'number', 'mystery', 'bluff'].map((t) => ({ id: t, title: t, type: t }));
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

console.log('quiz check: all tests passed');

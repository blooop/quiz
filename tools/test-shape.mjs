#!/usr/bin/env node
// Unit tests for the shape preview's pure parts. Run: node tools/test-shape.mjs
import assert from 'node:assert/strict';
import { BAR, redactText, stripForPreview, shapeFacts, shapeSummary, countLine } from '../js/shape.js';

// Redaction: every letter, digit and punctuation mark becomes a bar; white space stays.
assert.equal(redactText('Abc 12, d?'), `${BAR.repeat(3)} ${BAR.repeat(3)} ${BAR.repeat(2)}`);
assert.equal(redactText('two\nlines'), `${BAR.repeat(3)}\n${BAR.repeat(5)}`, 'line breaks stay');
assert.equal([...redactText('Ünïcødé −5 °C')].length, [...'Ünïcødé −5 °C'].length, 'length kept, letter for bar');
assert.doesNotMatch(redactText('Hello, World 2024! (x)'), /[\p{L}\p{N}\p{P}]/u, 'no letter, digit or punctuation left');
assert.equal(redactText(null), '');
assert.equal(redactText(42), BAR.repeat(2));

// Field stripping: a copy with no reveal-only field, at any depth, and the original untouched.
const q = {
  id: 'q1', type: 'choice', prompt: 'Which one?', options: ['Red', 'Blue'], answer: 'Blue',
  explanation: 'Because.', references: [{ title: 'Ref', url: 'https://example.org' }],
  image: { src: 'img/a.webp', alt: 'A thing', credit: 'Someone, CC BY' },
};
const before = JSON.stringify(q);
const c = stripForPreview(q, 'choice');
assert.equal(JSON.stringify(q), before, 'the original question is not changed');
for (const k of ['answer', 'explanation', 'references']) assert.ok(!(k in c), `${k} is stripped`);
assert.ok(!('credit' in c.image), 'picture credit is stripped');
assert.equal(c.image.src, 'img/a.webp', 'the picture file stays, so it can draw (blurred)');
assert.equal(c.prompt, redactText('Which one?'), 'the prompt is bars');
assert.deepEqual(c.options, [redactText('Red'), redactText('Blue')], 'options are bars of the same length');
assert.equal(c.image.alt, redactText('A thing'));
const flat = JSON.stringify(c);
for (const secret of ['Blue', 'Because', 'Someone', 'example.org', 'Which', 'thing']) assert.ok(!flat.includes(secret), `no "${secret}" in the copy`);

// Steps beyond the first are gone; reveal-only labels, notes, names and sources too.
const m = stripForPreview({ id: 'm', type: 'mystery', prompt: 'Who?', clues: ['one', 'two', 'three'], answer: 'X' }, 'mystery');
assert.deepEqual(m.clues, [redactText('one')], 'only the first clue');
const z = stripForPreview({ id: 'z', prompt: 'P', image: { src: 's', alt: 'a' }, zoom_steps: [{ x: 0.5, y: 0.5, scale: 8 }, { x: 0.5, y: 0.5, scale: 4 }, { x: 0.5, y: 0.5, scale: 2 }], answer: 'Y' }, 'mystery');
assert.equal(z.zoom_steps.length, 1, 'only the first zoom crop');
const f = stripForPreview({ id: 'f', prompt: 'P', steps: ['hint one', 'hint two'], answer: 5, unit: 'km' }, 'fermi');
assert.ok(!('steps' in f) && !('answer' in f), 'fermi hints and answer stripped');
const o = stripForPreview({ id: 'o', prompt: 'P', items: ['a', 'b', 'c'], labels: ['1066', '1100', '1200'] }, 'order');
assert.ok(!('labels' in o), 'order labels (reveal only) stripped');
const cmp = stripForPreview({ id: 'c', prompt: 'P', images: [{ src: 'a', alt: 'x', credit: 'cr', label: '1900' }], markers: [{ x: 0.2, y: 0.2, note: 'the change' }], answer: 1, find: 'error' }, 'compare');
assert.ok(!('note' in cmp.markers[0]) && !('credit' in cmp.images[0]) && !('answer' in cmp), 'marker notes, credits and answer stripped');
assert.equal(cmp.images[0].label, redactText('1900'), 'a label shown before the reveal stays, as bars');
const mp = stripForPreview({ id: 'p', prompt: 'P', pins: [{ name: 'Paris', lat: 48.8, lon: 2.3 }], answer: 'Paris' }, 'map');
assert.ok(!JSON.stringify(mp).includes('Paris'), 'pin names stripped');
const ch = stripForPreview({ id: 'h', type: 'chart', kind: 'line', prompt: 'P', x_title: 'Year', y_title: 'People', series: [{ label: 'UK', points: [[1, 2]] }], source: 'ONS', answer: 3 }, 'chart');
assert.ok(!('source' in ch) && !('answer' in ch), 'chart source and answer stripped');
assert.equal(ch.series[0].label, redactText('UK'));
const tl = stripForPreview({ id: 't', prompt: 'P', events: [{ year: 1000, label: 'E' }], options: [900, 1100], answer: 1100, label: 'The thing' }, 'timeline');
assert.ok(!('label' in tl) && !('answer' in tl), 'timeline reveal label and answer stripped');

// Stand-ins where the ask state draws the answer: never the answer itself.
const b = stripForPreview({ id: 'b', prompt: 'P', answer: 'The real one', bluffs: ['Fake A', 'Fake B'] }, 'bluff');
assert.equal(b.answer, redactText('The real one'), 'bluff: bars of the same length');
const g = stripForPreview({ id: 'g', prompt: 'P', grid: [4, 4], region: [0, 40, 10, 50], answer: { lat: 41.2, lon: 3.3, name: 'Here' } }, 'map');
assert.deepEqual(g.answer, { lon: 5, lat: 45 }, 'grid map: the middle of the region, not the answer');

// Facts and summary: counts only.
const fc = shapeFacts(q, 'choice');
assert.deepEqual([fc.words, fc.options, fc.visual], [2, 2, true]);
assert.equal(countLine(fc), '2 words · 2 options · picture');
const fm = shapeFacts({ prompt: 'a b c', clues: ['x', 'y', 'z'] }, 'mystery');
assert.equal(countLine(fm), '3 words · 3 clues · text only');
assert.deepEqual(shapeFacts({ prompt: 'p', image: {}, reveal: 'blur', reveal_steps: 3 }, 'mystery').media, ['picture', 'animation']);
const sum = shapeSummary([{ label: 'Map', facts: { visual: true } }, { label: 'Myth or fact', facts: { visual: false } }, { label: 'Map', facts: { visual: true } }]);
assert.deepEqual([sum.total, sum.visual, [...sum.byLabel]], [3, 2, [['Map', 2], ['Myth or fact', 1]]]);

console.log('shape preview tests passed');

#!/usr/bin/env node
// Tests for the quiz check, mostly the answer-leak rules. Run: node tools/test-check.mjs
import assert from 'node:assert/strict';
import { validateQuiz } from '../js/validate.js';
import { questionHash } from './question-hash.mjs';

const refs = [{ title: 'A', url: 'https://example.org/a' }, { title: 'B', url: 'https://example.org/b' }];
const base = { explanation: 'x', references: refs };
const rounds = ['choice', 'mythfact', 'order', 'number', 'mystery', 'bluff', 'range', 'timeline', 'map', 'fermi', 'bayes', 'flaw'].map((t) => ({ id: t, title: t, type: t }));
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
assert.ok(check({ round: 'timeline', prompt: 'When?', events: ev, options: [1400, 1600, 1800], answer: 1600, image: { src: 'img/x.webp', alt: 'A ship', credit: 'c', show: 'reveal' } }).some((e) => e.includes('draws its own figure')), 'a picture on a timeline');
assert.ok(check({ round: 'timeline', prompt: 'When?', events: ev, options: [1600, 1610, 1800], answer: 1600 }).some((e) => e.includes('too close')), 'close positions');
assert.ok(check({ round: 'timeline', prompt: 'When?', events: [{ year: 1600, label: 'x' }, ...ev], options: [1400, 1600, 1800], answer: 1600 }).some((e) => e.includes('leak')), 'answer year on the axis');
const pins = [{ name: 'London', lat: 51.5, lon: -0.1 }, { name: 'Paris', lat: 48.9, lon: 2.35 }];
assert.deepEqual(check({ round: 'map', prompt: 'Where?', pins, answer: 'Paris' }), []);
assert.ok(leaky({ round: 'map', prompt: 'Which pin is Paris?', pins, answer: 'Paris' }), 'place named in the prompt');
assert.ok(check({ round: 'map', prompt: 'Where?', pins, answer: 'Paris', region: [-1, 51, 0, 52] }).some((e) => e.includes('too small')), 'tiny region on the outline');
assert.deepEqual(check({ round: 'map', prompt: 'Where?', pins, answer: 'Paris', basemap: 'streets', region: [-1, 51, 0, 52] }), []);

// Fermi: answer above 0, 2-4 hints, and the answer may not show in the prompt or a hint.
const has = (q, re) => check(q).some((e) => re.test(e));
assert.deepEqual(check({ round: 'fermi', prompt: 'How many heartbeats in a life?', answer: 3000000000, unit: 'beats', steps: ['A heart beats about 70 times a minute.', 'A year has about half a million minutes.'] }), []);
assert.ok(has({ round: 'fermi', prompt: 'How many heartbeats?', answer: 3000000000, steps: ['A heart beats about 70 times a minute.', 'How many minutes are in a year?'] }, /not ask another question/), 'fermi: a hint that is a question');
assert.ok(has({ round: 'fermi', prompt: 'How many?', answer: 0 }, /above 0/), 'fermi: answer 0');
assert.ok(has({ round: 'fermi', prompt: 'How many?', answer: 5, steps: ['Only one.'] }, /2 to 4/), 'fermi: one hint');
assert.ok(leaky({ round: 'fermi', prompt: 'How many?', answer: 40000, steps: ['It is 40,000.', 'It is not more.'] }), 'fermi: answer in a hint');
assert.ok(leaky({ round: 'fermi', prompt: 'Is it 40000 or so?', answer: 40000 }), 'fermi: answer in the prompt');

// Bayes: probabilities, whole people, computed answer not in the prompt or the ask.
const by = { round: 'bayes', prompt: 'Imagine 1,000 people; 1 in 100 have it; the test finds 90%; 5% of the rest test positive.', ask: 'How many of the positives have it?', population: 1000, base_rate: 0.01, sensitivity: 0.9, false_positive_rate: 0.05 };
assert.deepEqual(check(by), []);
assert.ok(has({ ...by, sensitivity: 90 }, /sensitivity must be a probability/), 'bayes: 90 is not a probability');
assert.ok(has({ ...by, false_positive_rate: -0.1 }, /false_positive_rate must be a probability/), 'bayes: negative rate');
assert.ok(has({ ...by, base_rate: 0.0123 }, /whole number of people/), 'bayes: 12.3 people');
assert.ok(has({ ...by, population: 5000 }, /population/), 'bayes: population too big for the icon array');
assert.ok(has({ ...by, ask: undefined }, /ask must be/), 'bayes: no ask');
assert.ok(leaky({ ...by, ask: 'Is it 9 of the positives?' }), 'bayes: the answer (9) in the ask');
assert.ok(leaky({ ...by, prompt: 'Imagine 1,000 people. 9 of the sick test positive.' }), 'bayes: the answer in the prompt');

// Flaw: answer from the fixed menu.
assert.deepEqual(check({ round: 'flaw', prompt: 'Storks bring babies.', answer: 'confounding' }), []);
assert.ok(has({ round: 'flaw', prompt: 'Storks bring babies.', answer: 'storks' }, /answer must be one of: confounding/), 'flaw: unknown flaw');

// Place three on the timeline.
const etp = [{ label: 'Plague', year: 1347 }, { label: 'Fire', year: 1666 }, { label: 'Flu', year: 1918 }];
const known = [{ year: 1066, label: 'Hastings' }];
assert.deepEqual(check({ round: 'timeline', prompt: 'Place them.', events: known, events_to_place: etp }), []);
assert.ok(has({ round: 'timeline', prompt: 'Place them.', events: known, events_to_place: etp.slice(0, 2) }, /must be 3 events/), 'place three: two events');
assert.ok(has({ round: 'timeline', prompt: 'Place them.', events: known, events_to_place: [...etp.slice(0, 2), { label: 'Flu', year: 1666 }] }, /three different years/), 'place three: same year twice');
assert.ok(leaky({ round: 'timeline', prompt: 'Place them.', events: known, events_to_place: [{ label: 'Plague of 1347', year: 1347 }, ...etp.slice(1)] }), 'place three: a label names its year');
assert.ok(has({ round: 'timeline', prompt: 'Place them.', events: known, events_to_place: [{ label: 'Plague', year: 1660 }, ...etp.slice(1)] }, /too close/), 'place three: pins too close');
assert.ok(has({ round: 'timeline', prompt: 'Place them.', events: [{ year: 1666, label: 'Other fire' }], events_to_place: etp }, /leak/), 'place three: a known event at a pin year');
assert.ok(has({ round: 'timeline', prompt: 'Place them.', events: known, events_to_place: etp, options: [1, 2] }, /not options/), 'place three: no options');

// Grid map.
const gq = { round: 'map', prompt: 'Which square?', grid: [8, 5], region: [-10, 36, 30, 60], answer: { name: 'Glimpton', lat: 48.3, lon: 6.2 } };
assert.deepEqual(check(gq), []);
assert.ok(has({ ...gq, region: undefined }, /needs a region/), 'grid: no region');
assert.ok(has({ ...gq, region: [0, 40, 2, 41] }, /too small/), 'grid: the region size rule');
assert.ok(has({ ...gq, grid: [2, 5] }, /grid must be/), 'grid: 2 columns');
assert.ok(has({ ...gq, answer: { lat: 10, lon: 6.2 } }, /outside the map/), 'grid: answer off the map');
assert.ok(has({ ...gq, pins }, /no pins/), 'grid: pins on a grid map');
assert.ok(leaky({ ...gq, prompt: 'Where is Glimpton?' }), 'grid: place named in the prompt');
{
  // An answer on a grid line is refused as unfair: scan along the latitude for one.
  const { gridCell } = await import('../js/types/map.js');
  let onLine = null;
  for (let lon = -5; lon < 25 && !onLine; lon += 0.01) {
    const q = { ...gq, answer: { lat: 48.3, lon } };
    if (gridCell(q).margin < 0.02) onLine = q;
  }
  assert.ok(onLine && has(onLine, /sits on a grid line/), 'grid: answer on a grid line');
}

// Visual formats: picture mystery, picture options, picture order, compare, chart, silhouette.
{
  const vrounds = ['choice', 'order', 'mystery', 'map', 'compare', 'chart'].map((t) => ({ id: t, title: t, type: t }));
  const vcheck = (q) => validateQuiz({ title: 't', rounds: vrounds, questions: [{ id: 'q', ...base, ...q }] });
  const vhas = (q, re) => vcheck(q).some((e) => re.test(e));
  const vleak = (q) => vcheck(q).some((e) => e.includes('leak'));
  const img = (n, alt = `A drawing number ${n}`) => ({ src: `img/p${n}.webp`, alt, credit: 'CC0 test' });

  // Picture mystery: zoom steps tightest first, 3-5; blur/pixelate take reveal_steps 3-5.
  const zoom = { round: 'mystery', prompt: 'What is it?', answer: 'Gearbox', image: img(1), zoom_steps: [{ x: 0.3, y: 0.4, scale: 8 }, { x: 0.4, y: 0.4, scale: 4 }, { x: 0.5, y: 0.5, scale: 2 }] };
  assert.deepEqual(vcheck(zoom), [], 'a clean zoom passes');
  assert.ok(vhas({ ...zoom, zoom_steps: [...zoom.zoom_steps].reverse() }, /tightest first/), 'zoom steps out of order');
  assert.ok(vhas({ ...zoom, zoom_steps: zoom.zoom_steps.slice(0, 2) }, /3 to 5 crops/), 'too few zoom steps');
  assert.ok(vhas({ ...zoom, zoom_steps: [{ x: 1.2, y: 0.4, scale: 8 }, ...zoom.zoom_steps.slice(1)] }, /fractions/), 'zoom centre off the picture');
  assert.ok(vhas({ ...zoom, zoom_steps: [{ x: 0.3, y: 0.4, scale: 1 }, ...zoom.zoom_steps.slice(1)] }, /above 1/), 'scale 1 is not a crop');
  assert.ok(vhas({ ...zoom, clues: ['a', 'b'] }, /no clues/), 'picture mystery with clues');
  assert.ok(vhas({ ...zoom, image: undefined }, /needs an image/), 'picture mystery without an image');
  const blur = { round: 'mystery', prompt: 'What is it?', answer: 'Sunpetal', image: img(2), reveal: 'blur', reveal_steps: 4 };
  assert.deepEqual(vcheck(blur), [], 'a clean blur passes');
  assert.ok(vhas({ ...blur, reveal_steps: 6 }, /reveal_steps must be/), 'too many blur steps');
  assert.ok(vhas({ ...blur, reveal: 'swirl' }, /reveal must be one of/), 'unknown reveal');
  assert.ok(vhas({ ...blur, reveal: 'pixelate', zoom_steps: zoom.zoom_steps }, /not zoom_steps/), 'pixelate with zoom steps');
  assert.ok(vhas({ ...blur, options: ['Moonbell', 'Starweed'] }, /answer one of them/), 'options without the answer');
  assert.ok(vleak({ ...blur, image: img(2, 'A sunpetal flower') }), 'answer in the picture alt');

  // Picture options: exactly 4, answer is one src, no options or image beside them.
  const opts4 = [1, 2, 3, 4].map((n) => ({ ...img(n), caption: `Leaf ${n}` }));
  const picopts = { round: 'choice', prompt: 'Which leaf is from the Zorb tree?', image_options: opts4, answer: 'img/p3.webp' };
  assert.deepEqual(vcheck(picopts), [], 'clean picture options pass');
  assert.ok(vhas({ ...picopts, image_options: opts4.slice(0, 3) }, /must be 4 pictures/), 'three picture options');
  assert.ok(vhas({ ...picopts, answer: 'img/p9.webp' }, /src of one of the image_options/), 'answer not among the pictures');
  assert.ok(vhas({ ...picopts, image_options: [opts4[0], opts4[0], opts4[2], opts4[3]] }, /4 different/), 'the same picture twice');
  assert.ok(vhas({ ...picopts, options: ['a', 'b'] }, /not both/), 'options and image_options');
  assert.ok(vhas({ ...picopts, image_options: [{ src: 'img/x.webp', alt: 'x' }, ...opts4.slice(1)] }, /needs credit/), 'a picture option without a credit');

  // Picture order: 3-6 pictures, all pictures, labels one for one; a label in an alt leaks.
  const porder = { round: 'order', prompt: 'Oldest first.', items: [1, 2, 3].map((n) => ({ ...img(n), caption: `Device ${n}` })), labels: ['1901', '1955', '1990'] };
  assert.deepEqual(vcheck(porder), [], 'clean picture order passes');
  assert.ok(vhas({ ...porder, items: [...porder.items, 'plain text'], labels: undefined }, /every item must be a picture/), 'text mixed with pictures');
  assert.ok(vhas({ ...porder, items: [1, 2, 3, 4, 5, 6, 7].map((n) => img(n)), labels: undefined }, /3 to 6/), 'seven pictures');
  assert.ok(vleak({ ...porder, items: [{ ...img(1, 'A dial box from 1901') }, ...porder.items.slice(1)] }), 'a date in an alt');

  // Compare: two pictures (one with find: error), 3-6 markers apart and inside, answer a marker number.
  const markers = [{ x: 0.2, y: 0.5, note: 'the river moved' }, { x: 0.5, y: 0.5 }, { x: 0.8, y: 0.5 }];
  const cmp = { round: 'compare', prompt: 'Which marker shows the change that matters?', images: [{ ...img(1), label: '1900' }, { ...img(2), label: '1950' }], aligned: true, markers, answer: 1 };
  const own = markers.map((m, i) => ({ note: m.note, a: { x: m.x, y: m.y }, b: { x: m.x, y: 0.2 + i * 0.2 } }));
  assert.deepEqual(vcheck(cmp), [], 'a clean compare passes');
  assert.deepEqual(vcheck({ ...cmp, mode: 'flicker' }), [], 'a clean flicker passes');
  assert.deepEqual(vcheck({ ...cmp, aligned: undefined, markers: own }), [], 'a place on each picture passes');
  assert.ok(vhas({ ...cmp, aligned: undefined }, /a place on each picture/), 'one place for two pictures that are not aligned');
  assert.ok(vhas({ ...cmp, markers: [own[0], ...markers.slice(1)] }, /every marker its own places/), 'mixed marker forms');
  assert.ok(vhas({ ...cmp, markers: own.map((m, i) => (i ? m : { ...m, b: undefined })) }, /marker 1 on picture B/), 'no place on B');
  assert.ok(vhas({ ...cmp, mode: 'flicker', markers: own }, /one place/), 'flicker takes one place');
  assert.ok(vhas({ ...cmp, markers: own.map((m) => ({ ...m, b: { x: 0.5, y: 0.5 } })) }, /too close/), 'markers on one spot in B');
  assert.ok(vhas({ ...cmp, answer: 4 }, /marker number, 1 to 3/), 'answer past the last marker');
  assert.ok(vhas({ ...cmp, markers: markers.slice(0, 2) }, /3 to 6 markers/), 'two markers');
  assert.ok(vhas({ ...cmp, markers: [{ x: 0.01, y: 0.5 }, ...markers.slice(1)] }, /0.03 to 0.97/), 'a marker on the edge');
  assert.ok(vhas({ ...cmp, markers: [...markers, { x: 0.52, y: 0.52 }] }, /too close/), 'two markers on one spot');
  assert.ok(vhas({ ...cmp, images: [img(1)] }, /two pictures/), 'compare with one picture');
  assert.deepEqual(vcheck({ ...cmp, find: 'error', images: [img(1)] }), [], 'find: error with one picture passes');
  assert.ok(vhas({ ...cmp, find: 'error', images: [img(1)], mode: 'flicker' }, /cannot flicker/), 'find: error cannot flicker');
  assert.ok(vleak({ ...cmp, prompt: 'Where did the river moved? Pick a marker.' }), 'the right note in the prompt');

  // Chart: modes, log_y not on bars, correlation options rule.
  const line = { kind: 'line', x_title: 'Year', y_title: 'Widgets (millions)', series: [{ label: 'Widgets', points: [[1900, 5], [1950, 30], [2000, 75]] }] };
  assert.deepEqual(vcheck({ round: 'chart', prompt: 'How many in 1950?', ...line, answer: 30, unit: 'million', range: [28, 32] }), [], 'read with a number passes');
  assert.ok(vhas({ round: 'chart', prompt: 'How many?', ...line, answer: 30, range: [10, 20] }, /range must be/), 'read: range not around the answer');
  assert.ok(vhas({ round: 'chart', prompt: 'How many?', ...line, answer: 'thirty' }, /answer must be a number/), 'read: text answer, no options');
  assert.ok(vhas({ round: 'chart', prompt: 'Which?', ...line, kind: 'bar', log_y: true, answer: 30 }, /zero baseline/), 'log_y on a bar chart');
  assert.ok(vhas({ round: 'chart', prompt: 'Which?', ...line, kind: 'pie', answer: 30 }, /kind must be/), 'unknown chart kind');
  assert.ok(vhas({ round: 'chart', prompt: 'Which?', ...line, x_title: undefined, answer: 30 }, /x_title and y_title/), 'missing axis title');
  const myst = { round: 'chart', prompt: 'What does it measure?', ...line, mode: 'mystery', options: ['Widgets', 'Gadgets', 'Gizmos'], answer: 'Widgets' };
  assert.deepEqual(vcheck(myst), [], 'a clean mystery chart passes');
  assert.ok(vleak({ ...myst, prompt: 'What does this Year chart measure?' }), 'mystery: an axis title in the prompt');
  assert.ok(vhas({ ...myst, options: undefined }, /options must be 2 to 6/), 'mystery without options');
  const nxt = { round: 'chart', prompt: 'What comes next?', ...line, mode: 'next', series: [{ label: 'W', points: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] }], cut: 2,
    decoys: [[[3, 2], [4, 1]], [[3, 6], [4, 9]], [[3, 3], [4, 3]]] };
  assert.deepEqual(vcheck(nxt), [], 'a clean next passes');
  assert.ok(vhas({ ...nxt, decoys: nxt.decoys.slice(0, 2) }, /decoys must be 3/), 'next with two decoys');
  assert.ok(vhas({ ...nxt, decoys: [[[1, 2], [4, 1]], ...nxt.decoys.slice(1)] }, /after the cut/), 'a decoy before the cut');
  assert.ok(vhas({ ...nxt, answer: 2 }, /not options or answer/), 'next with an answer');
  const pts = [[1, 1.2], [2, 1.9], [3, 3.3], [4, 3.8], [5, 5.4], [6, 5.7], [7, 7.4], [8, 7.9]];
  const corr = { round: 'chart', prompt: 'How strong is the link?', kind: 'scatter', x_title: 'Rain (mm)', y_title: 'Moss (%)', series: [{ label: 'Gardens', points: pts }], mode: 'correlation' };
  assert.deepEqual(vcheck(corr), [], 'a written correlation passes');
  assert.ok(vhas({ ...corr, answer: 0.9 }, /remove answer/), 'correlation with an answer');
  assert.ok(vhas({ ...corr, series: [{ label: 'G', points: pts.slice(0, 7) }] }, /8 or more points/), 'correlation with 7 points');
  assert.deepEqual(vcheck({ ...corr, options: [0, 0.5, 0.95] }), [], 'correlation options: one near, the rest far');
  assert.ok(vhas({ ...corr, options: [0.2, 0.5, 0.8] }, /within 0.1/), 'correlation options: none near r');
  assert.ok(vhas({ ...corr, options: [0.85, 0.95, 0.2] }, /within 0.1/), 'correlation options: two near r');

  // Silhouette: the point must be on land once the land data is in.
  const { setLand } = await import('../js/types/map.js');
  const { readFileSync } = await import('node:fs');
  setLand(JSON.parse(readFileSync(new URL('../assets/land.json', import.meta.url), 'utf8')));
  const sil = { round: 'map', prompt: 'Which island has this shape?', outline: { lat: 64.9, lon: -18.5 }, rotate: 35, answer: 'Iceland' };
  assert.deepEqual(vcheck(sil), [], 'a silhouette on land passes');
  assert.ok(vhas({ ...sil, outline: { lat: 0, lon: -30 } }, /not on land/), 'a silhouette point at sea');
  assert.ok(vhas({ ...sil, outline: { lat: 64.9 } }, /outline must be/), 'a silhouette without lon');
  assert.ok(vhas({ ...sil, options: ['Ireland', 'Cuba'] }, /answer one of them/), 'silhouette options without the answer');
  assert.ok(vleak({ ...sil, prompt: 'Is this Iceland?' }), 'silhouette: answer in the prompt');
  setLand(null);
}

// Confidence round: points peak at the expected hit count.
import('../js/types/range.js').then(({ calibrationTable }) => {
  const t = Object.fromEntries(calibrationTable(10, 0.9).map((r) => [r.hits, r.points]));
  assert.equal(t[9], 3, '9 of 10 at 90%: best');
  assert.equal(t[10], 2, 'all 10: ranges too wide');
  assert.equal(t[8], 2); assert.equal(t[7], 1); assert.equal(t[6], undefined);
  assert.equal(Object.entries(Object.fromEntries(calibrationTable(5, 0.8).map((r) => [r.hits, r.points]))).find(([, p]) => p === 3)[0], '4', '80% of 5: 4 hits best');
  assert.ok(check({ round: 'range', prompt: 'How tall?', answer: 5 }).length === 0);
  // Confidence (calibration) questions
import('../js/types/confidence.js').then(({ confidencePoints }) => {
  assert.equal(confidencePoints(50, true), 0); assert.equal(confidencePoints(50, false), 0);
  assert.equal(confidencePoints(100, true), 5); assert.equal(confidencePoints(100, false), -15);
  assert.equal(confidencePoints(60, true), 2); assert.equal(confidencePoints(60, false), -2);
  for (const l of [50, 60, 70, 80, 90]) assert.ok(confidencePoints(l + 10, false) < confidencePoints(l, false), 'more sure and wrong costs more');
});
// Myth or fact asks how sure: its tap pick is the 12-cell grid (MYTH 50…100, FACT 50…100),
// with no single right cell, so the app adds no Correct/Wrong line of its own.
import('../js/types/index.js').then(({ TYPES }) => {
  for (const answer of ['myth', 'fact']) assert.deepEqual(TYPES.mythfact.pick({ answer }), { n: 12, answer: null }, 'mythfact pick: 12 cells');
  assert.equal(TYPES.confidence.pick({ answer: true }).n, 12, 'confidence pick: still 12 cells');
  assert.equal(TYPES.mythfact.answerText({ answer: 'myth' }), 'MYTH');
  assert.equal(TYPES.mythfact.roundEnd, undefined, 'mythfact counts toward the pass mark (no own scoring round)');
  assert.deepEqual(TYPES.mythfact.validate({ answer: 'maybe' }), ['answer must be "myth" or "fact"']);
});
{
  const refs = [{ title: 'a', url: 'https://example.org/a' }, { title: 'b', url: 'https://example.org/b' }];
  const bad = validateQuiz({ title: 't', rounds: [{ id: 'r', title: 'R', mix: [{ kind: 'confidence', count: 1 }] }],
    questions: [{ id: 'c', type: 'confidence', prompt: 'Sky is blue.', answer: true, explanation: 'x', references: refs }] });
  assert.ok(bad.some((e) => /own round/.test(e)), 'a self-scoring kind cannot sit in a mix');
}

// Mixed rounds
{
  const refs = [{ title: 'a', url: 'https://example.org/a' }, { title: 'b', url: 'https://example.org/b' }];
  const base = { title: 't', rounds: [{ id: 'r1', title: 'R', mix: [{ kind: 'choice', count: 1 }, { kind: 'mythfact', count: 1 }] }] };
  const ok = { ...base, questions: [
    { id: 'c', type: 'choice', prompt: 'Which?', options: ['Aa', 'Bb', 'Cc'], answer: 'Bb', explanation: 'x', references: refs },
    { id: 'm', type: 'mythfact', prompt: 'Sky is green.', answer: 'myth', explanation: 'x', references: refs }] };
  assert.deepEqual(validateQuiz(ok), [], 'a valid mixed quiz passes');
  const quoted = (quote) => ({ ...ok.questions[0], references: refs.map((r) => ({ ...r, quote })) });
  assert.deepEqual(validateQuiz({ ...ok, questions: [quoted('The sky is blue.'), ok.questions[1]] }), [], 'a reference can have a quote');
  assert.ok(validateQuiz({ ...ok, questions: [quoted('x'.repeat(301)), ok.questions[1]] }).some((e) => /quote/.test(e)), 'a long quote is refused');
  const oneRound = { ...ok, rounds: [{ id: 'r', title: 'R', mix: [{ kind: 'choice', count: 1 }, { kind: 'mythfact', count: 1 }] }] };
  assert.deepEqual(validateQuiz({ ...oneRound, sets: [['c', 'm']] }), [], 'fixed sets pass');
  for (const [sets, re] of [[[['m', 'c']], /needs kind/], [[['c']], /mix has 2/], [[['c', 'x']], /unknown question/], [[['c', 'm'], ['c', 'm']], /used twice/]])
    assert.ok(validateQuiz({ ...oneRound, sets }).some((e) => re.test(e)), `sets: ${re}`);
  const pic = (o) => validateQuiz({ ...ok, questions: [ok.questions[0], { ...ok.questions[1], answer: 'myth', image: { src: 'img/a.webp', alt: 'the answer is a myth', credit: 'x', ...o } }] });
  assert.deepEqual(pic({ show: 'reveal' }), [], 'the alt of a reveal picture may name the answer');
  assert.ok(pic({ show: 'ask' }).some((e) => /show/.test(e)), 'show takes only "reveal"');
  assert.equal(questionHash(quoted('a')), questionHash(ok.questions[0]), 'a quote does not expire a fact-check');
  assert.notEqual(questionHash({ ...ok.questions[0], prompt: 'Who?' }), questionHash(ok.questions[0]), 'a new prompt does');
  const bad = (patch, re, msg) => assert.ok(validateQuiz({ ...ok, ...patch }).some((e) => re.test(e)), msg);
  bad({ rounds: [{ id: 'r1', title: 'R', mix: [{ kind: 'nope', count: 1 }] }] }, /unknown kind/, 'unknown kind in mix');
  bad({ questions: [{ ...ok.questions[0], round: 'r1' }] }, /is mixed/, 'question with a round that is mixed');
  bad({ questions: [{ ...ok.questions[0], type: 'number', answer: 5 }] }, /no mixed round asks for kind "number"/, 'kind not in any mix');
  bad({ questions: [{ ...ok.questions[0], type: undefined }] }, /needs a round .* or a type/, 'question with neither round nor type');
}

console.log('quiz check: all tests passed');
});

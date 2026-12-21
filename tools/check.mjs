#!/usr/bin/env node
// Check every quiz listed in quizzes/index.yaml: schema, 2+ references, leaks, images exist,
// and (with require_checks) a current 'pass' fact-check for every question.
// A pack folder with a quiz.yaml that index.yaml does not list yet is checked too (marked "unlisted").
// Run: node tools/check.mjs            (everything, fact-checks included)
//      node tools/check.mjs --draft    (skip the fact-check rule: for writing, before step 7)
//      node tools/check.mjs <pack-id> … (only those packs; combine with --draft)
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { load } from '../vendor/js-yaml.mjs';
import { validateQuiz, imagesOf } from '../js/validate.js';
import { setLand } from '../js/types/map.js';
import { questionHash } from './question-hash.mjs';

const root = join(dirname(new URL(import.meta.url).pathname), '..');
setLand(JSON.parse(readFileSync(join(root, 'assets/land.json'), 'utf8'))); // silhouettes need the land shapes
const WARN_KB = 250; // pictures should be about 150 KB; warn above this
const index = load(readFileSync(join(root, 'quizzes/index.yaml'), 'utf8'));
const draft = process.argv.includes('--draft');
const listed = new Set(index.quizzes.map((e) => e.path));
const unlisted = readdirSync(join(root, 'quizzes'), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(root, 'quizzes', d.name, 'quiz.yaml')) && !listed.has(`quizzes/${d.name}/quiz.yaml`))
  .map((d) => ({ id: `${d.name} (unlisted)`, path: `quizzes/${d.name}/quiz.yaml` }));
let failed = 0;
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
for (const entry of [...index.quizzes, ...unlisted].filter((e) => !only.length || only.includes(e.id.replace(' (unlisted)', '')))) {
  const path = join(root, entry.path);
  const quiz = load(readFileSync(path, 'utf8'));
  const errors = validateQuiz(quiz);
  const warnings = [];
  for (const q of quiz?.questions ?? []) {
    for (const [, img] of imagesOf(q)) {
      if (!img?.src) continue;
      const file = join(dirname(path), img.src);
      if (!existsSync(file)) { errors.push(`question ${q.id}: image ${img.src} not found`); continue; }
      const kb = statSync(file).size / 1024;
      if (kb > WARN_KB) warnings.push(`question ${q.id}: image ${img.src} is ${Math.round(kb)} KB; keep pictures near 150 KB (WebP or JPEG)`);
    }
    if (q.basemap === 'streets' && !existsSync(join(dirname(path), 'maps', `${q.id}.json`))) errors.push(`question ${q.id}: no street data; run node tools/fetch-streets.mjs`);
  }
  // With require_checks, each question needs a 'pass' for its current text in checks.yaml.
  if (quiz?.require_checks && !draft) {
    const logPath = join(dirname(path), 'checks.yaml');
    const log = existsSync(logPath) ? load(readFileSync(logPath, 'utf8')) ?? [] : [];
    for (const q of quiz.questions ?? []) {
      const latest = log.filter((c) => c.id === q.id && c.hash === questionHash(q)).at(-1);
      if (!latest) errors.push(`question ${q.id}: no fact-check for its current text`);
      else if (latest.verdict !== 'pass') errors.push(`question ${q.id}: latest fact-check is "${latest.verdict}": ${latest.note}`);
    }
  }
  if (errors.length) {
    failed += errors.length;
    console.log(`✗ ${entry.id}: ${errors.length} problem(s)`);
    for (const e of errors) console.log(`  - ${e}`);
  } else {
    console.log(`✓ ${entry.id}: ${quiz.questions.length} questions, ${quiz.rounds.length} rounds`);
  }
  for (const w of warnings) console.log(`  ! warning: ${w}`);
}
process.exit(failed ? 1 : 0);

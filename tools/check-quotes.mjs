// Check that each reference's `quote` really stands on the page it links to.
//   node tools/check-quotes.mjs <quiz-id> [question-id ...]
// Prints one line per problem: MISSING (no quote), NOT FOUND (page opened, words not there)
// or NO PAGE (the page did not open here, so read it by hand). PDFs need pdftotext.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { load } from '../vendor/js-yaml.mjs';

const [quizId, ...ids] = process.argv.slice(2);
if (!quizId) { console.error('usage: node tools/check-quotes.mjs <quiz-id> [question-id ...]'); process.exit(2); }
const root = join(dirname(new URL(import.meta.url).pathname), '..');
const quiz = load(readFileSync(join(root, 'quizzes', quizId, 'quiz.yaml'), 'utf8'));
const jobs = quiz.questions.filter((q) => !ids.length || ids.includes(q.id))
  .flatMap((q) => q.references.map((ref, i) => ({ where: `${q.id} reference ${i + 1}`, ref })));

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"', hellip: '...', eacute: 'é', egrave: 'è', uuml: 'ü', ouml: 'ö', auml: 'ä', pound: '£', deg: '°' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] !== '#' ? ENT[e] ?? m
  : String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1))));
// Only letters and digits count, so quote marks, dashes and line breaks do not matter.
const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const plain = (html) => decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<sup\b[\s\S]*?<\/sup>/gi, ' ').replace(/<[^>]+>/g, ''));

const pages = new Map();
async function page(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) quiz-quote-check' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.subarray(0, 5).toString() !== '%PDF-') { const t = buf.toString('utf8'); return norm(plain(t)) + '|' + norm(decode(t.replace(/<[^>]+>/g, ''))); }
  const dir = mkdtempSync(join(tmpdir(), 'quote-'));
  try { writeFileSync(join(dir, 'p.pdf'), buf); return norm(execFileSync('pdftotext', [join(dir, 'p.pdf'), '-'], { encoding: 'utf8', maxBuffer: 1 << 28 })); }
  finally { rmSync(dir, { recursive: true }); }
}

const count = { ok: 0, MISSING: 0, 'NOT FOUND': 0, 'NO PAGE': 0 };
const say = (kind, job, why = '') => { count[kind]++; console.log(`${kind}: ${job.where}${why && ` (${why})`}`); };
const queue = [...jobs];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let job; (job = queue.shift());) {
    const { url, quote } = job.ref;
    if (!quote) { say('MISSING', job); continue; }
    if (!pages.has(url)) pages.set(url, page(url));
    try { if ((await pages.get(url)).includes(norm(quote))) count.ok++; else say('NOT FOUND', job); }
    catch (e) { say('NO PAGE', job, e.cause?.code ?? e.message); }
  }
}));
console.log(`${jobs.length} references: ${count.ok} quotes found, ${count['NOT FOUND']} not found, ${count['NO PAGE']} pages did not open, ${count.MISSING} without a quote`);
process.exit(count['NOT FOUND'] ? 1 : 0);

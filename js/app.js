// quiz: screens and flow. The tablet shows the questions; players keep score on paper.
// Question selection lives in game.js, question types in types/.
import { load as loadYaml } from '../vendor/js-yaml.mjs';
import { h } from './dom.js';
import { TYPES } from './types/index.js';
import { validateQuiz } from './validate.js';
import { pickGame, passScore, typeOf, setCount } from './game.js';
import { redactText, stripForPreview, shapeFacts, shapeSummary, countLine, keepRedacted } from './shape.js';

const app = document.getElementById('app');
const STORE = 'tq:game:v2';
const nextKey = (quizId) => `tq:next:${quizId}`;

let catalogue = [];  // [{id, path, title, description}]
let quiz = null;     // loaded quiz, with .id and .base
let game = null;     // { quizId, gameNo, rounds, pos } — saved to localStorage; pos.sel is the tapped option
let showImage = false;

// ---------- loading ----------

async function fetchYaml(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return loadYaml(await res.text());
}

async function loadQuiz(id) {
  const entry = catalogue.find((c) => c.id === id);
  if (!entry) throw new Error(`no quiz "${id}" in quizzes/index.yaml`);
  const q = await fetchYaml(entry.path);
  q.id = id;
  q.base = entry.path.replace(/[^/]*$/, '');
  q.errors = validateQuiz(q);
  q.byId = new Map((q.questions || []).map((x) => [x.id, x]));
  q.roundById = new Map((q.rounds || []).map((x) => [x.id, x]));
  q.perRound = q.questions_per_round ?? 4;
  return q;
}

const save = () => localStorage.setItem(STORE, JSON.stringify(game));
const loadSaved = () => JSON.parse(localStorage.getItem(STORE) || 'null');
const nextGameNo = (quizId) => Number(localStorage.getItem(nextKey(quizId)) || 1);
const unfinished = (g) => g && g.pos.phase !== 'done' && catalogue.some((c) => c.id === g.quizId);
// Questions that count towards the pass mark: rounds with their own scoring (roundEnd) are left out.
const qType = (q) => TYPES[typeOf(quiz, q)];
// A type's label or how-to text: plain text, or a function of the question (variants).
const text = (type, key, q) => (typeof type[key] === 'function' ? type[key](q) : type[key]);
const total = () => game.rounds.reduce((n, r) => n + r.questionIds.filter((id) => !qType(quiz.byId.get(id)).roundEnd).length, 0);

// ---------- shared bits ----------

function screen(...children) {
  app.replaceChildren(...children.flat().filter((c) => c != null && c !== false));
  window.scrollTo(0, 0);
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = speechSynthesis.getVoices().find((v) => v.lang === 'en-GB');
  if (voice) u.voice = voice;
  u.lang = 'en-GB';
  speechSynthesis.speak(u);
}

const REPO = 'https://github.com/blooop/quiz';

function topbar(title, right) {
  return h('header.topbar',
    h('button.link', { onclick: () => home() }, 'Home'),
    h('span.title', title),
    right ? h('span.right', right) : null);
}

function imageBlock(q, revealed) {
  if (!q.image || qType(q).ownsImage?.(q)) return null; // a type that draws its own picture (picture mystery)
  if (q.image.show === 'reveal' && !revealed) return null; // a picture that would give the answer away
  if (revealed && qType(q).revealFigure) return null; // the reveal draws its own figure in that place
  const img = q.image;
  if (img.graphic && !showImage) {
    return h('div.image', h('button.secondary', { onclick: () => { showImage = true; renderQuestion(); } },
      'Graphic picture: tap to show'));
  }
  // The credit shows only after the reveal, under the sources (credits often name the answer).
  return h('figure.image', h('img', { src: quiz.base + img.src, alt: img.alt }));
}

// ---------- home: pick a quiz and a question set (game number) ----------

function home() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const saved = loadSaved();

  const item = (c) => {
    let num;
    const no = nextGameNo(c.id);
    let max = Infinity; // the number of sets, once the pack file loads
    const step = (d) => { num.value = Math.min(max, Math.max(1, (+num.value || 1) + d)); };
    const sets = h('span', '');
    const played = h('span', no > 1 ? (no === 2 ? ' Set 1 was played on this device.' : ` Sets 1–${no - 1} were played on this device.`) : '');
    let startBtn;
    // Fill in how many sets the pack holds, once its file loads. A set past the last one
    // only repeats questions, so the picker stops at the last set.
    fetchYaml(c.path).then((qz) => {
      const n = setCount(qz, qz.questions_per_round ?? 4);
      sets.textContent = n === 1 ? '1 question set so far.' : `${n} question sets.`;
      if (n >= 1 && no > n) { played.textContent = ' You played them all on this device; a replay has the same questions.'; startBtn.textContent = 'Play again'; }
      if (n >= 1) { max = n; num.max = n; if (+num.value > n) num.value = n; }
    }).catch(() => {});
    return h('li.quiz',
      h('div.about', h('h2', c.title), c.description ? h('p', c.description) : null,
        h('p.hint', sets, played)),
      h('div.gamepick',
        h('span.label', 'Question set'),
        h('span.stepper',
          h('button.icon', { onclick: () => step(-1), 'aria-label': 'Previous question set' }, '−'),
          num = h('input.num', { type: 'number', min: 1, value: no, 'aria-label': 'Question set number' }),
          h('button.icon', { onclick: () => step(1), 'aria-label': 'Next question set' }, '+')),
        startBtn = h('button.primary', { onclick: () => start(c.id, +num.value || 1) }, 'Start'),
        h('button.link.shapelink', { onclick: () => { location.search = `?shape=${encodeURIComponent(c.id)}&set=${+num.value || 1}`; } }, 'Shape preview')));
  };

  screen(
    h('main.home',
      h('h1.brand', 'quiz'),
      h('p.tagline', 'Cast the tablet to the TV, take turns to host, and keep score on paper.'),
      h('p.hint', 'Each question set is a different group of questions. Pick the next set you have not played; the same number gives the same questions on every device.'),
      // Offer to resume only a quiz that is listed (a hidden quiz does not tempt anyone).
      unfinished(saved) && catalogue.some((c) => c.id === saved.quizId)
        ? h('p.resume', h('button.primary', { onclick: () => resume(saved) },
            `Resume question set ${saved.gameNo} (${catalogue.find((c) => c.id === saved.quizId).title})`))
        : null,
      h('ul.quizzes', catalogue.map(item)),
      h('p.sheetlink', h('button.link', { onclick: () => hostSheetPicker() }, 'Host sheet: all answers for a game'), ' · ',
        h('button.link', { onclick: reset }, 'Reset this device'))),
    h('footer.site-footer',
      h('p', h('a', { href: REPO }, 'Source'), ' · ', h('a', { href: `${REPO}/blob/main/LICENSE` }, 'MIT licence'), ' · Maps: ',
        h('a', { href: 'https://www.naturalearthdata.com/' }, 'Natural Earth'), ', © ',
        h('a', { href: 'https://www.openstreetmap.org/copyright' }, 'OpenStreetMap contributors'), ' · Picture credits show with each answer.')));
}

// Forget the saved game and the sets played on this device. Only keys of this app go: other
// sites on the same origin (GitHub Pages) share the storage.
function reset() {
  if (!confirm('Reset this device? It forgets the game in progress and which question sets were played.')) return;
  for (const k of Object.keys(localStorage)) if (k.startsWith('tq:')) localStorage.removeItem(k);
  game = null;
  home();
}

// A saved game resumes only while the pack still deals the same questions for that set.
// After a pack edit (a round added or removed, a question swapped) the old game would
// show questions in a shape the pack no longer has, so it is dropped.
async function resume(saved) {
  quiz = await loadQuiz(saved.quizId);
  const now = JSON.stringify(pickGame(quiz, saved.gameNo, quiz.perRound));
  if (now !== JSON.stringify(saved.rounds)) { localStorage.removeItem(STORE); game = null; return void home(); }
  game = saved;
  route();
}

async function start(quizId, gameNo) {
  quiz = await loadQuiz(quizId);
  if (quiz.errors.length && !confirm(`The quiz file has problems:\n\n${quiz.errors.slice(0, 10).join('\n')}\n\nStart anyway?`)) return;
  gameNo = Math.min(gameNo, setCount(quiz, quiz.perRound) || gameNo); // no set past the last one
  game = { quizId, gameNo, rounds: pickGame(quiz, gameNo, quiz.perRound), pos: { r: 0, q: 0, phase: 'intro', step: 1 } };
  save();
  route();
}

// ---------- game flow ----------

function route() {
  if (game.pos.phase === 'intro') return renderIntro();
  if (game.pos.phase === 'outro') return renderOutro();
  if (game.pos.phase === 'done') return renderEnd();
  return renderQuestion();
}

const curRound = () => quiz.roundById.get(game.rounds[game.pos.r].roundId);
const curQuestion = () => quiz.byId.get(game.rounds[game.pos.r].questionIds[game.pos.q]);

function renderIntro() {
  const r = game.pos.r;
  const round = curRound();
  const n = game.rounds[r].questionIds.length;
  screen(
    topbar(quiz.title, `Set ${game.gameNo}`),
    h('main.intro.enter',
      h('p.kicker', `Round ${r + 1} of ${game.rounds.length}`),
      h('h1', round.title),
      h('p.count', `${n} question${n === 1 ? '' : 's'}`),
      round.how ? h('p.how', round.how) : round.mix ? h('p.how', 'A mix of question types. Each question says how to answer.') : null,
      r > 0 ? h('p.handover', 'Pass the tablet to the next host.') : null,
      h('button.primary.big', { onclick: () => { game.pos = { r, q: 0, phase: 'ask', step: 1 }; save(); route(); } }, 'Start round')));
}

// Tap-to-select: pick option i, move the pick to it, or clear it if it is already picked.
// Picking never reveals. The pick is saved, so a refresh keeps it; next() clears it.
function select(i) {
  if (game.pos.phase !== 'ask') return;
  game.pos.sel = game.pos.sel === i ? null : i;
  save();
  renderQuestion({ keep: true });
}

// Tap to answer with more than one mark (game.pos.sel is then a list, saved like a pick):
// place three cycles each pin's letter, blank → A → B → C → blank; an order question numbers
// the items in the order tapped, and a tap on a numbered item clears it and the ones after it.
function cycle(i, letters) {
  if (game.pos.phase !== 'ask') return;
  const sel = Array.isArray(game.pos.sel) ? game.pos.sel.slice() : [];
  sel[i] = ((sel[i] ?? 0) + 1) % (letters + 1);
  game.pos.sel = sel;
  save();
  renderQuestion({ keep: true });
}
function tapSeq(k) {
  if (game.pos.phase !== 'ask') return;
  const sel = Array.isArray(game.pos.sel) ? game.pos.sel : [];
  const at = sel.indexOf(k);
  game.pos.sel = at >= 0 ? sel.slice(0, at) : [...sel, k];
  save();
  renderQuestion({ keep: true });
}

// Back: a reveal goes back to its ask screen (the pick stays), a later step to the step
// before, and the first step to the previous question's reveal, as it was left (game.hist,
// written by next()); the first question of a round goes back to the round intro.
function back() {
  const { r, q, phase, step } = game.pos;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (phase === 'reveal') game.pos.phase = 'ask';
  else if (step > 1) game.pos.step = step - 1;
  else if (q > 0) {
    const prev = game.hist?.at(-1);
    game.pos = prev && prev.r === r && prev.q === q - 1 ? game.hist.pop() : { r, q: q - 1, phase: 'reveal', step: 1 };
    game.pos.phase = 'reveal';
  } else game.pos = { r, q: 0, phase: 'intro', step: 1 };
  showImage = false;
  save();
  route();
}

function renderQuestion({ keep = false } = {}) {
  const { r, q, phase, step } = game.pos;
  const round = curRound();
  const question = curQuestion();
  const type = qType(question);
  const revealed = phase === 'reveal';
  const pick = type.pick?.(question, { seed: `${game.quizId}|${game.gameNo}` }) ?? null;
  const selected = pick && game.pos.sel != null && game.pos.sel < pick.n ? game.pos.sel : null;
  const ctx = { seed: `${game.quizId}|${game.gameNo}`, step, revealed, round, base: quiz.base,
    selected, onSelect: pick ? select : null,
    picks: type.cycle?.(question) && Array.isArray(game.pos.sel) ? game.pos.sel : null,
    onCycle: type.cycle?.(question) ? cycle : null,
    seq: type.sequence?.(question) && Array.isArray(game.pos.sel) ? game.pos.sel : null,
    onSeq: type.sequence?.(question) ? tapSeq : null };
  const steps = type.steps ? type.steps(question) : 1;
  const moreClues = !revealed && step < steps;

  // The fold holds everything that must be on screen at once: the prompt, the figure, every
  // option and, on the reveal, the answer. On a landscape screen it fills the screen above the
  // button bar (css: .fold, .stage); the explanation scrolls below it.
  const body = [fold(
    [h('p.kicker', `Round ${r + 1} · ${round.mix ? text(type, 'label', question) : round.title} · Question ${q + 1} of ${game.rounds[r].questionIds.length}`),
      promptEl(question.prompt),
      round.mix && !revealed ? h('p.how', text(type, 'how', question)) : null],
    [imageBlock(question, revealed),
      type.render(question, ctx),
      revealed && selected != null && pick.answer != null
        ? (selected === pick.answer ? h('p.verdict.right', 'Correct') : h('p.verdict.wrong', 'Wrong pick. The right answer is in green.'))
        : null])];
  if (!revealed) {
    body.push(h('div.actions',
      h('button.secondary.back', { onclick: back }, '← Back'),
      h('button.secondary', { onclick: () => speak(type.speech(question, ctx)) }, 'Read aloud'),
      moreClues ? h('button.primary', { onclick: () => { game.pos.step += 1; save(); renderQuestion(); } }, text(type, 'stepLabel', question) ?? 'Next clue') : null,
      h('button' + (moreClues ? '.secondary' : '.primary'), { onclick: () => { game.pos.phase = 'reveal'; save(); renderQuestion(); } }, 'Reveal answer')));
  } else {
    body.push(
      h('section.explain', h('p.label', 'Why'), h('p', question.explanation),
        h('p.label', 'Sources'),
        h('ol.refs', question.references.map((ref) => h('li',
          h('a', { href: refLink(ref), target: '_blank', rel: 'noopener' },
            h('span.reftitle', ref.title),
            ref.quote ? h('q.refquote', ref.quote) : null,
            h('span.refurl', `${(ref.url ?? '').replace(/^https?:\/\/(www\.)?/, '')} ↗`))))),
        question.image && !type.ownsImage?.(question) ? h('p.piccredit', `Picture: ${question.image.credit}`) : null,
        type.credits?.(question) ? h('p.piccredit', type.credits(question)) : null),
      h('div.actions', h('button.secondary.back', { onclick: back }, '← Back'), h('button.primary', { onclick: next }, 'Next →')));
  }
  // Animate in only when a new question arrives, not on each clue or the reveal.
  // A tap on an option keeps the scroll position and does not animate again.
  const cls = 'main.question' + (revealed ? '.revealed' : '.asking') + (!revealed && step === 1 && !keep ? '.enter' : '');
  const y = window.scrollY;
  const main = h(cls, ...body);
  screen(topbar(quiz.title, `Set ${game.gameNo} · Round ${r + 1}/${game.rounds.length}`), main);
  fitFold(main);
  if (keep) window.scrollTo(0, y);
}

// ---------- fitting a question on one screen ----------

// A long prompt takes a smaller type step, so it leaves room for the figure and the options.
function promptEl(text) {
  const n = String(text).length;
  return h('h1.prompt' + (n > 140 ? '.longer' : n > 80 ? '.long' : ''), text);
}

// The link of a reference opens the page at its quote, highlighted (a text fragment; a
// browser that does not know them, or does not find the words, opens the top of the page).
// Long quotes go in as first words,last words: the browser marks everything between.
function refLink({ url, quote }) {
  if (!quote || url.includes('#')) return url;
  const enc = (s) => encodeURIComponent(s).replace(/-/g, '%2D');
  const w = quote.trim().split(/\s+/);
  return `${url}#:~:text=${w.length > 12 ? `${enc(w.slice(0, 5).join(' '))},${enc(w.slice(-5).join(' '))}` : enc(w.join(' '))}`;
}

function fold(head, stage) {
  return h('div.fold', h('div.qhead', head), h('div.stage', stage));
}

// The layout sizes figures from the height that is left (css container units). Text cannot
// shrink that way, so when the fold still overflows, step the type down: .tight, then .tighter.
// Only on a landscape screen, where the fold has a fixed height (css: --fold).
const STEPS = ['tight', 'tighter', 'tightest'];
function fitFold(main) {
  const fold = main.querySelector('.fold');
  if (!fold) return;
  const run = () => {
    if (!fold.isConnected) return;
    main.classList.remove(...STEPS);
    if (getComputedStyle(fold).getPropertyValue('--fixed').trim() !== '1') return;
    const stage = fold.querySelector('.stage');
    const over = () => fold.scrollHeight > fold.clientHeight + 1 || stage.scrollHeight > stage.clientHeight + 1;
    for (const c of STEPS) { if (!over()) break; main.classList.add(c); }
  };
  run();
  // Pictures change size when they load; the window can turn or resize.
  main.querySelectorAll('img').forEach((img) => { if (!img.complete) img.addEventListener('load', run, { once: true }); });
  fitFold.run = run;
}
window.addEventListener('resize', () => fitFold.run?.());

function next() {
  const { r, q } = game.pos;
  showImage = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const round = curRound();
  if (game.pos.phase === 'reveal') game.hist = [...(game.hist ?? []).slice(-30), { ...game.pos }];  // for back()
  if (q + 1 < game.rounds[r].questionIds.length) game.pos = { r, q: q + 1, phase: 'ask', step: 1 };
  else if (game.pos.phase !== 'outro' && !round.mix && TYPES[round.type].roundEnd) game.pos = { r, q, phase: 'outro', step: 1 };
  else if (r + 1 < game.rounds.length) game.pos = { r: r + 1, q: 0, phase: 'intro', step: 1 };
  else {
    game.pos = { r, q, phase: 'done', step: 1 };
    if (game.gameNo >= nextGameNo(game.quizId)) localStorage.setItem(nextKey(game.quizId), String(game.gameNo + 1));
  }
  save();
  route();
}

function renderOutro() {
  const r = game.pos.r;
  const round = curRound();
  screen(
    topbar(quiz.title, `Set ${game.gameNo}`),
    h('main.intro.outro.enter',
      h('p.kicker', `End of round ${r + 1}`),
      h('h1', round.title),
      TYPES[round.type].roundEnd(round, game.rounds[r].questionIds.length),
      h('div.actions', h('button.primary', { onclick: next }, 'Next →'))));
}

function renderEnd() {
  const mark = quiz.pass_mark ?? 0.75;
  const n = total();
  const last = game.gameNo >= setCount(quiz, quiz.perRound); // a set past the last one only repeats questions
  screen(
    topbar(quiz.title, `Set ${game.gameNo}`),
    h('main.end.enter',
      h('p.kicker', `Question set ${game.gameNo} complete`),
      h('h1', 'The end'),
      h('div.passcard',
        h('span.score', String(passScore(n, mark)), h('small', ` / ${n}`)),
        h('span.label', 'points or more is a pass')),
      h('p.how', `Count your right answers: ${n} questions count to the pass mark. ${passScore(n, mark)} or more is a pass (${Math.round(mark * 100)}%, as in the Life in the UK test).`),
      h('p.hint', 'Each reveal says what counts as right. Bonus points do not count to the pass mark; the most points in all wins.'),
      h('p.hint', 'A player who hosted a round passes with the same percentage of the questions they answered.'),
      last ? h('p.hint', 'That was the last question set of this quiz. There are no new questions yet.') : null,
      h('div.actions',
        last ? null : h('button.primary', { onclick: () => start(game.quizId, game.gameNo + 1) }, `Play question set ${game.gameNo + 1}`),
        h(last ? 'button.primary' : 'button.secondary', { onclick: () => home() }, 'Home'))));
}

// ---------- host sheet ----------

function hostSheetPicker() {
  const last = loadSaved();
  const form = last ? { quizId: last.quizId, gameNo: last.gameNo } : { quizId: catalogue[0]?.id, gameNo: 1 };
  let sel, num;
  screen(
    topbar('Host sheet'),
    h('main.setup',
      h('p', 'Every question and answer for one question set. Pick the same number as the tablet.'),
      h('div.row',
        h('label', 'Quiz ', sel = h('select', catalogue.map((c) => h('option', { value: c.id, selected: c.id === form.quizId }, c.title)))),
        h('label', 'Question set ', num = h('input.num', { type: 'number', min: 1, value: form.gameNo }))),
      h('p', h('button.primary', { onclick: () => hostSheet(sel.value, +num.value || 1) }, 'Show answers'))));
}

async function hostSheet(quizId, gameNo) {
  quiz = await loadQuiz(quizId);
  const rounds = pickGame(quiz, gameNo, quiz.perRound);
  const ctx = { seed: `${quizId}|${gameNo}`, step: 1, revealed: true };  // round added per section
  screen(
    h('header.topbar.noprint', h('button.link', { onclick: () => home() }, 'Home'), h('span.title', 'Host sheet'),
      h('span.right', h('button.secondary', { onclick: () => print() }, 'Print'))),
    h('main.sheet',
      h('h1', `${quiz.title} — question set ${gameNo}`),
      rounds.map((rd, r) => {
        const round = quiz.roundById.get(rd.roundId);
        ctx.round = round;
        return h('section',
          h('h2', `Round ${r + 1}: ${round.title}`),
          h('ol', rd.questionIds.map((id) => {
            const q = quiz.byId.get(id);
            return h('li', h('p', q.prompt), h('p.answer', '→ ', qType(q).answerText(q, ctx)));
          })));
      })));
}

// ---------- shape preview ----------
// ?shape=<quiz id>&set=<n>: every question of a set in play order, in its ask state, with
// the words as bars and the pictures blurred (shape.js). It shows the layout and the mix
// of formats, never the content: no reveal path runs, and each question renders from a
// copy with the reveal-only fields stripped and only its first step.

const SHAPE_NOTE = 'Shape preview: words and pictures are hidden. Nothing here is an answer.';
let shapeObs = null;

function shapeBar(right) {
  return h('header.topbar',
    h('button.link', { onclick: () => { location.search = ''; } }, 'Home'),
    h('span.title', 'Shape preview'),
    right ? h('span.right', right) : null);
}

async function shapePreview(quizId, gameNo, at) {
  quiz = await loadQuiz(quizId);
  const rounds = pickGame(quiz, gameNo, quiz.perRound);
  const list = rounds.flatMap((rd, r) => rd.questionIds.map((id, i) => {
    const q = quiz.byId.get(id);
    const typeName = typeOf(quiz, q);
    return { r, i, n: rd.questionIds.length, round: quiz.roundById.get(rd.roundId), q, typeName,
      label: text(TYPES[typeName], 'label', q), facts: shapeFacts(q, typeName) };
  }));
  const go = (k) => {
    shapeObs?.disconnect();
    shapeObs = null;
    const url = new URL(location.href);
    url.searchParams.set('q', String(k));
    history.replaceState(null, '', url);
    if (k < 1 || k > list.length) shapeOverview(list, gameNo, go);
    else shapeQuestion(list, k, gameNo, go);
  };
  go(Math.max(0, Math.min(list.length, at || 0)));
}

function shapeOverview(list, gameNo, go) {
  const sum = shapeSummary(list);
  screen(
    shapeBar(`Set ${gameNo}`),
    h('main.shapeview',
      h('p.kicker', `${quiz.title} · question set ${gameNo}`),
      h('h1', 'Shape preview'),
      h('p.shapenote', SHAPE_NOTE),
      h('p.shapetotal', `${sum.total} questions · ${sum.visual} visual (picture, chart, compare, map, timeline, picture order or picture reveal)`),
      h('ul.shapekinds', [...sum.byLabel].map(([label, n]) => h('li', h('span', label), h('span.n', `× ${n}`)))),
      h('h2', 'In play order'),
      h('ol.shapelist', list.map((it, k) => h('li',
        h('button.link', { onclick: () => go(k + 1) }, `Round ${it.r + 1} · ${it.label}`),
        h('span.hint', ` — ${countLine(it.facts)}`)))),
      h('div.actions', list.length ? h('button.primary', { onclick: () => go(1) }, 'Start preview') : null)));
}

function shapeQuestion(list, k, gameNo, go) {
  const it = list[k - 1];
  const type = TYPES[it.typeName];
  const q = stripForPreview(it.q, it.typeName);  // never the original: no answer, no reveal fields
  const ctx = { seed: `${quiz.id}|${gameNo}`, step: 1, revealed: false, round: it.round, base: quiz.base, selected: null, onSelect: null };
  let body;
  try { body = type.render(q, ctx); } catch { body = h('p.shapenote', 'This question does not draw in the preview.'); }
  const img = q.image && !type.ownsImage?.(q)
    ? h('figure.image', h('img', { src: quiz.base + q.image.src, alt: redactText(it.q.image.alt), draggable: 'false' }), h('figcaption', 'Picture credit shows with the answer.'))
    : null;
  const main = h('main.question.asking.shape',
    fold([h('div.shapehead',
      h('p.shapenote', SHAPE_NOTE),
      h('p.shapepos', `Question ${k} of ${list.length} · ${it.label}`),
      h('p.hint', countLine(it.facts))),
    h('p.kicker', `Round ${it.r + 1} · ${it.label} · Question ${it.i + 1} of ${it.n}`),
    promptEl(redactText(it.q.prompt)),
    h('p.how', text(type, 'how', it.q))],
    [img, body]),
    h('div.actions',
      h('button.secondary', { onclick: () => go(k - 1) }, k > 1 ? '← Back' : 'Overview'),
      h('button.primary', { onclick: () => go(k < list.length ? k + 1 : 0) }, k < list.length ? 'Next →' : 'Overview'),
      k > 1 ? h('button.secondary', { onclick: () => go(0) }, 'Overview') : null));
  screen(shapeBar(`Set ${gameNo} · ${k}/${list.length}`), main);
  shapeObs = keepRedacted(main);
  fitFold(main);
}

// ---------- keyboard (laptop testing) ----------

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea')) return;
  // 1–9 pick an option on the question screen (tap-to-select).
  if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && game?.pos.phase === 'ask' && app.querySelector('main.question.asking')) {
    const type = qType(curQuestion());
    const n = type.pick?.(curQuestion(), { seed: `${game.quizId}|${game.gameNo}` })?.n ?? 0;
    if (+e.key <= n) { e.preventDefault(); select(+e.key - 1); }
    return;
  }
  if (e.key === 'ArrowLeft' && app.querySelector('main.question button.back')) { e.preventDefault(); back(); return; }
  if (e.key === 'ArrowRight' || e.key === ' ') {
    const btn = app.querySelector('main button.primary');
    if (btn) { e.preventDefault(); btn.click(); }
  }
});

// ---------- boot ----------

(async () => {
  try {
    // A quiz with `hidden: true` (the fake engine-test quiz) shows only with ?all in the address.
    const params = new URLSearchParams(location.search);
    const showAll = params.has('all');
    const shape = params.get('shape');
    catalogue = (await fetchYaml('quizzes/index.yaml')).quizzes.filter((c) => shape || showAll || !c.hidden);
    if (shape) return void await shapePreview(shape, Math.max(1, +params.get('set') || 1), +params.get('q') || 0);
    localStorage.removeItem('tq:game'); // the v1 format, with players and scores
    const saved = loadSaved();
    if (unfinished(saved)) await resume(saved);
    else home();
  } catch (err) {
    screen(h('div.errors', h('strong', 'Could not start: '), String(err.message || err)));
  }
})();

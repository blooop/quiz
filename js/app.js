// quiz: screens and flow. The tablet shows the questions; players keep score on paper.
// Question selection lives in game.js, question types in types/.
import { load as loadYaml } from '../vendor/js-yaml.mjs';
import { h } from './dom.js';
import { TYPES } from './types/index.js';
import { validateQuiz } from './validate.js';
import { pickGame, passScore, typeOf, setCount } from './game.js';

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
  const img = q.image;
  if (img.graphic && !showImage) {
    return h('div.image', h('button.secondary', { onclick: () => { showImage = true; renderQuestion(); } },
      'Graphic picture: tap to show'));
  }
  // The credit shows only after the reveal: credits often name the species or the disease.
  return h('figure.image', h('img', { src: quiz.base + img.src, alt: img.alt }),
    h('figcaption', revealed ? img.credit : 'Picture credit shows with the answer.'));
}

// ---------- home: pick a quiz and a question set (game number) ----------

function home() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const saved = loadSaved();

  const item = (c) => {
    let num;
    const no = nextGameNo(c.id);
    const step = (d) => { num.value = Math.max(1, (+num.value || 1) + d); };
    const sets = h('span', '');
    // Fill in how many sets the pack holds, once its file loads.
    fetchYaml(c.path).then((qz) => {
      const n = setCount(qz, qz.questions_per_round ?? 4);
      sets.textContent = n === 1 ? '1 question set so far.' : `${n} question sets.`;
    }).catch(() => {});
    return h('li.quiz',
      h('div.about', h('h2', c.title), c.description ? h('p', c.description) : null,
        h('p.hint', sets, no > 1 ? ` Sets 1–${no - 1} were played on this device.` : '')),
      h('div.gamepick',
        h('span.label', 'Question set'),
        h('span.stepper',
          h('button.icon', { onclick: () => step(-1), 'aria-label': 'Previous question set' }, '−'),
          num = h('input.num', { type: 'number', min: 1, value: no, 'aria-label': 'Question set number' }),
          h('button.icon', { onclick: () => step(1), 'aria-label': 'Next question set' }, '+')),
        h('button.primary', { onclick: () => start(c.id, +num.value || 1) }, 'Start')));
  };

  screen(
    h('main.home',
      h('h1.brand', 'quiz'),
      h('p.tagline', 'Cast the tablet to the TV, take turns to host, and keep score on paper.'),
      h('p.hint', 'Each question set is a different group of questions. Pick the next set you have not played; the same number gives the same questions on every device.'),
      unfinished(saved)
        ? h('p.resume', h('button.primary', { onclick: () => resume(saved) },
            `Resume question set ${saved.gameNo} (${catalogue.find((c) => c.id === saved.quizId).title})`))
        : null,
      h('ul.quizzes', catalogue.map(item)),
      h('p.sheetlink', h('button.link', { onclick: () => hostSheetPicker() }, 'Host sheet: all answers for a game'))),
    h('footer.site-footer',
      h('p', h('a', { href: REPO }, 'Source'), ' · ', h('a', { href: `${REPO}/blob/main/LICENSE` }, 'MIT licence'), ' · Maps: ',
        h('a', { href: 'https://www.naturalearthdata.com/' }, 'Natural Earth'), ', © ',
        h('a', { href: 'https://www.openstreetmap.org/copyright' }, 'OpenStreetMap contributors'), ' · Picture credits show with each answer.')));
}

async function resume(saved) {
  quiz = await loadQuiz(saved.quizId);
  game = saved;
  route();
}

async function start(quizId, gameNo) {
  quiz = await loadQuiz(quizId);
  if (quiz.errors.length && !confirm(`The quiz file has problems:\n\n${quiz.errors.slice(0, 10).join('\n')}\n\nStart anyway?`)) return;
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

function renderQuestion({ keep = false } = {}) {
  const { r, q, phase, step } = game.pos;
  const round = curRound();
  const question = curQuestion();
  const type = qType(question);
  const revealed = phase === 'reveal';
  const pick = type.pick?.(question, { seed: `${game.quizId}|${game.gameNo}` }) ?? null;
  const selected = pick && game.pos.sel != null && game.pos.sel < pick.n ? game.pos.sel : null;
  const ctx = { seed: `${game.quizId}|${game.gameNo}`, step, revealed, round, base: quiz.base,
    selected, onSelect: pick ? select : null };
  const steps = type.steps ? type.steps(question) : 1;
  const moreClues = !revealed && step < steps;

  const body = [
    h('p.kicker', `Round ${r + 1} · ${round.mix ? text(type, 'label', question) : round.title} · Question ${q + 1} of ${game.rounds[r].questionIds.length}`),
    h('h1.prompt', question.prompt),
    round.mix && !revealed ? h('p.how', text(type, 'how', question)) : null,
    imageBlock(question, revealed),
    type.render(question, ctx),
    revealed && selected != null
      ? (selected === pick.answer ? h('p.verdict.right', 'Correct') : h('p.verdict.wrong', 'Wrong pick. The right answer is in green.'))
      : null,
  ];
  if (!revealed) {
    body.push(h('div.actions',
      h('button.secondary', { onclick: () => speak(type.speech(question, ctx)) }, 'Read aloud'),
      moreClues ? h('button.primary', { onclick: () => { game.pos.step += 1; save(); renderQuestion(); } }, text(type, 'stepLabel', question) ?? 'Next clue') : null,
      h('button' + (moreClues ? '.secondary' : '.primary'), { onclick: () => { game.pos.phase = 'reveal'; save(); renderQuestion(); } }, 'Reveal answer')));
  } else {
    body.push(
      h('section.explain', h('p.label', 'Why'), h('p', question.explanation),
        h('ul.refs', question.references.map((ref) => h('li', h('a', { href: ref.url, target: '_blank', rel: 'noopener' }, ref.title))))),
      h('div.actions', h('button.primary', { onclick: next }, 'Next →')));
  }
  // Animate in only when a new question arrives, not on each clue or the reveal.
  // A tap on an option keeps the scroll position and does not animate again.
  const cls = 'main.question' + (revealed ? '.revealed' : '.asking') + (!revealed && step === 1 && !keep ? '.enter' : '');
  const y = window.scrollY;
  screen(topbar(quiz.title, `Set ${game.gameNo} · Round ${r + 1}/${game.rounds.length}`), h(cls, ...body));
  if (keep) window.scrollTo(0, y);
}

function next() {
  const { r, q } = game.pos;
  showImage = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const round = curRound();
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
      h('div.actions',
        h('button.primary', { onclick: () => start(game.quizId, game.gameNo + 1) }, `Play question set ${game.gameNo + 1}`),
        h('button.secondary', { onclick: () => home() }, 'Home'))));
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
  if (e.key === 'ArrowRight' || e.key === ' ') {
    const btn = app.querySelector('main button.primary');
    if (btn) { e.preventDefault(); btn.click(); }
  }
});

// ---------- boot ----------

(async () => {
  try {
    // A quiz with `hidden: true` (the fake engine-test quiz) shows only with ?all in the address.
    const showAll = new URLSearchParams(location.search).has('all');
    catalogue = (await fetchYaml('quizzes/index.yaml')).quizzes.filter((c) => showAll || !c.hidden);
    localStorage.removeItem('tq:game'); // the v1 format, with players and scores
    const saved = loadSaved();
    if (unfinished(saved)) await resume(saved);
    else home();
  } catch (err) {
    screen(h('div.errors', h('strong', 'Could not start: '), String(err.message || err)));
  }
})();

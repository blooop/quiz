// table-quiz: screens and flow. Game logic lives in game.js, question types in types/.
import { load as loadYaml } from '../vendor/js-yaml.mjs';
import { h } from './dom.js';
import { TYPES } from './types/index.js';
import { validateQuiz } from './validate.js';
import * as G from './game.js';

const app = document.getElementById('app');
const STORE = 'tq:game';
const nextKey = (quizId) => `tq:next:${quizId}`;

let catalogue = [];           // [{id, path, title}]
let quiz = null;              // loaded quiz, with .id and .base
let game = null;              // current game state (saved to localStorage)
let view = { showImage: false };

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
  return q;
}

const save = () => localStorage.setItem(STORE, JSON.stringify(game));
const nextGameNo = (quizId) => Number(localStorage.getItem(nextKey(quizId)) || 1);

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

function topbar(...right) {
  return h('header.topbar',
    h('button.link', { onclick: () => home() }, '⌂ Home'),
    h('span.title', quiz?.title ?? 'table-quiz'),
    h('span.right', ...right));
}

function scoreTable(final = false) {
  const passMark = quiz.pass_mark ?? 0.75;
  const rows = G.scores(game).sort((a, b) => G.pct(b) - G.pct(a) || b.points - a.points);
  return h('table.scores',
    h('thead', h('tr', h('th', 'Player'), h('th', 'Score'), h('th', '%'), final ? h('th', 'Result') : null)),
    h('tbody', rows.map((s) => h('tr',
      h('td', s.name),
      h('td', `${s.points} / ${s.possible}`),
      h('td', s.possible ? `${G.pct(s)}%` : '—'),
      final ? h('td' + (G.passed(s, passMark) ? '.pass' : '.fail'), G.passed(s, passMark) ? 'Pass' : 'Not yet') : null))));
}

function imageBlock(q) {
  if (!q.image) return null;
  const img = q.image;
  if (img.graphic && !view.showImage) {
    return h('div.image', h('button.secondary', { onclick: () => { view.showImage = true; renderQuestion(); } },
      '🙈 Graphic picture — tap to show'));
  }
  return h('figure.image',
    h('img', { src: quiz.base + img.src, alt: img.alt }),
    h('figcaption', img.credit));
}

// ---------- home ----------

async function home() {
  speechSynthesis?.cancel?.();
  const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
  screen(
    h('header.topbar', h('span.title', 'table-quiz')),
    h('main.home',
      h('h1', 'Pick a quiz'),
      h('div.cards', catalogue.map((c) => h('button.card', { onclick: () => setup(c.id) },
        h('strong', c.title), h('span', c.description ?? '')))),
      saved && saved.pos.phase !== 'done'
        ? h('p', h('button.primary', { onclick: () => resume(saved) },
            `Resume game ${saved.gameNo} (${catalogue.find((c) => c.id === saved.quizId)?.title ?? saved.quizId})`))
        : null,
      h('p', h('button.secondary', { onclick: () => hostSheetPicker() }, '📄 Host sheet (answers for a game number)'))));
}

async function resume(saved) {
  quiz = await loadQuiz(saved.quizId);
  game = saved;
  route();
}

// ---------- setup ----------

async function setup(quizId) {
  quiz = await loadQuiz(quizId);
  const lastNames = JSON.parse(localStorage.getItem('tq:names') || '[]');
  const names = lastNames.length ? lastNames : ['', ''];
  const maxPerRound = Math.max(1, ...quiz.rounds.map((r) => quiz.questions.filter((q) => q.round === r.id).length));
  const form = {
    names,
    hostMode: localStorage.getItem('tq:hostMode') || 'rotate',
    perRound: Math.min(quiz.questions_per_round ?? 4, maxPerRound),
    gameNo: nextGameNo(quizId),
  };

  const draw = () => {
    const nameRows = form.names.map((n, i) => h('div.row',
      h('input', { value: n, placeholder: `Player ${i + 1}`, oninput: (e) => { form.names[i] = e.target.value; } }),
      h('button.icon', { title: 'Remove', onclick: () => { form.names.splice(i, 1); draw(); } }, '✕')));
    const totalQ = quiz.rounds.length * form.perRound;
    screen(
      topbar(),
      quiz.errors.length ? h('div.errors', h('strong', 'This quiz file has problems:'), h('ul', quiz.errors.map((e) => h('li', e)))) : null,
      h('main.setup',
        h('p.desc', quiz.description ?? ''),
        h('h2', 'Players'),
        nameRows,
        h('button.secondary', { onclick: () => { form.names.push(''); draw(); } }, '+ Add player'),
        h('p.hint', 'You can add or remove players between rounds too.'),
        h('h2', 'Host'),
        h('div.choices',
          radio('hostMode', 'rotate', form, 'Take turns: a new host each round', draw),
          radio('hostMode', 'none', form, 'No host: everybody plays, anybody taps', draw)),
        h('h2', 'Game'),
        h('div.row',
          h('label', 'Questions per round ',
            h('input.num', { type: 'number', min: 1, max: maxPerRound, value: form.perRound,
              oninput: (e) => { form.perRound = clamp(+e.target.value, 1, maxPerRound); draw(); } })),
          h('label', 'Game number ',
            h('input.num', { type: 'number', min: 1, value: form.gameNo,
              oninput: (e) => { form.gameNo = Math.max(1, +e.target.value || 1); } }))),
        h('p.hint', `${quiz.rounds.length} rounds × ${form.perRound} = about ${totalQ} questions. ` +
          'A new game number gives new questions. The same number gives the same game on any device.'),
        h('button.primary.big', { onclick: () => start(form) }, 'Start game')));
  };
  draw();
}

function radio(name, value, form, label, redraw) {
  return h('label.choice' + (form[name] === value ? '.on' : ''),
    h('input', { type: 'radio', name, checked: form[name] === value, onchange: () => { form[name] = value; redraw(); } }),
    label);
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n || lo));

function start(form) {
  const names = form.names.map((n) => n.trim()).filter(Boolean);
  if (!names.length) return alert('Add at least one player.');
  if (quiz.errors.length && !confirm('The quiz file has problems. Start anyway?')) return;
  localStorage.setItem('tq:names', JSON.stringify(names));
  localStorage.setItem('tq:hostMode', form.hostMode);
  game = G.newGame({
    quizId: quiz.id, gameNo: form.gameNo, perRound: form.perRound, names,
    hostMode: form.hostMode, rounds: G.pickGame(quiz, form.gameNo, form.perRound),
  });
  save();
  route();
}

// ---------- game flow ----------

function route() {
  const { phase } = game.pos;
  if (phase === 'intro') return renderIntro();
  if (phase === 'done') return renderEnd();
  return renderQuestion();
}

const curRound = () => quiz.roundById.get(game.rounds[game.pos.r].roundId);
const curQuestion = () => quiz.byId.get(game.rounds[game.pos.r].questionIds[game.pos.q]);
const gameLabel = () => `Game ${game.gameNo} · ${game.perRound} per round`;
const playerName = (id) => game.players.find((p) => p.id === id)?.name ?? '?';

function renderIntro() {
  const r = game.pos.r;
  const host = G.assignHost(game, r);
  save();
  const round = curRound();
  screen(
    topbar(gameLabel()),
    h('main.intro',
      h('p.kicker', `Round ${r + 1} of ${game.rounds.length}`),
      h('h1', round.title),
      round.how ? h('p.how', round.how) : null,
      host != null
        ? h('p.host', '🎤 Host this round: ', h('strong', playerName(host)), '. Pass them the tablet. The host reads and does not score.')
        : h('p.host', 'No host: everybody plays.'),
      r > 0 ? h('section', h('h2', 'Scores so far'), scoreTable()) : null,
      playersEditor(),
      h('button.primary.big', { onclick: () => { game.pos = { r, q: 0, phase: 'ask', step: 1 }; save(); route(); } },
        'Start round')));
}

function playersEditor() {
  let input;
  return h('details.players',
    h('summary', `Players (${G.active(game).length})`),
    h('ul', game.players.map((p) => h('li',
      h('label', h('input', { type: 'checkbox', checked: p.active,
        onchange: (e) => { G.setActive(game, p.id, e.target.checked); save(); renderIntro(); } }),
        ` ${p.name}`)))),
    h('div.row',
      input = h('input', { placeholder: 'New player' }),
      h('button.secondary', { onclick: () => {
        const n = input.value.trim();
        if (!n) return;
        G.addPlayer(game, n); save(); renderIntro();
      } }, '+ Add')),
    h('p.hint', 'Untick a player who leaves. Changes count from this round on.'));
}

function renderQuestion() {
  const { r, q, phase, step } = game.pos;
  const round = curRound();
  const type = TYPES[round.type];
  const question = curQuestion();
  const revealed = phase === 'reveal';
  const ctx = { seed: `${game.quizId}|${game.gameNo}`, step, revealed };
  const steps = type.steps ? type.steps(question) : 1;
  const host = game.rounds[r].host;
  const key = `${r}.${q}`;

  const primary = !revealed && step < steps
    ? h('button.primary', { onclick: () => { game.pos.step += 1; save(); renderQuestion(); speak(type.speech(question, { ...ctx, step: step + 1 })); } }, 'Next clue')
    : null;

  const body = [
    h('p.kicker', `Round ${r + 1} · ${round.title} · Question ${q + 1} of ${game.rounds[r].questionIds.length}`,
      host != null ? ` · Host: ${playerName(host)}` : ''),
    h('h1.prompt', question.prompt),
    imageBlock(question),
    type.render(question, ctx),
  ];

  if (!revealed) {
    body.push(h('div.actions',
      h('button.secondary', { onclick: () => speak(type.speech(question, ctx)) }, '🔊 Read aloud'),
      primary,
      h('button' + (primary ? '.secondary' : '.primary'), { onclick: () => { game.pos.phase = 'reveal'; save(); renderQuestion(); } }, 'Reveal answer')));
  } else {
    const right = new Set(game.results[key]?.right ?? []);
    body.push(
      h('section.explain', h('p', question.explanation),
        h('ul.refs', question.references.map((ref) => h('li', h('a', { href: ref.url, target: '_blank', rel: 'noopener' }, ref.title))))),
      h('section.marking',
        h('h2', 'Who got it right?'),
        h('div.toggles', G.answering(game, r).map((p) => h('button.toggle' + (right.has(p.id) ? '.on' : ''), {
          onclick: () => { right.has(p.id) ? right.delete(p.id) : right.add(p.id); G.record(game, r, q, [...right]); save(); renderQuestion(); },
        }, (right.has(p.id) ? '✓ ' : '') + p.name)))),
      h('div.actions', h('button.primary', { onclick: next }, 'Next →')));
  }
  screen(topbar(gameLabel()), h('main.question', ...body));
}

function next() {
  const { r, q } = game.pos;
  const key = `${r}.${q}`;
  if (!game.results[key]) G.record(game, r, q, []); // nobody right
  view.showImage = false;
  speechSynthesis?.cancel?.();
  if (q + 1 < game.rounds[r].questionIds.length) game.pos = { r, q: q + 1, phase: 'ask', step: 1 };
  else if (r + 1 < game.rounds.length) game.pos = { r: r + 1, q: 0, phase: 'intro', step: 1 };
  else {
    game.pos = { r, q, phase: 'done', step: 1 };
    const n = nextGameNo(game.quizId);
    if (game.gameNo >= n) localStorage.setItem(nextKey(game.quizId), String(game.gameNo + 1));
  }
  save();
  route();
}

function renderEnd() {
  const passMark = Math.round((quiz.pass_mark ?? 0.75) * 100);
  screen(
    topbar(gameLabel()),
    h('main.end',
      h('h1', 'Final scores'),
      h('p.hint', `Pass mark: ${passMark}%, as in the Life in the UK test. Each score counts only the questions that the player answered.`),
      scoreTable(true),
      h('div.actions',
        h('button.primary', { onclick: () => setup(game.quizId) }, 'New game'),
        h('button.secondary', { onclick: () => home() }, 'Home'))));
}

// ---------- host sheet ----------

function hostSheetPicker() {
  // Default to this device's last game, so the sheet matches what the tablet shows.
  const last = JSON.parse(localStorage.getItem(STORE) || 'null');
  const form = last
    ? { quizId: last.quizId, gameNo: last.gameNo, perRound: last.perRound }
    : { quizId: catalogue[0]?.id, gameNo: 1, perRound: 3 };
  let sel, num, per;
  screen(
    h('header.topbar', h('button.link', { onclick: () => home() }, '⌂ Home'), h('span.title', 'Host sheet')),
    h('main.setup',
      h('p', 'Shows every question and answer for one game. Use the same quiz, game number and questions per round as the game on the tablet.'),
      h('label', 'Quiz ', sel = h('select', catalogue.map((c) => h('option', { value: c.id, selected: c.id === form.quizId }, c.title)))),
      h('label', ' Game number ', num = h('input.num', { type: 'number', min: 1, value: form.gameNo })),
      h('label', ' Questions per round ', per = h('input.num', { type: 'number', min: 1, value: form.perRound })),
      h('p', h('button.primary', { onclick: () => hostSheet(sel.value, +num.value || 1, +per.value || 3) }, 'Show answers'))));
}

async function hostSheet(quizId, gameNo, perRound) {
  quiz = await loadQuiz(quizId);
  const rounds = G.pickGame(quiz, gameNo, perRound);
  const ctx = { seed: `${quizId}|${gameNo}`, step: 1, revealed: true };
  screen(
    h('header.topbar.noprint', h('button.link', { onclick: () => home() }, '⌂ Home'), h('span.title', 'Host sheet'),
      h('span.right', h('button.secondary', { onclick: () => print() }, '🖨 Print'))),
    h('main.sheet',
      h('h1', `${quiz.title} — game ${gameNo}`),
      rounds.map((rd, r) => {
        const round = quiz.roundById.get(rd.roundId);
        const type = TYPES[round.type];
        return h('section',
          h('h2', `Round ${r + 1}: ${round.title}`),
          h('ol', rd.questionIds.map((id) => {
            const q = quiz.byId.get(id);
            return h('li', h('p', q.prompt), h('p.answer', '→ ', type.answerText(q, ctx)));
          })));
      })));
}

// ---------- keyboard (laptop testing) ----------

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea')) return;
  if (e.key === 'ArrowRight' || e.key === ' ') {
    const btn = app.querySelector('button.primary');
    if (btn) { e.preventDefault(); btn.click(); }
  }
});

// ---------- boot ----------

(async () => {
  try {
    const index = await fetchYaml('quizzes/index.yaml');
    catalogue = index.quizzes;
    const want = new URLSearchParams(location.search).get('quiz');
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (want) await setup(want);
    else if (saved && saved.pos.phase !== 'done' && catalogue.some((c) => c.id === saved.quizId)) await resume(saved);
    else await home();
  } catch (err) {
    screen(h('div.errors', h('strong', 'Could not start: '), String(err.message || err)));
  }
})();

// Fit check: every question screen fits one landscape screen without scrolling.
// node fit.cjs [base] [--all] [--shots DIR] [--vp 1280x720,...] [--only id,id]
//   base defaults to http://localhost:8790/?all. Plays engine-test set 1 (every round);
//   --all also plays every question of the pack (union of sets 1..30, per round).
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const base = args.find((a) => a.startsWith('http')) || (process.env.BASE || 'http://localhost:8790') + '/?all';
const shots = opt('--shots', null);
const QUIZ = opt('--quiz', 'engine-test');
const all = args.includes('--all');
const only = opt('--only', null)?.split(',');
const VPS = (opt('--vp', '1280x720,1920x1080,1180x820,1024x768')).split(',').map((s) => s.split('x').map(Number));
const STEP = 'main button:has-text("Next clue"), main button:has-text("Next hint"), main button:has-text("Zoom out"), main button:has-text("Sharpen"), main button:has-text("Next step")';
const ITEMS = '.option, .pill, .marker, .pin, .pinbtn';
const FIGS = 'figure.image img, .revealbox, .cmpbox, svg.chart, svg.map, svg.timeline, .figure svg';

async function measure(page, revealed) {
  return page.evaluate(({ revealed, ITEMS, FIGS }) => {
    const H = innerHeight, W = innerWidth;
    const out = [];
    const bar = document.querySelector('main .actions');
    const barTop = bar ? bar.getBoundingClientRect().top : H;
    const name = (el) => {
      const c = typeof el.className === 'string' ? el.className : el.className.baseVal;
      const t = (el.textContent || '').trim().slice(0, 12);
      return `${el.tagName.toLowerCase()}.${c.split(' ').filter(Boolean).slice(0, 3).join('.')}${t ? `"${t}"` : ''}`;
    };
    const inside = (el, what) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.top < -1 || r.left < -1 || r.right > W + 1 || r.bottom > H + 1) out.push(`${what} ${name(el)} outside viewport (bottom ${Math.round(r.bottom)}/${H}, right ${Math.round(r.right)}/${W})`);
      else if (r.bottom > barTop + 1) out.push(`${what} ${name(el)} under button bar (bottom ${Math.round(r.bottom)} > bar ${Math.round(barTop)})`);
      return r;
    };
    const doc = document.documentElement;
    if (!revealed && doc.scrollHeight > H + 2) out.push(`page scrolls: ${doc.scrollHeight}/${H}`);
    if (doc.scrollWidth > W + 2) out.push(`page scrolls sideways: ${doc.scrollWidth}/${W}`);
    if (bar) { const r = bar.getBoundingClientRect(); if (r.bottom > H + 1 || r.top < 0) out.push(`button bar off screen (${Math.round(r.top)}-${Math.round(r.bottom)}/${H})`); }
    else out.push('no button bar');
    for (const el of document.querySelectorAll(`main ${ITEMS}`)) {
      if (el.closest('.actions')) continue;
      const r = inside(el, 'item');
      if (!r) continue;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (hit && (hit.closest('.actions') || hit.closest('.topbar'))) out.push(`item ${name(el)} covered by ${hit.closest('.actions') ? 'button bar' : 'top bar'}`);
    }
    for (const el of document.querySelectorAll(`main ${FIGS}`)) {
      const r = inside(el, 'figure');
      // Readable from across the room: a main figure keeps a fair share of the screen.
      if (r && !el.closest('.option') && r.height < 0.3 * H && r.width < 0.45 * W) out.push(`figure ${name(el)} too small (${Math.round(r.width)}x${Math.round(r.height)})`);
    }
    // Nothing in the fold (prompt, figure, options, answer) may run under the button bar.
    for (const el of document.querySelectorAll('main .fold :is(p, li, table, h1, svg, img, .revealbox, .cmpbox)')) {
      if ((el.closest('svg') !== el && el.closest('svg')) || (el.tagName === 'IMG' && el.closest('.revealbox'))) continue;  // a zoomed picture is clipped by its box
      const r = el.getBoundingClientRect();
      if (r.height && r.bottom > Math.min(barTop, H) + 1) { out.push(`fold content ${name(el)} under button bar (bottom ${Math.round(r.bottom)} > ${Math.round(barTop)})`); break; }
    }
    const head = document.querySelector('main .qhead')?.getBoundingClientRect();
    for (const el of document.querySelectorAll('main .stage :is(figure, figure img, figcaption, .figure, svg, .option)')) {
      if (el.closest('.revealbox')) continue;
      const r = el.getBoundingClientRect();
      if (head && r.height && r.top < head.bottom - 1) out.push(`${name(el)} covers the prompt by ${Math.round(head.bottom - r.top)}`);
      if (el.tagName === 'FIGCAPTION' && r.bottom > barTop + 1) out.push(`caption cut by ${Math.round(r.bottom - barTop)}`);
    }
    if (revealed) {
      const ans = [...document.querySelectorAll('main .right, main p.sequence, main table.calib')];
      if (!ans.length) out.push('no answer element found');
      for (const el of ans) inside(el, 'answer');
    }
    return { problems: out, scroll: doc.scrollHeight, H };
  }, { revealed, ITEMS, FIGS });
}

const outline = (page) => page.evaluate(() => {
  const nm = (el) => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].join('.') : '');
  const walk = (el, d) => nm(el) + (d < 3 && el.children.length && !/^(svg|li|button|table|p)/.test(nm(el)) ? '[' + [...el.children].map((c) => walk(c, d + 1)).join(' ') + ']' : (el.children.length ? '[..' + el.children.length + ']' : ''));
  return [...document.querySelector('main').children].map((c) => walk(c, 1)).join('  ');
});
async function settle(page) {
  if (await page.locator('main button:has-text("tap to show")').count()) await page.click('main button:has-text("tap to show")');
  if (await page.locator('svg.map').count()) await page.waitForSelector('svg.map path', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(450);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const fails = []; const counts = {};
  const shotSeen = new Set();
  for (const [w, hgt] of VPS) {
    const vp = `${w}x${hgt}`; counts[vp] = { screens: 0, failed: 0 };
    const page = await browser.newPage({ viewport: { width: w, height: hgt } });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    page.on('pageerror', (e) => fails.push([vp, '-', '-', 'pageerror ' + e]));
    await page.goto(base); await page.evaluate(() => localStorage.clear());
    // Build the game: set 1, or with --all every question of each round.
    const rounds = await page.evaluate(async ([all, QUIZ]) => {
      const { load } = await import('/vendor/js-yaml.mjs');
      const { pickGame } = await import('/js/game.js');
      const q = load(await (await fetch('/quizzes/' + QUIZ + '/quiz.yaml')).text());
      q.id = QUIZ;
      const per = q.questions_per_round ?? 4;
      const g1 = pickGame(q, 1, per);
      if (!all) return g1;
      const by = new Map(g1.map((r) => [r.roundId, new Set(r.questionIds)]));
      for (let n = 2; n <= 30; n++) for (const r of pickGame(q, n, per)) { if (!by.has(r.roundId)) by.set(r.roundId, new Set()); r.questionIds.forEach((id) => by.get(r.roundId).add(id)); }
      return [...by].map(([roundId, s]) => ({ roundId, questionIds: [...s] }));
    }, [all, QUIZ]);
    const half = opt('--half', null)?.split('/').map(Number);
    if (half) rounds.forEach((r) => { r.questionIds = r.questionIds.filter((_, i) => i % half[1] === half[0]); });
    const sel = only ? rounds.map((r) => ({ ...r, questionIds: r.questionIds.filter((id) => only.includes(id)) })).filter((r) => r.questionIds.length) : rounds;
    await page.evaluate(([rounds, QUIZ]) => localStorage.setItem('tq:game:v2', JSON.stringify({ quizId: QUIZ, gameNo: 1, rounds, pos: { r: 0, q: 0, phase: 'ask', step: 1 } })), [sel, QUIZ]);
    await page.reload(); await page.waitForSelector('main.question');
    for (let guard = 0; guard < 400; guard++) {
      if (await page.locator('main.end').count()) break;
      if (await page.locator('main.outro').count()) { await page.click('main .actions >> text=Next →'); await page.waitForSelector('main.intro, main.end, main.question'); continue; }
      if (await page.locator('main.intro').count()) { await page.click('text=Start round'); await page.waitForSelector('main.question'); continue; }
      const { id, type } = await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('tq:game:v2')); return { id: g.rounds[g.pos.r].questionIds[g.pos.q], type: document.querySelector('.kicker').textContent.split('·')[1].trim() }; });
      let step = 1;
      // Tap to answer where the question takes it: two taps, so the reveal shows the marks too.
      for (const k of [0, 1]) { const t = page.locator('main .fold :is(.option.pick, .pill.pick, .pin.pick, .pinbtn.pick, .marker.pick)').nth(k); if (await t.count()) await t.click({ force: true, timeout: 3000 }).catch(() => {}); }
      for (;;) {
        await settle(page);
        if (process.env.DUMP && step === 1) console.log('DUMP', id, 'ask', await outline(page));
        const m = await measure(page, false); counts[vp].screens++;
        if (m.problems.length) { counts[vp].failed++; m.problems.forEach((p) => fails.push([vp, id, `ask ${step}`, p])); }
        const key = `${id}-ask${step}`;
        if (shots && vp === '1280x720' && (step === 1 || !(await page.locator(STEP).count())) && !shotSeen.has(type + step)) { shotSeen.add(type + step); await page.screenshot({ path: `${shots}/${key}.png` }); }
        if (!(await page.locator(STEP).count())) break;
        await page.click(STEP); step++;
      }
      await page.click('main .actions >> text=Reveal answer'); await page.waitForSelector('main.revealed');
      await settle(page);
      if (process.env.DUMP) console.log('DUMP', id, 'reveal', await outline(page));
      const m = await measure(page, true); counts[vp].screens++;
      if (m.problems.length) { counts[vp].failed++; m.problems.forEach((p) => fails.push([vp, id, 'reveal', p])); }
      if (shots && vp === '1280x720' && !shotSeen.has(type + 'R')) { shotSeen.add(type + 'R'); await page.screenshot({ path: `${shots}/${id}-reveal.png` }); }
      await page.click('main .actions >> text=Next →'); await page.waitForSelector('main.intro, main.question, main.end, main.outro');
    }
    await page.close();
  }
  await browser.close();
  for (const f of fails) console.log(f.join(' | '));
  console.log('--- per viewport (screens failed / screens):');
  for (const [vp, c] of Object.entries(counts)) console.log(`${vp}: ${c.failed}/${c.screens}`);
  console.log('problems:', fails.length);
  process.exit(fails.length ? 1 : 0);
})();

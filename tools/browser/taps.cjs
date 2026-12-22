// Tap-to-answer and Back checks on engine-test. node taps.cjs [base]
const { chromium } = require('playwright');
const base = process.argv[2] || (process.env.BASE || 'http://localhost:8790') + '/?all';
const errs = []; const ok = (c, m) => { if (!c) errs.push(m); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push('pageerror ' + e));
  await page.goto(base);
  const go = async (ids, roundOf) => {
    await page.evaluate(async ([ids]) => {
      const { load } = await import('/vendor/js-yaml.mjs'); const { pickGame } = await import('/js/game.js');
      const q = load(await (await fetch('/quizzes/engine-test/quiz.yaml')).text()); q.id = 'engine-test';
      let rid; for (let n = 1; n < 40 && !rid; n++) for (const r of pickGame(q, n, q.questions_per_round ?? 4)) if (r.questionIds.includes(ids[0])) rid = r.roundId;
      localStorage.setItem('tq:game:v2', JSON.stringify({ quizId: 'engine-test', gameNo: 1, rounds: [{ roundId: rid, questionIds: ids }], pos: { r: 0, q: 0, phase: 'ask', step: 1 } }));
    }, [ids]);
    await page.reload(); await page.waitForSelector('main.question');
  };
  const pos = () => page.evaluate(() => JSON.parse(localStorage.getItem('tq:game:v2')).pos);
  // Place three: cycle letters, refresh keeps them, the reveal marks pins.
  await go(['fake-place-1']);
  const pin = (i) => page.locator('svg.timeline g.pin').nth(i);
  await pin(0).click(); await pin(0).click(); await pin(1).click();
  ok(JSON.stringify((await pos()).sel) === '[2,1]', `place picks ${JSON.stringify((await pos()).sel)}`);
  ok((await page.locator('svg.timeline .pickmark').allTextContents()).join('') === 'BA', 'place pick marks');
  await page.reload(); await page.waitForSelector('main.question');
  ok((await page.locator('svg.timeline .pickmark').count()) === 2, 'place picks survive refresh');
  for (let k = 0; k < 3; k++) await pin(2).click();  // A, B, C
  await pin(2).click(); ok(!(await pos()).sel[2], 'fourth tap clears the pin');
  await page.click('text=Reveal answer');
  ok((await page.locator('svg.timeline g.pin.right, svg.timeline g.pin.wrong').count()) >= 2, 'reveal marks picked pins');
  ok(/Your picks: \d of 3 right/.test(await page.innerText('main')), 'place verdict');
  await page.click('text=← Back'); ok((await pos()).phase === 'ask' && (await pos()).sel?.[0] === 2, 'back from reveal keeps place picks');
  // Order: tap in order, clear from a numbered item, refresh, reveal badges.
  await go(['fake-order-1']);
  const items = page.locator('main ol.options > li');
  await items.nth(2).click(); await items.nth(0).click(); await items.nth(3).click();
  ok(JSON.stringify((await pos()).sel) === '[2,0,3]', `order seq ${JSON.stringify((await pos()).sel)}`);
  await items.nth(0).click(); ok(JSON.stringify((await pos()).sel) === '[2]', 'tap on a numbered item clears it and later ones');
  await items.nth(1).click(); await page.reload(); await page.waitForSelector('main.question');
  ok((await page.locator('main .badge').allTextContents()).join('') === '21', 'order badges survive refresh');
  await page.click('text=Reveal answer');
  ok((await page.locator('main .badge.ok, main .badge.bad').count()) === 2 && /Your order/.test(await page.innerText('main')), 'order reveal marks places');
  // Picture order.
  await go(['fake-picorder-1']); await page.locator('main .piccard').nth(1).click();
  ok((await page.locator('main .piccard .badge').textContent()) === '1', 'picture order badge');
  // Classic timeline pick still works.
  await go(['fake-timeline-1']); await page.locator('main .pinbtn').nth(1).click();
  ok((await pos()).sel === 1, 'classic timeline pick');
  // Back: steps, reveal, previous question's reveal at its stop step, round intro.
  await go(['fake-mystery-1', 'fake-mystery-2']);
  await page.click('text=Next clue'); await page.click('text=Next clue'); await page.click('text=Reveal answer');
  await page.click('text=Next →'); ok((await pos()).q === 1, 'next moves on');
  await page.click('text=Next clue'); await page.click('text=← Back'); ok((await pos()).step === 1, 'back one step');
  await page.click('text=← Back'); let p = await pos(); ok(p.q === 0 && p.phase === 'reveal' && p.step === 3, `back to previous reveal at its step ${JSON.stringify(p)}`);
  await page.reload(); await page.waitForSelector('main.revealed'); ok(/Stopped at clue 3/.test(await page.innerText('main')), 'refresh keeps back position');
  await page.click('text=← Back'); p = await pos(); ok(p.phase === 'ask' && p.step === 3, 'reveal back to its ask step');
  await page.click('text=← Back'); await page.click('text=← Back'); await page.click('text=← Back');
  ok((await pos()).phase === 'intro' && (await page.locator('main.intro').count()) === 1, 'first question goes back to round intro');
  await b.close();
  console.log(errs.length ? errs.join('\n') : 'taps: all checks passed');
  process.exit(errs.length ? 1 : 0);
})();

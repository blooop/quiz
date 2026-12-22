// One screenshot of one question: node probe.cjs <quiz> <question id> <w>x<h> [ask|reveal|stepN] [js expression]
const { chromium } = require('playwright');
const [quiz, id, vp, state, expr] = process.argv.slice(2);
(async () => {
  const [w, hh] = vp.split('x').map(Number);
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const page = await b.newPage({ viewport: { width: w, height: hh } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto((process.env.BASE || 'http://localhost:8790') + '/?all');
  await page.evaluate(async ([quiz, id, st]) => {
    const { load } = await import('/vendor/js-yaml.mjs'); const { pickGame } = await import('/js/game.js');
    const q = load(await (await fetch(`/quizzes/${quiz}/quiz.yaml`)).text()); q.id = quiz;
    let rid; for (let n = 1; n < 40 && !rid; n++) for (const r of pickGame(q, n, q.questions_per_round ?? 4)) if (r.questionIds.includes(id)) rid = r.roundId;
    localStorage.setItem('tq:game:v2', JSON.stringify({ quizId: quiz, gameNo: 1, rounds: [{ roundId: rid, questionIds: [id] }], pos: { r: 0, q: 0, phase: st === 'reveal' ? 'reveal' : 'ask', step: st && st.startsWith('step') ? +st.slice(4) : 1 } })); }, [quiz, id, state]);
  await page.reload(); await page.waitForSelector('main.question'); await page.waitForTimeout(600);
  if (expr) console.log(await page.evaluate(expr));
  await page.screenshot({ path: `${process.env.OUT || '.'}/${id}-${state || 'ask'}-${vp}.png` });
  await b.close();
})();

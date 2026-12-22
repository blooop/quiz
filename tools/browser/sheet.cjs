// contact sheets of all questions of the pack, reveal and ask, 1280x720
const { chromium } = require('playwright'); const [quiz, out] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const p0 = await b.newPage(); await p0.goto((process.env.BASE || 'http://localhost:8790') + '/?all');
  const list = await p0.evaluate(async (z) => { const { load } = await import('/vendor/js-yaml.mjs'); const q = load(await (await fetch(`/quizzes/${z}/quiz.yaml`)).text()); return q.questions.map((x) => x.id); }, quiz);
  const jobs = list.flatMap((id, i) => ['ask', 'reveal'].map((ph) => ({ id, i, ph })));
  await Promise.all([...Array(5)].map(async () => { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto((process.env.BASE || 'http://localhost:8790') + '/?all');
    for (let j; (j = jobs.shift());) { await p.evaluate(([z, j]) => localStorage.setItem('tq:game:v2', JSON.stringify({ quizId: z, gameNo: 1, rounds: [{ roundId: 'r1', questionIds: [j.id] }], pos: { r: 0, q: 0, phase: j.ph, step: 1 } })), [quiz, j]);
      await p.reload(); await p.waitForSelector('main.question'); await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${String(j.i).padStart(2, '0')}-${j.ph === 'ask' ? 'a' : 'b'}.png` }); } }));
  await b.close(); })();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const run = async (id, two) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => console.log('ERROR', String(e)));
    if (two) await p.route('**/js/game.js', async (r) => { const t = await (await r.fetch()).text(); await r.fulfill({ contentType: 'text/javascript', body: t.replace('return counts.length ? Math.min(...counts) : 0;', 'return 2;') }); });
    await p.goto((process.env.BASE || 'http://localhost:8790') + '/');
    await p.evaluate(async (id) => { const { load } = await import('/vendor/js-yaml.mjs'); const { pickGame } = await import('/js/game.js');
      const q = load(await (await fetch(`/quizzes/${id}/quiz.yaml`)).text()); q.id = id;
      localStorage.clear(); const rounds = pickGame(q, 1, q.questions_per_round ?? 4); const r = rounds.length - 1;
      localStorage.setItem('tq:game:v2', JSON.stringify({ quizId: id, gameNo: 1, rounds, pos: { r, q: rounds[r].questionIds.length - 1, phase: 'reveal', step: 1 } })); }, id);
    await p.reload(); await p.waitForSelector('main.question'); await p.click('text=Next →');
    await p.waitForSelector('main.outro, main.end'); if (await p.$('main.outro')) await p.click('main .actions >> text=Next →');
    await p.waitForSelector('main.end');
    console.log(id, '| end buttons:', await p.$$eval('main.end .actions button', (x) => x.map((e) => e.textContent).join(', ')), '| last-set note:', (await p.textContent('main.end')).includes('last question set'));
    if (two) { await p.click('text=Home'); await p.waitForTimeout(800); console.log('two sets, home:', await p.textContent('li.quiz p.hint'), '| set', await p.inputValue('li.quiz input.num'), await p.textContent('li.quiz button.primary')); } else { await p.click('main.end >> text=Home'); await p.waitForSelector('text=Play again'); console.log('home:', await p.textContent('li.quiz p.hint'), '| set', await p.inputValue('li.quiz input.num'));
      await p.fill('li.quiz input.num', '2'); await p.click('text=Play again'); await p.waitForSelector('main.intro'); console.log('typed 2, starts:', await p.textContent('.topbar .right')); }
  };
  await Promise.all([run('inventions'), run('inventions', true)]); await b.close();
})();

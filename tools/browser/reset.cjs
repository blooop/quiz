const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto((process.env.BASE || 'http://localhost:8790') + '/'); await p.waitForSelector('li.quiz');
  await p.click('li.quiz button.primary'); await p.waitForSelector('main.intro');
  await p.evaluate(() => { localStorage.setItem('tq:next:inventions', '2'); localStorage.setItem('other', 'x'); });
  const keys = () => p.evaluate(() => Object.keys(localStorage).sort().join());
  await p.reload(); await p.click('text=Home').catch(() => {}); await p.waitForSelector('p.resume');
  console.log('before:', await keys());
  p.once('dialog', (d) => d.dismiss()); await p.click('text=Reset this device');
  console.log('cancel:', await keys(), '| resume shown:', !!(await p.$('p.resume')));
  p.once('dialog', (d) => d.accept()); await p.click('text=Reset this device'); await p.waitForTimeout(800);
  console.log('accept:', await keys(), '| resume shown:', !!(await p.$('p.resume')), '| home:', !!(await p.$('li.quiz')), '| played hint:', (await p.textContent('li.quiz p.hint')).includes('played'), '| errors:', errs.length ? errs : 'none');
  await p.screenshot({ path: (process.env.OUT || '.') + '/reset.png', fullPage: true });
  await b.close();
})();

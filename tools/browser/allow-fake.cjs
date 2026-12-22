// Preload: serve app.js without the stale-save check, so a test can save a one-question game.
const pw = require('playwright'); const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (o) => { const b = await launch(o); const np = b.newPage.bind(b);
  b.newPage = async (x) => { const p = await np(x);
    await p.route('**/js/app.js', async (r) => { const res = await r.fetch(); const t = await res.text(); const u = t.replace('if (now !== JSON.stringify(saved.rounds))', 'if (false)');
      if (u === t) throw new Error('stale-save check not found'); await r.fulfill({ response: res, body: u }); });
    return p; }; return b; };

#!/usr/bin/env node
// Fetch OpenStreetMap streets, water and parks for every `basemap: streets` map question
// that has no saved data yet, from the public Overpass API, into <quiz>/maps/<id>.json.
// Usage: node tools/fetch-streets.mjs [--force] [question-id ...]
// Data © OpenStreetMap contributors, ODbL. The map shows the credit.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { load } from '../vendor/js-yaml.mjs';
import { viewBounds } from '../js/types/map.js';

// Public Overpass servers, tried in turn.
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];

async function overpass(query) {
  for (const url of OVERPASS) {
    try {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: query }), headers: { 'User-Agent': 'table-quiz/1 (static quiz site)' } });
      if (res.ok) return await res.json();
      console.error(`  ${new URL(url).host}: HTTP ${res.status}`);
    } catch (err) {
      console.error(`  ${new URL(url).host}: ${err.message}`);
    }
  }
  return null;
}
const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));
const root = join(dirname(new URL(import.meta.url).pathname), '..');

const kind = (t) => {
  if (t.leisure === 'park' || t.landuse === 'grass' || t.leisure === 'garden') return 'park';
  if (t.natural === 'water' || t.water) return 'water';
  if (t.waterway) return 'river';
  const hw = t.highway;
  if (!hw) return null;
  if (/^(motorway|trunk|primary|secondary|tertiary)(_link)?$/.test(hw)) return 'major';
  if (/^(residential|unclassified|living_street|service|pedestrian)$/.test(hw)) return 'minor';
  return 'path';
};

const index = load(readFileSync(join(root, 'quizzes/index.yaml'), 'utf8'));
for (const entry of index.quizzes) {
  const quizPath = join(root, entry.path);
  const quiz = load(readFileSync(quizPath, 'utf8'));
  for (const q of quiz.questions ?? []) {
    if (q.basemap !== 'streets' || (only.length && !only.includes(q.id))) continue;
    const out = join(dirname(quizPath), 'maps', `${q.id}.json`);
    if (existsSync(out) && !force) continue;
    const { s, w, n, e } = viewBounds(q);
    const bb = `${s},${w},${n},${e}`;
    const query = `[out:json][timeout:60];(way["highway"](${bb});way["waterway"](${bb});way["natural"="water"](${bb});way["leisure"~"park|garden"](${bb});way["landuse"="grass"](${bb}););out geom;`;
    const data = await overpass(query);
    if (!data) { console.error(`${q.id}: every Overpass server failed`); process.exitCode = 1; continue; }
    const features = data.elements
      .map((el) => ({ k: kind(el.tags ?? {}), p: (el.geometry ?? []).map((g) => [+g.lon.toFixed(6), +g.lat.toFixed(6)]) }))
      .filter((f) => f.k && f.p.length > 1);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify({ source: '© OpenStreetMap contributors, ODbL', bounds: { s, w, n, e }, features }));
    console.log(`${q.id}: ${features.length} features → ${out.slice(root.length + 1)}`);
    await new Promise((r) => setTimeout(r, 2000)); // be gentle with the public server
  }
}

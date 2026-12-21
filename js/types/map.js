import { h, pickState, pinRow, svgClass, LETTERS } from '../dom.js';
import { s } from '../svg.js';

// A map with numbered pins and no place names, in a fixed 16:9 box.
// Variant "grid square": `grid: [cols, rows]`, an `answer: {lat, lon}` (optional `name`) and
// no pins. The map draws a lettered (columns A…) and numbered (rows 1…) grid over the whole
// view; players write a square such as C4. 3 points for the square, 2 for one next to it
// (diagonals count), 1 for two away. A grid map needs a `region`, so the view does not
// centre on the answer.
// basemap 'outline' (default): Natural Earth 1:50m land, public domain, works offline.
// basemap 'streets': OpenStreetMap streets, water and parks for this question, fetched once
//   by tools/fetch-streets.mjs into <quiz>/maps/<question id>.json; drawn here with no labels.
const ASPECT = 16 / 9;
const streetCache = new Map(); // url -> data or promise

let land = null;     // { rings: [[[lon, lat], ...], ...] } once loaded
let loading = null;  // the pending download
const loadLand = () => (loading ??= fetch('assets/land.json').then((r) => r.json()).then((d) => { land = d; }));

// Projections into SVG units (y grows downwards).
function outlineProj(midLat) {
  const k = Math.cos((midLat * Math.PI) / 180); // equirectangular, squashed at the middle latitude
  return { fwd: (lon, lat) => [lon * k, -lat] };
}
function mercator(z) {
  const n = 256 * 2 ** z;
  return {
    n,
    fwd: (lon, lat) => {
      const r = (lat * Math.PI) / 180;
      return [((lon + 180) / 360) * n, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n];
    },
  };
}

// Lon/lat box around the pins, or the question's region.
function lonLatBox(q, streets) {
  if (q.region) return q.region; // [lonMin, latMin, lonMax, latMax]
  const lons = q.pins.map((p) => p.lon), lats = q.pins.map((p) => p.lat);
  const minPad = streets ? 0.002 : 4;
  const padLon = Math.max(minPad, (Math.max(...lons) - Math.min(...lons)) * 0.3);
  const padLat = Math.max(minPad * 0.7, (Math.max(...lats) - Math.min(...lats)) * 0.3);
  return [Math.min(...lons) - padLon, Math.min(...lats) - padLat, Math.max(...lons) + padLon, Math.max(...lats) + padLat];
}

// Grow a projected box to 16:9 around its centre.
function fit([x0, y0, x1, y1]) {
  let w = x1 - x0, hgt = y1 - y0;
  if (w / hgt < ASPECT) w = hgt * ASPECT; else hgt = w / ASPECT;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return [cx - w / 2, cy - hgt / 2, w, hgt];
}

// The projection and the 16:9 view box, in SVG units. Shared with tools/fetch-streets.mjs.
export function view(q) {
  const streets = q.basemap === 'streets';
  const [lon0, lat0, lon1, lat1] = lonLatBox(q, streets);
  const proj = streets
    ? mercator(Math.min(18, Math.max(1, Math.floor(Math.log2((1000 * 360) / (256 * (lon1 - lon0)))))))
    : outlineProj((lat0 + lat1) / 2);
  const [ax, ay] = proj.fwd(lon0, lat1), [bx, by] = proj.fwd(lon1, lat0);
  return { proj, box: fit([ax, ay, bx, by]) };
}

// The lon/lat bounds of the view box (streets only: mercator can be inverted).
export function viewBounds(q) {
  const { proj, box: [vx, vy, vw, vh] } = view(q);
  const inv = (x, y) => [(x / proj.n) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / proj.n))) * 180) / Math.PI];
  const [w, n] = inv(vx, vy), [e, s2] = inv(vx + vw, vy + vh);
  return { s: s2, w, n, e };
}

// ---------- grid square ----------
const isGrid = (q) => q.grid != null;

// The answer's square as [col, row] (0-based), and how close it sits to a grid line (0–0.5 of a cell).
export function gridCell(q) {
  const { proj, box: [vx, vy, vw, vh] } = view(q);
  const [x, y] = proj.fwd(q.answer.lon, q.answer.lat);
  const [cols, rows] = q.grid;
  const fx = ((x - vx) / vw) * cols, fy = ((y - vy) / vh) * rows;
  const col = Math.floor(fx), row = Math.floor(fy);
  const margin = Math.min(fx - col, col + 1 - fx, fy - row, row + 1 - fy);
  return { col, row, margin, inside: col >= 0 && col < cols && row >= 0 && row < rows };
}
export const squareName = (col, row) => `${LETTERS[col]}${row + 1}`;
export function parseSquare(text) {
  const m = /^\s*([A-Ja-j])\s*(\d{1,2})\s*$/.exec(String(text ?? ''));
  return m ? [LETTERS.indexOf(m[1].toUpperCase()), Number(m[2]) - 1] : null;
}
// Points for a written square: 3 for the square, 2 next to it (diagonals count), 1 two away.
export function gridPoints(guessSquare, answerSquare) {
  const g = parseSquare(guessSquare), a = parseSquare(answerSquare);
  if (!g || !a) return 0;
  const d = Math.max(Math.abs(g[0] - a[0]), Math.abs(g[1] - a[1]));
  return Math.max(0, 3 - d);
}
export const gridAnswer = (q) => { const c = gridCell(q); return squareName(c.col, c.row); };

function drawGrid(q, ctx, body, box) {
  const [vx, vy, vw, vh] = box;
  const [cols, rows] = q.grid;
  const cw = vw / cols, ch = vh / rows;
  const fs = Math.min(cw, ch) * 0.28;
  const g = s('g', { class: 'grid' });
  if (ctx.revealed) {
    const a = gridCell(q);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const pts = Math.max(0, 3 - Math.max(Math.abs(c - a.col), Math.abs(r - a.row)));
      if (!pts) continue;
      g.append(s('rect', { x: vx + c * cw, y: vy + r * ch, width: cw, height: ch, class: `band band-${pts}` }),
        s('text', { x: vx + (c + 0.85) * cw, y: vy + (r + 0.85) * ch, class: 'bandlabel', style: `font-size:${fs * 0.8}px` }, String(pts)));
    }
  }
  for (let c = 1; c < cols; c++) g.append(s('line', { x1: vx + c * cw, y1: vy, x2: vx + c * cw, y2: vy + vh, class: 'gridline' }));
  for (let r = 1; r < rows; r++) g.append(s('line', { x1: vx, y1: vy + r * ch, x2: vx + vw, y2: vy + r * ch, class: 'gridline' }));
  // Square names in the top-left corner of every square, so that no one has to count.
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++)
    g.append(s('text', { x: vx + c * cw + fs * 0.35, y: vy + r * ch + fs * 1.05, class: 'gridlabel', style: `font-size:${fs}px` }, squareName(c, r)));
  if (ctx.revealed) {
    const [x, y] = view(q).proj.fwd(q.answer.lon, q.answer.lat);
    const rr = vw / 70;
    g.append(s('circle', { cx: x, cy: y, r: rr, class: 'place' }));
    if (q.answer.name) g.append(s('text', { x, y: y + rr + fs, class: 'placelabel', style: `font-size:${fs * 0.9}px` }, q.answer.name));
  }
  body.append(g);
}

const streetsUrl = (base, q) => `${base}maps/${q.id}.json`;

function drawStreets(data, proj, body) {
  const path = (pts, closed) => 'M' + pts.map(([lon, lat]) => proj.fwd(lon, lat).map((v) => v.toFixed(1)).join(' ')).join('L') + (closed ? 'Z' : '');
  const groups = { park: '', water: '', river: '', major: '', minor: '', path: '' };
  for (const f of data.features) groups[f.k] += path(f.p, f.k === 'park' || f.k === 'water');
  for (const [k, d] of Object.entries(groups)) if (d) body.append(s('path', { d, class: `st-${k}` }));
}

function draw(q, ctx, svg, base) {
  const { revealed } = ctx;
  const streets = q.basemap === 'streets';
  const { proj, box: [vx, vy, vw, vh] } = view(q);
  const clipId = `clip-${Math.random().toString(36).slice(2)}`;
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  const body = s('g', { 'clip-path': `url(#${clipId})` });
  svg.replaceChildren(s('defs', {}, s('clipPath', { id: clipId }, s('rect', { x: vx, y: vy, width: vw, height: vh }))), body);
  body.append(s('rect', { x: vx, y: vy, width: vw, height: vh, class: streets ? 'tilebg' : 'sea' }));

  if (streets) {
    const data = streetCache.get(streetsUrl(base, q));
    if (data && !(data instanceof Promise)) drawStreets(data, proj, body);
  } else if (land?.rings) {
    let d = '';
    for (const ring of land.rings) {
      let minLon = 180, maxLon = -180, minLat = 90, maxLat = -90;
      for (const [lon, lat] of ring) { minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon); minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat); }
      const [rx0, ry0] = proj.fwd(minLon, maxLat), [rx1, ry1] = proj.fwd(maxLon, minLat);
      if (rx1 < vx || rx0 > vx + vw || ry1 < vy || ry0 > vy + vh) continue;
      d += 'M' + ring.map(([lon, lat]) => proj.fwd(lon, lat).map((v) => v.toFixed(3)).join(' ')).join('L') + 'Z';
    }
    body.append(s('path', { d, class: 'land' }));
  }

  if (isGrid(q)) return drawGrid(q, ctx, body, [vx, vy, vw, vh]);
  const r = vw / 34;
  q.pins.forEach((p, i) => {
    const [x, y] = proj.fwd(p.lon, p.lat);
    const st = pickState(ctx, i, p.name === q.answer);
    body.append(s('g', { class: svgClass('.pin' + st.cls), ...st.attrs },
      st.attrs.onclick ? s('circle', { cx: x, cy: y, r: r * 1.6, class: 'hit' }) : null,
      s('circle', { cx: x, cy: y, r }),
      s('text', { x, y: y + r * 0.38, class: 'pinlabel', style: `font-size:${r * 1.1}px` }, String(i + 1)),
      revealed ? s('text', { x, y: y + r * 2.4, class: 'placelabel', style: `font-size:${r * 0.9}px` }, p.name) : null));
  });
}

export default {
  label: (q) => (q && isGrid(q) ? 'Grid map' : 'Map'),
  how: (q) => (q && isGrid(q)
    ? 'Write the square, for example C4. The right square scores 3, a square next to it 2, two away 1.'
    : 'Which pin is it? Hold up the number of fingers for the pin.'),
  validate(q) {
    const e = [];
    if (isGrid(q)) validateGrid(q, e);
    else if (!Array.isArray(q.pins) || q.pins.length < 2 || q.pins.some((p) => !p.name || typeof p.lat !== 'number' || typeof p.lon !== 'number'))
      e.push('needs 2 or more pins: [{name, lat, lon}]');
    else if (!q.pins.some((p) => p.name === q.answer)) e.push('answer must be the name of one pin');
    if (q.basemap && !['outline', 'streets'].includes(q.basemap)) e.push('basemap must be "outline" or "streets"');
    if (q.region && !(Array.isArray(q.region) && q.region.length === 4)) e.push('region must be [lonMin, latMin, lonMax, latMax]');
    else if (q.region && q.basemap !== 'streets' && (q.region[2] - q.region[0] < 4 || q.region[3] - q.region[1] < 3))
      e.push('region is too small for the 1:50m outline (at least 4° by 3°); set basemap: streets');
    return e;
  },
  hidden: (q) => (isGrid(q) ? [q.answer?.name].filter(Boolean) : [q.answer]),
  render(q, ctx) {
    const svg = s('svg', { class: 'map', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
    const base = ctx.base ?? '';
    draw(q, ctx, svg, base);
    if (q.basemap === 'streets') {
      const url = streetsUrl(base, q);
      if (!streetCache.has(url)) streetCache.set(url, fetch(url).then((r) => r.json()));
      const got = streetCache.get(url);
      if (got instanceof Promise) got.then((d) => { streetCache.set(url, d); draw(q, ctx, svg, base); });
    } else if (!land) loadLand().then(() => draw(q, ctx, svg, base));
    const credit = q.basemap === 'streets' ? 'Map: © OpenStreetMap contributors (ODbL).' : 'Map: Natural Earth, public domain.';
    if (isGrid(q)) {
      const sq = gridAnswer(q);
      return h('div',
        ctx.revealed ? h('p.big.right', `${sq}${q.answer.name ? ` · ${q.answer.name}` : ''}`) : null,
        h('div.figure', svg, h('p.credit', credit)),
        ctx.revealed
          ? h('div', gridTable(sq), h('p.hint', 'Right for the pass mark: 3 points. The other points are bonus.'))
          : h('p.hint', 'Write a square, for example C4.'));
    }
    const answer = q.pins.findIndex((p) => p.name === q.answer);
    return h('div.figure', svg, pinRow(ctx, q.pins.length, answer), h('p.credit', credit));
  },
  pick: (q) => (isGrid(q) ? null : { n: q.pins.length, answer: q.pins.findIndex((p) => p.name === q.answer) }),
  answerText: (q) => (isGrid(q)
    ? `Square ${gridAnswer(q)}${q.answer.name ? ` (${q.answer.name})` : ''}; 2 points next to it, 1 point two away`
    : `Pin ${q.pins.findIndex((p) => p.name === q.answer) + 1}: ${q.answer}`),
  speech: (q) => (isGrid(q)
    ? `${q.prompt} Look at the map. Write a square, for example C 4.`
    : `${q.prompt} Look at the map. Hold up 1 to ${q.pins.length} fingers.`),
};

function gridTable(sq) {
  return h('table.calib.bands',
    h('thead', h('tr', h('th', 'Points'), h('th', 'Your square'))),
    h('tbody',
      h('tr.best', h('td', '3'), h('td', sq)),
      h('tr', h('td', '2'), h('td', `next to ${sq} (diagonals count)`)),
      h('tr', h('td', '1'), h('td', `two squares from ${sq}`))));
}

function validateGrid(q, e) {
  const [cols, rows] = Array.isArray(q.grid) ? q.grid : [];
  if (!(Array.isArray(q.grid) && q.grid.length === 2 && Number.isInteger(cols) && Number.isInteger(rows) && cols >= 3 && cols <= 10 && rows >= 3 && rows <= 10))
    e.push('grid must be [cols, rows], each a whole number from 3 to 10');
  if (q.pins != null) e.push('a grid map has no pins');
  if (!(q.answer && typeof q.answer === 'object' && typeof q.answer.lat === 'number' && typeof q.answer.lon === 'number'))
    e.push('a grid map needs answer: {lat, lon} (and an optional name)');
  if (!(Array.isArray(q.region) && q.region.length === 4)) e.push('a grid map needs a region, so that the map does not centre on the answer');
  if (e.length) return;
  const c = gridCell(q);
  if (!c.inside) e.push('the answer is outside the map');
  else if (c.margin < 0.1) e.push(`the answer sits on a grid line (${squareName(c.col, c.row)}): move the region or change the grid`);
}

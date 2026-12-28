import { h, pickState, pinRow, svgClass, LETTERS } from '../dom.js';
import { s } from '../svg.js';
import { shuffled } from '../rng.js';

// A map with numbered pins and no place names, in a fixed 16:9 box.
// Variant "grid square": `grid: [cols, rows]`, an `answer: {lat, lon}` (optional `name`) and
// no pins. The map draws a lettered (columns A…) and numbered (rows 1…) grid over the whole
// view; players write a square such as C4. 3 points for the square, 2 for one next to it
// (diagonals count), 1 for two away. A grid map needs a `region`, so the view does not
// centre on the answer.
// basemap 'outline' (default): Natural Earth 1:50m land with the country borders of today,
//   public domain, works offline. A silhouette shows no borders.
// basemap 'streets': OpenStreetMap streets, water and parks for this question, fetched once
//   by tools/fetch-streets.mjs into <quiz>/maps/<question id>.json; drawn here with no labels.
const ASPECT = 16 / 9;
const streetCache = new Map(); // url -> data or promise

let land = null;     // { rings: [[[lon, lat], ...], ...] } once loaded
let loading = null;  // the pending download
let borders = null;  // { lines: [[[lon, lat], ...], ...] }: the country borders of today
const getJson = (url) => fetch(url).then((r) => r.json());
// A map without its borders is still usable, so a failed border file does not stop the land.
const loadLand = () => (loading ??= Promise.all([getJson('assets/land.json'), getJson('assets/borders.json').catch(() => null)])
  .then(([l, b]) => { borders = b; land = l; }));
// node (tools/check.mjs, tools/trial.mjs) hands the land data in, so validate can find a silhouette's shape.
export const setLand = (d) => { land = d; };

// ---------- silhouette ----------
// Variant "silhouette": `outline: {lat, lon}`, a point inside one Natural Earth land mass
// (an island or a continent). The map shows that shape alone, on a plain background,
// turned by `rotate` degrees; players name it (written, or `options`). The reveal turns it
// north-up and shows its neighbours.
const isSil = (q) => q?.outline != null;
const inRing = (ring, lon, lat) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const ringArea = (r) => Math.abs(r.reduce((a, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return a + x * y2 - x2 * y; }, 0) / 2);
// The smallest land ring that holds the point (null until the land data is loaded, or off land).
export function ringAt(lon, lat) {
  if (!land?.rings) return null;
  let best = null;
  for (const r of land.rings) if (inRing(r, lon, lat) && (!best || ringArea(r) < ringArea(best))) best = r;
  return best;
}
// The shape's size in km, for the trial sheet.
export function ringSize(ring) {
  const lons = ring.map((p) => p[0]), lats = ring.map((p) => p[1]);
  const mid = (Math.min(...lats) + Math.max(...lats)) / 2;
  return { w: Math.round((Math.max(...lons) - Math.min(...lons)) * 111 * Math.cos((mid * Math.PI) / 180)), h: Math.round((Math.max(...lats) - Math.min(...lats)) * 111) };
}
const silOrder = (q, seed) => shuffled(q.options, `${seed}|${q.id}`);

function drawSilhouette(q, ctx, svg) {
  const ring = ringAt(q.outline.lon, q.outline.lat);
  if (!ring) return;
  const lats = ring.map((p) => p[1]);
  const proj = outlineProj((Math.min(...lats) + Math.max(...lats)) / 2);
  const pts = ring.map(([lon, lat]) => proj.fwd(lon, lat));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const rot = ctx.revealed ? 0 : (q.rotate ?? 0);
  const a = (rot * Math.PI) / 180;
  const turned = pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
  const tx = turned.map((p) => p[0]), ty = turned.map((p) => p[1]);
  const grow = ctx.revealed ? 0.6 : 0.12; // the reveal backs off to show the neighbours
  const bw = Math.max(...tx) - Math.min(...tx), bh = Math.max(...ty) - Math.min(...ty);
  const [vx, vy, vw, vh] = fit([Math.min(...tx) - bw * grow, Math.min(...ty) - bh * grow, Math.max(...tx) + bw * grow, Math.max(...ty) + bh * grow]);
  const d = (list) => 'M' + list.map((p) => p.map((v) => v.toFixed(3)).join(' ')).join('L') + 'Z';
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  svg.replaceChildren(s('rect', { x: vx, y: vy, width: vw, height: vh, class: ctx.revealed ? 'sea' : 'plain' }));
  if (ctx.revealed) {
    let ctxPath = '';
    for (const r of land.rings) {
      if (r === ring) continue;
      const rp = r.map(([lon, lat]) => proj.fwd(lon, lat));
      const rx = rp.map((p) => p[0]), ry = rp.map((p) => p[1]);
      if (Math.max(...rx) < vx || Math.min(...rx) > vx + vw || Math.max(...ry) < vy || Math.min(...ry) > vy + vh) continue;
      ctxPath += d(rp);
    }
    svg.append(s('path', { d: ctxPath, class: 'land' }));
  }
  svg.append(s('path', { d: d(turned), class: 'shape' + (ctx.revealed ? ' found' : '') }));
}

function renderSilhouette(q, ctx) {
  const svg = s('svg', { class: 'map silhouette', role: 'img', 'aria-label': 'The outline of one land mass', preserveAspectRatio: 'xMidYMid meet' });
  drawSilhouette(q, ctx, svg);
  if (!land) loadLand().then(() => drawSilhouette(q, ctx, svg));
  const opts = q.options ? h('ol.options', silOrder(q, ctx.seed).map((o, i) => {
    const st = pickState(ctx, i, o === q.answer);
    return h('li.option' + st.cls, st.attrs, h('span.letter', i + 1), h('span', o));
  })) : null;
  return h('div',
    h('div.figure', svg, h('p.credit', ctx.revealed ? 'Map: Natural Earth, public domain. Shown north-up.' : `Map: Natural Earth, public domain.${q.rotate ? ' The shape may be turned.' : ''}`)),
    opts,
    ctx.revealed ? (q.options ? null : h('p.big.right', q.answer)) : h('p.hint', q.options ? 'Which place has this shape?' : 'Write the name of the place.'));
}

function validateSilhouette(q, e) {
  const o = q.outline;
  if (!(o && typeof o.lat === 'number' && typeof o.lon === 'number')) return void e.push('outline must be {lat, lon}: a point inside the land mass');
  if (q.pins != null || q.grid != null) e.push('a silhouette has no pins or grid');
  if (q.rotate != null && typeof q.rotate !== 'number') e.push('rotate must be a number of degrees');
  if (typeof q.answer !== 'string' || !q.answer) e.push('answer must be the name of the place');
  if (q.options != null && !(Array.isArray(q.options) && q.options.length >= 2 && q.options.includes(q.answer))) e.push('options must be 2 or more, and the answer one of them');
  if (land?.rings) {
    const r = ringAt(o.lon, o.lat);
    if (!r) e.push('outline: the point is not on land in the Natural Earth data');
    else if (r.length < 12) e.push('outline: that shape is too small for the 1:50m outline to show');
  }
}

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
    let b = '';
    for (const line of borders?.lines ?? []) {
      const pts = line.map(([lon, lat]) => proj.fwd(lon, lat));
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      if (Math.max(...xs) < vx || Math.min(...xs) > vx + vw || Math.max(...ys) < vy || Math.min(...ys) > vy + vh) continue;
      b += 'M' + pts.map((p) => p.map((v) => v.toFixed(3)).join(' ')).join('L');
    }
    if (b) body.append(s('path', { d: b, class: 'border' }));
  }

  if (isGrid(q)) return drawGrid(q, ctx, body, [vx, vy, vw, vh]);
  // A hollow ring on the place, so the land under it stays visible, and the number in a
  // small badge up and to the right of the ring.
  const r = vw / 60;
  q.pins.forEach((p, i) => {
    const [x, y] = proj.fwd(p.lon, p.lat);
    const st = pickState(ctx, i, p.name === q.answer);
    const bx = x + r * 1.5, by = y - r * 1.5, br = r * 1.05;
    body.append(s('g', { class: svgClass('.pin' + st.cls), ...st.attrs },
      st.attrs.onclick ? s('circle', { cx: x + r * 0.6, cy: y - r * 0.6, r: r * 3, class: 'hit' }) : null,
      s('circle', { cx: x, cy: y, r, class: 'ringedge' }),
      s('circle', { cx: x, cy: y, r, class: 'ring' }),
      s('circle', { cx: x, cy: y, r: r * 0.22, class: 'core' }),
      s('circle', { cx: bx, cy: by, r: br, class: 'badge' }),
      s('text', { x: bx, y: by + br * 0.4, class: 'pinlabel', style: `font-size:${br * 1.15}px` }, String(i + 1)),
      revealed ? s('text', { x, y: y + r * 3, class: 'placelabel', style: `font-size:${vw / 38}px` }, p.name) : null));
  });
}

export default {
  label: (q) => (isSil(q) ? 'Silhouette' : q && isGrid(q) ? 'Grid map' : 'Map'),
  how: (q) => (isSil(q)
    ? (q.options ? 'Which place has this shape? Hold up the number of fingers for your answer.' : 'Which place has this shape? Write its name.')
    : q && isGrid(q)
    ? 'Write the square, for example C4. The right square scores 3, a square next to it 2, two away 1.'
    : 'Which pin is it? Hold up the number of fingers for the pin.'),
  validate(q) {
    const e = [];
    if (isSil(q)) { validateSilhouette(q, e); return e; }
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
  hidden: (q) => (isSil(q) ? [q.answer] : isGrid(q) ? [q.answer?.name].filter(Boolean) : [q.answer]),
  render(q, ctx) {
    if (isSil(q)) return renderSilhouette(q, ctx);
    const svg = s('svg', { class: 'map', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
    const base = ctx.base ?? '';
    draw(q, ctx, svg, base);
    if (q.basemap === 'streets') {
      const url = streetsUrl(base, q);
      if (!streetCache.has(url)) streetCache.set(url, fetch(url).then((r) => r.json()));
      const got = streetCache.get(url);
      if (got instanceof Promise) got.then((d) => { streetCache.set(url, d); draw(q, ctx, svg, base); });
    } else if (!land) loadLand().then(() => draw(q, ctx, svg, base));
    const credit = q.basemap === 'streets' ? 'Map: © OpenStreetMap contributors (ODbL).' : 'Map: Natural Earth, public domain. Country borders are those of today.';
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
  pick: (q, ctx) => (isSil(q) ? (q.options ? { n: q.options.length, answer: silOrder(q, ctx.seed).indexOf(q.answer) } : null) : isGrid(q) ? null : { n: q.pins.length, answer: q.pins.findIndex((p) => p.name === q.answer) }),
  answerText: (q, ctx) => (isSil(q)
    ? (q.options ? `${silOrder(q, ctx.seed).indexOf(q.answer) + 1}. ${q.answer}` : q.answer)
    : isGrid(q)
    ? `Square ${gridAnswer(q)}${q.answer.name ? ` (${q.answer.name})` : ''}; 2 points next to it, 1 point two away`
    : `Pin ${q.pins.findIndex((p) => p.name === q.answer) + 1}: ${q.answer}`),
  speech: (q, ctx) => (isSil(q)
    ? `${q.prompt} Look at the shape.${q.options ? ' ' + silOrder(q, ctx.seed).map((o, i) => `${i + 1}: ${o}.`).join(' ') : ' Write its name.'}`
    : isGrid(q)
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

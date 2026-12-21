import { h, pickState, pinRow, svgClass } from '../dom.js';
import { s } from '../svg.js';

// A map with numbered pins and no place names, in a fixed 16:9 box.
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
  label: 'Map',
  how: 'Which pin is it? Hold up the number of fingers for the pin.',
  validate(q) {
    const e = [];
    if (!Array.isArray(q.pins) || q.pins.length < 2 || q.pins.some((p) => !p.name || typeof p.lat !== 'number' || typeof p.lon !== 'number'))
      e.push('needs 2 or more pins: [{name, lat, lon}]');
    else if (!q.pins.some((p) => p.name === q.answer)) e.push('answer must be the name of one pin');
    if (q.basemap && !['outline', 'streets'].includes(q.basemap)) e.push('basemap must be "outline" or "streets"');
    if (q.region && !(Array.isArray(q.region) && q.region.length === 4)) e.push('region must be [lonMin, latMin, lonMax, latMax]');
    else if (q.region && q.basemap !== 'streets' && (q.region[2] - q.region[0] < 4 || q.region[3] - q.region[1] < 3))
      e.push('region is too small for the 1:50m outline (at least 4° by 3°); set basemap: streets');
    return e;
  },
  hidden: (q) => [q.answer],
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
    const answer = q.pins.findIndex((p) => p.name === q.answer);
    return h('div.figure', svg, pinRow(ctx, q.pins.length, answer), h('p.credit', credit));
  },
  pick: (q) => ({ n: q.pins.length, answer: q.pins.findIndex((p) => p.name === q.answer) }),
  answerText: (q) => `Pin ${q.pins.findIndex((p) => p.name === q.answer) + 1}: ${q.answer}`,
  speech: (q) => `${q.prompt} Look at the map. Hold up 1 to ${q.pins.length} fingers.`,
};

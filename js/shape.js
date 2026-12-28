// Shape preview: every question of one set in its ask state, with the words turned into
// bars and the pictures blurred. It shows the layout and the mix of formats of a pack
// without its content, so a writer can check a secret pack without spoiling it.
// The pure parts (redactText, stripForPreview, shapeFacts, shapeSummary) have no DOM, so
// node can test them; redactDom runs in the browser only.

export const BAR = '▄';

// Every character that is not white space becomes a bar: letters, digits and punctuation.
// Word lengths and line breaks stay, so the layout is true.
export const redactText = (text) => [...String(text ?? '')].map((c) => (/\s/u.test(c) ? c : BAR)).join('');

// Fields that show only on the reveal (or never): never in a preview copy.
const SECRET_TOP = ['answer', 'explanation', 'references', 'source', 'labels', 'label', 'range', 'steps'];
// Fields that are secret at any depth (picture credits, marker notes, pin names).
const SECRET_DEEP = new Set(['credit', 'note', 'name']);
// Display text: turned into bars in the copy before anything renders it.
const TEXT_KEYS = new Set(['prompt', 'clues', 'options', 'items', 'bluffs', 'alt', 'caption', 'label', 'x_title', 'y_title', 'ask', 'unit', 'title']);

function scrub(value, key) {
  if (Array.isArray(value)) return value.map((v) => scrub(v, key));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) if (!SECRET_DEEP.has(k)) out[k] = scrub(v, k);
    return out;
  }
  return typeof value === 'string' && TEXT_KEYS.has(key) ? redactText(value) : value;
}

// A copy of a question that is safe to render in the ask state: the reveal-only fields are
// gone, only the first step of a stepped question is left, and the display text is bars.
// The original question is not changed.
export function stripForPreview(q, type) {
  const copy = JSON.parse(JSON.stringify(q));
  const answer = copy.answer;
  for (const k of SECRET_TOP) delete copy[k];
  const out = {};
  for (const [k, v] of Object.entries(copy)) if (!SECRET_DEEP.has(k)) out[k] = scrub(v, k);
  if (Array.isArray(out.clues)) out.clues = out.clues.slice(0, 1);
  if (Array.isArray(out.zoom_steps)) out.zoom_steps = out.zoom_steps.slice(0, 1);
  // Two types draw the answer in the ask state, so they get a stand-in, never the answer:
  // real-or-bluff lists the real one among the bluffs (bars of the same length), and a grid
  // map works out a square it does not show (the middle of the region).
  if (type === 'bluff') out.answer = redactText(answer);
  if (type === 'map' && out.grid && Array.isArray(out.region)) {
    const [w, s, e, n] = out.region;
    out.answer = { lon: (w + e) / 2, lat: (s + n) / 2 };
  }
  return out;
}

const isPicMystery = (q) => q.reveal != null || q.zoom_steps != null;

// What a question is made of, as counts: words in the prompt, options to pick from, steps
// (clues or picture steps), and the media it shows. Counts only, never content.
export function shapeFacts(q, type) {
  const words = String(q.prompt ?? '').split(/\s+/).filter(Boolean).length;
  const len = (a) => (Array.isArray(a) ? a.length : 0);
  const options = {
    choice: len(q.image_options ?? q.options), mythfact: 2, order: len(q.items), mystery: len(q.options),
    bluff: len(q.bluffs) + 1, timeline: len(q.options) || len(q.events_to_place), map: len(q.pins) || len(q.options),
    flaw: 6, bayes: 5, chart: q.mode === 'next' ? 4 : len(q.options), compare: len(q.markers),
  }[type] ?? 0;
  let steps = 0, stepWord = '';
  if (type === 'mystery') {
    steps = isPicMystery(q) ? (q.zoom_steps ? q.zoom_steps.length : q.reveal_steps ?? 0) + 1 : len(q.clues);
    stepWord = isPicMystery(q) ? 'steps' : 'clues';
  } else if (type === 'fermi' && len(q.steps)) { steps = len(q.steps); stepWord = 'hints'; }
  const media = [];
  const pics = q.image || q.image_options || q.images || (Array.isArray(q.items) && q.items.some((it) => it && typeof it === 'object'));
  if (pics) media.push('picture');
  if (type === 'chart') media.push('chart');
  if (type === 'map') media.push('map');
  if (type === 'timeline') media.push('timeline');
  if ((type === 'mystery' && isPicMystery(q)) || (type === 'compare' && q.mode === 'flicker') || (type === 'chart' && q.mode === 'next')) media.push('animation');
  return { words, options, steps, stepWord, media, visual: media.length > 0 };
}

// "12 words · 4 options · 3 clues · picture, animation"
export function countLine(f) {
  const parts = [`${f.words} word${f.words === 1 ? '' : 's'}`];
  if (f.options) parts.push(`${f.options} options`);
  if (f.steps) parts.push(`${f.steps} ${f.stepWord}`);
  parts.push(f.media.length ? f.media.join(', ') : 'text only');
  return parts.join(' · ');
}

// The set as a whole: how many questions, how many visual, and how many of each format.
// items: [{label, facts}] in play order. byLabel keeps the order of first appearance.
export function shapeSummary(items) {
  const byLabel = new Map();
  for (const it of items) byLabel.set(it.label, (byLabel.get(it.label) ?? 0) + 1);
  return { total: items.length, visual: items.filter((it) => it.facts.visual).length, byLabel };
}

// ---------- browser only ----------

// Fixed UI words that say the format, not the content: they keep their text.
export const KEEP = '.shapehead, .shapenote, .kicker, .how, .actions, button, .letter, .pinbtn, .marker, text.pinlabel';

// Turn every text node under root into bars (except the fixed UI words), hide the alt,
// title and aria-label texts, and mark each picture's box for the grey overlay. Safe to run
// again: bars stay bars.
export function redactDom(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement?.closest(KEEP)) continue;
    const r = redactText(n.data);
    if (r !== n.data) n.data = r;
  }
  for (const el of root.querySelectorAll('[alt], [title], [aria-label]')) {
    if (el.closest('button')) continue;
    for (const a of ['alt', 'title', 'aria-label']) {
      if (!el.hasAttribute(a)) continue;
      const r = redactText(el.getAttribute(a));
      if (r !== el.getAttribute(a)) el.setAttribute(a, r);
    }
  }
  for (const el of root.querySelectorAll('img, canvas, svg.map')) el.parentElement?.classList.add('shade');
}

// Keep root redacted when a type draws again later (a map draws once its land data loads).
export function keepRedacted(root) {
  redactDom(root);
  const obs = new MutationObserver(() => redactDom(root));
  obs.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['alt', 'title', 'aria-label'] });
  return obs;
}

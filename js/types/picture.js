// Picture reveals for `mystery`: a picture that starts zoomed in (zoom), blurred (blur) or
// in big pixels (pixelate) and gets easier one step at a time. The last step shows the
// whole, sharp picture. Steps run like mystery clues: same stop rule, same falling points.
//   image: {src, alt, credit}
//   reveal: zoom (default when zoom_steps is set) | blur | pixelate
//   zoom_steps: [{x, y, scale}, ...]  3–5 crops, tightest first: the centre of the crop as
//     fractions of the picture's width and height, and how many times it is magnified
//   reveal_steps: 3–5             blur and pixelate: the number of steps before the sharp one
import { h } from '../dom.js';
import { reducedMotion, replayButton, afterPaint } from '../anim.js';

export const REVEALS = ['zoom', 'blur', 'pixelate'];
export const isPictureMystery = (q) => q != null && (q.reveal != null || q.zoom_steps != null);
export const revealMode = (q) => q.reveal ?? 'zoom';
// Steps before the whole picture, and all steps (the whole picture is the last).
const hardSteps = (q) => (revealMode(q) === 'zoom' ? q.zoom_steps.length : q.reveal_steps);
export const pictureStepCount = (q) => hardSteps(q) + 1;

export function validatePicture(q, e) {
  if (!q.image) e.push('a picture mystery needs an image: {src, alt, credit}');
  if (!REVEALS.includes(revealMode(q))) return void e.push(`reveal must be one of: ${REVEALS.join(', ')}`);
  if (q.clues != null) e.push('a picture mystery has no clues: the picture steps are its clues');
  if (revealMode(q) === 'zoom') {
    const z = q.zoom_steps;
    if (q.reveal_steps != null) e.push('a zoom has zoom_steps, not reveal_steps');
    if (!Array.isArray(z) || z.length < 3 || z.length > 5) return void e.push('zoom_steps must be 3 to 5 crops: [{x, y, scale}], tightest first');
    z.forEach((c, i) => {
      if (!(c && [c.x, c.y].every((v) => typeof v === 'number' && v >= 0 && v <= 1))) e.push(`zoom step ${i + 1}: x and y must be fractions of the picture, from 0 to 1`);
      if (!(typeof c?.scale === 'number' && c.scale > 1 && c.scale <= 20)) e.push(`zoom step ${i + 1}: scale must be above 1 (the whole picture) and at most 20`);
    });
    if (z.some((c, i) => i && !(c?.scale < z[i - 1]?.scale))) e.push('zoom_steps must run tightest first: each scale smaller than the one before');
  } else {
    if (q.zoom_steps != null) e.push(`a ${revealMode(q)} reveal has reveal_steps, not zoom_steps`);
    if (!(Number.isInteger(q.reveal_steps) && q.reveal_steps >= 3 && q.reveal_steps <= 5)) e.push('reveal_steps must be a whole number from 3 to 5 (the sharp picture comes after them)');
  }
}

// ---------- the look of each step (stage 0 is the hardest; the last stage is the whole picture) ----------

// A zoom crop as a CSS transform of a picture that fills its box. The crop stays inside the picture.
export function zoomTransform(q, stage) {
  const c = q.zoom_steps[stage];
  if (!c) return 'none';
  const half = 1 / (2 * c.scale);
  const cx = Math.min(1 - half, Math.max(half, c.x)), cy = Math.min(1 - half, Math.max(half, c.y));
  return `scale(${c.scale}) translate(${((0.5 - cx) * 100).toFixed(3)}%, ${((0.5 - cy) * 100).toFixed(3)}%)`;
}
// Blur as a share of the picture's width (cqw: 1% of the box), heavy at first.
export function blurAmount(q, stage) {
  const n = q.reveal_steps;
  return stage >= n ? 0 : 4 * ((n - stage) / n) ** 1.3;
}
// Pixel blocks across the picture: 8 at first, 64 at the last step before the sharp picture.
export function pixelBlocks(q, stage) {
  const n = q.reveal_steps;
  return stage >= n ? Infinity : Math.round(8 * 8 ** (stage / (n - 1)));
}

// ---------- drawing ----------

const lastStage = new Map(); // question id -> the stage on screen, so a step animates from the last one
const aspects = new Map();   // image url -> width / height, so a re-render keeps its size

function sizeBox(box, url, img) {
  const set = (ar) => { box.style.setProperty('--ar', String(ar)); };
  if (aspects.has(url)) set(aspects.get(url));
  img.addEventListener('load', () => { const ar = img.naturalWidth / img.naturalHeight; if (ar) { aspects.set(url, ar); set(ar); } }, { once: true });
}

// The picture at a stage. A step forward animates from the stage before (never backwards,
// so a replayed question never flashes the whole picture).
export function pictureFigure(q, ctx) {
  const N = pictureStepCount(q);
  const stage = ctx.revealed ? N - 1 : ctx.step - 1;
  const prev = lastStage.get(q.id);
  const from = prev != null && prev < stage ? prev : null;
  lastStage.set(q.id, stage);
  const replayFrom = ctx.revealed ? Math.min(ctx.step - 1, N - 1) : stage - 1;
  const url = (ctx.base ?? '') + q.image.src;
  const mode = revealMode(q);
  const img = h('img', { src: url, alt: q.image.alt, draggable: 'false' });
  const box = h(`div.revealbox.${mode}`, img);
  sizeBox(box, url, img);
  let play;

  if (mode === 'pixelate') {
    const canvas = h('canvas', { role: 'img', 'aria-label': q.image.alt });
    box.replaceChildren(canvas);
    let raf = null;
    const draw = (blocks) => {
      if (!img.naturalWidth) return;
      const w = Math.min(1600, img.naturalWidth), hh = Math.round((w * img.naturalHeight) / img.naturalWidth);
      if (canvas.width !== w) { canvas.width = w; canvas.height = hh; }
      const c = canvas.getContext('2d');
      if (!Number.isFinite(blocks)) { c.imageSmoothingEnabled = true; c.drawImage(img, 0, 0, w, hh); return; }
      const bw = Math.max(1, Math.round(blocks)), bh = Math.max(1, Math.round((blocks * hh) / w));
      const small = document.createElement('canvas');
      small.width = bw; small.height = bh;
      const sc = small.getContext('2d');
      sc.imageSmoothingEnabled = true;
      sc.drawImage(img, 0, 0, bw, bh);
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, w, hh);
      c.drawImage(small, 0, 0, w, hh);
    };
    // Step the block count up over a second (geometric, so each frame is a visible change).
    const run = (a, b) => {
      cancelAnimationFrame(raf);
      const A = pixelBlocks(q, a), B = pixelBlocks(q, b);
      if (reducedMotion() || a == null || a >= b) return draw(B);
      const end = Number.isFinite(B) ? B : Math.max(160, A * 4);
      const t0 = performance.now();
      const tick = (t) => {
        const f = Math.min(1, (t - t0) / 1000);
        if (f >= 1) return draw(B);
        draw(A * (end / A) ** f);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const go = () => run(from, stage);
    if (img.complete && img.naturalWidth) afterPaint(go); else img.addEventListener('load', go, { once: true });
    play = () => run(replayFrom, stage);
  } else {
    const apply = (s) => {
      if (mode === 'zoom') img.style.transform = zoomTransform(q, s);
      else img.style.filter = blurAmount(q, s) ? `blur(${blurAmount(q, s).toFixed(2)}cqw)` : 'none';
    };
    const animate = (a, b) => {
      img.style.transition = 'none';
      apply(a);
      void img.getBoundingClientRect();
      afterPaint(() => { img.style.transition = ''; apply(b); });
    };
    if (from != null && !reducedMotion()) animate(from, stage); else apply(stage);
    play = () => animate(replayFrom, stage);
  }

  const canReplay = replayFrom >= 0 && replayFrom < stage;
  return h('figure.picreveal', box,
    h('div.figfoot',
      canReplay ? replayButton(play) : null,
      h('figcaption', ctx.revealed ? q.image.credit : 'Picture credit shows with the answer.')));
}

const VERB = { zoom: 'Zoom out', blur: 'Sharpen', pixelate: 'Sharpen' };
export const pictureStepLabel = (q) => VERB[revealMode(q)];
export const pictureLabel = (q) => ({ zoom: 'Zoom out', blur: 'Blurred picture', pixelate: 'Pixel picture' })[revealMode(q)];

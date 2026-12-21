// Motion helpers for the visual formats. Every animation shows its end state when the
// device asks for reduced motion, and the host can replay it with a "Play again" button.
import { h } from './dom.js';

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const replayButton = (onclick, label = 'Play again') =>
  reducedMotion() ? null : h('button.secondary.replay', { type: 'button', onclick }, label);

// Run a CSS animation again: take its class off, force a layout, put it back.
export function restart(el, cls) {
  el.classList.remove(cls);
  void el.getBoundingClientRect();
  el.classList.add(cls);
}

// Two frames later: the element is in the document and its first style has applied, so a
// change of style now runs its CSS transition.
export const afterPaint = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

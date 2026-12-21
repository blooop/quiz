// h('div.class', {attr}, ...children): a tiny element builder. Text is always set as text.
export function h(spec, attrs, ...children) {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    children.unshift(attrs);
    attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const LETTERS = 'ABCDEFGHIJ';

// Tap-to-select. Option i's state as a class suffix for h() ('.pick.selected', '.wrong', ...)
// and, before the reveal, the attributes that make it a button. ctx.selected is the picked
// option (or null); ctx.onSelect(i) picks, moves or clears it. The host sheet passes neither.
export function pickState(ctx, i, right) {
  const sel = ctx.selected === i;
  if (ctx.revealed) return { cls: right ? '.right' : sel ? '.wrong' : '.dim', attrs: {} };
  if (!ctx.onSelect) return { cls: '', attrs: {} };
  const go = () => ctx.onSelect(i);
  return {
    cls: '.pick' + (sel ? '.selected' : ''),
    attrs: {
      role: 'button', tabindex: 0, 'aria-pressed': String(sel), onclick: go,
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(); } },
    },
  };
}

// The same state as a class list for an SVG element.
export const svgClass = (cls) => cls.split('.').filter(Boolean).join(' ');

// A row of numbered buttons for pins (timeline, map): big touch targets beside a small figure.
export function pinRow(ctx, n, answer) {
  if (!ctx.onSelect || (ctx.revealed && ctx.selected == null)) return null;
  return h('ol.pinrow', { 'aria-label': 'Pick a pin' }, Array.from({ length: n }, (_, i) => {
    const st = pickState(ctx, i, i === answer);
    return h('li.pinbtn' + st.cls, st.attrs, String(i + 1));
  }));
}

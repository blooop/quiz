import { h, pickState } from '../dom.js';

// "How sure are you?": a two-way answer plus a level from 50% (a pure guess) to 100%
// (certain), after the BIT "are you well calibrated?" survey. Shared by `mythfact` (MYTH or
// FACT, the bonus on top of the pass mark) and `confidence` (TRUE or FALSE, its own round).
// The points come from a quadratic (Brier) scoring rule, so the best plan is to say exactly
// how sure you are.
export const LEVELS = [50, 60, 70, 80, 90, 100];

// Points for one answer: 20 × (0.25 − (1 − p)²) when right, 20 × (0.25 − p²) when wrong.
// 50% scores 0 either way; 100% scores +5 when right and −15 when wrong.
export function confidencePoints(level, right) {
  const p = level / 100;
  return Math.round(20 * (0.25 - (right ? (1 - p) ** 2 : p ** 2)));
}

// A points number as shown: +3, 0, −15 (a real minus sign).
export const signed = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));

// A tap pick is one of 12 cells: row 0 (the first word) 50…100, then row 1 50…100.
export const CELLS = 2 * LEVELS.length;
export const cell = (i) => ({ row: i < LEVELS.length ? 0 : 1, level: LEVELS[i % LEVELS.length] });

// The 2×6 tap grid; words are the two row labels, for example ['MYTH', 'FACT'].
export function chooser(ctx, words) {
  const row = (r) => h('div.confrow',
    h('span.conflabel', words[r]),
    ...LEVELS.map((l, j) => {
      const st = pickState(ctx, r * LEVELS.length + j, false);
      return h('span.confcell' + st.cls, st.attrs, `${l}%`);
    }));
  return h('div.confpick', row(0), row(1));
}

// The points for every level. Before the reveal the rows say "If right" and "If wrong";
// after it, give the right and the wrong word, and the rows name the answer each player
// wrote ("You wrote FACT"), so nobody has to work out which row is theirs.
export function pointsTable(rightWord, wrongWord) {
  const known = rightWord != null;
  return h('table.calib',
    h('thead', h('tr', h('th', 'How sure'), ...LEVELS.map((l) => h('th', `${l}%`)))),
    h('tbody',
      h('tr' + (known ? '.rightrow' : ''), h('td', known ? `You wrote ${rightWord}` : 'If right'), ...LEVELS.map((l) => h('td', signed(confidencePoints(l, true))))),
      h('tr' + (known ? '.wrongrow' : ''), h('td', known ? `You wrote ${wrongWord}` : 'If wrong'), ...LEVELS.map((l) => h('td', signed(confidencePoints(l, false)))))));
}

// The line for a tap pick on the reveal, or null with no pick. words as for chooser;
// rightRow is the row of the right answer (0 or 1); unit names the points ("points",
// "bonus points").
export function pickLine(sel, words, rightRow, unit) {
  if (sel == null) return null;
  const { row, level } = cell(sel), right = row === rightRow;
  return h('p.verdict' + (right ? '.right' : '.wrong'),
    `You picked ${words[row]} ${level}%: ${right ? 'right' : 'wrong'}, ${signed(confidencePoints(level, right))} ${unit}.`);
}

export const CALIBRATION = 'People who say 100% are wrong about 15% of the time (2018 survey of 1,150 people).';

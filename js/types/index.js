// Question types. To add one, write a module with validate/render/answerText/speech
// (and optional steps, stepLabel, hidden, shown, pick, roundEnd) and register it here.
// label and how are text, or a function of the question (for variants of one type).
import choice from './choice.js';
import mythfact from './mythfact.js';
import order from './order.js';
import number from './number.js';
import mystery from './mystery.js';
import bluff from './bluff.js';
import range from './range.js';
import timeline from './timeline.js';
import map from './map.js';
import confidence from './confidence.js';
import fermi from './fermi.js';
import bayes from './bayes.js';
import flaw from './flaw.js';
import compare from './compare.js';
import chart from './chart.js';

export const TYPES = { choice, mythfact, order, number, mystery, bluff, range, timeline, map, confidence, fermi, bayes, flaw, compare, chart };

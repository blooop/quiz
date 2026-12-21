// Question types. To add one, write a module with validate/render/answerText/speech
// (and optional steps) and register it here.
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

export const TYPES = { choice, mythfact, order, number, mystery, bluff, range, timeline, map, confidence };

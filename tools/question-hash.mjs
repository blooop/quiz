// A short hash of a question's content, so a recorded check expires when the question changes.
import { createHash } from 'node:crypto';

const canon = (v) => Array.isArray(v) ? v.map(canon)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]))
  : v;

export const questionHash = (q) => createHash('sha256').update(JSON.stringify(canon(q))).digest('hex').slice(0, 12);

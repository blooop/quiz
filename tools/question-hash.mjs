// A short hash of a question's content, so a recorded check expires when the question changes.
import { createHash } from 'node:crypto';

const canon = (v) => Array.isArray(v) ? v.map(canon)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]))
  : v;

// A reference's quote is evidence for the question, not part of it (check-quotes.mjs checks it
// against the page), so a new quote does not expire the recorded check.
const content = (q) => (Array.isArray(q?.references)
  ? { ...q, references: q.references.map((r) => { if (!r || typeof r !== 'object') return r; const { quote, ...rest } = r; return rest; }) } : q);

export const questionHash = (q) => createHash('sha256').update(JSON.stringify(canon(content(q)))).digest('hex').slice(0, 12);

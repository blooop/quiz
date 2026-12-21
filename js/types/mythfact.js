import { h, pickState } from '../dom.js';

const SIDES = ['myth', 'fact']; // option 1 is myth, option 2 is fact

export default {
  label: 'Myth or fact',
  how: 'On the count of three: thumbs down for myth, thumbs up for fact.',
  validate(q) {
    return ['myth', 'fact'].includes(q.answer) ? [] : ['answer must be "myth" or "fact"'];
  },
  render(q, ctx) {
    return h('div.mythfact', SIDES.map((v, i) => {
      const st = pickState(ctx, i, v === q.answer);
      return h('div.pill' + st.cls, st.attrs, h('span.letter', i + 1), h('span', v === 'myth' ? 'Myth' : 'Fact'));
    }));
  },
  pick: (q) => ({ n: 2, answer: SIDES.indexOf(q.answer) }),
  answerText: (q) => q.answer.toUpperCase(),
  speech: (q) => `Myth or fact? ${q.prompt}`,
};

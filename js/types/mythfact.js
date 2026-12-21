import { h } from '../dom.js';

export default {
  label: 'Myth or fact',
  how: 'On the count of three: thumbs down for myth, thumbs up for fact.',
  validate(q) {
    return ['myth', 'fact'].includes(q.answer) ? [] : ['answer must be "myth" or "fact"'];
  },
  render(q, ctx) {
    return h('div.mythfact',
      ['myth', 'fact'].map((v) =>
        h('div.pill' + (ctx.revealed ? (v === q.answer ? '.right' : '.dim') : ''),
          v === 'myth' ? '👎 Myth' : '👍 Fact')));
  },
  answerText: (q) => q.answer.toUpperCase(),
  speech: (q) => `Myth or fact? ${q.prompt}`,
};

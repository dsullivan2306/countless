// Things to tell Dad. Anything he's found out can go on the list; Dad's page shows the list with a few good
// questions to ask, and Dad marks what he's heard. If Dad says he explained it well enough to teach it, that's
// the top level an idea can reach: nothing on the iPad can judge an explanation, but a person can.
import { h } from '../ui/dom.js';
import { load, save, dayNo } from '../core/store.js';
import { sfx } from '../ui/sound.js';

const list = () => { const b = load().book; b.tell = b.tell || []; return b.tell; };
// what: a short line in his words ("How many seconds in 7 years?"); o: { answer, idea }
function tell(what, o = {}) {
  const l = list(); if (l.some(x => x.what === what && !x.told)) return false;
  l.unshift({ what, answer: o.answer == null ? null : String(o.answer), idea: o.idea || null, d: dayNo(), told: null, taught: false });
  load().book.tell = l.slice(0, 40); save(); return true;
}
const tellBtn = (what, o = {}) => { const on = list().some(x => x.what === what && !x.told); const b = h('button', { type: 'button', class: 'quiet tell', disabled: on, onclick: () => { tell(what, o); sfx.tap(); b.disabled = true; b.textContent = 'On your list for Dad'; } }, on ? 'On your list for Dad' : 'I want to tell Dad'); return b; };
export { tell, tellBtn, list };

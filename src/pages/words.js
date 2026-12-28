// Number words: the numbers hiding inside everyday words.
import { h, num, rich } from '../ui/dom.js';
import { WORDS } from '../core/life.js';
import { load, save } from '../core/store.js';
import { interest } from '../brain/model.js';

const HEAD = { Parts: 'Words for a part of something', Groups: 'Words for a group', Time: 'Words for a stretch of time', Beginnings: 'Beginnings that mean a number', Months: 'Months with the wrong number' };
function render(root) {
  interest(load().brain, 'life', 1); save();
  root.append(h('header', { class: 'head' }, h('h1', null, 'Number words'), h('p', { class: 'lede' }, 'Lots of everyday words have a number hiding inside. Once you know them, you see them everywhere.')));
  for (const [group, title] of Object.entries(HEAD)) root.append(h('section', { class: 'panel' }, h('h2', null, title), h('ul', { class: 'wordlist' }, WORDS.filter(w => w.group === group).map(w => h('li', null, h('div', { class: 'word-top' }, h('b', { class: 'word-w' }, w.w), num(w.n)), h('p', null, rich(w.say)), w.where.map(x => h('p', { class: 'word-where' }, rich(x, { plain: /\b(19|20)\d\d\b/.test(x) })))))))); 
}
export { render };

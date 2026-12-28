// My book: what he's kept. Answers from the machine, places he's been, and questions waiting for Dad.
import { h, num, rich } from '../ui/dom.js';
import { load } from '../core/store.js';
import { fromSerial, monthDay } from '../core/dates.js';

function render(root) {
  const b = load().book, visited = Object.entries(b.visited).map(([n, k]) => [Number(n), k]).sort((x, y) => y[1] - x[1] || x[0] - y[0]);
  root.append(h('header', { class: 'head' }, h('h1', null, 'My book'), h('p', { class: 'lede' }, 'Things you\'ve found out and places you\'ve been.')));
  root.append(h('section', { class: 'panel' }, h('h2', null, 'Answers I kept'),
    b.kept.length ? h('ul', { class: 'kept' }, b.kept.map(k => h('li', null, h('a', { class: 'kept-q', href: '#/ask/' + encodeURIComponent(k.q) }, k.q), h('span', { class: 'kept-a' }, rich(k.a, { plain: !/^[\d,]+( |$)/.test(k.a) })), h('span', { class: 'fine' }, monthDay(fromSerial(k.d))))))
      : h('p', null, 'Nothing yet. When the machine gives you an answer you like, tap "Keep it in my book". ', h('a', { href: '#/ask' }, 'Ask something.'))));
  root.append(h('section', { class: 'panel' }, h('h2', null, 'Numbers I\'ve visited'),
    visited.length ? [h('p', { class: 'visited' }, visited.slice(0, 120).flatMap(([n], i) => [i ? ' ' : '', num(n)])), h('p', { class: 'fine' }, rich(`${visited.length} ${visited.length === 1 ? 'place' : 'places'} so far. The ones you go back to most come first.`))]
      : h('p', null, 'None yet. ', h('a', { href: '#/numbers' }, 'Pick a number to visit.'))));
  if ((b.rules || []).length) root.append(h('section', { class: 'panel' }, h('h2', null, 'My rules'), h('ul', { class: 'lines' }, b.rules.map(r => h('li', null, r.text, ' ', h('span', { class: 'fine' }, rich(r.holds ? 'Still standing.' : `Broken by ${r.broke}.`))))), h('p', null, h('a', { href: '#/rules' }, 'Test another rule.'))));
  if (b.forDad.length) root.append(h('section', { class: 'panel' }, h('h2', null, 'Questions waiting for Dad'), h('ul', { class: 'lines' }, b.forDad.map(x => h('li', null, x.q)))));
}
export { render };

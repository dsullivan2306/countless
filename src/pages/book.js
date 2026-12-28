// My book: what he's kept. Answers from the machine, places he's been, and questions waiting for Dad.
import { h, num, rich } from '../ui/dom.js';
import { load, save } from '../core/store.js';
import { IDEAS } from '../brain/ideas.js';
import { level } from '../brain/model.js';
import { MISSIONS } from '../core/missions.js';
import { fmt } from '../core/numbers.js';
import { fromSerial, monthDay } from '../core/dates.js';

function render(root) {
  const b = load().book, m = load().brain, visited = Object.entries(b.visited).map(([n, k]) => [Number(n), k]).sort((x, y) => y[1] - x[1] || x[0] - y[0]);
  root.append(h('header', { class: 'head' }, h('h1', null, 'My book'), h('p', { class: 'lede' }, 'Things you\'ve found out and places you\'ve been.')));
  // things for Dad: waiting to be told, and already told
  const tell = b.tell || [], waiting = tell.filter(x => !x.told), told = tell.filter(x => x.told);
  if (tell.length) root.append(h('section', { class: 'panel' }, h('h2', null, 'To tell Dad'),
    waiting.length ? h('ul', { class: 'lines' }, waiting.map(x => h('li', null, x.what, ' ', h('button', { type: 'button', class: 'linkish', onclick: e => { b.tell = b.tell.filter(y => y !== x); save(); e.currentTarget.parentNode.remove(); } }, 'Take it off')))) : h('p', null, 'Nothing waiting. You\'ve told him everything on your list.'),
    told.length ? [h('h3', null, 'I told Dad'), h('ul', { class: 'lines' }, told.slice(0, 20).map(x => h('li', null, x.what, x.taught ? h('b', { class: 'taught' }, ' I explained it so well I could teach it.') : '')))] : null));
  // what he can do alone, in plain words: not a score, just what's his now
  const mine = Object.keys(IDEAS).filter(id => level(m, id) >= 4);
  if (mine.length) root.append(h('section', { class: 'panel' }, h('h2', null, 'Things I can do on my own'), h('ul', { class: 'lines cando' }, mine.map(id => h('li', null, IDEAS[id].dad))), h('p', { class: 'fine' }, 'These are here because you did them with no help, more than once, on different days.')));
  const real = b.real || [];
  if (real.length) root.append(h('section', { class: 'panel' }, h('h2', null, 'Things I found out for real'), h('ul', { class: 'lines' }, real.map(x => { const mi = MISSIONS.find(q => q.id === x.id); return mi ? h('li', null, `${mi.title}: `, h('b', null, mi.plain ? String(x.n) : fmt(x.n)), mi.unit ? ' ' + mi.unit : '', ' ', h('span', { class: 'fine' }, monthDay(fromSerial(x.d)))) : null; })), h('p', null, h('a', { href: '#/real' }, 'Find out something else.'))));
  if ((b.finds || []).length) root.append(h('section', { class: 'panel' }, h('h2', null, 'Numbers I found on hunts'), h('p', { class: 'visited' }, b.finds.slice(0, 60).flatMap((x, i) => [i ? ' ' : '', num(x.n)]))));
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

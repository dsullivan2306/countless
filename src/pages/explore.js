// Explore: the doors to the wings. Each wing is its own instrument or workshop.
import { h, s } from '../ui/dom.js';
import { load, save, dayNo } from '../core/store.js';
import { ready } from '../brain/model.js';

const art = (...kids) => s('svg', { viewBox: '0 0 64 64', width: 64, height: 64, class: 'door-art', 'aria-hidden': 'true' }, ...kids);
const DOORS = [
  ['#/blocks', 'Blocks', 'Any number, built out of little cubes you can fly around.', () => art(s('path', { d: 'M32 8l20 11v24L32 54 12 43V19z', class: 'hi' }), s('path', { d: 'M32 8l20 11v24L32 54 12 43V19z' }), s('path', { d: 'M12 19l20 11 20-11M32 30v24' }))],
  ['#/sky', 'The sky', 'The Earth, the Sun and the Moon, where they really are today.', () => art(s('circle', { cx: 20, cy: 32, r: 13, class: 'hi' }), s('circle', { cx: 46, cy: 32, r: 7 }), s('path', { d: 'M46 25a7 7 0 0 0 0 14' }), s('circle', { cx: 57, cy: 22, r: 2.4 }))],
  ['#/round', 'Rounding', 'Roll a number to the nearest ten. Or the nearest million.', () => art(s('path', { d: 'M4 24c7 0 7 26 14 26s7-26 14-26 7 26 14 26 7-26 14-26' }), s('circle', { cx: 39, cy: 25, r: 7.5, class: 'hi' })), 'round'],
  ['#/circle', 'Circles', 'Turn a bike, roll a wheel, and find out why you can\'t see a city that is far away.', () => art(s('circle', { cx: 32, cy: 32, r: 24 }), s('line', { x1: 32, y1: 32, x2: 52.8, y2: 20 }), s('circle', { cx: 32, cy: 32, r: 5, class: 'hi' })), 'circle'],
  ['#/little', 'The littlest number', 'Hop halfway, then halfway again. Is there a littlest number?', () => art(s('rect', { x: 3, y: 20, width: 26, height: 26, rx: 5 }), s('rect', { x: 33, y: 33, width: 13, height: 13, rx: 3 }), s('rect', { x: 50, y: 39.5, width: 6.5, height: 6.5, rx: 1.8, class: 'hi' }), s('circle', { cx: 60.4, cy: 44.4, r: 1.5 })), 'little'],
  ['#/real', 'For real', 'Go and find a number in the real world. Bring it back.', () => art(s('path', { d: 'M10 54V26l22-16 22 16v28z' }), s('rect', { x: 26, y: 36, width: 12, height: 18, class: 'hi' }), s('line', { x1: 4, y1: 54, x2: 60, y2: 54 }))],
  ['#/time/year', 'The year wheel', 'A whole year, one tick for every day.', () => art(s('circle', { cx: 32, cy: 32, r: 23 }), Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return s('line', { x1: 32 + 23 * Math.cos(a), y1: 32 + 23 * Math.sin(a), x2: 32 + 29 * Math.cos(a), y2: 32 + 29 * Math.sin(a) }); }), s('circle', { cx: 32, cy: 9, r: 5, class: 'hi' }))],
  ['#/time/line', 'How long ago', 'From last year back to the start of everything.', () => art(s('line', { x1: 20, y1: 6, x2: 20, y2: 58 }), [12, 24, 36, 48].map((y, i) => [s('line', { x1: 14, y1: y, x2: 26, y2: y }), s('rect', { x: 30, y: y - 4, width: 14 + i * 5, height: 8, rx: 4, class: i === 1 ? 'hi' : '' })]))],
  ['#/parts', 'Parts', 'Cut things into pieces and see what a fraction is.', () => art(s('circle', { cx: 32, cy: 32, r: 25 }), s('path', { d: 'M32,32 L32,7 A25,25 0 1 1 7,32 Z', class: 'hi' }), s('line', { x1: 7, y1: 32, x2: 57, y2: 32 }), s('line', { x1: 32, y1: 7, x2: 32, y2: 57 }))],
  ['#/money', 'Money', 'Count coins, make amounts and give change.', () => art(s('circle', { cx: 24, cy: 38, r: 17 }), s('circle', { cx: 42, cy: 24, r: 14, class: 'hi' }), s('text', { x: 42, y: 29 }, '¢'))],
  ['#/rules', 'Rules', 'Say a rule about numbers. See if anything can break it.', () => art(s('circle', { cx: 16, cy: 32, r: 9 }), s('circle', { cx: 48, cy: 32, r: 9, class: 'hi' }), s('line', { x1: 25, y1: 32, x2: 30, y2: 32 }), s('line', { x1: 34, y1: 32, x2: 39, y2: 32 }), s('line', { x1: 27, y1: 22, x2: 37, y2: 42 }))],
  ['#/words', 'Number words', 'Quarter, dozen, octopus: numbers hiding in words.', () => art(s('rect', { x: 6, y: 14, width: 52, height: 36, rx: 8 }), s('text', { x: 32, y: 39, class: 'word' }, 'oct'), s('circle', { cx: 52, cy: 14, r: 9, class: 'hi' }), s('text', { x: 52, y: 18.5, class: 'small' }, '8'))],
];
// A door with a fifth piece (its place name) wears "New" until he has spent time behind it.
// Doors with an idea attached stay shut until that idea is ready for him (everything underneath it is fairly solid),
// or Dad opens every door from his page. New wings arrive this way: geometry first, then motion, chance and the
// rest, each when he's ready for it. A shut door shows, with a lock on it that he can choose to pick (pages/lock.js).
const GATED = [
  { href: '#/shape', key: 'shape', idea: 'sh.turn', title: 'Shapes', say: 'Corners, turns and stars.', draw: () => art(s('path', { d: 'M32 6l8 17 18 2-13 13 3 18-16-9-16 9 3-18L6 25l18-2z', class: 'hi' }), s('path', { d: 'M32 6l8 17 18 2-13 13 3 18-16-9-16 9 3-18L6 25l18-2z' })) },
  { href: '#/solids', key: 'solids', idea: 'so.count', title: 'Solids', say: 'Shapes you can hold, count and unfold.', draw: () => art(s('path', { d: 'M32 6l22 38-22 14-22-14z', class: 'hi' }), s('path', { d: 'M32 6l22 38-22 14-22-14z' }), s('path', { d: 'M32 6v52' })) },
  { href: '#/motion', key: 'motion', idea: 'mo.fall', title: 'Motion', say: 'Drop things on Earth and on the Moon. Swing a pendulum.', draw: () => art(s('line', { x1: 14, y1: 6, x2: 14, y2: 58 }), s('circle', { cx: 30, cy: 12, r: 5 }), s('circle', { cx: 30, cy: 26, r: 5 }), s('circle', { cx: 30, cy: 48, r: 7, class: 'hi' }), s('line', { x1: 44, y1: 8, x2: 54, y2: 40 }), s('circle', { cx: 55, cy: 44, r: 5 })) },
  { href: '#/balance', key: 'balance', idea: 'ba.level', title: 'Balance', say: 'A seesaw, some blocks, and how one can hold up three.', draw: () => art(s('path', { d: 'M32 40l9 16H23z' }), s('line', { x1: 6, y1: 46, x2: 58, y2: 32 }), s('rect', { x: 9, y: 33, width: 11, height: 10, rx: 2, transform: 'rotate(-15 14 38)', class: 'hi' }), s('rect', { x: 40, y: 19, width: 11, height: 10, rx: 2, transform: 'rotate(-15 45 24)' }), s('rect', { x: 43, y: 9, width: 11, height: 10, rx: 2, transform: 'rotate(-15 48 14)' })) },
  { href: '#/big', key: 'big', idea: 'bs.step', title: 'Big and Small', say: 'From inside an atom to everything we can see, ten times at a time.', draw: () => art(s('rect', { x: 6, y: 6, width: 52, height: 52, rx: 9 }), s('rect', { x: 18, y: 18, width: 28, height: 28, rx: 6 }), s('rect', { x: 27, y: 27, width: 10, height: 10, rx: 3, class: 'hi' })) },
  { href: '#/codes', key: 'codes', idea: 'co.shift', title: 'Codes', say: 'Secret messages, a code wheel, and counting with lights.', draw: () => art(s('circle', { cx: 32, cy: 32, r: 25 }), s('circle', { cx: 32, cy: 32, r: 14, class: 'hi' }), [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return s('line', { x1: 32 + 14 * Math.cos(a), y1: 32 + 14 * Math.sin(a), x2: 32 + 25 * Math.cos(a), y2: 32 + 25 * Math.sin(a) }); })) },
  { href: '#/market', key: 'market', idea: 'mk.price', title: 'The market', say: 'Run a stall, find the best buy, and watch money grow.', draw: () => art(s('path', { d: 'M8 26h48l-5-14H13z', class: 'hi' }), s('path', { d: 'M8 26h48l-5-14H13z' }), s('rect', { x: 13, y: 26, width: 38, height: 28, rx: 3 }), s('line', { x1: 13, y1: 40, x2: 51, y2: 40 })) },
  { href: '#/sound', key: 'sound', idea: 'sn.thunder', title: 'Sound and waves', say: 'Pluck a string, see a note, and time the thunder.', draw: () => art(s('path', { d: 'M4 32c5-22 9-22 14 0s9 22 14 0 9-22 14 0 9 22 14 0' }), s('circle', { cx: 32, cy: 32, r: 5.5, class: 'hi' })) },
  { href: '#/chance', key: 'chance', idea: 'ch.flips', title: 'Chance', say: 'Drop a hundred balls and see what luck does.', draw: () => art([[32, 10], [25, 20], [39, 20], [18, 30], [32, 30], [46, 30]].map(([cx, cy]) => s('circle', { cx, cy, r: 2.6 })), s('rect', { x: 8, y: 50, width: 10, height: 8, rx: 2 }), s('rect', { x: 20, y: 44, width: 10, height: 14, rx: 2 }), s('rect', { x: 32, y: 36, width: 10, height: 22, rx: 2, class: 'hi' }), s('rect', { x: 44, y: 46, width: 10, height: 12, rx: 2 })) },
];
// New things to try inside a door he already knows. Each is new until he has spent time in one of its views.
const INSIDE_NEW = [];   // { key, views, door, href, where, title, say }; empty since The littlest number moved out of Parts to its own door
// Open doors that are new to him: none of his time has been spent behind them yet. The door wears "New" until he has
// been in; Today mentions it only for the first two weeks, so it never turns into nagging.
function newOpen() {
  const S = load(), spent = k => (k.includes('/') ? !!S.parts && S.parts[k] > 0 : !!S.time && S.time[k] > 0);
  const out = [...DOORS.filter(d => d[4] && !spent(d[4])).map(([href, title, say, , key]) => ({ href, title, say, key })), ...INSIDE_NEW.filter(x => !x.views.some(spent))]; if (!out.length) return [];
  S.fresh = S.fresh || {}; let changed = false; for (const d of out) if (S.fresh[d.key] == null) { S.fresh[d.key] = dayNo(); changed = true; } if (changed) save();
  return out.map(d => ({ ...d, recent: dayNo() - S.fresh[d.key] < 14 }));
}
// open any door whose time has come; gives back the ones he hasn't been through yet
function checkDoors() {
  const S = load(); S.doors = S.doors || {}; let changed = false;
  for (const d of GATED) if (!S.doors[d.key] && (S.settings.allDoors || ready(S.brain, d.idea))) { S.doors[d.key] = { d: dayNo(), seen: false }; changed = true; }
  if (changed) save();
  return GATED.filter(d => S.doors[d.key] && !S.doors[d.key].seen);
}
function render(root) {
  const fresh = checkDoors().map(d => d.key), news = newOpen(), unseen = news.map(d => d.key), inside = news.filter(d => d.door).map(d => d.door), S = load(), open = GATED.filter(d => S.doors[d.key]), shut = GATED.filter(d => !S.doors[d.key]);
  const keyhole = () => s('svg', { viewBox: '0 0 24 24', width: 22, height: 22, class: 'door-keyhole', 'aria-hidden': 'true' }, s('circle', { cx: 12, cy: 9, r: 4.6 }), s('path', { d: 'M9.6 11.5 8.2 20h7.6l-1.4-8.5z' }));
  root.append(h('header', { class: 'head' }, h('h1', null, 'Explore'), h('p', { class: 'lede' }, 'Workshops and instruments. Pick a door.')),
    h('div', { class: 'doors-grid' }, open.map(d => h('a', { class: 'door' + (fresh.includes(d.key) ? ' new' : ''), href: d.href }, d.draw(), h('div', null, h('h2', null, d.title, fresh.includes(d.key) ? h('span', { class: 'door-new' }, 'New') : null), h('p', null, d.say)))), DOORS.map(([href, title, say, draw, key]) => { const isNew = unseen.includes(key) || inside.includes(href); return h('a', { class: 'door' + (isNew ? ' new' : ''), href }, draw(), h('div', null, h('h2', null, title, isNew ? h('span', { class: 'door-new' }, 'New') : null), h('p', null, say))); })),
    shut.length ? h('section', { class: 'doors-shut' }, h('h2', null, shut.length === 1 ? 'One door is still shut' : 'Doors that are still shut'), h('p', { class: 'doors-more' }, 'They open by themselves as you go. Or pick a lock, if you want to try: three bolts, and no clues.'),
      h('div', { class: 'doors-grid' }, shut.map(d => h('a', { class: 'door shut', href: `#/lock/${d.key}` }, d.draw(), h('div', null, h('h2', null, d.title), h('p', null, d.say), h('span', { class: 'door-pick' }, keyhole(), 'Pick the lock')))))) : null);
}
export { render, checkDoors, newOpen, GATED };

// Explore: the doors to the wings. Each wing is its own instrument or workshop.
import { h, s } from '../ui/dom.js';

const art = (...kids) => s('svg', { viewBox: '0 0 64 64', width: 64, height: 64, class: 'door-art', 'aria-hidden': 'true' }, ...kids);
const DOORS = [
  ['#/real', 'For real', 'Go and find a number in the real world. Bring it back.', () => art(s('path', { d: 'M10 54V26l22-16 22 16v28z' }), s('rect', { x: 26, y: 36, width: 12, height: 18, class: 'hi' }), s('line', { x1: 4, y1: 54, x2: 60, y2: 54 }))],
  ['#/time/year', 'The year wheel', 'A whole year, one tick for every day.', () => art(s('circle', { cx: 32, cy: 32, r: 23 }), Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return s('line', { x1: 32 + 23 * Math.cos(a), y1: 32 + 23 * Math.sin(a), x2: 32 + 29 * Math.cos(a), y2: 32 + 29 * Math.sin(a) }); }), s('circle', { cx: 32, cy: 9, r: 5, class: 'hi' }))],
  ['#/time/line', 'How long ago', 'From last year back to the start of everything.', () => art(s('line', { x1: 20, y1: 6, x2: 20, y2: 58 }), [12, 24, 36, 48].map((y, i) => [s('line', { x1: 14, y1: y, x2: 26, y2: y }), s('rect', { x: 30, y: y - 4, width: 14 + i * 5, height: 8, rx: 4, class: i === 1 ? 'hi' : '' })]))],
  ['#/parts', 'Parts', 'Cut things into pieces and see what a fraction is.', () => art(s('circle', { cx: 32, cy: 32, r: 25 }), s('path', { d: 'M32,32 L32,7 A25,25 0 1 1 7,32 Z', class: 'hi' }), s('line', { x1: 7, y1: 32, x2: 57, y2: 32 }), s('line', { x1: 32, y1: 7, x2: 32, y2: 57 }))],
  ['#/money', 'Money', 'Count coins, make amounts and give change.', () => art(s('circle', { cx: 24, cy: 38, r: 17 }), s('circle', { cx: 42, cy: 24, r: 14, class: 'hi' }), s('text', { x: 42, y: 29 }, '¢'))],
  ['#/rules', 'Rules', 'Say a rule about numbers. See if anything can break it.', () => art(s('circle', { cx: 16, cy: 32, r: 9 }), s('circle', { cx: 48, cy: 32, r: 9, class: 'hi' }), s('line', { x1: 25, y1: 32, x2: 30, y2: 32 }), s('line', { x1: 34, y1: 32, x2: 39, y2: 32 }), s('line', { x1: 27, y1: 22, x2: 37, y2: 42 }))],
  ['#/words', 'Number words', 'Quarter, dozen, octopus: numbers hiding in words.', () => art(s('rect', { x: 6, y: 14, width: 52, height: 36, rx: 8 }), s('text', { x: 32, y: 39, class: 'word' }, 'oct'), s('circle', { cx: 52, cy: 14, r: 9, class: 'hi' }), s('text', { x: 52, y: 18.5, class: 'small' }, '8'))],
];
function render(root) {
  root.append(h('header', { class: 'head' }, h('h1', null, 'Explore'), h('p', { class: 'lede' }, 'Workshops and instruments. Pick a door.')),
    h('div', { class: 'doors-grid' }, DOORS.map(([href, title, say, draw]) => h('a', { class: 'door', href }, draw(), h('div', null, h('h2', null, title), h('p', null, say))))));
}
export { render };

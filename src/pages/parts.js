// Parts: fractions you can see. Cut a whole into pieces, take some, and watch what the fraction means: as a
// picture, as a name, as part of an hour or a dollar, and against another fraction.
import { h, s, num, rich, clear } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { interest } from '../brain/model.js';
import { part } from '../ui/where.js';
import { halfway, zoom } from './little.js';

const PIECE = ['', 'whole', 'half', 'third', 'quarter', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'], PIECES = ['', 'wholes', 'halves', 'thirds', 'quarters', 'fifths', 'sixths', 'sevenths', 'eighths', 'ninths', 'tenths', 'elevenths', 'twelfths'];
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const OF = [['a pizza', 0, ''], ['an hour', 60, 'minutes'], ['a day', 24, 'hours'], ['a dollar', 100, 'cents'], ['a dozen eggs', 12, 'eggs'], ['a year', 12, 'months'], ['a football game', 60, 'minutes of play']];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const named = (n, d) => (d === 1 ? `${COUNT[n]} ${n === 1 ? 'whole' : 'wholes'}` : `${COUNT[n]} ${n === 1 ? PIECE[d] : PIECES[d]}`);
const frac = (n, d, cls = '') => h('span', { class: 'frac ' + cls, role: 'img', 'aria-label': `${n} over ${d}` }, h('b', null, String(n)), h('i'), h('b', null, String(d)));
const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;

function pieces(root) {
  let d = 4, n = 3, cut = 1, of = 1, held = null;
  const pie = h('div', { class: 'parts-pie' }), bars = h('div', { class: 'parts-bars' }), read = h('div', { class: 'parts-read' }), same = h('div', { class: 'parts-same' }), ofBox = h('div', { class: 'parts-of' }), cmp = h('p', { class: 'parts-cmp', 'aria-live': 'polite' });
  const dOut = h('b', null), nOut = h('b', null);
  const step = (out, label, f) => h('div', { class: 'parts-step' }, h('span', null, label), h('span', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': label + ': one less', onclick: () => { f(-1); draw(); sfx.tap(); } }, '−'), out, h('button', { type: 'button', 'aria-label': label + ': one more', onclick: () => { f(1); draw(); sfx.tap(); } }, '+')));

  function drawPie() {
    const R = 100, D = d * cut, svg = s('svg', { viewBox: '-130 -118 260 236', class: 'pie', role: 'img', 'aria-label': `${n} of ${d} pieces taken` });
    if (d === 1) svg.append(s('circle', { r: R, class: 'wedge' + (n ? ' on' : ''), onclick: () => { n = n ? 0 : 1; draw(); sfx.tap(); } }));
    else for (let i = 0; i < d; i++) {
      const a0 = -Math.PI / 2 + i * 2 * Math.PI / d, a1 = a0 + 2 * Math.PI / d;
      svg.append(s('path', { d: `M0,0 L${pt(R, a0)} A${R},${R} 0 ${d === 2 ? 1 : 0} 1 ${pt(R, a1)} Z`, class: 'wedge' + (i < n ? ' on' : ''), onclick: () => { n = i + 1 === n ? i : i + 1; draw(); sfx.tap(); } }));
    }
    if (cut > 1) for (let i = 0; i < D; i++) if (i % cut) svg.append(s('line', { x1: 0, y1: 0, x2: pt(R, -Math.PI / 2 + i * 2 * Math.PI / D).split(',')[0], y2: pt(R, -Math.PI / 2 + i * 2 * Math.PI / D).split(',')[1], class: 'cutline' }));
    const whole = OF[of][1];
    if (whole) for (const q of [0.25, 0.5, 0.75, 1]) { const [x, y] = pt(R + 2, -Math.PI / 2 + q * 2 * Math.PI).split(',').map(Number); svg.append(s('text', { x: x * 1.0 + (q === 0.25 ? 4 : q === 0.75 ? -4 : 0), y: y + (q === 0.5 ? 11 : q === 1 ? -3 : 4), class: 'pie-mark', 'text-anchor': q === 0.25 ? 'start' : q === 0.75 ? 'end' : 'middle' }, String(whole * q))); }
    clear(pie).append(svg);
  }
  const bar = (nn, dd, cls, label) => h('div', { class: 'bar-row' }, h('span', { class: 'bar-name' }, label), h('div', { class: 'bar ' + cls }, Array.from({ length: dd }, (_, i) => h('i', { class: i < nn ? 'on' : '' }))));

  function draw() {
    n = Math.max(0, Math.min(d, n)); dOut.textContent = d; nOut.textContent = n;
    drawPie();
    clear(bars).append(bar(n * cut, d * cut, 'now', `${n * cut}/${d * cut}`), held ? bar(held.n, held.d, 'held', `${held.n}/${held.d}`) : '');
    clear(read).append(frac(n, d, 'big'), h('p', { class: 'parts-name' }, named(n, d)), h('p', null, n === d ? 'All of it: the whole thing.' : n === 0 ? 'None of it.' : `The bottom number says how many equal pieces. The top number says how many you have.`));
    // the same amount by other names
    const g = gcd(n, d) || 1, kids = [h('h3', null, 'The same amount, other names')];
    kids.push(h('div', { class: 'row' }, [1, 2, 3, 4].map(k => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(cut === k), onclick: () => { cut = k; draw(); sfx.tap(); } }, k === 1 ? 'As it is' : `Cut every piece in ${k}`))));
    if (cut > 1 && n > 0) kids.push(h('p', { class: 'parts-eq' }, frac(n, d), ' is the same amount as ', frac(n * cut, d * cut), '. ', ...rich(`${n} × ${cut} = ${n * cut} and ${d} × ${cut} = ${d * cut}.`)));
    if (g > 1 && n > 0) kids.push(h('p', { class: 'parts-eq' }, 'Its simplest name is ', frac(n / g, d / g), ': ', ...rich(`${g} of these pieces make one bigger piece.`)));
    clear(same).append(...kids);
    // of something real
    const [thing, whole, unit] = OF[of], kids2 = [h('h3', null, 'A fraction of something'), h('div', { class: 'row' }, OF.map(([t], i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(of === i), onclick: () => { of = i; draw(); sfx.tap(); } }, t)))];
    if (whole) {
      const got = n * whole, q = Math.floor(got / d), r = got % d;
      kids2.push(h('p', { class: 'parts-ofline' }, frac(n, d), ` of ${thing} is `, r === 0 ? [num(q), ` ${unit}.`] : [q ? [num(q), ` ${unit}, and `] : '', frac(r / gcd(r, d), d / gcd(r, d)), ` of another one.`]));
      const how = r !== 0 ? `${fmt(whole)} ${unit.split(' ')[0]} can't be shared out evenly this way, so it isn't a whole number.` : n === 0 ? '' : whole % d === 0 ? `${whole} ÷ ${d} = ${whole / d}${n !== 1 ? `, and ${whole / d} × ${n} = ${q}` : ''}.` : `${n} × ${whole} = ${got}, and ${got} ÷ ${d} = ${q}.`;
      if (how) kids2.push(h('p', { class: 'fine' }, rich(how)));
    } else kids2.push(h('p', { class: 'parts-ofline' }, n === 0 ? 'No pizza for you.' : n === d ? 'The whole pizza.' : `${named(n, d)[0].toUpperCase() + named(n, d).slice(1)} of a pizza.`));
    clear(ofBox).append(...kids2);
    // against the one being held
    if (held) { const a = n * held.d, b = held.n * d; clear(cmp).append(frac(n, d), a === b ? ' is exactly the same amount as ' : a > b ? ' is more than ' : ' is less than ', frac(held.n, held.d), '. Look at the two bars.'); } else cmp.textContent = '';
  }
  const hold = h('button', { type: 'button', onclick: () => { held = held && held.n === n && held.d === d ? null : { n, d }; hold.textContent = held ? 'Let go of it' : 'Hold this one to compare'; draw(); sfx.tap(); } }, 'Hold this one to compare');
  root.append(h('div', { class: 'parts' },
      h('section', { class: 'panel parts-left' }, pie, h('p', { class: 'fine' }, 'Tap a piece to take that many.'), step(dOut, 'Pieces', k => { d = Math.max(1, Math.min(12, d + k)); }), step(nOut, 'Taken', k => { n += k; }), bars, h('div', { class: 'row' }, hold), cmp),
      h('div', { class: 'parts-right' }, h('section', { class: 'panel' }, read), h('section', { class: 'panel' }, same), h('section', { class: 'panel' }, ofBox))));
  draw();
}
// Three things to try. The last two (pages/little.js) came from his question, "What is the littlest number?"
const MODES = [['pieces', 'Pieces'], ['half', 'Halfway, for ever'], ['zoom', 'Zoom in']];
function render(root, args = []) {
  let mode = MODES.some(m => m[0] === args[0]) ? args[0] : 'pieces', stop = null;
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to try' }), body = h('div');
  root.append(h('header', { class: 'head' }, h('h1', null, 'Parts'), h('p', { class: 'lede' }, 'Cut a whole thing into equal pieces. Take some. That\'s a fraction. Then keep cutting, and see if you ever run out.')), modes, body);
  interest(load().brain, 'parts', 1); save();
  function build() {
    if (stop) stop(); part(mode);
    clear(modes).append(MODES.map(([id, text]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); mode = id; build(); } }, text)));
    clear(body); stop = (mode === 'pieces' ? pieces(body) : mode === 'half' ? halfway(body) : zoom(body)) || null;
  }
  build();
  return () => { if (stop) stop(); };
}
export { render };

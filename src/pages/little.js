// The littlest number: a door of its own, with two things to try, both from his own question, "What is the littlest number?" (2027-01-01).
//   Halfway, for ever: a frog 16 feet from a pond, and every hop covers half of what is left. The top line is the
//   whole way, true to scale; the bottom line is only what is left, drawn as wide as the page again after every hop,
//   so there is always a half to hop. What is left is shown as a fraction, as a decimal that grows by one digit
//   a hop, and against real things (a fingernail, a hair, an atom). This is Zeno's paradox, and the way out is his
//   to find: let each hop take half as long as the last, and every hop there could ever be fits inside 2 seconds.
//   Zoom in: the number line from 0 to 1 in ten pieces. Tap a piece and it becomes the whole picture, cut in ten
//   again, and one more digit is written after the point. He can go 27 digits down, to octillionths.
// The rules, and every sentence about a number, are in core/little.js.
import { h, s, clear, reduced, sayLines as say } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { fmt } from '../core/numbers.js';
import { tellBtn } from '../notes/tell.js';
import { load, save } from '../core/store.js';
import { interest } from '../brain/model.js';
import { part } from '../ui/where.js';
import * as L from '../core/little.js';

const ease = k => k * k * (3 - 2 * k);

function halfway(root) {
  const X0 = 60, X1 = 720, W = X1 - X0;
  let n = 0, pace = 'same', busy = false, arrived = false, alive = true, raf = 0;
  const frog = s('circle', { cy: 44, r: 11, class: 'little-frog' }), trail = s('g'), near = s('circle', { cx: X0, cy: 141, r: 15, class: 'little-frog' }), mag = s('text', { x: 390, y: 208, class: 'little-cap' });
  const svg = s('svg', { viewBox: '0 0 780 218', class: 'little-pic', role: 'img' },
    s('text', { x: X0, y: 20, class: 'little-cap l' }, 'The whole way'), s('text', { x: X1 + 22, y: 20, class: 'little-cap' }, 'pond'), s('line', { x1: X0, y1: 56, x2: X1, y2: 56, class: 'little-ground' }), s('rect', { x: X1, y: 30, width: 44, height: 30, rx: 10, class: 'little-pond' }), trail, frog,
    s('text', { x: X0, y: 100, class: 'little-cap l' }, 'Only what is left, drawn big'), s('line', { x1: X0, y1: 157, x2: X1, y2: 157, class: 'little-ground' }), s('line', { x1: 390, y1: 146, x2: 390, y2: 168, class: 'little-mid' }), s('text', { x: 390, y: 187, class: 'little-cap' }, 'half of what is left'), s('rect', { x: X1, y: 123, width: 44, height: 38, rx: 10, class: 'little-pond' }), near, mag);
  const read = h('div', { class: 'motion-read little-read', 'aria-live': 'polite' });
  const at = hops => X0 + W * (1 - 2 ** -hops);
  function draw() {
    frog.setAttribute('cx', (arrived ? X1 : at(n)).toFixed(2)); near.setAttribute('cx', arrived ? X1 : X0); near.setAttribute('cy', 141);
    mag.textContent = arrived ? '' : n === 0 ? 'the same size as above, so far' : `drawn ${fmt(L.two(n))} times bigger than it is`;
    svg.setAttribute('aria-label', arrived ? 'The frog is in the pond.' : `A frog and a pond. After ${n} hops, 1 part in ${fmt(L.two(n))} of the way is left.`);
    hopBtn.disabled = busy || arrived || n >= L.MAX_HOPS; allBtn.hidden = pace !== 'half'; allBtn.disabled = busy || arrived;
    for (const b of paces.children) b.setAttribute('aria-pressed', String(b.dataset.id === pace));
    clear(read).append(say(arrived ? L.arrivedLines() : L.hopLines(n, pace)), arrived ? h('div', { class: 'row' }, tellBtn('Zeno\'s paradox: if you keep going halfway, do you ever get there?', { answer: 'Yes, if each half takes half as long as the one before. 1/2 + 1/4 + 1/8 and so on adds up to exactly 1.' })) : null);
  }
  function hop() {
    if (busy || arrived || n >= L.MAX_HOPS) return; const from = at(n), to = at(n + 1), t0 = performance.now(); busy = true; hopBtn.disabled = allBtn.disabled = true; sfx.tick(n);
    const land = () => { n++; busy = false; if (Math.abs(to - from) > 1.5) trail.append(s('circle', { cx: from.toFixed(1), cy: 56, r: 3, class: 'little-dot' })); sfx.tap(); draw(); };
    if (reduced()) return land();
    // the hop itself, then the bottom picture is drawn big again: the frog is back at its left end with a new half ahead
    const frame = t => { if (!alive) return; const el = t - t0;
      if (el < 420) { const k = el / 420; near.setAttribute('cx', (X0 + (390 - X0) * ease(k)).toFixed(1)); near.setAttribute('cy', (141 - 30 * Math.sin(Math.PI * k)).toFixed(1)); frog.setAttribute('cx', (from + (to - from) * ease(k)).toFixed(2)); }
      else if (el < 720) { const k = (el - 420) / 300; near.setAttribute('cy', 141); near.setAttribute('cx', (390 - (390 - X0) * ease(k)).toFixed(1)); frog.setAttribute('cx', to.toFixed(2)); }
      else return land();
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
  }
  // every hop there is: at a steady speed each half takes half as long, so the frog simply gets there
  function all() {
    if (busy || arrived) return; const from = at(n), ms = Math.max(350, 2000 * 2 ** -n), t0 = performance.now(), n0 = n; busy = true; hopBtn.disabled = allBtn.disabled = true; near.setAttribute('cx', -60);
    const done = () => { busy = false; arrived = true; sfx.bell(); draw(); };
    if (reduced()) return done();
    const frame = t => { if (!alive) return; const k = Math.min(1, (t - t0) / ms); frog.setAttribute('cx', (from + (X1 - from) * k).toFixed(2));
      const made = k >= 1 ? Infinity : n0 + Math.floor(-Math.log2(1 - k)); mag.textContent = made > 1e6 ? 'more hops than any number' : `hop ${fmt(made)}`;
      if (k >= 1) return done(); raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
  }
  const hopBtn = h('button', { type: 'button', class: 'primary', onclick: hop }, 'Hop halfway'), allBtn = h('button', { type: 'button', onclick: all }, 'Make every hop there is');
  const paces = h('div', { class: 'chips', role: 'group', 'aria-label': 'How long a hop takes' }, [['same', 'Every hop takes 1 second'], ['half', 'Each hop takes half as long as the last']].map(([id, text]) => h('button', { type: 'button', class: 'chip', 'data-id': id, 'aria-pressed': 'false', onclick: () => { if (pace === id || busy) return; sfx.tap(); pace = id; draw(); } }, text)));
  root.append(h('section', { class: 'panel little' },
    h('p', { class: 'round-lead' }, 'A frog is 16 feet from a pond, and every hop takes it halfway there. About 2,500 years ago a man called Zeno asked: if there is always another half to go, how does anything ever arrive? It is called Zeno\'s paradox.'),
    h('div', { class: 'round-box' }, svg),
    h('div', { class: 'row' }, hopBtn, allBtn, h('button', { type: 'button', class: 'quiet', onclick: () => { cancelAnimationFrame(raf); sfx.tap(); n = 0; busy = arrived = false; clear(trail); draw(); } }, 'Start again')),
    read, h('h3', null, 'How long does a hop take?'), paces));
  draw();
  return () => { alive = false; cancelAnimationFrame(raf); };
}

function zoom(root) {
  const X0 = 40, CW = 70, digits = []; let busy = false, alive = true, raf = 0;
  const here = s('rect', { y: 12, height: 22, rx: 3, class: 'little-here' }), cells = s('g'), grow = s('rect', { y: 62, height: 80, rx: 14, class: 'little-grow' }), lo = s('text', { x: X0, y: 176, class: 'little-end l' }), hi = s('text', { x: X0 + 10 * CW, y: 176, class: 'little-end r' });
  const svg = s('svg', { viewBox: '0 0 780 190', class: 'little-pic' }, s('rect', { x: X0, y: 18, width: 700, height: 10, rx: 5, class: 'little-whole' }), here, cells, grow, lo, hi);
  const out = h('p', { class: 'round-out little-out', 'aria-live': 'polite' }), read = h('div', { class: 'motion-read little-read', 'aria-live': 'polite' }), thin = h('p', { class: 'fine' });
  function pick(i) {
    if (busy || digits.length >= L.MAX_DIGITS) return; sfx.tap(); busy = true;
    const done = () => { grow.style.display = 'none'; digits.push(i); busy = false; draw(); };
    if (reduced()) return done();
    const x = X0 + i * CW + 3, t0 = performance.now(); grow.style.display = '';
    const frame = t => { if (!alive) return; const k = ease(Math.min(1, (t - t0) / 380)); grow.setAttribute('x', (x + (X0 - x) * k).toFixed(1)); grow.setAttribute('width', (CW - 6 + (700 - CW + 6) * k).toFixed(1)); if (k >= 1) return done(); raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
  }
  function draw() {
    const n = digits.length, num = L.numberOf(digits), full = n >= L.MAX_DIGITS;
    clear(cells).append(Array.from({ length: 10 }, (_, i) => s('g', { class: 'little-cell' + (full ? ' off' : ''), role: 'button', tabindex: full ? null : 0, 'aria-label': `Zoom in on piece ${i}: from ${L.numberOf([...digits, i])}`, onclick: () => pick(i), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } } },
      s('rect', { x: X0 + i * CW + 3, y: 62, width: CW - 6, height: 80, rx: 14 }), s('text', { x: X0 + (i + 0.5) * CW, y: 115 }, String(i)))));
    lo.textContent = num; hi.textContent = L.nextOf(digits); for (const t of [lo, hi]) t.style.fontSize = Math.min(24, Math.floor(330 / ((n + 2) * 0.6))) + 'px';
    here.setAttribute('x', (X0 + 700 * Number(num) - (n >= 3 ? 1 : 0)).toFixed(1)); here.setAttribute('width', Math.max(2, 700 / 10 ** n).toFixed(1));
    svg.setAttribute('aria-label', `The number line from ${num} to ${L.nextOf(digits)}, cut into ten pieces. Tap a piece to zoom in on it.`);
    clear(out).append(n ? ['0.', digits.map((d, i) => h('span', { class: i === n - 1 ? 'here' : null }, String(d)))] : '0');
    thin.textContent = n >= 3 ? 'The yellow mark on the thin line at the top shows where you are between 0 and 1. It is drawn wide enough to see. Really it is far thinner than that.' : 'The thin line at the top is the whole way from 0 to 1. The yellow part is the piece you are looking at.';
    backBtn.disabled = topBtn.disabled = n === 0;
    clear(read).append(say(L.zoomLines(digits)), n >= 3 ? h('div', { class: 'row' }, tellBtn('Why there is no littlest number', { answer: 'Whatever number you pick, you can cut it in half, or write one more digit after the point, and get a smaller one.' })) : null);
  }
  const backBtn = h('button', { type: 'button', onclick: () => { if (busy) return; sfx.tap(); digits.pop(); draw(); } }, 'Zoom back out'), topBtn = h('button', { type: 'button', class: 'quiet', onclick: () => { if (busy) return; sfx.tap(); digits.length = 0; draw(); } }, 'Back to the whole line');
  root.append(h('section', { class: 'panel little' },
    h('p', { class: 'round-lead' }, 'What is the littlest number? Here is the number line from 0 to 1, cut into 10 pieces. Tap a piece to zoom in on it. Every zoom writes one more digit after the point.'),
    out, h('div', { class: 'round-box' }, svg), thin, h('div', { class: 'row' }, backBtn, topBtn), read));
  grow.style.display = 'none'; draw();
  return () => { alive = false; cancelAnimationFrame(raf); };
}

// The door. Each view ends with one line tying it to one other place, and only a place he can open: the frog to
// Parts (every hop is a half of a half); the zoom to Big and Small (both go 10 times smaller at a step) once that
// door is open for him, and until then to Blocks (places 10 times bigger, the other side of the point).
const MODES = [['half', 'Halfway, for ever'], ['zoom', 'Zoom in']];
function render(root, args = []) {
  let mode = MODES.some(m => m[0] === args[0]) ? args[0] : 'half', stop = null;
  const S = load(), modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to try' }), body = h('div'), onward = h('p', { class: 'onward' });
  const thread = () => (mode === 'half' ? ['Every hop is a half of a half. ', h('a', { href: '#/parts' }, 'Cut halves, quarters and eighths yourself in Parts.')]
    : S.doors && S.doors.big ? ['Every zoom is 10 times smaller. ', h('a', { href: '#/big' }, 'Big and Small goes 10 times smaller too, all the way inside an atom.')]
    : ['After the point, every place is 10 times smaller. Before it, every place is 10 times bigger. ', h('a', { href: '#/blocks' }, 'Build a number in Blocks and see.')]);
  interest(S.brain, 'parts', 1); save();
  function build() {
    if (stop) stop(); part(mode);
    clear(modes).append(MODES.map(([id, text]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); mode = id; history.replaceState(null, '', '#/little/' + id); build(); } }, text)));
    clear(body); stop = (mode === 'half' ? halfway(body) : zoom(body)) || null; clear(onward).append(...thread());
  }
  root.append(h('header', { class: 'head' }, h('h1', null, 'The littlest number'), h('p', { class: 'lede' }, 'Name a little number. Is there a littler one? Here are two ways to hunt for it.')), modes, body, onward);
  build();
  return () => { if (stop) stop(); };
}
export { render, halfway, zoom };

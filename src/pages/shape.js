// Shapes: put some corners evenly round a circle, join them up, and see what you get. Join every corner for a
// plain shape; skip some and it turns into a star (or falls apart into several shapes, and the reason is a number
// one). "Walk round it" shows the turning at each corner adding up.
import { h, s, rich, clear } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save } from '../core/store.js';
import { shapeFacts, corners, loops, maxSkip } from '../core/shape.js';
import { interest } from '../brain/model.js';
import { reduced } from '../ui/dom.js';
import { tellBtn } from '../notes/tell.js';

function render(root) {
  const S = load(); let n = 5, k = 1, walking = 0;
  if (S.doors && S.doors.shape) S.doors.shape.seen = true;
  interest(S.brain, 'shape', 1); save();
  const pic = h('div', { class: 'shape-pic' }), facts = h('div', { class: 'shape-facts', 'aria-live': 'polite' }), turned = h('p', { class: 'shape-turned' }), nOut = h('b', null), kOut = h('b', null);
  const step = (out, label, f) => h('div', { class: 'parts-step' }, h('span', null, label), h('span', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': label + ': one less', onclick: () => { f(-1); draw(); sfx.tap(); } }, '−'), out, h('button', { type: 'button', 'aria-label': label + ': one more', onclick: () => { f(1); draw(); sfx.tap(); } }, '+')));
  function draw() {
    k = Math.min(k, maxSkip(n)); nOut.textContent = n; kOut.textContent = k; walking++; turned.textContent = '';
    const P = corners(n, 120), f = shapeFacts(n, k), svg = s('svg', { viewBox: '-150 -150 300 300', class: 'shape-svg', role: 'img', 'aria-label': f.name });
    svg.append(s('circle', { r: 120, class: 'shape-ring' }));
    for (const loop of loops(n, k)) svg.append(s('path', { d: 'M' + loop.map(i => P[i].map(v => v.toFixed(1)).join(',')).join('L') + 'Z', class: 'shape-line', 'fill-rule': 'evenodd' }));
    for (const [x, y] of P) svg.append(s('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 5, class: 'shape-pt' }));
    const walker = s('circle', { r: 9, class: 'shape-walker', cx: P[0][0], cy: P[0][1], opacity: 0 }); svg.append(walker);
    clear(pic).append(svg);
    clear(facts).append(h('h2', null, f.name), ...f.lines.map(l => h('p', null, rich(l))), h('div', { class: 'row' }, f.g === 1 ? h('button', { type: 'button', class: 'primary', onclick: () => walk(P, f, walker) }, 'Walk round it') : null, tellBtn(`${f.name}, from ${n} corners`, { answer: f.lines[f.lines.length - 1] })));
  }
  // a dot walks the whole shape; at each corner it turns, and the turning is added up
  function walk(P, f, walker) {
    const me = ++walking, order = loops(n, k)[0], each = f.total / n; let i = 0, sum = 0;
    walker.setAttribute('opacity', 1); turned.textContent = 'Turned so far: 0 degrees';
    const leg = () => {
      if (me !== walking || !walker.isConnected) return;
      const a = P[order[i % order.length]], b = P[order[(i + 1) % order.length]], t0 = performance.now(), ms = reduced() ? 1 : 420;
      const move = t => { if (me !== walking) return; const u = Math.min(1, (t - t0) / ms), e = u * u * (3 - 2 * u); walker.setAttribute('cx', a[0] + (b[0] - a[0]) * e); walker.setAttribute('cy', a[1] + (b[1] - a[1]) * e);
        if (u < 1) return requestAnimationFrame(move);
        i++; sum += each; sfx.tick(i); turned.textContent = `Turned so far: ${Math.round(sum)} degrees${i === order.length ? (k === 1 ? '. One full turn.' : `. ${k} full turns.`) : ''}`;
        if (i < order.length) setTimeout(leg, 160); else { sfx.yes(); setTimeout(() => { if (me === walking) walker.setAttribute('opacity', 0); }, 900); } };
      requestAnimationFrame(move);
    };
    leg();
  }
  root.append(h('header', { class: 'head' }, h('h1', null, 'Shapes'), h('p', { class: 'lede' }, 'Put some corners round a circle and join them up. Then try skipping some.')),
    h('div', { class: 'parts' }, h('section', { class: 'panel parts-left' }, pic, turned, step(nOut, 'Corners', d => { n = Math.max(3, Math.min(12, n + d)); }), step(kOut, 'Join every', d => { k = Math.max(1, Math.min(maxSkip(n), k + d)); })), h('div', { class: 'parts-right' }, h('section', { class: 'panel' }, facts))));
  draw();
}
export { render };

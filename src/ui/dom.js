// Small helpers for building the page without a framework.
import { fmt } from '../core/numbers.js';

// The page's own append() turns an empty slot into the word "null" (and a list into "[object ...]"). Code all over
// the app builds a row of pieces where some are "nothing this time", so here append is taught to skip the nothings
// and open up lists, once, for everything. (Found on the year wheel, 2026-12-27: with no place set, the daylight
// line was a blank slot, and the wheel said "null".)
for (const proto of [Element.prototype, DocumentFragment.prototype]) {
  const plain = proto.append;
  proto.append = function (...kids) { return plain.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false)); };
}
function fill(el, kids) { for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k))); return el; }
function setAll(el, attrs) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.setAttribute('class', v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  return el;
}
// h('p', { class: 'x', onclick: f }, 'text', child)
const h = (tag, attrs, ...kids) => fill(setAll(document.createElement(tag), attrs), kids);
const s = (tag, attrs, ...kids) => fill(setAll(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs), kids);

// Every number is a place: a link to its page in the atlas.
const visitable = n => { try { const b = BigInt(n); return b >= 0n && b <= 10n ** 12n; } catch { return false; } };
const num = (n, text) => (visitable(n) ? h('a', { class: 'num', href: `#/n/${BigInt(n)}` }, text ?? fmt(n)) : h('span', { class: 'numplain' }, text ?? fmt(n)));
// Turn a sentence into nodes, with each whole number in it a door to that number. Clock times, fractions and
// anything glued to a letter are left alone.
function rich(text, o = {}) {
  const out = [], re = /\d[\d,]*\d|\d/g; let last = 0, m;
  while ((m = re.exec(text))) {
    const before = text[m.index - 1] || '', after = text[m.index + m[0].length] || '';
    if (/[:/A-Za-z−]/.test(before) || /[:/A-Za-z]/.test(after)) continue;
    if ((before === '.' && /\d/.test(text[m.index - 2] || '')) || (after === '.' && /\d/.test(text[m.index + m[0].length + 1] || ''))) continue;   // 9.8 is one number, not a 9 and an 8
    const digits = m[0].replace(/,/g, ''); if (o.plain || digits.length > 13) continue;
    out.push(text.slice(last, m.index), num(digits, m[0])); last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}
// Sentences made in core (a list of { t, text }, t being 'big', 'p', 'work' or 'fine') as paragraphs; sums that follow one another share a box.
function sayLines(lines) {
  const out = [];
  for (const x of lines) {
    if (x.t === 'work') { const last = out[out.length - 1]; if (last && last.className === 'code-work') last.append(h('p', null, rich(x.text))); else out.push(h('div', { class: 'code-work' }, h('p', null, rich(x.text)))); }
    else out.push(h('p', { class: x.t === 'big' ? 'motion-big' : x.t === 'fine' ? 'fine' : null }, rich(x.text)));
  }
  return out;
}
const clear = el => { el.textContent = ''; return el; };
const go = href => { location.hash = href; };
// the path of a gear wheel with the given number of teeth
function gearPath(teeth, outer, inner) {
  const pts = [], step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) { const a = i * step; for (const [da, r] of [[-0.28, inner], [-0.14, outer], [0.14, outer], [0.28, inner]]) pts.push(`${(Math.cos(a + da * step * 1.6) * r).toFixed(2)},${(Math.sin(a + da * step * 1.6) * r).toFixed(2)}`); }
  return 'M' + pts.join('L') + 'Z';
}
const gear = (size = 44, teeth = 10) => s('svg', { class: 'gear', viewBox: '-50 -50 100 100', width: size, height: size, 'aria-hidden': 'true' }, s('path', { d: gearPath(teeth, 46, 35) }), s('circle', { r: 11, class: 'gear-hole' }));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still');
// count a number up on screen, then call done
function countUp(el, to, ms, done) {
  const target = BigInt(to);
  if (reduced() || target < 0n || ms <= 0) { el.textContent = fmt(target); done && done(); return; }
  const t0 = performance.now();
  const frame = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = k >= 1 ? fmt(target) : fmt(target * BigInt(Math.round(e * 1000)) / 1000n); if (k < 1) requestAnimationFrame(frame); else done && done(); };
  requestAnimationFrame(frame);
}
export { h, s, num, rich, sayLines, clear, go, gear, gearPath, countUp, reduced, visitable };

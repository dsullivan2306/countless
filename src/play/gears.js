// The gear game's puzzles. A number goes in, passes through a row of gears (+4, ×2, ÷3...), and has to come out
// as the target. Pure functions: making a puzzle, running a row of gears, and finding every answer (for the tests).
//   puzzle: { id, start, target, slots: [gear or null], tray: [gears], secret: [gears], hideStart }
//   slots that are null are his to fill from the tray; hideStart means he works out what went in.
import { fmt, MINUS } from '../core/numbers.js';
import { ri, pk, shuffle } from '../brain/ideas.js';

const gear = (t, n) => ({ t, n, label: `${t}${n}` });
const same = (a, b) => a.t === b.t && a.n === b.n;
// one gear turning: the new number, or why it jams
function turn(v, g) {
  if (g.t === '+') return { v: v + g.n };
  if (g.t === MINUS) return v - g.n < 0 ? { jam: `${fmt(v)} is too small to take ${g.n} away.` } : { v: v - g.n };
  if (g.t === '×') return v * g.n > 9999 ? { jam: 'That gets too big for this machine.' } : { v: v * g.n };
  return v % g.n ? { jam: `${fmt(v)} won't split into ${g.n} equal groups.` } : { v: v / g.n };
}
function run(start, gears) {
  const values = []; let v = start;
  for (let i = 0; i < gears.length; i++) { const r = turn(v, gears[i]); if (r.jam) return { values, jam: { at: i, why: r.jam } }; v = r.v; values.push(v); }
  return { values, jam: null, out: v };
}
const undo = g => gear({ '+': MINUS, [MINUS]: '+', '×': '÷', '÷': '×' }[g.t], g.n);

// a row of n gears that really works from a small start, mixing adding with multiplying
function chain(r, n, hard) {
  for (let tries = 0; tries < 400; tries++) {
    const start = ri(r, 2, hard ? 12 : 8), gs = []; let v = start, okay = true;
    for (let i = 0; i < n && okay; i++) {
      const kinds = ['+', MINUS, '×', ...(hard || n > 2 ? ['÷'] : [])], t = pk(r, kinds);
      const g = t === '+' ? gear('+', ri(r, 1, hard ? 15 : 9)) : t === MINUS ? gear(MINUS, ri(r, 1, Math.min(9, Math.max(1, v - 1)))) : t === '×' ? gear('×', pk(r, hard ? [2, 3, 4, 5, 10] : [2, 3, 10])) : gear('÷', pk(r, [2, 3, 5].filter(d => v % d === 0 && v / d >= 2).concat(v % 2 === 0 ? [2] : [])));
      const res = g.n ? turn(v, g) : { jam: 1 };
      if (res.jam || res.v < 1 || res.v > (hard ? 400 : 99) || gs.some(x => same(x, g)) || (gs.length && same(undo(gs[gs.length - 1]), g))) okay = false; else { gs.push(g); v = res.v; }
    }
    const mixed = gs.some(g => g.t === '+' || g.t === MINUS) && gs.some(g => g.t === '×' || g.t === '÷');
    if (okay && mixed && v !== start) return { start, gears: gs, target: v };
  }
  return { start: 3, gears: [gear('+', 4), gear('×', 2)], target: 14 };
}
// every way of filling the empty slots from the tray that reaches the target
function solve(p) {
  if (p.hideStart) return [[...p.slots]];
  const empty = p.slots.map((s, i) => (s ? -1 : i)).filter(i => i >= 0), out = [];
  const go = (k, used, row) => {
    if (k === empty.length) { const r = run(p.start, row); if (!r.jam && r.out === p.target) out.push([...row]); return; }
    for (let i = 0; i < p.tray.length; i++) if (!used.has(i)) { used.add(i); row[empty[k]] = p.tray[i]; go(k + 1, used, row); used.delete(i); }
  };
  go(0, new Set(), [...p.slots]);
  return out;
}
const spare = (r, taken, hard) => { for (;;) { const g = pk(r, [gear('+', ri(r, 1, 9)), gear(MINUS, ri(r, 1, 9)), gear('×', pk(r, hard ? [2, 3, 4, 5] : [2, 3])), gear('÷', 2)]); if (!taken.some(x => same(x, g))) return g; } };

// one puzzle for a game idea. s is how solid the idea is, so the numbers grow with him.
function make(id, r, s = 0.5) {
  const hard = s > 0.6;
  for (let tries = 0; tries < 200; tries++) {
    let p;
    if (id === 'g.back') { const c = chain(r, hard ? 3 : 2, false); p = { start: c.start, target: c.target, slots: [...c.gears], tray: [], secret: c.gears, hideStart: true }; }
    else if (id === 'g.mystery') {
      const c = chain(r, 3, hard), k = ri(r, 0, 2), tray = [c.gears[k]]; while (tray.length < 4) tray.push(spare(r, [...c.gears, ...tray], hard));
      p = { start: c.start, target: c.target, slots: c.gears.map((g, i) => (i === k ? null : g)), tray: shuffle(r, tray), secret: c.gears };
    } else {
      const n = id === 'g.two' ? 2 : id === 'g.four' ? 4 : 3, c = chain(r, n, hard || id === 'g.four'), tray = [...c.gears];
      if (id === 'g.choose') while (tray.length < n + 2) tray.push(spare(r, tray, hard));
      p = { start: c.start, target: c.target, slots: Array(n).fill(null), tray: shuffle(r, tray), secret: c.gears };
    }
    p.id = id;
    const sols = solve(p).length;
    if (id === 'g.mystery' ? sols === 1 : p.hideStart || (sols >= 1 && sols <= 2)) return p;   // no puzzle where nearly any order works
  }
  return { id, start: 3, target: 14, slots: [null, null], tray: [gear('×', 2), gear('+', 4)], secret: [gear('+', 4), gear('×', 2)] };
}
const GAME_IDEAS = ['g.two', 'g.three', 'g.choose', 'g.back', 'g.mystery', 'g.four'];
export { gear, same, turn, run, undo, solve, make, GAME_IDEAS };

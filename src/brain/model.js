// The learner model: what he knows easily, what's growing, and what to offer next. Plain rules, no AI, and nothing
// here touches the page or the network: every function takes the model `m` and changes it, so tests/brain.mjs can
// play whole pretend childhoods through it. It lives only on this iPad (store.js saves it).
//
// How it works:
//   Each idea has a strength from 0 to 1. Right, alone and quickly raises it most; right raises it; right after help
//   barely; a miss lowers it a little. Remembering after days away counts for more, and moves the idea to a longer
//   wait before it comes back (1 day, 3, 7, 16, 35, 75).
//   The first few questions are a staircase: each one he gets jumps further up the map, each miss steps back, so a
//   strong start isn't stuck on 2 + 3. After that, most of what's offered is solid ground, some is at the edge
//   (more when it's all going easily, less when it's hard, aiming for right about 8 or 9 times in 10), and now and
//   then one is far past him, just to wonder at: missing those doesn't count.
//   Two misses in a row on one idea and the next question is the idea underneath it. A named slip (slips.js) brings
//   the same idea back a few turns later. An idea that keeps going badly is set aside: it rests until the ideas
//   underneath are properly solid and a few days have passed, then gets a fresh start.
//
//   Levels are earned, not given (a rule borrowed from Jane Street's Socratic tutor). An idea he's been asked about
//   can't count as solid until he's got it right alone at least twice, and at least once "cold": not on a day when
//   the answer had just been shown to him. Getting there with a clue brings the same idea back a few turns later,
//   to try alone. Each idea also has a level from 0 to 5 for Dad's page (see level() below); the top one, "could
//   teach it", comes from standing by a right answer when challenged, or from really explaining it to Dad.
import { IDEAS, MAX_DEPTH } from './ideas.js';

const START = 0.5, GOOD = 0.75, READY = 0.6, REST = 0.3, WAIT = [0, 1, 3, 7, 16, 35, 75];
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const fresh = day => ({ v: 1, born: day, ideas: {}, turn: 0, run: [], days: [], recent: [], queue: [], bias: 0, interest: {}, slips: {}, find: { on: true, depth: 2, misses: 0, n: 0 } });

const rec = (m, id) => m.ideas[id];
const strength = (m, id) => (rec(m, id) ? rec(m, id).s : START);
const ensure = (m, id, day) => (m.ideas[id] = m.ideas[id] || { s: START, n: 0, d: day, miss: 0, box: 0, quick: 0, slips: {} });
// ready to try once everything underneath is fairly solid, or once he's shown he can do it anyway
const ready = (m, id) => { const r = rec(m, id); return (!!r && r.n > 0 && r.s >= START) || IDEAS[id].needs.every(k => rec(m, k) && rec(m, k).s >= READY); };
// doing something hard means the ideas underneath are there too
function lift(m, id, s, day, full, depth = 0) {
  if (depth > 8) return;
  const r = ensure(m, id, day);
  if (r.s < s) r.s = full ? s : Math.min(s, r.s + 0.28);
  if (depth > 0 && r.n) r.d = day;   // it just got used, so it doesn't need to come back on its own for a while
  for (const k of IDEAS[id].needs) lift(m, k, s, day, full, depth + 1);
}
// right alone at least twice, and at least once cold
const earned = r => (r.alone || 0) >= 2 && (r.cold || 0) >= 1;
// The level of one idea, for Dad's page:
//   0 not met . 1 has met it . 2 gets there with help . 3 has done it alone . 4 does it alone, and it has lasted
//   5 could teach it (stood by it when challenged, or explained it to Dad)
//   -1 taken as known, because he does harder things that need it (never asked directly)
function level(m, id) {
  const r = rec(m, id); if (!r) return 0;
  if (!r.n) return r.met ? 1 : r.s >= GOOD ? -1 : 0;
  if (r.taught || ((r.sure || 0) >= 1 && (r.alone || 0) >= 3 && (r.cold || 0) >= 2 && r.s >= 0.85)) return 5;
  if (earned(r) && r.s >= GOOD) return 4;
  if ((r.alone || 0) >= 1) return 3;
  return (r.helped || 0) >= 1 ? 2 : 1;
}
// "Are you sure?": he was right, was challenged, and either stood by it or backed down
function defend(m, id, stood, day = 0) { const r = ensure(m, id, day); if (stood) r.sure = (r.sure || 0) + 1; else r.wobble = (r.wobble || 0) + 1; }
// Dad says he explained it well enough to teach it
function teach(m, id, day = 0) { if (IDEAS[id]) ensure(m, id, day).taught = day || 1; }
// digging deeper by choice: how many times, and the furthest down in one go
function dug(m, depth) { m.digs = m.digs || { n: 0, best: 0 }; if (depth === 1) m.digs.n++; m.digs.best = Math.max(m.digs.best, depth); }
// the ideas that lean directly on this one: where "dig deeper" goes
const above = id => Object.keys(IDEAS).filter(x => IDEAS[x].make && IDEAS[x].needs.includes(id));
// set aside: tried a few times and still going badly
const resting = (m, id) => { const r = rec(m, id); return !!r && r.n >= 2 && r.s < REST; };
const weakest = (m, ids) => ids.slice().sort((a, b) => strength(m, a) - strength(m, b))[0];
const seenToday = (m, day) => { if (m.days[m.days.length - 1] !== day) { m.days.push(day); if (m.days.length > 90) m.days.shift(); } };

// Note what happened. how: 'easy' (right, alone, quickly), 'right', 'help' (right after a hint or a second try), 'miss'.
// o: { day, ms, slip, far }
function note(m, id, how, o = {}) {
  if (!IDEAS[id]) return;
  const day = o.day ?? 0; seenToday(m, day);
  const r = ensure(m, id, day), finding = m.find.on;
  const done = () => { m.turn++; m.recent = [...m.recent, id].slice(-4); };
  if (o.far && how !== 'easy' && how !== 'right') { r.met = (r.met || 0) + 1; return done(); }   // nobody's supposed to know those
  const away = day - r.d;
  if (how === 'miss') { r.s = Math.max(0, r.s - (finding ? 0.06 : 0.15)); r.miss++; r.box = Math.max(0, r.box - 1); }
  else {
    const up = { easy: 0.45, right: 0.25, help: 0.05 }[how];
    r.s = Math.min(1, r.s + up * (1 - r.s) * (away >= 1 ? 1.3 : 1));
    if (how !== 'help') { r.miss = 0; if (r.n === 0 || away >= WAIT[r.box]) r.box = Math.min(WAIT.length - 1, r.box + 1); if (how === 'easy') r.quick++; }
  }
  if (how === 'easy' || how === 'right') { r.alone = (r.alone || 0) + 1; if (r.shown !== day) r.cold = (r.cold || 0) + 1; }
  else { r.shown = day; if (how === 'help') r.helped = (r.helped || 0) + 1; else r.missed = (r.missed || 0) + 1; }
  if (!earned(r)) r.s = Math.min(r.s, GOOD - 0.01);   // earned, not given
  r.n++; r.d = day;
  if (o.ms) r.ms = r.ms ? Math.round(r.ms * 0.7 + o.ms * 0.3) : Math.round(o.ms);
  if (o.slip) { r.slips[o.slip] = (r.slips[o.slip] || 0) + 1; m.slips[o.slip] = (m.slips[o.slip] || 0) + 1; }
  m.run = [...m.run, how === 'miss' ? 0 : how === 'help' ? 0.5 : 1].slice(-8);
  if (how === 'easy' || how === 'right') for (const k of IDEAS[id].needs) lift(m, k, Math.max(r.s, finding || o.far ? 0.8 : 0), day, finding || o.far);
  if (finding) {
    const f = m.find; f.n++;
    if (how === 'easy') f.depth += 2; else if (how === 'right') f.depth += 1; else { f.depth -= 1; f.misses++; }
    f.depth = clamp(f.depth, 0, MAX_DEPTH);
    if (f.misses >= 2 || f.n >= 10) f.on = false;
  }
  if (how === 'miss' && r.miss >= 2 && IDEAS[id].needs.length) { const under = weakest(m, IDEAS[id].needs.filter(k => IDEAS[k].make)); if (under) m.queue.push({ id: under, at: m.turn + 1, why: 'under' }); r.miss = 0; }
  else if (((how === 'miss' && o.slip) || how === 'help') && !m.queue.some(q => q.id === id)) m.queue.push({ id, at: m.turn + 3, why: 'again' });   // back soon, to try alone
  done();
}

function weighted(r, list) {
  const total = list.reduce((t, x) => t + x.w, 0); let x = r() * total;
  for (const it of list) { x -= it.w; if (x <= 0) return it.id; }
  return list[list.length - 1].id;
}
const liking = (m, strand) => 1 + Math.min(1, (m.interest[strand] || 0) / 20);

// Which idea to offer next. flavor: a strand he picked, or null. Gives { id, why }:
//   why 'find' (the opening staircase), 'easy', 'edge', 'far', 'under' (the idea underneath), 'again' (after a slip)
function choose(m, o = {}) {
  const r = o.r || Math.random, day = o.day ?? 0;
  // o.ids: a fixed list to choose among (the gear game's own ideas), instead of everything that can be asked
  const pool = o.ids || Object.keys(IDEAS).filter(id => IDEAS[id].make && (!o.flavor || IDEAS[id].strand === o.flavor));
  const last2 = m.recent.slice(-2), qi = m.queue.findIndex(q => q.at <= m.turn && pool.includes(q.id) && !(last2.length === 2 && last2.every(x => x === q.id)));
  if (qi >= 0) { const q = m.queue.splice(qi, 1)[0]; return { id: q.id, why: q.why }; }
  const avoid = new Set(m.recent.slice(-2)), fresher = list => { const f = list.filter(x => !avoid.has(x.id ?? x)); return f.length ? f : list; };
  if (m.find.on) {
    const best = Math.min(...pool.map(id => Math.abs(IDEAS[id].depth - m.find.depth)));
    const near = fresher(pool.filter(id => Math.abs(IDEAS[id].depth - m.find.depth) === best));
    return { id: near[Math.floor(r() * near.length)], why: 'find' };
  }
  m.bias *= 0.9;
  const solid = [], edge = [], far = [];
  for (const id of pool) {
    const rc = rec(m, id), like = liking(m, IDEAS[id].strand);
    if (resting(m, id)) { if (day - rc.d < 3 || !IDEAS[id].needs.every(k => strength(m, k) >= 0.85)) continue; rc.s = 0.42; rc.miss = 0; }
    const s = strength(m, id);
    if (!ready(m, id)) far.push({ id, w: IDEAS[id].needs.every(k => ready(m, k)) ? 3 : 1 });
    // going back over solid ground: what's due comes first, and deeper ideas before shallow ones (they use the shallow ones anyway)
    else if (rc && rc.n && s >= GOOD) solid.push({ id, w: (day - rc.d >= WAIT[rc.box] ? 3 : 0.6) * like * (0.6 + IDEAS[id].depth) });
    else edge.push({ id, w: (0.4 + s) * like, met: !!(rc && rc.n) });
  }
  const rate = m.run.length ? m.run.reduce((a, b) => a + b, 0) / m.run.length : 0.85;
  // when it's been hard lately, nothing brand new: stay with ideas he's already met
  // and never two brand-new ideas close together: a new one gets a few turns to settle first
  const justNew = m.turn - (m.newAt ?? -99) < 5;
  if ((rate < 0.8 || justNew) && edge.filter(x => x.met).length + solid.length >= 4) for (let i = edge.length - 1; i >= 0; i--) if (!edge[i].met) edge.splice(i, 1);
  // steer toward right about 8 or 9 times in 10: more from the edge when it's going well, much less when it isn't
  const pEdge = clamp(0.36 + (rate - 0.86) * 1.6 + m.bias * 0.2, 0.06, 0.8);
  const pFar = rate <= 0.7 ? 0 : clamp(0.07 + m.bias * 0.05, 0, 0.2);
  const x = r(), first = x < pFar ? 'far' : x < pFar + pEdge ? 'edge' : 'easy';
  const groups = { far, edge, easy: solid }, order = { far: ['far', 'edge', 'easy'], edge: ['edge', 'easy', 'far'], easy: ['easy', 'edge', 'far'] }[first];
  // not the same idea as the last two turns, if anything else at all is on offer
  for (const why of order) { const list = groups[why].filter(x => !avoid.has(x.id)); if (list.length) { const id = weighted(r, list); if (!(rec(m, id) && rec(m, id).n)) m.newAt = m.turn; return { id, why }; } }
  for (const why of order) if (groups[why].length) return { id: weighted(r, groups[why]), why };
  return { id: pool[0], why: 'easy' };
}

// "Something harder" and "something gentler": his say in it. It fades over the next few questions.
const nudge = (m, dir) => { m.bias = clamp(m.bias + dir, -2, 2); };
// what he chooses to do counts: asking the machine about time, visiting numbers, picking a flavor
function interest(m, strand, amount = 1) { for (const k of Object.keys(m.interest)) m.interest[k] *= 0.995; m.interest[strand] = (m.interest[strand] || 0) + amount; }

// right, and how: quick enough to count as easy depends on how much there was to read and type
function judge(item, o) {
  if (o.hinted || o.tries > 1) return 'help';
  const quick = 4000 + 45 * item.text.length + (item.kind === 'number' ? 1200 * String(Math.abs(item.answer)).length : 0);
  return o.ms < quick ? 'easy' : 'right';
}

// for Dad's page: every idea lands in exactly one list
function sorted(m) {
  const out = { solid: [], growing: [], resting: [], next: [], later: [] };
  for (const id of Object.keys(IDEAS)) {
    const r = rec(m, id), met = !!r && r.n > 0;
    if (r && r.s >= GOOD) out.solid.push(id);
    else if (resting(m, id)) out.resting.push(id);
    else if (met) out.growing.push(id);
    else if (IDEAS[id].make && ready(m, id)) out.next.push(id);
    else out.later.push(id);
  }
  out.growing.sort((a, b) => rec(m, b).d - rec(m, a).d);
  return out;
}

export { START, GOOD, READY, REST, WAIT, resting, earned, level, defend, teach, dug, above, fresh, rec, strength, ready, note, choose, nudge, interest, judge, sorted };

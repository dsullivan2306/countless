// Checks the ideas (every question each one can make, its answer and its explanation) and the learner model
// (by playing pretend children through it).
import { ok, eq, done, seeded, checkSums, sumsIn } from './t.mjs';
import { IDEAS, STRANDS, MAX_DEPTH, ask } from '../src/brain/ideas.js';
import { see as seeFar } from '../src/core/circle.js';
import { fresh, note, choose, nudge, interest, judge, sorted, strength, ready, GOOD, level, defend, teach, dug, above, earned } from '../src/brain/model.js';
import { diagnose, echo, rival, SLIP_NAMES } from '../src/brain/slips.js';
import { BOLTS, bolts } from '../src/brain/lock.js';
import { fmt, MINUS, isPrime } from '../src/core/numbers.js';
import * as D from '../src/core/dates.js';

const ids = Object.keys(IDEAS), askable = ids.filter(id => IDEAS[id].make);
// the map itself
for (const id of ids) { const I = IDEAS[id]; ok(I.dad && I.ask && STRANDS[I.strand] && I.needs.every(k => IDEAS[k]), `${id} is filled in`); ok(I.needs.every(k => IDEAS[k].depth < I.depth), `${id} sits above what it needs`); }
ok(askable.length >= 45 && MAX_DEPTH >= 7, `enough ideas (${askable.length}) and depth (${MAX_DEPTH})`);

// every question, for several todays and both ends of "how solid"
const ctxs = [{ today: { y: 2026, m: 12, d: 27 }, birth: { y: 2020, m: 3, d: 14 } }, { today: { y: 2028, m: 2, d: 29 }, birth: null }, { today: { y: 2027, m: 7, d: 1 }, birth: { y: 2020, m: 3, d: 14 } }];
const T = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
let made = 0;
for (const id of askable) for (const ctx of ctxs) for (const s of [0.3, 0.9]) {
  const r = seeded(id.length * 7919 + ctx.today.d * 31 + s * 100);
  for (let i = 0; i < 120; i++) {
    const it = ask(id, r, ctx, s), where = `${id}: "${it.text}"`; made++;
    ok(it.text && it.text.length < 170 && Array.isArray(it.explain) && it.explain.length && it.explain.every(x => typeof x === 'string' && x), `${where} is well formed`);
    checkSums(it.explain, where); if (!it.claim) checkSums([it.text], where);
    if (it.claim && sumsIn(it.text).length) eq(sumsIn(it.text)[0].ok ? 'Right' : 'Not right', it.answer, `${where}: the claim is judged correctly`);
    if (it.flaw) { const bad = it.choices.filter(c => !sumsIn(c)[0].ok); ok(bad.length === 1 && bad[0] === it.answer, `${where}: exactly one line is false, and it's the answer`); }
    if (it.kind === 'number') { ok(Number.isInteger(it.answer) && (it.answer >= 0 || it.neg), `${where} has a whole-number answer`); ok(it.explain.join(' ').replace(/,/g, '').includes(String(Math.abs(it.answer))), `${where}: the explanation reaches ${it.answer}`); }
    else ok(it.choices.includes(it.answer) && new Set(it.choices).size === it.choices.length && it.choices.length >= 2, `${where} has its answer among the choices`);
    if (it.op) { const { t, a, b } = it.op; eq(it.answer, t === '+' ? a + b : t === MINUS ? a - b : t === '×' ? a * b : Math.floor(a / b), `${where} matches its sum`); }
    ok(diagnose(it, it.answer) === null, `${where}: the right answer is never called a slip`);
    if (it.kind === 'number') for (const wrong of [it.answer + 1, it.answer - 1, it.answer + 10, it.answer * 10, 0, 7]) { const d = diagnose(it, wrong); ok(d === null || (SLIP_NAMES[d.id] && d.say), `${where}: slips are named`); }
    // worked out again from the words of the question alone
    let m;
    if (id === 't.until') { m = it.text.match(/from (\w+) (\d+) to (\w+) (\d+)/); eq(it.answer, D.between({ y: ctx.today.y, m: D.MONTHS.indexOf(m[1]) + 1, d: +m[2] }, { y: ctx.today.y, m: D.MONTHS.indexOf(m[3]) + 1, d: +m[4] }), where); }
    if (id === 't.left') { m = it.text.match(/(\w+) (\d+)\. /); const mo = D.MONTHS.indexOf(m[1]) + 1; eq(it.answer, D.daysInMonth(ctx.today.y, mo) - m[2], where); }
    if (id === 't.weekday') { m = it.text.match(/is (\w+)\. What day will it be in (\d+) days/); eq(it.answer, D.WEEKDAYS[(D.WEEKDAYS.indexOf(m[1]) + +m[2]) % 7], where); }
    if (id === 't.leap' || id === 't.leap100') { m = it.text.match(/Is (\d+) a/); eq(it.answer, D.isLeap(+m[1]) ? 'Yes' : 'No', where); }
    if (id === 'n.prime') { m = it.text.match(/Can (\d+) dots/); eq(it.answer, isPrime(+m[1]) ? 'No' : 'Yes', where); }
    if (id === 'n.even') { m = it.text.replace(/,/g, '').match(/Is (\d+) even/); eq(it.answer, m[1] % 2 ? 'Odd' : 'Even', where); }
    if (id === 't.clock') { m = it.text.match(/from (\d+:\d+) to (\d+:\d+)/); eq(it.answer, T(m[2]) - T(m[1]), where); }
    if (id === 't.clockadd') { m = it.text.match(/It's (\d+:\d+)\. What time will it be in (\d+) minutes/); const t = T(m[1]) + +m[2]; eq(it.answer, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, where); }
    if (id === 'n.factors') { m = it.text.match(/into (\d+) with/); ok(it.choices.filter(c => m[1] % c === 0).join() === it.answer, `${where}: exactly one choice fits`); }
    if (id === 't.since') { m = it.text.match(/: (\d+)\. How many/); eq(it.answer, ctx.today.y - m[1], where); }
    if (id === 't.daysin' && (m = it.text.match(/February have in (\d+)/))) eq(it.answer, D.isLeap(+m[1]) ? 29 : 28, where);
    if (id === 'n.round') { m = it.text.match(/Which (ten|hundred) is (\d+)/); const st = m[1] === 'ten' ? 10 : 100; eq(it.answer, Math.round(m[2] / st) * st, where); }
    if (id === 'n.roundbig') { m = it.text.replace(/,/g, '').match(/Round (\d+) to the nearest (thousand|million)/); const st = m[2] === 'thousand' ? 1e3 : 1e6; eq(it.answer, Math.round(m[1] / st) * st, where); ok(m[1] % st !== st / 2 && m[1] % st !== 0, `${where}: neither a tie nor already round`); }
    if (id === 'n.updown') { m = it.text.match(/(\d+) (friends|eggs|cents|inches)\D+(\d+)/); eq(it.answer, /friends|eggs/.test(m[2]) ? Math.ceil(m[1] / m[3]) : Math.floor(m[1] / m[3]), where); ok(m[1] % m[3] !== 0, `${where}: something is left over`); }
    if (id === 'ci.across') { if ((m = it.text.match(/(?:radius of|always) (\d+) feet/))) eq(it.answer, 2 * m[1], where); else { m = it.text.match(/is (\d+) (?:inches|feet) across/); eq(it.answer, m[1] / 2, where); } }
    if (id === 'ci.round') { m = it.text.match(/is (\d+) (inches|feet) across/); eq(it.answer, `${Math.round(Math.PI * m[1])} ${m[2]}`, where); ok(Math.round(Math.PI * m[1]) > 3 * m[1], `${where}: more than 3 times across, as the working says`); }
    if (id === 'ci.far') { m = it.text.match(/From (\d+) feet up you can see about (\d+) miles.*from (\d+) feet up/); eq(Math.round(seeFar(+m[1])), m[2], where + ' (what it says you see)'); eq(it.answer, Math.round(seeFar(+m[3])), where); }
    if (id === 'f.halve') { m = it.text.match(/(\d+) times altogether/); if (it.kind === 'number') eq(it.answer, 2 ** m[1], where); else eq(it.answer, `1/${2 ** m[1]}`, where); }
    if (id === 'dc.small') { if ((m = it.text.match(/(0\.\d+) or (0\.\d+)/))) { eq(it.answer, String(Math.min(+m[1], +m[2])), where); ok(+m[1] !== +m[2], `${where}: the two are different`); } else { m = it.text.match(/of size (0\.0*1) /); eq(it.answer, Math.round(1 / +m[1]), where); } }
    if (id === 'n.pattern') { const seq = it.text.split('.')[0].split(', ').map(Number); ok(seq.length >= 4 && seq.every(Number.isFinite) && it.answer !== seq.at(-1), `${where} is a real sequence`); }
    if (id === 'a.many') eq(it.answer, it.text.split(' + ').reduce((a, b) => a + +b, 0), where);
  }
}

// slips, by name
const slip = (text, op, answer, given, extra = {}) => (diagnose({ kind: 'number', text, op, answer, ...extra }, given) || {}).id;
eq(slip('27 + 15', { t: '+', a: 27, b: 15 }, 42, 32), 'carry', 'forgot the new ten'); eq(slip('52 − 37', { t: MINUS, a: 52, b: 37 }, 15, 25), 'borrow', 'smaller from bigger');
eq(slip('6 × 7', { t: '×', a: 6, b: 7 }, 42, 48), 'neighbor', 'next-door fact'); eq(slip('6 × 7', { t: '×', a: 6, b: 7 }, 42, 13), 'op', 'added instead'); eq(slip('30 ÷ 7', { t: '÷', a: 30, b: 7 }, 4, 2), 'leftover', 'gave the leftover');
eq(slip('x', null, 42, 24), 'flip', 'swapped digits'); eq(slip('x', null, 9, 10, { fence: true }), 'fence', 'days off by one'); eq(slip('x', null, 3600, 360), 'zeros', 'lost a zero'); eq(slip('x', null, 342, 352), 'place', 'tens off'); eq(slip('x', null, -4, 4, { neg: true }), 'sign', 'no minus sign'); eq(slip('x', null, 42, 77), undefined, 'no name for a plain miss'); eq(slip('79 − 69', { t: MINUS, a: 79, b: 69 }, 10, 1), undefined, '1 for 10 is not a lost zero');
// "Are you sure? Someone else says...": only where a real slip gives a believable other answer
eq(rival({ kind: 'number', op: { t: '+', a: 27, b: 15 }, answer: 42 }), 32, 'the rival for 27 + 15 forgot the ten'); eq(rival({ kind: 'number', op: { t: MINUS, a: 52, b: 37 }, answer: 15 }), 25, 'the rival for 52 − 37'); eq(rival({ kind: 'number', op: { t: '×', a: 6, b: 7 }, answer: 42 }), 48, 'the rival for 6 × 7'); eq(rival({ kind: 'number', op: { t: '+', a: 1, b: 1 }, answer: 2 }), null, 'no rival for 1 + 1'); eq(rival({ kind: 'number', answer: 9 }), null, 'no rival without a sum');
// when there's no name, the world answers, but only when he's near
eq(echo({ kind: 'number', op: { t: '+', a: 27, b: 15 }, answer: 42 }, 40), '27 + 13 makes 40. This one is 27 + 15.', 'echo for adding'); eq(echo({ kind: 'number', op: { t: MINUS, a: 76, b: 46 }, answer: 30 }, 1), null, 'no echo when far off'); eq(echo({ kind: 'number', op: { t: MINUS, a: 76, b: 46 }, answer: 30 }, 26), 'Taking away 50 would leave 26. This one takes away 46.', 'echo for taking away'); eq(echo({ kind: 'number', op: { t: '×', a: 6, b: 7 }, answer: 42 }, 54), '54 is 6 × 9. This one is 6 × 7.', 'echo for times');
for (const [op, ans, given] of [[{ t: '+', a: 27, b: 15 }, 42, 40], [{ t: MINUS, a: 76, b: 46 }, 30, 26], [{ t: '×', a: 6, b: 7 }, 42, 54], [{ t: '÷', a: 30, b: 7 }, 4, 5]]) checkSums([echo({ kind: 'number', op, answer: ans }, given).replace(/ makes /, ' = ').replace(/ is (\d)/, ' = $1').replace(/ would be /, ' = ').replace(/(\d+) groups of (\d+)/, '$1 × $2')], 'echo is true');

// ---------- pretend children ----------
// "able" is how deep on the map this child can go at the start: sure below it, shaky at it, lost above it.
// Like a real child, a pretend one gets a little better at an idea each time they meet it, if it's within reach.
function play(able, turns, seed, o = {}) {
  const r = seeded(seed), m = fresh(0), log = [], learned = {};
  for (let t = 0; t < turns; t++) {
    const day = Math.floor(t / 12), c = choose(m, { r, day, flavor: o.flavor }), dp = IDEAS[c.id].depth;
    const base = dp < able ? 0.97 : dp === able ? 0.75 : dp === able + 1 ? 0.35 : 0.08, p = Math.min(0.97, base + (learned[c.id] || 0)), right = r() < p;
    if (base >= 0.3 && !o.fixed) learned[c.id] = (learned[c.id] || 0) + 0.06;
    const how = right ? (p > 0.9 ? 'easy' : 'right') : 'miss';
    note(m, c.id, how, { day, far: c.why === 'far', slip: !right && r() < 0.3 ? 'one' : undefined });
    log.push({ ...c, depth: dp, right, t, finding: c.why === 'find' });
  }
  return { m, log };
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const settled = [];
for (const able of [1, 2, 3, 5, 7]) for (const seed of [1, 2, 3]) {
  const { m, log } = play(able, 360, seed * 100 + able), after = log.filter(x => x.t >= 60), own = after.filter(x => x.why !== 'far');
  const rate = mean(own.map(x => +x.right)), far = after.filter(x => x.why === 'far').length / after.length, d = mean(log.slice(-150).filter(x => x.why !== 'far').map(x => x.depth));
  settled.push({ able, rate, d, deep: mean(log.slice(-150).map(x => +(x.depth >= 6))) });
  ok(rate > 0.76 && rate < 0.985, `a child at ${able} is right about 8 or 9 times in 10 (was ${rate.toFixed(2)})`);
  ok(far <= 0.16, `a child at ${able} gets a few far-off wonders, not many (${far.toFixed(2)})`);
  ok(!m.find.on && log.filter(x => x.finding).length <= 10, `the opening staircase ends for a child at ${able}`);
  ok(log.every((x, i) => i < 2 || !(x.id === log[i - 1].id && x.id === log[i - 2].id)), `no idea three times running for a child at ${able}`);
  ok(new Set(after.map(x => x.id)).size >= 6, `a child at ${able} sees a mix of ideas`);
  if (able <= 3) ok(mean(log.slice(-100).map(x => x.depth)) > mean(log.slice(20, 120).map(x => x.depth)), `a child who starts at ${able} is led deeper as they learn`);
  const s = sorted(m); ok(s.solid.length + s.growing.length + s.resting.length + s.next.length + s.later.length >= ids.length - 2, 'every idea is somewhere on Dad\'s page');
}
for (const a of [1, 3]) { const lo = mean(settled.filter(x => x.able === a).map(x => x.d)), hi = mean(settled.filter(x => x.able === a + 2).map(x => x.d)); ok(hi > lo + 0.5, `a child at ${a + 2} is offered deeper ideas than one at ${a} (${hi.toFixed(1)} against ${lo.toFixed(1)})`); }
{ const lo = mean(settled.filter(x => x.able === 3).map(x => x.deep)), hi = mean(settled.filter(x => x.able === 7).map(x => x.deep)); ok(hi > lo + 0.08, `a child at 7 spends more time on the deepest ideas than one at 3 (${hi.toFixed(2)} against ${lo.toFixed(2)})`); }
// even a child who never improves isn't hammered: still right more than 7 times in 10
for (const able of [1, 2, 4]) { const { log } = play(able, 360, 40 + able, { fixed: true }), own = log.filter(x => x.t >= 100 && x.why !== 'far'); ok(mean(own.map(x => +x.right)) > 0.7, `a child stuck at ${able} is still mostly right (${mean(own.map(x => +x.right)).toFixed(2)})`); }
// a strong start isn't stuck at the bottom: within 10 questions the staircase has climbed
{ const { log } = play(7, 10, 5); ok(Math.max(...log.map(x => x.depth)) >= 6, 'a strong child reaches deep ideas within 10 questions'); }
{ const { log } = play(0, 12, 6); ok(mean(log.slice(4).map(x => x.depth)) <= 2.5, 'a beginner is brought down to the first ideas quickly'); }
// picking a flavor
{ const { log } = play(5, 80, 9, { flavor: 'time' }); ok(log.every(x => IDEAS[x.id].strand === 'time'), 'a chosen flavor is kept to'); }
// two misses in a row: the idea underneath comes next
{ const m = fresh(0); m.find.on = false; note(m, 'a.trade', 'miss', { day: 0 }); note(m, 'a.trade', 'miss', { day: 0 }); const c = choose(m, { r: seeded(1), day: 0 }); ok(c.why === 'under' && IDEAS['a.trade'].needs.includes(c.id), `after two misses comes the idea underneath (${c.id})`); }
// a named slip: the same idea comes back within a few turns
{ const m = fresh(0), r = seeded(2); m.find.on = false; note(m, 'a.trade', 'miss', { day: 0, slip: 'carry' }); const next = []; for (let i = 0; i < 5; i++) { const c = choose(m, { r, day: 0 }); next.push(c.why + ':' + c.id); note(m, c.id, 'right', { day: 0 }); } ok(next.includes('again:a.trade'), `a slip brings the idea back (${next.join(' ')})`); eq(m.slips.carry, 1, 'and is counted'); }
// far-off wonders never count against him
{ const m = fresh(0); m.find.on = false; note(m, 'm.twotwo', 'miss', { day: 0, far: true }); ok(strength(m, 'm.twotwo') === 0.5 && m.run.length === 0, 'missing a far-off wonder changes nothing'); }
// remembering after days away moves an idea to a longer wait
{ const m = fresh(0); m.find.on = false; note(m, 'a.ten', 'easy', { day: 0 }); const b0 = m.ideas['a.ten'].box; note(m, 'a.ten', 'easy', { day: 0 }); eq(m.ideas['a.ten'].box, b0, 'again the same day: no longer wait'); note(m, 'a.ten', 'right', { day: 2 }); ok(m.ideas['a.ten'].box > b0, 'remembered after days: a longer wait'); }
// doing something hard lifts what's underneath
{ const m = fresh(0); m.find.on = false; note(m, 'a.trade', 'easy', { day: 0 }); ok(m.ideas['a.twotwo'].s > 0.5 && m.ideas['a.ten'] && ready(m, 'a.hundreds'), 'a hard idea done easily lifts the ones underneath'); }
// "something harder" really is
{ const depthWith = bias => { const d = []; for (let seed = 0; seed < 40; seed++) { const { m } = play(5, 120, 700 + seed); const r = seeded(seed); for (let i = 0; i < 6; i++) { m.bias = bias; const c = choose(m, { r, day: 20 }); d.push(strength(m, c.id) >= GOOD && c.why === 'easy' ? 0 : 1); } } return mean(d); }; ok(depthWith(2) > depthWith(-2) + 0.2, 'asking for harder gives more at the edge than asking for gentler'); const m = fresh(0); nudge(m, 5); eq(m.bias, 2, 'nudges are capped'); }
// levels are earned, not given: right once isn't solid; right twice, once cold, is
{ const m = fresh(0); m.find.on = false; eq(level(m, 'a.trade'), 0, 'not met: level 0'); note(m, 'a.trade', 'miss', { day: 0 }); eq(level(m, 'a.trade'), 1, 'met: level 1'); note(m, 'a.trade', 'help', { day: 0 }); eq(level(m, 'a.trade'), 2, 'with help: level 2');
  note(m, 'a.trade', 'easy', { day: 0 }); eq(level(m, 'a.trade'), 3, 'alone once: level 3'); note(m, 'a.trade', 'easy', { day: 0 }); note(m, 'a.trade', 'easy', { day: 0 }); ok(strength(m, 'a.trade') < GOOD && level(m, 'a.trade') === 3, 'right again the same day he was shown it: still not solid');
  note(m, 'a.trade', 'easy', { day: 2 }); ok(strength(m, 'a.trade') >= GOOD && level(m, 'a.trade') === 4 && earned(m.ideas['a.trade']), 'right cold, days later: level 4, and solid');
  defend(m, 'a.trade', true, 2); note(m, 'a.trade', 'easy', { day: 5 }); eq(level(m, 'a.trade'), 5, 'stood by it when challenged, and it lasted: level 5'); eq(level(m, 'a.twotwo'), -1, 'ideas underneath are taken as known, not counted as tested'); }
{ const m = fresh(0); m.find.on = false; note(m, 'a.ten', 'easy', { day: 0 }); ok(strength(m, 'a.ten') < GOOD, 'one right answer is never enough to call it solid'); teach(m, 'a.ten', 3); eq(level(m, 'a.ten'), 5, 'explaining it to Dad is level 5'); dug(m, 1); dug(m, 2); dug(m, 1); eq(JSON.stringify(m.digs), '{"n":2,"best":2}', 'digs are counted'); }
// getting there with a clue brings the idea back, to try alone
{ const m = fresh(0), r = seeded(4); m.find.on = false; note(m, 'a.trade', 'help', { day: 0 }); const next = []; for (let i = 0; i < 5; i++) { const c = choose(m, { r, day: 0 }); next.push(c.why + ':' + c.id); note(m, c.id, 'right', { day: 0 }); } ok(next.includes('again:a.trade'), `after help it comes back (${next.join(' ')})`); }
// digging deeper goes to ideas that lean on this one
ok(above('a.trade').includes('a.hundreds') && above('a.trade').every(id => IDEAS[id].needs.includes('a.trade') && IDEAS[id].make), 'above() finds the next ideas up');
// what he chooses counts
{ const m = fresh(0); interest(m, 'time', 30); ok(m.interest.time > 25, 'interest is kept'); }
eq(judge({ kind: 'number', text: '7 + 5', answer: 12 }, { ms: 3000, tries: 1 }), 'easy', 'quick and right'); eq(judge({ kind: 'number', text: '7 + 5', answer: 12 }, { ms: 30000, tries: 1 }), 'right', 'slow and right'); eq(judge({ kind: 'number', text: '7 + 5', answer: 12 }, { ms: 3000, tries: 2 }), 'help', 'second try'); eq(judge({ kind: 'number', text: '7 + 5', answer: 12 }, { ms: 3000, tries: 1, hinted: true }), 'help', 'after a hint');
console.log(`  ${made} questions made and checked; pretend children settle at: ${[1, 2, 3, 5, 7].map(a => a + '→' + mean(settled.filter(x => x.able === a).map(x => x.rate)).toFixed(2)).join('  ')}`);
// ---------- the lock on a shut door ----------
for (const id of Object.keys(IDEAS).filter(x => IDEAS[x].make)) {
  const m = fresh(0), plan = bolts(m, id);
  ok(plan.length === BOLTS && plan.every(k => IDEAS[k] && IDEAS[k].make), `${id}: a lock has three bolts that can each ask something`);
  eq(plan[BOLTS - 1], id, `${id}: the last bolt comes from behind the door`);
  ok(plan.slice(0, -1).every(k => (IDEAS[id].needs.some(n => IDEAS[n].make) ? IDEAS[id].needs.includes(k) : k === id)), `${id}: the first bolts come from what it leans on`);
  for (const k of plan) note(m, k, 'right', { day: 1 });
  ok(ready(m, id), `${id}: three bolts slid, and the model agrees he's ready`);
  const m2 = fresh(0); note(m2, id, 'miss', { day: 1, far: true }); eq(strength(m2, id), strength(fresh(0), id), `${id}: a miss at a lock costs nothing`);
}
{ const m = fresh(0); note(m, 'm.tens', 'easy', { day: 1 }); note(m, 'm.tens', 'easy', { day: 2 }); eq(bolts(m, 'mo.fall')[0], 'm.sq', 'the weakest idea under a door is asked first'); }
done('brain');

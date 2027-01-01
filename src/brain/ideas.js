// The ideas, and how each one makes a fresh question every time it's asked.
//   needs: the ideas underneath.  dad: its name on Dad's page.  ask: something to try at dinner.
//   make(r, ctx, s): r is a random-number function, ctx is { today, birth }, s is how solid the idea is (0 to 1),
//   so the numbers grow with him. It gives back { text, answer, explain, ... }:
//     kind 'number' (typed on the pad) or 'choice' (tap one of choices)
//     explain: how to think it through; every line with "=" is true arithmetic (tests/brain.mjs checks them all)
//     op: { t, a, b } when it's one plain sum, so a slip can be named (slips.js)
// Nothing here is a level or a score. It's a map of what leans on what.
import { MINUS, fmt, words, explainAdd, explainSub, explainMul, explainDiv } from '../core/numbers.js';
import { GAMES, letters } from '../core/life.js';
import { MONTHS, WEEKDAYS, daysInMonth, isLeap, monthDay, weekdayIndex, hm } from '../core/dates.js';
import { EVENTS } from '../core/events.js';
import { sit, placeName } from '../core/round.js';
import { see } from '../core/circle.js';

const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pk = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = (text, answer, explain, extra = {}) => ({ kind: 'number', text, answer, explain, ...extra });
const choice = (text, choices, answer, explain, extra = {}) => ({ kind: 'choice', text, choices, answer, explain, ...extra });
const YESNO = ['Yes', 'No'];

// true things that come in groups
const GROUPS = [
  [2, 'bird', 'birds', 'wings'], [2, 'bicycle', 'bicycles', 'wheels'], [3, 'triangle', 'triangles', 'sides'], [3, 'tricycle', 'tricycles', 'wheels'],
  [4, 'dog', 'dogs', 'legs'], [4, 'square', 'squares', 'corners'], [4, 'violin', 'violins', 'strings'], [5, 'starfish', 'starfish', 'arms'], [5, 'hand', 'hands', 'fingers'],
  [6, 'ant', 'ants', 'legs'], [6, 'guitar', 'guitars', 'strings'], [6, 'cube', 'cubes', 'faces'], [7, 'week', 'weeks', 'days'], [8, 'spider', 'spiders', 'legs'],
  [8, 'octopus', 'octopuses', 'arms'], [9, 'tic-tac-toe board', 'tic-tac-toe boards', 'squares'], [10, 'crab', 'crabs', 'legs'], [12, 'year', 'years', 'months'], [12, 'carton', 'cartons', 'eggs'],
];
const groupOf = (r, ns) => pk(r, GROUPS.filter(g => ns.includes(g[0])));
const groupText = (g, k) => `One ${g[1]} has ${g[0]} ${g[3]}. How many ${g[3]} on ${k} ${g[2]}?`;
const add = (a, b, text) => num(text || `${fmt(a)} + ${fmt(b)}`, a + b, explainAdd(a, b), { op: { t: '+', a, b } });
const sub = (a, b, text) => num(text || `${fmt(a)} ${MINUS} ${fmt(b)}`, a - b, explainSub(a, b), { op: { t: MINUS, a, b } });
const mul = (a, b, text) => num(text || `${fmt(a)} × ${fmt(b)}`, a * b, explainMul(a, b), { op: { t: '×', a, b } });
const div = (a, b, text) => num(text || `${fmt(a)} ÷ ${fmt(b)}`, Math.floor(a / b), explainDiv(a, b), { op: { t: '÷', a, b } });
const yearsApart = (from, to) => (from < 2000 && to > 2000 ? [`${from} + ${2000 - from} = 2000`, `2000 + ${to - 2000} = ${to}`, `${2000 - from} + ${to - 2000} = ${to - from}`] : [`${from} + ${to - from} = ${to}`]);
const FRAC = { 3: ['third', 'thirds'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 10: ['tenth', 'tenths'] };
const COUNT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

const IDEAS = {
  // ---------- adding and taking away ----------
  'a.ten': { strand: 'add', dad: 'Adding up to ten', ask: 'What\'s 4 and 5? How do you know?', needs: [], make: r => { const a = ri(r, 1, 8); return add(a, ri(r, 1, 10 - a)); } },
  'a.double': { strand: 'add', dad: 'Doubles (6 + 6, then 35 + 35)', ask: 'What\'s the biggest double you know?', needs: ['a.ten'], make: (r, c, s) => { const n = s > 0.6 ? ri(r, 11, 50) : ri(r, 3, 10); return add(n, n, r() < 0.4 ? `Double ${n}` : null); } },
  'a.maketen': { strand: 'add', dad: 'Making a ten (8 + 5)', ask: 'What\'s 8 and 5? Could you borrow 2 to make a ten?', needs: ['a.ten'], make: r => { const a = ri(r, 6, 9); return add(a, ri(r, 11 - a, 9)); } },
  'a.tens': { strand: 'add', dad: 'Adding tens and hundreds (30 + 40)', ask: 'What\'s 30 and 40? How about 300 and 400?', needs: ['a.ten'], make: (r, c, s) => { const k = s > 0.6 ? 100 : 10; return add(ri(r, 1, 9) * k, ri(r, 1, 9) * k); } },
  'a.tensones': { strand: 'add', dad: 'The tens stay (23 + 4)', ask: 'What\'s 42 and 5? Which part doesn\'t change?', needs: ['a.ten'], make: r => { const o = ri(r, 1, 5); return add(ri(r, 2, 8) * 10 + o, ri(r, 1, 9 - o)); } },
  'a.hop': { strand: 'add', dad: 'Hopping past the next ten (28 + 5)', ask: 'What\'s 28 and 5? How far is it to 30?', needs: ['a.maketen', 'a.tensones'], make: r => { const o = ri(r, 5, 9); return add(ri(r, 1, 8) * 10 + o, ri(r, 11 - o, 9)); } },
  'a.many': { strand: 'add', dad: 'Adding several numbers', ask: 'What\'s 7 and 5 and 3? Which two did you add first?', needs: ['a.maketen'], make: (r, c, s) => {
    const ns = Array.from({ length: s > 0.6 ? 4 : 3 }, () => (s > 0.6 && r() < 0.5 ? ri(r, 10, 40) : ri(r, 2, 9))), lines = []; let t = ns[0];
    for (const n of ns.slice(1)) { lines.push(`${t} + ${n} = ${t + n}`); t += n; }
    return num(ns.join(' + '), t, lines);
  } },
  'a.twotwo': { strand: 'add', dad: 'Tens with tens, ones with ones (23 + 14)', ask: 'What\'s 23 and 14? Tens first, or ones first?', needs: ['a.tensones', 'a.tens'], make: r => { const a1 = ri(r, 1, 7), a0 = ri(r, 1, 8); return add(a1 * 10 + a0, ri(r, 1, 8 - a1) * 10 + ri(r, 1, 9 - a0)); } },
  'a.trade': { strand: 'add', dad: 'Ten ones make a new ten (27 + 15)', ask: 'What\'s 27 and 15? What happened to the ones?', needs: ['a.twotwo', 'a.hop'], make: (r, c, s) => { const a0 = ri(r, 2, 9), top = s > 0.6 ? 8 : 4; return add(ri(r, 1, top) * 10 + a0, ri(r, 1, top) * 10 + ri(r, 10 - a0, 9)); } },
  'a.hundreds': { strand: 'add', dad: 'Adding in the hundreds (348 + 76)', ask: 'What\'s one more than 199? Ten more than 195?', needs: ['a.trade'], make: (r, c, s) => add(ri(r, 100, 899), s > 0.6 ? ri(r, 100, 999) : ri(r, 11, 99)) },
  'a.big': { strand: 'add', dad: 'Adding in the thousands, and years', ask: 'What year will it be 100 years after you were born?', needs: ['a.hundreds'], make: r => {
    if (r() < 0.5) { const y = ri(r, 1066, 1990), n = ri(r, 25, 600); return num(`What year is ${n} years after ${y}?`, y + n, [`${y} + ${n} = ${y + n}`], { op: { t: '+', a: y, b: n }, plain: true }); }
    return add(ri(r, 1000, 6999), ri(r, 1000, 2999));
  } },
  's.ten': { strand: 'add', dad: 'Taking away within ten', ask: 'You have 9 and eat 4. How many left?', needs: ['a.ten'], make: r => { const a = ri(r, 3, 10); return sub(a, ri(r, 1, a - 1)); } },
  's.teen': { strand: 'add', dad: 'Taking away past ten (13 − 5)', ask: 'What\'s 13 take away 5? Can you stop at 10 on the way?', needs: ['s.ten', 'a.maketen'], make: r => { const a = ri(r, 11, 18); return sub(a, ri(r, a - 9, 9)); } },
  's.apart': { strand: 'add', dad: 'How far apart (52 and 49)', ask: 'How far is it from 49 to 52?', needs: ['s.teen'], make: (r, c, s) => { const b = ri(r, 18, s > 0.6 ? 480 : 95), a = b + ri(r, 2, 6); return sub(a, b, r() < 0.5 ? `How far apart are ${b} and ${a}?` : null); } },
  's.two': { strand: 'add', dad: 'Taking away two-digit numbers (58 − 23)', ask: 'What\'s 58 take away 20? Take away 23?', needs: ['s.ten', 'a.tensones'], make: r => { const a1 = ri(r, 3, 9), a0 = ri(r, 1, 9); return sub(a1 * 10 + a0, ri(r, 1, a1 - 1) * 10 + ri(r, 0, a0)); } },
  's.borrow': { strand: 'add', dad: 'Opening a ten to take away (52 − 37)', ask: 'What\'s 52 take away 37? Would counting up from 37 be easier?', needs: ['s.two', 's.teen'], make: r => { const a0 = ri(r, 0, 8), a1 = ri(r, 3, 9); return sub(a1 * 10 + a0, ri(r, 1, a1 - 2) * 10 + ri(r, a0 + 1, 9)); } },
  's.hundred': { strand: 'add', dad: 'What\'s left from 100 or 1,000', ask: 'Something costs 64 cents and you pay a dollar. How much back?', needs: ['s.borrow'], make: (r, c, s) => {
    if (s > 0.6) return sub(1000, ri(r, 101, 989));
    const n = ri(r, 11, 89); return sub(100, n, r() < 0.5 ? `You pay a dollar for something that costs ${n} cents. How many cents do you get back?` : null);
  } },
  's.three': { strand: 'add', dad: 'Taking away in the hundreds', ask: 'What\'s 500 take away 125?', needs: ['s.borrow', 'a.hundreds'], make: r => { const a = ri(r, 200, 999); return sub(a, ri(r, 11, a - 50)); } },

  // ---------- times and sharing ----------
  'm.groups': { strand: 'times', dad: 'Groups of 2, 5 and 10', ask: 'Count by fives on your fingers. What\'s 7 fives?', needs: ['a.double', 'a.tens'], make: r => { const g = groupOf(r, [2, 5, 10]), k = ri(r, 2, 10); return mul(k, g[0], r() < 0.6 ? groupText(g, k) : null); } },
  'm.facts': { strand: 'times', dad: 'Threes and fours', ask: 'What\'s 3 sevens? Double it and one more seven.', needs: ['m.groups'], make: r => { const g = groupOf(r, [3, 4]), k = ri(r, 3, 9); return mul(k, g[0], r() < 0.5 ? groupText(g, k) : null); } },
  'm.facts2': { strand: 'times', dad: 'Sixes, sevens, eights and nines', ask: 'What\'s 9 sixes? What\'s 10 sixes?', needs: ['m.facts'], make: r => { const g = groupOf(r, [6, 7, 8, 9]), k = ri(r, 6, 9); return mul(k, g[0], r() < 0.5 ? groupText(g, k) : null); } },
  'm.tens': { strand: 'times', dad: 'Times with tens (30 × 4)', ask: 'What\'s 6 tens? What\'s 6 thirties?', needs: ['m.groups', 'a.tens'], make: (r, c, s) => { const a = ri(r, 2, 9), b = ri(r, 2, 9), v = s > 0.6 ? ri(r, 0, 2) : 0; return v === 0 ? mul(a * 10, b) : v === 1 ? mul(a * 10, b * 10) : mul(a * 100, b); } },
  'm.sq': { strand: 'times', dad: 'Squares (7 × 7)', ask: 'How many squares on a checkerboard, 8 by 8?', needs: ['m.facts'], make: (r, c, s) => { const n = s > 0.6 ? ri(r, 11, 20) : ri(r, 2, 10); return mul(n, n, r() < 0.4 ? `A square has ${n} rows of ${n} dots. How many dots?` : null); } },
  'm.split': { strand: 'times', dad: 'Splitting a big times (7 × 12)', ask: 'What\'s 7 twelves? Can you split the 12?', needs: ['m.facts2', 'm.tens', 'a.trade'], make: (r, c, s) => mul(ri(r, 3, 9), s > 0.6 ? ri(r, 21, 99) : ri(r, 11, 19)) },
  'm.split3': { strand: 'times', dad: 'One digit times hundreds (7 × 365)', ask: 'How many days in 3 years?', needs: ['m.split', 'a.hundreds'], make: r => { if (r() < 0.4) { const k = ri(r, 2, 9); return mul(k, 365, `A year has 365 days. How many days in ${k} years?`); } return mul(ri(r, 3, 9), ri(r, 101, 999)); } },
  'm.twotwo': { strand: 'times', dad: 'Two digits times two digits (24 × 60)', ask: 'How many hours in two weeks?', needs: ['m.split3'], make: (r, c, s) => { if (r() < 0.35) { const d = ri(r, 11, 31); return mul(d, 24, `A day has 24 hours. How many hours in ${d} days?`); } return mul(ri(r, 11, 40), ri(r, 11, s > 0.6 ? 99 : 30)); } },
  'd.share': { strand: 'times', dad: 'Sharing equally', ask: 'Share 12 grapes between 3 people. What about 13?', needs: ['m.facts'], make: r => { const b = ri(r, 2, 9), q = ri(r, 2, 10); return div(b * q, b, r() < 0.5 ? `Share ${b * q} grapes equally among ${b} friends. How many each?` : null); } },
  'd.left': { strand: 'times', dad: 'Sharing with some left over', ask: 'How many full weeks in 30 days? What\'s left?', needs: ['d.share', 's.teen'], make: r => {
    const b = ri(r, 3, 9), q = ri(r, 2, 9), rem = ri(r, 1, b - 1), a = b * q + rem;
    const it = div(a, b, b === 7 ? `How many full weeks fit in ${a} days?` : `${a} marbles go into bags of ${b}. How many full bags?`);
    it.explain.push(`${q} full, with ${rem} left over.`); return it;
  } },

  // ---------- time ----------
  't.units': { strand: 'time', dad: 'What time is made of', ask: 'Which is longer: 100 seconds or 2 minutes?', needs: [], make: r => { const [what, of, n, say] = pk(r, [['seconds', 'a minute', 60, '1 minute is 60 seconds.'], ['minutes', 'an hour', 60, '1 hour is 60 minutes.'], ['hours', 'a day', 24, '1 day is 24 hours.'], ['days', 'a week', 7, '1 week is 7 days.'], ['months', 'a year', 12, '1 year is 12 months.'], ['days', 'a year that isn\'t a leap year', 365, 'Most years have 365 days.'], ['days', 'a leap year', 366, 'A leap year has one extra day, February 29: 365 + 1 = 366']]); return num(`How many ${what} in ${of}?`, n, [say]); } },
  't.daysin': { strand: 'time', dad: 'Days in each month', ask: 'Which months have exactly 30 days?', needs: ['t.units'], make: (r, c) => {
    if (r() < 0.25) { const y = c.today.y + ri(r, -6, 6); return num(`How many days ${y >= c.today.y ? 'does' : 'did'} February have in ${y}?`, daysInMonth(y, 2), [isLeap(y) ? `${y} splits evenly into 4, so it's a leap year: 29.` : `${y} isn't a leap year, so 28.`]); }
    const m = pk(r, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    return num(`How many days in ${MONTHS[m - 1]}?`, daysInMonth(2001, m), ['September, April, June and November have 30. February has 28 or 29. All the rest have 31.']);
  } },
  't.mins': { strand: 'time', dad: 'Hours into minutes', ask: 'How many minutes is a movie that\'s 2 hours long?', needs: ['t.units', 'm.tens'], make: (r, c, s) => {
    const h = ri(r, 2, s > 0.6 ? 12 : 5);
    if (s > 0.6 && r() < 0.4) return num(`How many minutes in ${h} and a half hours?`, h * 60 + 30, [`${h} × 60 = ${h * 60}`, `${h * 60} + 30 = ${h * 60 + 30}`]);
    return mul(h, 60, `How many minutes in ${h} hours?`);
  } },
  't.secs': { strand: 'time', dad: 'Minutes into seconds', ask: 'How many seconds is 5 minutes?', needs: ['t.mins'], make: (r, c, s) => { const m = ri(r, 2, s > 0.6 ? 15 : 6); return mul(m, 60, `How many seconds in ${m} minutes?`); } },
  't.days': { strand: 'time', dad: 'Weeks into days, days into hours', ask: 'How many days until 6 weeks from now?', needs: ['t.units', 'm.facts2'], make: (r, c, s) => { if (s > 0.6) { const d = ri(r, 2, 7); return mul(d, 24, `How many hours in ${d} days?`); } const w = ri(r, 2, 9); return mul(w, 7, `How many days in ${w} weeks?`); } },
  't.back': { strand: 'time', dad: 'Going back up (180 minutes is 3 hours)', ask: '180 minutes: how many hours is that?', needs: ['t.mins', 'd.share'], make: r => { const [small, n, bigU, top] = pk(r, [['minutes', 60, 'hours', 8], ['days', 7, 'weeks', 12], ['seconds', 60, 'minutes', 10], ['hours', 24, 'days', 5], ['months', 12, 'years', 9]]), q = ri(r, 2, top); return div(q * n, n, `${fmt(q * n)} ${small} is how many ${bigU}?`); } },
  't.big': { strand: 'time', dad: 'Chains (seconds in a day)', ask: 'How many minutes in a whole day?', needs: ['t.secs', 'm.split3'], make: r => {
    const [what, of, f] = pk(r, [['seconds', 'an hour', [60, 60]], ['minutes', 'a day', [24, 60]], ['hours', 'a week', [7, 24]], ['seconds', 'a day', [24, 60, 60]], ['minutes', 'a week', [7, 24, 60]], ['hours', 'a year of 365 days', [365, 24]]]);
    const lines = []; let v = f[0]; for (const x of f.slice(1)) { lines.push(`${fmt(v)} × ${x} = ${fmt(v * x)}`); v *= x; }
    return num(`How many ${what} in ${of}?`, v, lines);
  } },
  't.clockadd': { strand: 'time', dad: 'Adding minutes to a clock time', ask: 'It\'s 2:30. What time will it be in 45 minutes?', needs: ['t.units', 'a.hop'], make: (r, c, s) => {
    const h = ri(r, 1, 9), m = pk(r, [0, 10, 15, 20, 30, 40, 45, 50]), plus = pk(r, s > 0.6 ? [25, 35, 50, 75, 95, 110] : [15, 20, 30, 45]), tot = m + plus, k = Math.floor(tot / 60), rem = tot % 60;
    const at = d => { const t = h * 60 + m + plus + d; return hm(Math.floor(t / 60), t % 60); }, right = at(0);
    const wrong = shuffle(r, [-60, -10, -5, 5, 10, 15, 60].map(at).filter((x, i, a) => x !== right && a.indexOf(x) === i)).slice(0, 3);
    const lines = [`${m} + ${plus} = ${tot}`]; if (k) lines.push(`${tot} ${MINUS} ${k * 60} = ${rem}`, `That's ${k} hour${k > 1 ? 's' : ''} on, and ${rem} minutes past: ${right}.`); else lines.push(`Still inside the same hour: ${right}.`);
    return choice(`It's ${hm(h, m)}. What time will it be in ${plus} minutes?`, shuffle(r, [right, ...wrong]), right, lines);
  } },
  't.clock': { strand: 'time', dad: 'How long between two times', ask: 'How long from 3:40 until 5:15?', needs: ['t.clockadd', 'a.many'], make: (r, c, s) => {
    const h1 = ri(r, 1, 8), m1 = pk(r, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]), dur = s > 0.6 ? ri(r, 10, 40) * 5 : pk(r, [20, 25, 35, 40, 50, 55]), end = h1 * 60 + m1 + dur, h2 = Math.floor(end / 60), m2 = end % 60;
    let lines;
    if (h2 === h1) lines = [`${m2} ${MINUS} ${m1} = ${dur}`];
    else { const first = 60 - m1, mid = (h2 - h1 - 1) * 60, parts = [first, mid, m2].filter(x => x > 0); lines = [`${hm(h1, m1)} up to ${h1 + 1}:00 is ${first} minutes.`]; if (mid) lines.push(`${h1 + 1}:00 to ${h2}:00 is ${mid} minutes.`); if (m2) lines.push(`Then ${m2} more minutes.`); if (parts.length > 1) lines.push(`${parts.join(' + ')} = ${dur}`); }
    return num(`How many minutes from ${hm(h1, m1)} to ${hm(h2, m2)}?`, dur, lines);
  } },
  't.left': { strand: 'time', dad: 'Days left in a month', ask: 'How many days are left in this month?', needs: ['t.daysin', 's.two'], make: (r, c) => {
    const now = r() < 0.4, m = now ? c.today.m : pk(r, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), len = daysInMonth(c.today.y, m), d = now ? c.today.d : ri(r, 2, len - 2), name = MONTHS[m - 1];
    const it = sub(len, d, `${now ? 'Today is' : 'Say it\'s'} ${name} ${d}. ${name} has ${len} days${now && m === 2 ? ' this year' : ''}. How many days are left in ${name} after ${now ? 'today' : 'that'}?`);
    it.fence = true; return it;
  } },
  't.until': { strand: 'time', dad: 'Counting days across two months', ask: 'How many days from the 28th to the 6th of next month?', needs: ['t.left', 'a.hop'], make: (r, c) => {
    const m = pk(r, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11]), len = daysInMonth(c.today.y, m), d1 = ri(r, len - 9, len - 1), d2 = ri(r, 2, 15), left = len - d1;
    return num(`How many days from ${monthDay({ m, d: d1 })} to ${monthDay({ m: m + 1, d: d2 })}?`, left + d2, [`${MONTHS[m - 1]} has ${len} days.`, `${len} ${MINUS} ${d1} = ${left}`, `${left} + ${d2} = ${left + d2}`], { fence: true });
  } },
  't.weekday': { strand: 'time', dad: 'What day of the week it will be', ask: 'If today is Tuesday, what day is it in 10 days?', needs: ['t.units', 'd.left'], make: (r, c, s) => {
    const real = r() < 0.5, w0 = real ? weekdayIndex(c.today) : ri(r, 0, 6), n = ri(r, 8, s > 0.6 ? 100 : 20), q = Math.floor(n / 7), rem = n % 7, ans = WEEKDAYS[(w0 + rem) % 7];
    const lines = [`7 × ${q} = ${7 * q}`, 'Every 7 days it\'s the same day again.']; if (rem) lines.push(`${n} ${MINUS} ${7 * q} = ${rem}`, `${rem} day${rem > 1 ? 's' : ''} after ${WEEKDAYS[w0]} is ${ans}.`); else lines.push(`Nothing left over, so it's ${ans} again.`);
    return choice(`${real ? 'Today is' : 'Say today is'} ${WEEKDAYS[w0]}. What day will it be in ${n} days?`, WEEKDAYS, ans, lines);
  } },
  't.since': { strand: 'time', dad: 'How many years ago', ask: 'People walked on the Moon in 1969. How long ago is that?', needs: ['s.borrow', 'a.hundreds'], make: (r, c) => { const e = pk(r, EVENTS.filter(x => x.year > 1000 && x.year < c.today.y - 3)); return num(`${e.name}: ${e.year}. How many years ago was that?`, c.today.y - e.year, yearsApart(e.year, c.today.y), { op: { t: MINUS, a: c.today.y, b: e.year }, plain: true }); } },
  't.age': { strand: 'time', dad: 'Ages and birth years', ask: 'How old will you be in the year 2040?', needs: ['t.since'], make: (r, c) => {
    if (c.birth && r() < 0.5) { const y = c.today.y + ri(r, 4, 80); return num(`You were born in ${c.birth.y}. How old will you turn in ${y}?`, y - c.birth.y, yearsApart(c.birth.y, y), { plain: true }); }
    const by = ri(r, 1930, 2015), y = by + ri(r, 5, 90); return num(`Someone born in ${by} has a birthday in ${y}. How old do they turn?`, y - by, yearsApart(by, y), { plain: true });
  } },
  't.leap': { strand: 'time', dad: 'Leap years', ask: 'Is next year a leap year? How can you tell?', needs: ['d.left'], make: r => {
    let y = ri(r, 1904, 2096); if (r() < 0.5) y -= y % 4; if (y % 100 === 0) y += 4;
    const q = Math.floor(y / 4), rem = y % 4;
    return choice(`Is ${y} a leap year?`, YESNO, rem ? 'No' : 'Yes', rem ? [`4 × ${q} = ${4 * q}`, `${y} ${MINUS} ${4 * q} = ${rem}`, `${rem} left over, so no.`] : [`4 × ${q} = ${y}`, 'It splits evenly into 4, so yes: February gets 29 days.']);
  } },
  't.leap100': { strand: 'time', dad: 'Leap years: the century rule', ask: 'Was 1900 a leap year? Will 2100 be?', needs: ['t.leap'], make: r => {
    const y = pk(r, [1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400]), ok = y % 400 === 0, q = Math.floor(y / 400);
    return choice(`Is ${y} a leap year?`, YESNO, ok ? 'Yes' : 'No', ['Years that end in 00 only count if they split evenly into 400.', ok ? `400 × ${q} = ${y}` : `400 × ${q} = ${400 * q}`, ok ? 'So yes.' : `${y} ${MINUS} ${400 * q} = ${y - 400 * q}`, ...(ok ? [] : ['Some left over, so no.'])]);
  } },

  // ---------- numbers ----------
  'n.even': { strand: 'numbers', dad: 'Even and odd, even for huge numbers', ask: 'Is 7,538 even or odd? How can you tell so fast?', needs: ['a.ten'], make: (r, c, s) => { const n = ri(r, 11, s > 0.6 ? 99999 : 999), d = n % 10; return choice(`Is ${fmt(n)} even or odd?`, ['Even', 'Odd'], d % 2 ? 'Odd' : 'Even', [`Only the last digit matters: ${d}.`, `${d} is ${d % 2 ? 'odd' : 'even'}, so ${fmt(n)} is too.`]); } },
  'n.place': { strand: 'numbers', dad: 'Place value', ask: 'In 4,729, what is the 7 worth?', needs: ['a.tens'], make: (r, c, s) => {
    if (s <= 0.6 || r() < 0.4) { const n = ri(r, 12, 99) * 10; return num(`How many tens make ${n}?`, n / 10, [`${n / 10} × 10 = ${n}`]); }
    const ds = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), n = ds[0] * 1000 + ds[1] * 100 + ds[2] * 10 + ds[3], i = ri(r, 0, 2), p = [1000, 100, 10][i];
    return num(`In ${fmt(n)}, what is the ${ds[i]} worth?`, ds[i] * p, [`It sits in the ${['thousands', 'hundreds', 'tens'][i]} place.`, `${ds[i]} × ${fmt(p)} = ${fmt(ds[i] * p)}`]);
  } },
  'n.round': { strand: 'numbers', dad: 'The nearest ten or hundred', ask: 'Is 67 closer to 60 or to 70?', needs: ['n.place'], make: (r, c, s) => {
    const step = s > 0.6 ? 100 : 10; let n = ri(r, step + 1, step * 9 + step - 1); if (n % step === 0 || n % step === step / 2) n += 1;
    const lo = n - n % step, hi = lo + step, ans = n - lo < hi - n ? lo : hi;
    return num(`Which ${step === 10 ? 'ten' : 'hundred'} is ${n} closest to?`, ans, [`${n} ${MINUS} ${lo} = ${n - lo}`, `${hi} ${MINUS} ${n} = ${hi - n}`, `${fmt(ans)} is nearer.`]);
  } },
  'n.half': { strand: 'numbers', dad: 'Half and double', ask: 'What\'s half of 90?', needs: ['a.double'], make: (r, c, s) => { const h = ri(r, 6, s > 0.6 ? 250 : 50); return num(`Half of ${h * 2}`, h, [`${h} + ${h} = ${h * 2}`]); } },
  'n.factors': { strand: 'numbers', dad: 'What fits into a number', ask: 'Which numbers fit into 24 with nothing left over?', needs: ['d.share'], make: r => {
    const n = pk(r, [12, 18, 20, 24, 30, 36, 40, 48, 60, 72, 84, 96, 100]), all = [3, 4, 5, 6, 7, 8, 9, 11, 12, 13], yes = pk(r, all.filter(x => n % x === 0)), no = shuffle(r, all.filter(x => n % x !== 0)).slice(0, 3);
    return choice(`Which of these fits into ${n} with nothing left over?`, shuffle(r, [yes, ...no]).map(String), String(yes), [`${yes} × ${n / yes} = ${n}`, 'The others all leave some over.']);
  } },
  'n.prime': { strand: 'numbers', dad: 'Primes: numbers that won\'t make a rectangle', ask: 'Can 17 dots make a rectangle? Can 15?', needs: ['n.factors'], make: r => {
    const prime = r() < 0.5, n = prime ? pk(r, [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]) : pk(r, [15, 21, 27, 33, 35, 39, 49, 51, 55, 57, 63, 65, 69, 77, 81, 85, 87, 91, 93, 95, 99]);
    const p = [3, 5, 7].find(x => n % x === 0);
    return choice(`Can ${n} dots make a rectangle with more than one row?`, YESNO, prime ? 'No' : 'Yes', prime ? ['Rows of 2, 3, 5 and 7 all leave dots over, and for a number under 121 that\'s enough to check.', `${n} is prime.`] : [`${p} × ${n / p} = ${n}`, `${p} rows of ${n / p} works.`]);
  } },
  'n.pattern': { strand: 'numbers', dad: 'What comes next', ask: '1, 4, 9, 16. What comes next, and why?', needs: ['a.tensones'], make: (r, c, s) => {
    const type = pk(r, s > 0.6 ? ['grow', 'square', 'fib', 'double', 'down'] : ['step', 'step', 'down', 'double']); let seq, next, lines;
    if (type === 'step') { const a = ri(r, 1, 30), k = ri(r, 2, 12); seq = [0, 1, 2, 3].map(i => a + i * k); next = a + 4 * k; lines = [`Each one is ${k} more.`, `${seq[3]} + ${k} = ${next}`]; }
    else if (type === 'down') { const k = ri(r, 2, 11), a = ri(r, 5 * k, 5 * k + 40); seq = [0, 1, 2, 3].map(i => a - i * k); next = a - 4 * k; lines = [`Each one is ${k} less.`, `${seq[3]} ${MINUS} ${k} = ${next}`]; }
    else if (type === 'double') { const a = ri(r, 1, 5); seq = [a, a * 2, a * 4, a * 8]; next = a * 16; lines = ['Each one is double the one before.', `${a * 8} + ${a * 8} = ${next}`]; }
    else if (type === 'square') { const a = ri(r, 1, 6); seq = [0, 1, 2, 3].map(i => (a + i) ** 2); next = (a + 4) ** 2; lines = ['They\'re the square numbers.', `${a + 4} × ${a + 4} = ${next}`]; }
    else if (type === 'grow') { const a = ri(r, 1, 9); seq = [a, a + 1, a + 3, a + 6, a + 10]; next = a + 15; lines = ['The jumps grow by one each time: 1, 2, 3, 4, then 5.', `${a + 10} + 5 = ${next}`]; }
    else { const a = ri(r, 1, 4), b = ri(r, 2, 6); seq = [a, b, a + b, a + 2 * b, 2 * a + 3 * b]; next = 3 * a + 5 * b; lines = ['Each one is the two before it added together.', `${seq[3]} + ${seq[4]} = ${next}`]; }
    return num(`${seq.join(', ')}. What comes next?`, next, lines);
  } },
  'n.neg': { strand: 'numbers', dad: 'Below zero', ask: 'It\'s 3 degrees and gets 5 colder. Now what?', needs: ['s.teen'], make: r => { const a = ri(r, 1, 9), d = ri(r, a + 1, a + 9); return num(`It's ${a} degrees. It gets ${d} degrees colder. What's the temperature now?`, a - d, [...explainSub(a, d), `${d - a} below zero.`], { neg: true, op: { t: MINUS, a, b: d } }); } },
  'n.pow10': { strand: 'numbers', dad: 'Tens, thousands and millions', ask: 'How many zeros in a million?', needs: ['m.tens'], make: r => { const [t, a, e] = pk(r, [['How many zeros does a thousand have?', 3, ['1,000 has 3 zeros.']], ['How many zeros does a million have?', 6, ['1,000,000 has 6 zeros: two groups of three.']], ['How many zeros does a billion have?', 9, ['1,000,000,000 has 9 zeros: three groups of three.']], ['10 × 10 × 10', 1000, ['10 × 10 = 100', '100 × 10 = 1,000']], ['10 × 10 × 10 × 10', 10000, ['10 × 10 = 100', '100 × 10 = 1,000', '1,000 × 10 = 10,000']], ['How many hundreds make a thousand?', 10, ['10 × 100 = 1,000']], ['How many thousands make a million?', 1000, ['1,000 × 1,000 = 1,000,000']]]); return num(t, a, e); } },
  'e.near': { strand: 'numbers', dad: 'A good guess without working it out', ask: 'About how much is 49 and 52? No working it out.', needs: ['n.round', 'a.twotwo'], make: r => {
    const ta = ri(r, 2, 8), tb = ri(r, 2, 8), a = ta * 10 + pk(r, [-2, -1, 1, 2]), b = tb * 10 + pk(r, [-2, -1, 1, 2]), about = (ta + tb) * 10;
    return choice(`About how much is ${a} + ${b}? No need to work it out exactly.`, [about - 20, about, about + 20, about + 50].map(String), String(about), [`${a} is nearly ${ta * 10}, and ${b} is nearly ${tb * 10}.`, `${ta * 10} + ${tb * 10} = ${about}`]);
  } },
  'n.roundbig': { strand: 'numbers', dad: 'Rounding big numbers (the nearest thousand or million)', ask: 'The Moon is 238,855 miles away. What is that to the nearest thousand?', needs: ['n.round', 'n.pow10'], make: (r, c, s) => {
    const k = s > 0.6 ? 6 : 3, step = 10 ** k; let n = ri(r, step + 1, step * 99 - 1); if (n % step === 0 || n % step === step / 2) n += 1;
    const t = sit(n, k);
    return num(`Round ${fmt(n)} to the nearest ${placeName(k)}.`, t.to, [`It sits between ${fmt(t.down)} and ${fmt(t.up)}.`, `Halfway is ${fmt(t.half)}.`, t.way === 'up' ? 'It is past halfway, so it goes up.' : 'It has not reached halfway, so it goes down.']);
  } },
  'n.updown': { strand: 'numbers', dad: 'Rounding up or down because the world says so', ask: '22 people and 5 seats in each car. How many cars? Why not 4?', needs: ['d.left'], make: r => {
    const k = pk(r, [3, 4, 5, 6, 8]), q = ri(r, 2, 8), left = ri(r, 1, k - 1), n = q * k + left, up = r() < 0.5, need = left === 1 ? 'needs' : 'need';
    const [text, last] = up ? pk(r, [[`${n} friends are going to the lake. Each car has ${k} seats. How many cars do they need?`, `The ${left} left over still ${need} a car, so it goes up to ${q + 1}.`], [`${n} eggs go into boxes that hold ${k} each. How many boxes do you need to hold them all?`, `The ${left} left over still ${need} a box, so it goes up to ${q + 1}.`]])
      : pk(r, [[`You have ${n} cents. Stickers cost ${k} cents each. How many can you buy?`, `${left} ${left === 1 ? 'cent is' : 'cents are'} not enough for one more, so it stays down at ${q}.`], [`A shelf is ${n} inches wide. Each book is ${k} inches thick. How many books fit?`, `${left} ${left === 1 ? 'inch is' : 'inches are'} not room for one more, so it stays down at ${q}.`]]);
    return num(text, up ? q + 1 : q, [`${q} × ${k} = ${q * k}`, `${n} ${MINUS} ${q * k} = ${left}`, last]);
  } },
  'e.mag': { strand: 'numbers', dad: 'Guessing how big an answer will be', ask: 'Are there more than a million seconds in a week?', needs: ['n.pow10'], make: null },

  // ---------- parts ----------
  'f.half': { strand: 'parts', dad: 'Halves of real things', ask: 'How many minutes is half an hour? Half of half an hour?', needs: ['n.half', 't.units'], make: r => { const [t, whole] = pk(r, [['Half an hour is how many minutes?', 60], ['Half a day is how many hours?', 24], ['Half a minute is how many seconds?', 60], ['Half a year is how many months?', 12], ['Half a dollar is how many cents?', 100], ['Half of two weeks is how many days?', 14]]); return num(t, whole / 2, [`${whole / 2} + ${whole / 2} = ${whole}`]); } },
  'f.quarter': { strand: 'parts', dad: 'Quarters', ask: 'How many minutes in a quarter of an hour? Three quarters?', needs: ['f.half'], make: r => {
    const [t, whole, k] = pk(r, [['A quarter of an hour is how many minutes?', 60, 1], ['Three quarters of an hour is how many minutes?', 60, 3], ['A quarter of a day is how many hours?', 24, 1], ['A quarter of a year is how many months?', 12, 1], ['A quarter of a dollar is how many cents?', 100, 1], ['Three quarters of a dollar is how many cents?', 100, 3], ['A quarter of 200', 200, 1], ['A quarter of 80', 80, 1]]), q = whole / 4;
    return num(t, q * k, k === 1 ? [`${whole} ÷ 4 = ${q}`] : [`${whole} ÷ 4 = ${q}`, `${q} × ${k} = ${q * k}`]);
  } },
  'f.of': { strand: 'parts', dad: 'Thirds, fifths and tenths of things', ask: 'What\'s a third of a day, in hours?', needs: ['f.quarter', 'd.share'], make: (r, c, s) => {
    const [den, whole, of, unit] = pk(r, [[3, 24, 'a day', 'hours'], [3, 60, 'an hour', 'minutes'], [5, 60, 'an hour', 'minutes'], [6, 60, 'a minute', 'seconds'], [10, 60, 'a minute', 'seconds'], [3, 12, 'a year', 'months'], [6, 24, 'a day', 'hours'], [10, 100, 'a dollar', 'cents'], [5, 100, 'a dollar', 'cents']]);
    const k = s > 0.6 ? ri(r, 2, den - 1) : 1, u = whole / den, name = `${COUNT[k]} ${FRAC[den][k > 1 ? 1 : 0]}`;
    return num(`${name[0].toUpperCase() + name.slice(1)} of ${of} is how many ${unit}?`, u * k, k === 1 ? [`${whole} ÷ ${den} = ${u}`] : [`${whole} ÷ ${den} = ${u}`, `${u} × ${k} = ${u * k}`]);
  } },
  'f.halve': { strand: 'parts', dad: 'Halving again and again (1/2, 1/4, 1/8)', ask: 'Cut a string in half, then cut the pieces in half again, 3 times. How many pieces? Could you ever cut it down to nothing?', needs: ['f.quarter', 'a.double'], make: r => {
    const k = ri(r, 2, 5), lines = []; let v = 2; for (let i = 1; i < k; i++) { lines.push(`${v} × 2 = ${v * 2}`); v *= 2; }
    if (r() < 0.5) return num(`Cut a rope in half. Then cut every piece in half again. Do that ${k} times altogether. How many pieces are there?`, v, ['Every cut doubles the number of pieces.', ...lines]);
    return choice(`You eat half of a pizza. Then half of what is left, and so on, ${k} times altogether. How much of the pizza is left?`, ['1/2', '1/4', '1/8', '1/16', '1/32'], `1/${v}`, ['Each time, half of what was left is still left, so the pieces it would take to make the whole pizza double.', ...lines, `So 1/${v} of the pizza is left.`]);
  } },
  'dc.small': { strand: 'parts', dad: 'Decimals: each digit after the point counts pieces 10 times smaller', ask: 'Which is smaller, 0.3 or 0.25? Why isn\'t the longer one bigger?', needs: ['n.place', 'f.half'], make: r => {
    if (r() < 0.35) { const k = ri(r, 1, 4), lines = []; let v = 10; for (let i = 1; i < k; i++) { lines.push(`${fmt(v)} × 10 = ${fmt(v * 10)}`); v *= 10; } return num(`How many pieces of size 0.${'0'.repeat(k - 1)}1 does it take to make 1?`, v, ['Each digit after the point counts pieces 10 times smaller than the one before.', k === 1 ? 'It takes 10 tenths to make 1.' : 'So count 10 times as many for each digit.', ...lines]); }
    const d = ri(r, 1, 9), e1 = pk(r, [d - 1, d, ri(r, 0, 9)]), e2 = ri(r, 1, 9), a = `0.${d}`, b = `0.${e1}${e2}`, small = d * 10 < e1 * 10 + e2 ? a : b;
    const why = e1 === d ? `They have the same tenths, and ${b} has ${e2} ${e2 === 1 ? 'hundredth' : 'hundredths'} more. So ${a} is smaller.` : `${Math.min(d, e1)} ${Math.min(d, e1) === 1 ? 'tenth is' : 'tenths are'} fewer than ${Math.max(d, e1)}, so ${small} is smaller. The hundredths are too small to change that.`;
    return choice(`Which is smaller: ${r() < 0.5 ? `${a} or ${b}` : `${b} or ${a}`}?`, [a, b], small, [`${a} is ${d} ${d === 1 ? 'tenth' : 'tenths'}.`, `${b} is ${e1} ${e1 === 1 ? 'tenth' : 'tenths'} and ${e2} ${e2 === 1 ? 'hundredth' : 'hundredths'}.`, why]);
  } },
  'f.compare': { strand: 'parts', dad: 'Which fraction is more', ask: 'Would you rather have a third of a pizza or a quarter of it? Why?', needs: ['f.half'], make: (r, c, s) => {
    const thing = pk(r, ['a pizza', 'a pie', 'an hour', 'a chocolate bar']);
    if (s <= 0.6) { const [a, b] = shuffle(r, [2, 3, 4, 5, 6, 8, 10]).slice(0, 2), big = Math.min(a, b); return choice(`Which is more: 1/${a} of ${thing} or 1/${b} of ${thing}?`, [`1/${a}`, `1/${b}`], `1/${big}`, [`Cut into ${Math.max(a, b)} pieces, each piece is smaller than when it's cut into ${big}.`, `So 1/${big} is more.`]); }
    const [[n1, d1], [n2, d2]] = shuffle(r, [[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [5, 6], [3, 8], [5, 8], [1, 3], [1, 4]]).slice(0, 2), x = n1 * d2, y = n2 * d1;
    if (d1 === d2) return choice(`Which is more: ${n1}/${d1} of ${thing} or ${n2}/${d2} of ${thing}?`, [`${n1}/${d1}`, `${n2}/${d2}`], n1 > n2 ? `${n1}/${d1}` : `${n2}/${d2}`, ['The pieces are the same size.', `${Math.max(n1, n2)} of them is more than ${Math.min(n1, n2)} of them.`]);
    return choice(`Which is more: ${n1}/${d1} of ${thing} or ${n2}/${d2} of ${thing}?`, [`${n1}/${d1}`, `${n2}/${d2}`], x > y ? `${n1}/${d1}` : `${n2}/${d2}`, [`Cut both into ${d1 * d2} equal pieces, so they can be compared.`, `${n1} × ${d2} = ${x}`, `${n2} × ${d1} = ${y}`, `${x}/${d1 * d2} against ${y}/${d1 * d2}.`]);
  } },
  'f.same': { strand: 'parts', dad: 'The same amount with a different name (1/2 and 2/4)', ask: 'Is 2/4 of a pizza more than 1/2, less, or the same?', needs: ['f.quarter'], make: r => {
    const [n, d] = pk(r, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]), k = ri(r, 2, 4), right = `${n * k}/${d * k}`;
    const wrong = [`${n * k + 1}/${d * k}`, `${n * k}/${d * k + 1}`, `${n + k}/${d + k}`].filter((x, i, a) => x !== right && a.indexOf(x) === i);
    return choice(`Which is the same amount as ${n}/${d}?`, shuffle(r, [right, ...wrong]), right, [`Cut every piece into ${k}.`, `${n} × ${k} = ${n * k}`, `${d} × ${k} = ${d * k}`, `${n}/${d} and ${right} are the same amount.`]);
  } },

  // ---------- words and real life ----------
  'l.letters': { strand: 'life', dad: 'Counting the letters in a number word', ask: 'Which number has as many letters as it counts? (Four.)', needs: ['a.ten'], make: r => { const name = words(pk(r, [3, 4, 5, 7, 8, 9, 11, 12, 13, 15, 17, 18, 20, 30, 40, 50, 60, 70, 80, 90])), n = letters(name); return num(`How many letters are in the word "${name}"?`, n, [name.split('').join(' '), `${n} letters.`]); } },
  'l.read': { strand: 'life', dad: 'Turning number words into digits', ask: 'How do you write three thousand and forty in digits?', needs: ['n.place'], make: (r, c, s) => {
    const n = s > 0.6 ? pk(r, [ri(r, 10, 99) * 1000 + ri(r, 1, 99), ri(r, 100, 999) * 1000 + ri(r, 1, 9) * 100, ri(r, 1, 9) * 100000 + ri(r, 1, 999)]) : pk(r, [ri(r, 1, 9) * 1000 + ri(r, 1, 99), ri(r, 101, 999), ri(r, 1, 9) * 1000 + ri(r, 1, 9) * 100 + ri(r, 1, 9)]);
    const hole = /0/.test(String(n).replace(/0+$/, ''));
    return num(`Write this number in digits: ${words(n)}.`, n, [...(hole ? ['Where nothing is said for a place, a 0 holds it open.'] : []), fmt(n)]);
  } },
  'l.dozen': { strand: 'life', dad: 'Words that hide a number (dozen, score, fortnight)', ask: 'A dozen is 12. How many eggs in 3 dozen?', needs: ['m.facts2'], make: r => {
    if (r() < 0.15) return num('Lincoln said "four score and seven years ago". A score is 20. How many years is that?', 87, ['4 × 20 = 80', '80 + 7 = 87']);
    const [one, n, many, things] = pk(r, [['A dozen', 12, 'dozen', 'eggs'], ['A pair', 2, 'pairs', 'socks'], ['A score', 20, 'score', 'years'], ['A fortnight', 14, 'fortnights', 'nights'], ['A baker\'s dozen', 13, 'baker\'s dozens', 'rolls'], ['A trio', 3, 'trios', 'singers'], ['A quartet', 4, 'quartets', 'players'], ['A week', 7, 'weeks', 'days']]), k = ri(r, 2, 6);
    return mul(k, n, `${one} is ${n}. How many ${things} in ${k} ${many}?`);
  } },
  'l.sport': { strand: 'life', dad: 'Quarters, halves and periods in games', ask: 'A football game has 4 quarters of 15 minutes. How long is that?', needs: ['m.split', 't.units'], make: r => {
    if (r() < 0.2) return mul(9, 3, 'A baseball game has 9 innings, and each team gets 3 outs in every inning. How many outs does one team get in a whole game?');
    const [sport, k, parts, min] = pk(r, GAMES);
    if (k > 2 && r() < 0.5) { const j = ri(r, 2, k - 1); return mul(j, min, `In ${sport}, each of the ${k} ${parts} lasts ${min} minutes. How many minutes have been played after ${j} of them?`); }
    return mul(k, min, `A game of ${sport} has ${k} ${parts} of ${min} minutes each. How many minutes of play is that?`);
  } },
  'l.coins': { strand: 'life', dad: 'Counting coins', ask: 'What are 2 quarters, a dime and 3 pennies worth?', needs: ['a.tens', 'm.groups'], make: (r, c, s) => {
    const kinds = s > 0.6 ? shuffle(r, [[25, 'quarter', 'quarters'], [10, 'dime', 'dimes'], [5, 'nickel', 'nickels'], [1, 'penny', 'pennies']]).slice(0, 3) : [pk(r, [[10, 'dime', 'dimes'], [5, 'nickel', 'nickels']]), [1, 'penny', 'pennies']];
    const have = kinds.sort((a, b) => b[0] - a[0]).map(k => [ri(r, 1, 4), ...k]), parts = have.map(([k, v]) => k * v), total = parts.reduce((a, b) => a + b, 0);
    const said = have.map(([k, , one, many]) => `${k} ${k === 1 ? one : many}`), listed = said.length > 2 ? `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}` : said.join(' and ');
    return num(`You have ${listed}. How many cents is that?`, total, ['A quarter is 25 cents, a dime is 10, a nickel is 5 and a penny is 1.', ...have.map(([k, v]) => `${k} × ${v} = ${k * v}`), ...(parts.length > 1 ? [`${parts.join(' + ')} = ${total}`] : [])]);
  } },
  'l.change': { strand: 'life', dad: 'Getting change back', ask: 'Something costs 64 cents and you pay 3 quarters. What comes back?', needs: ['s.borrow'], make: r => {
    const price = ri(r, 11, 94), q = Math.ceil((price + 1) / 25), dollar = q === 4 || r() < 0.4, paid = dollar ? 100 : q * 25;
    return sub(paid, price, `A snack costs ${price} cents. You pay with ${dollar ? 'a dollar' : q + ' quarters'}. How many cents do you get back?`);
  } },
  'l.price': { strand: 'life', dad: 'What several of something cost', ask: 'If apples are 30 cents each, what do 4 cost?', needs: ['m.tens'], make: (r, c, s) => { const k = ri(r, 2, 6); if (s > 0.6) { const each = ri(r, 11, 25); return mul(k, each, `A ticket costs ${each} dollars. How many dollars for ${k} tickets?`); } const each = pk(r, [20, 30, 40, 50, 60]); return mul(k, each, `Apples cost ${each} cents each. How many cents for ${k} apples?`); } },
  'l.two': { strand: 'life', dad: 'Stories with two steps', ask: '3 bags of 6 marbles and 4 loose ones. How many?', needs: ['m.facts', 'a.hop'], make: r => {
    if (r() < 0.5) { const b = ri(r, 2, 6), per = ri(r, 3, 9), loose = ri(r, 2, 9); return num(`There are ${b} bags with ${per} marbles in each, and ${loose} loose marbles. How many marbles altogether?`, b * per + loose, [`${b} × ${per} = ${b * per}`, `${b * per} + ${loose} = ${b * per + loose}`]); }
    const pages = ri(r, 2, 4), each = ri(r, 3, 6), had = ri(r, 30, 60);
    return num(`You have ${had} stickers. You give away ${pages} pages with ${each} stickers on each. How many stickers do you have left?`, had - pages * each, [`${pages} × ${each} = ${pages * each}`, `${had} ${MINUS} ${pages * each} = ${had - pages * each}`]);
  } },
  'l.days': { strand: 'life', dad: 'How long something will take', ask: 'A 96-page book at 8 pages a day: how many days?', needs: ['d.share'], make: r => { const per = ri(r, 4, 12), days = ri(r, 3, 12); return div(per * days, per, `A book has ${per * days} pages. You read ${per} pages every day. How many days will it take?`); } },

  // ---------- machines and mysteries ----------
  'x.mystery': { strand: 'machines', dad: 'Mystery numbers (working backwards)', ask: 'I\'m thinking of a number. Add 6 and you get 15. What is it?', needs: ['s.teen', 'a.maketen'], make: (r, c, s) => {
    const x = ri(r, 2, 12), a = ri(r, 2, 9), k = pk(r, [2, 3, 5, 10]);
    if (s > 0.6) return num(`I'm thinking of a number. I times it by ${k}, then add ${a}, and I get ${x * k + a}. What's my number?`, x, ['Work backwards, undoing each step.', `${x * k + a} ${MINUS} ${a} = ${x * k}`, `${x * k} ÷ ${k} = ${x}`]);
    const v = ri(r, 0, 2);
    if (v === 0) return num(`I'm thinking of a number. Add ${a} and you get ${x + a}. What's my number?`, x, ['Undo the adding.', `${x + a} ${MINUS} ${a} = ${x}`]);
    if (v === 1) return num(`I'm thinking of a number. Take ${a} away and ${x} is left. What's my number?`, x + a, ['Undo the taking away.', `${x} + ${a} = ${x + a}`]);
    return num(`What number times ${k} makes ${x * k}?`, x, [`${x * k} ÷ ${k} = ${x}`]);
  } },
  'x.machine': { strand: 'machines', dad: 'What does the machine do?', ask: 'A machine turns 2 into 7 and 5 into 10. What does it do to 20?', needs: ['x.mystery', 'm.facts'], make: (r, c, s) => {
    const a = ri(r, 2, 12), k = pk(r, [2, 3, 4, 5, 10]), type = s > 0.6 ? 'both' : pk(r, ['+', '×', MINUS]);
    const f = type === '+' ? v => v + a : type === MINUS ? v => v - a : type === '×' ? v => v * k : v => v * k + a, lo = type === MINUS ? a + 1 : 1;
    const ins = shuffle(r, Array.from({ length: 9 }, (_, i) => lo + i)).slice(0, 3).sort((p, q) => p - q), q = lo + ri(r, 10, 20);
    const rule = type === '+' ? `It adds ${a} every time.` : type === MINUS ? `It takes ${a} away every time.` : type === '×' ? `It times by ${k} every time.` : `It times by ${k}, then adds ${a}.`;
    const lines = type === '+' ? [`${q} + ${a} = ${f(q)}`] : type === MINUS ? [`${q} ${MINUS} ${a} = ${f(q)}`] : type === '×' ? [`${q} × ${k} = ${f(q)}`] : [`${q} × ${k} = ${q * k}`, `${q * k} + ${a} = ${f(q)}`];
    return num(`A machine turns ${ins.map(v => `${v} into ${f(v)}`).join(', ').replace(/, ([^,]*)$/, ' and $1')}. What does it turn ${q} into?`, f(q), [rule, ...lines]);
  } },
  // the gear game keeps its own puzzles (play/gears.js); these are its places on the map
  'g.two': { strand: 'machines', dad: 'Gear game: two gears in the right order', ask: 'Start at 3. Add 4 then double, or double then add 4: which ends bigger?', needs: ['a.tensones', 'm.groups'], make: null },
  'g.three': { strand: 'machines', dad: 'Gear game: three gears in the right order', ask: 'Does it matter what order you add and multiply in?', needs: ['g.two'], make: null },
  'g.choose': { strand: 'machines', dad: 'Gear game: picking the right gears', ask: 'To get from 5 to 30, which would you use: add, or times?', needs: ['g.three'], make: null },
  'g.back': { strand: 'machines', dad: 'Gear game: working out what went in', ask: 'A number was doubled, then 3 was added, and out came 17. What went in?', needs: ['g.two', 's.two'], make: null },
  'g.mystery': { strand: 'machines', dad: 'Gear game: finding the missing gear', ask: '6 went in, something happened, and 18 came out. What could the gear be?', needs: ['g.back', 'g.choose'], make: null },
  'g.four': { strand: 'machines', dad: 'Gear game: four gears', ask: 'Can you get from 2 to 100 in four steps?', needs: ['g.choose', 'm.facts2'], make: null },
  // ---------- spot the mistake: finding the flaw in something that looks right (from Jane Street's Socratic tutor) ----------
  'k.claim': { strand: 'think', dad: 'Is that right? Checking someone else\'s claim', ask: 'Someone says a quarter of an hour is 25 minutes. Are they right?', needs: ['a.trade', 't.units'], make: (r, c, s) => {
    const said = ['Right', 'Not right'], v = ri(r, 0, s > 0.6 ? 3 : 2), truth = r() < 0.45;
    if (v === 0) { const a0 = ri(r, 2, 9), a = ri(r, 1, 6) * 10 + a0, b = ri(r, 1, 3) * 10 + ri(r, 10 - a0, 9), shown = truth ? a + b : a + b - 10; return choice(`Someone says ${a} + ${b} = ${shown}. Are they right?`, said, truth ? 'Right' : 'Not right', truth ? explainAdd(a, b) : [`${a % 10} + ${b % 10} makes ${a % 10 + b % 10}: that's a new ten, and they lost it.`, ...explainAdd(a, b)], { claim: true }); }
    if (v === 1) { const a = ri(r, 6, 9), b = ri(r, 6, 9), shown = truth ? a * b : a * (b + pk(r, [1, -1])); return choice(`Someone says ${a} × ${b} = ${shown}. Are they right?`, said, truth ? 'Right' : 'Not right', truth ? explainMul(a, b) : [`${shown} is ${a} × ${shown / a}. They landed on the fact next door.`, ...explainMul(a, b)], { claim: true }); }
    if (v === 3) { const a0 = ri(r, 0, 7), a1 = ri(r, 4, 9), a = a1 * 10 + a0, b0 = ri(r, a0 + 1, 9), b = ri(r, 1, a1 - 2) * 10 + b0, wrong = (a1 - Math.floor(b / 10)) * 10 + (b0 - a0), shown = truth ? a - b : wrong; return choice(`Someone says ${a} ${MINUS} ${b} = ${shown}. Are they right?`, said, truth ? 'Right' : 'Not right', truth ? explainSub(a, b) : [`In the ones they took ${a0} from ${b0}. But it's ${a0} take away ${b0}, so a ten has to be opened.`, ...explainSub(a, b)], { claim: true }); }
    const [claim, ok, ...why] = pk(r, [['3 hours is 300 minutes', false, 'An hour is 60 minutes, not 100.', '3 × 60 = 180'], ['a quarter of an hour is 25 minutes', false, 'A quarter of a dollar is 25 cents. But an hour has 60 minutes.', '60 ÷ 4 = 15'], ['half an hour is 30 minutes', true, '30 + 30 = 60'], ['2 weeks is 14 days', true, '2 × 7 = 14'],
      ['there are 100 seconds in a minute', false, 'Time counts in sixties: 60 seconds in a minute, 60 minutes in an hour.'], ['a day and a half is 36 hours', true, '24 + 12 = 36'], ['10 days after a Monday is a Wednesday', false, '7 days later is Monday again.', '10 − 7 = 3', '3 days after Monday is Thursday.'],
      ['100 minutes is 1 hour and 40 minutes', true, '60 + 40 = 100'], ['1,000 seconds is more than 10 minutes', true, '10 × 60 = 600', '600 is less than 1,000.'], ['half of a dozen is 5', false, 'A dozen is 12.', '6 + 6 = 12'], ['a decade is 100 years', false, 'A decade is 10 years. 100 years is a century.'], ['3 quarters make 75 cents', true, '3 × 25 = 75']]);
    return choice(`Someone says ${claim}. Are they right?`, said, ok ? 'Right' : 'Not right', why, { claim: true });
  } },
  'k.addline': { strand: 'think', dad: 'Finding the wrong line in someone\'s adding', ask: 'Someone added 27 + 15 and got 32. What did they forget?', needs: ['a.trade'], make: r => {
    const a0 = ri(r, 2, 9), b0 = ri(r, 10 - a0, 9), a1 = ri(r, 1, 5), b1 = ri(r, 1, 4), a = a1 * 10 + a0, b = b1 * 10 + b0, T = (a1 + b1) * 10, O = a0 + b0, at = ri(r, 0, 2);
    const T2 = at === 0 ? T + pk(r, [10, -10]) : T, O2 = at === 1 ? O + pk(r, [1, -1, 2]) : O, sum2 = at === 2 ? T + O - 10 : T2 + O2;
    const lines = [`${a1 * 10} + ${b1 * 10} = ${T2}`, `${a0} + ${b0} = ${O2}`, `${T2} + ${O2} = ${sum2}`], right = [`${a1 * 10} + ${b1 * 10} = ${T}`, `${a0} + ${b0} = ${O}`, `${T} + ${O} = ${T + O}`];
    return choice(`Someone added ${a} + ${b} like this and got ${sum2}. One line is wrong. Which one?`, lines, lines[at], [`It should be: ${right[at]}`, `So ${a} + ${b} = ${a + b}`], { flaw: true });
  } },
  'k.timesline': { strand: 'think', dad: 'Finding the wrong line in someone\'s times', ask: 'Someone says 7 × 46 is 280 + 48. Which part is off?', needs: ['m.split', 'k.addline'], make: r => {
    const a = ri(r, 3, 9), t = ri(r, 2, 9), o = ri(r, 2, 9), b = t * 10 + o, P1 = a * t * 10, P2 = a * o, at = ri(r, 0, 2);
    const Q1 = at === 0 ? (a + pk(r, [1, -1])) * t * 10 : P1, Q2 = at === 1 ? a * (o + pk(r, [1, -1])) : P2, tot = at === 2 ? P1 + P2 + pk(r, [10, -10]) : Q1 + Q2;
    const lines = [`${a} × ${t * 10} = ${Q1}`, `${a} × ${o} = ${Q2}`, `${Q1} + ${Q2} = ${tot}`], right = [`${a} × ${t * 10} = ${P1}`, `${a} × ${o} = ${P2}`, `${P1} + ${P2} = ${P1 + P2}`];
    return choice(`Someone worked out ${a} × ${b} like this and got ${tot}. One line is wrong. Which one?`, lines, lines[at], [`It should be: ${right[at]}`, `So ${a} × ${b} = ${a * b}`], { flaw: true });
  } },
  // ---------- shapes and turns: this strand has its own door in Explore, which opens when 'sh.turn' is ready ----------
  'sh.sides': { strand: 'shape', dad: 'Shape names and their sides', ask: 'How many sides does a stop sign have? What\'s that shape called?', needs: ['a.ten'], make: r => { const [name, n, why] = pk(r, [['triangle', 3, '"Tri" means 3, as in tricycle.'], ['square', 4, 'Four sides, all the same.'], ['pentagon', 5, '"Pent" means 5.'], ['hexagon', 6, '"Hex" means 6. Each cell of a honeycomb is one.'], ['octagon', 8, '"Oct" means 8, as in octopus. A stop sign is one.'], ['decagon', 10, '"Dec" means 10, as in decade.']]); return num(`How many sides does ${/^o/.test(name) ? 'an' : 'a'} ${name} have?`, n, [why, `${n} sides.`]); } },
  'sh.round': { strand: 'shape', dad: 'Turns in degrees (a quarter turn is 90)', ask: 'If you spin all the way round, that\'s 360 degrees. What\'s half of that?', needs: ['f.quarter'], make: r => { const [t, a, ...why] = pk(r, [['A full turn is 360 degrees. How many degrees is a half turn?', 180, '360 ÷ 2 = 180'], ['A full turn is 360 degrees. How many degrees is a quarter turn?', 90, '360 ÷ 4 = 90'], ['A quarter turn is 90 degrees. How many degrees is three quarter turns?', 270, '90 × 3 = 270'], ['A full turn is 360 degrees. How many degrees is two full turns?', 720, '360 × 2 = 720'], ['A square corner is 90 degrees. How many square corners make a full turn of 360?', 4, '90 × 4 = 360']]); return num(t, a, why); } },
  'ci.across': { strand: 'shape', dad: 'Radius and diameter (across is two radii)', ask: 'If you ride a circle with a radius of 6 feet, how far across is your circle?', needs: ['a.double', 'n.half'], make: (r, c, s) => {
    const n = s > 0.6 ? ri(r, 12, 60) : ri(r, 2, 12);
    if (r() < 0.5) return num(pk(r, [`A circle has a radius of ${n} feet. How many feet is it across?`, `You ride your bike in a circle, always ${n} feet from a cone in the middle. How many feet across is your circle?`]), 2 * n, ['Across is two radii: in to the middle, and on out to the other side.', `${n} + ${n} = ${2 * n}`]);
    return num(pk(r, [`A wheel is ${2 * n} inches across. What is its radius, in inches?`, `A round pond is ${2 * n} feet across. How many feet is it from the edge to the middle?`]), n, ['The radius is half of across.', `${n} + ${n} = ${2 * n}`, `So half of ${2 * n} is ${n}.`]);
  } },
  'ci.round': { strand: 'shape', dad: 'Round is 3 and a bit times across (pi)', ask: 'Your bike wheel is 20 inches across. About how far does one turn carry you?', needs: ['ci.across', 'm.facts'], make: r => {
    const d = pk(r, [4, 5, 6, 7, 8, 9, 10, 20, 30]), unit = pk(r, ['inches', 'feet']), about = Math.round(Math.PI * d);
    return choice(`A wheel is ${d} ${unit} across. About how far does it roll in one whole turn?`, shuffle(r, [2 * d, about, 5 * d, 10 * d]).map(x => `${x} ${unit}`), `${about} ${unit}`, ['Once round is a little more than 3 times across, for every circle.', `3 × ${d} = ${3 * d}`, `A little more than that: about ${about} ${unit}.`]);
  } },
  'ci.far': { strand: 'shape', dad: 'Four times as high sees twice as far (the horizon)', ask: 'From the top of a hill you can see a few miles. How much higher would you need to be to see twice as far?', needs: ['m.sq'], make: r => {
    const h = pk(r, [16, 25]), d = Math.round(see(h)), k = ri(r, 2, 4);
    return num(`From ${h} feet up you can see about ${d} miles. About how many miles can you see from ${h * k * k} feet up?`, d * k, [`${h * k * k} feet is ${k * k} times as high, because ${h} × ${k * k} = ${h * k * k}.`, `To see ${k} times as far you have to be ${k} times ${k} times as high.`, `${k} × ${k} = ${k * k}`, `So you see ${k} times as far: ${k} × ${d} = ${k * d}`]);
  } },
  'sh.turn': { strand: 'shape', dad: 'How far you turn at each corner of a shape', ask: 'Walk round a square. How far do you turn at each corner? What about a triangle?', needs: ['d.share', 'm.tens'], make: r => { const [name, n] = pk(r, [['triangle', 3], ['square', 4], ['pentagon', 5], ['hexagon', 6], ['octagon', 8], ['nonagon', 9], ['decagon', 10], ['dodecagon', 12]]); return num(`You walk all the way round a ${name}, turning the same amount at each of its ${n} corners. All the turns add up to 360 degrees. How many degrees is each turn?`, 360 / n, [`360 ÷ ${n} = ${360 / n}`], { op: { t: '÷', a: 360, b: n } }); } },
  // ---------- the 3D wings: each has a door in Explore that opens when its first idea here is ready ----------
  'mo.fall': { strand: 'motion', dad: 'How far things fall (16 feet, times the squares)', ask: 'A ball falls 16 feet in its first second. Why isn\'t it 32 feet after two?', needs: ['m.sq', 'm.tens'], make: r => { const t = ri(r, 2, 5); return num(`A dropped ball falls 16 feet in its first second. After ${t} seconds it has fallen 16 × ${t} × ${t} feet. How many feet is that?`, 16 * t * t, [`${t} × ${t} = ${t * t}`, ...explainMul(16, t * t)]); } },
  'mo.odd': { strand: 'motion', dad: 'Each second of a fall: the odd numbers', ask: 'A falling ball covers 16 feet, then 48, then 80. What comes next?', needs: ['mo.fall'], make: r => { const k = ri(r, 2, 5), odd = 2 * k - 1; return num(`A falling ball covers 16 feet in its first second, then 3 times that, then 5 times, then 7 times. How many feet in second number ${k}?`, 16 * odd, [`The odd numbers go 1, 3, 5, 7, 9. Number ${k} in that list is ${odd}.`, ...explainMul(16, odd)]); } },
  'mo.ramp': { strand: 'motion', dad: 'Rolling down a ramp (the squares again)', ask: 'A ball rolls 1 foot down a ramp in its first second. Why isn\'t it 2 feet after two?', needs: ['mo.fall'], make: r => { const t = ri(r, 3, 9); return mul(t, t, `A ball rolls 1 foot down a ramp in its first second. After ${t} seconds it has rolled ${t} × ${t} feet. How many feet is that?`); } },
  'mo.swing': { strand: 'motion', dad: 'Pendulums count time', ask: 'If a pendulum swings once a second, how many swings in a minute?', needs: ['t.secs'], make: r => { const m = ri(r, 2, 9); return mul(m, 60, `An old clock's pendulum swings across once every second. How many swings in ${m} minutes?`); } },
  'ba.level': { strand: 'motion', dad: 'Balancing: blocks times steps from the middle', ask: 'On a seesaw, who has to sit closer to the middle, you or me? Why?', needs: ['m.facts'], make: r => { for (;;) { const k = ri(r, 1, 4), a = ri(r, 2, 9), want = k * a, ws = [1, 2, 3, 4, 5, 6, 8].filter(w => w !== k && want % w === 0 && want / w <= 12); if (!ws.length) continue; const w = pk(r, ws), d = want / w;
    return num(`A seesaw has ${w} ${w === 1 ? 'block' : 'blocks'} sitting ${d} ${d === 1 ? 'step' : 'steps'} from the middle. On the other side, ${k} ${k === 1 ? 'block balances' : 'blocks balance'} them. How many steps from the middle ${k === 1 ? 'is it' : 'are they'}?`, a, ['Blocks times steps has to come to the same on both sides.', `${w} × ${d} = ${want}`, `${k} × ${a} = ${want}`]); } } },
  'ba.two': { strand: 'motion', dad: 'Balancing two stacks with one block', ask: '2 blocks sit 3 steps out and 1 block sits 4 steps out. Where does one block balance them?', needs: ['ba.level', 'a.maketen'], make: r => { const w1 = ri(r, 2, 4), d1 = ri(r, 1, 5), w2 = ri(r, 2, 4); let d2 = ri(r, 1, 5); while (d2 === d1) d2 = ri(r, 1, 5); const a = w1 * d1, b = w2 * d2;
    return num(`One side of a seesaw has ${w1} blocks ${d1} ${d1 === 1 ? 'step' : 'steps'} out and ${w2} blocks ${d2} ${d2 === 1 ? 'step' : 'steps'} out. One block on the other side balances them. How many steps out is it?`, a + b, [`${w1} × ${d1} = ${a}`, `${w2} × ${d2} = ${b}`, `${a} + ${b} = ${a + b}`, `1 × ${a + b} = ${a + b}`]); } },
  'bs.step': { strand: 'numbers', dad: 'Ten times bigger, again and again', ask: 'What\'s 10 times 10 times 10? How many zeros?', needs: ['m.tens'], make: (r, c, s) => { const a = pk(r, [1, 2, 3, 5]), k = ri(r, 2, s > 0.6 ? 5 : 3), lines = []; let v = a; for (let i = 0; i < k; i++) { lines.push(`${fmt(v)} × 10 = ${fmt(v * 10)}`); v *= 10; } return num(`A picture is ${a} ${a === 1 ? 'meter' : 'meters'} tall. You make it 10 times bigger, ${k} times in a row. How many meters tall is it now?`, v, ['Every time, one more zero.', ...lines]); } },
  'bs.small': { strand: 'numbers', dad: 'Ten times smaller: tenths, hundredths, thousandths', ask: 'Cut a meter into 10, then one piece into 10 again. How many tiny pieces in the whole meter?', needs: ['bs.step'], make: r => { const k = ri(r, 2, 4), lines = []; let v = 10; for (let i = 1; i < k; i++) { lines.push(`${fmt(v)} × 10 = ${fmt(v * 10)}`); v *= 10; } return num(`Cut 1 meter into 10 equal pieces. Cut one piece into 10, and keep going until you have cut ${k} times. How many of the smallest pieces fit in 1 meter?`, v, ['Each cut makes 10 times as many pieces.', ...lines]); } },
  'co.shift': { strand: 'machines', dad: 'A shift code: add the key, and go round after 26', ask: 'If every letter moves 3 places, what does Y turn into? What comes after Z?', needs: ['a.hop'], make: (r, c, s) => { const key = ri(r, 2, 9), n = s > 0.6 && r() < 0.6 ? ri(r, 27 - key, 26) : ri(r, 1, 26 - key), sum = n + key;
    return num(`In a secret code every letter moves ${key} places along the alphabet, and after letter 26 comes letter 1 again. What number letter does letter ${n} turn into?`, sum > 26 ? sum - 26 : sum, sum > 26 ? [`${n} + ${key} = ${sum}`, 'There are only 26 letters, so go round again.', `${sum} ${MINUS} 26 = ${sum - 26}`] : [`${n} + ${key} = ${sum}`]); } },
  'co.bits': { strand: 'machines', dad: 'Lights worth 16, 8, 4, 2 and 1 (how computers count)', ask: 'With lights worth 8, 4, 2 and 1, which ones make 11?', needs: ['a.many', 'a.double'], make: r => { let n = 0, on = []; while (on.length < 2) { n = ri(r, 3, 31); on = [16, 8, 4, 2, 1].filter(v => n & v); } const list = on.length === 2 ? on.join(' and ') : `${on.slice(0, -1).join(', ')} and ${on[on.length - 1]}`;
    return num(`Five lights are worth 16, 8, 4, 2 and 1. The lights for ${list} are on. What number do they make?`, n, [`${on.join(' + ')} = ${n}`]); } },
  'mk.price': { strand: 'life', dad: 'What a stall keeps (sold, takings, cost)', ask: 'If you sell 10 cups at 50 cents and each cost you 20 cents, what do you keep?', needs: ['l.price'], make: r => { const n = ri(r, 3, 12), cost = pk(r, [10, 20, 30]), each = cost + pk(r, [10, 20, 30, 40, 50]); return num(`You sell ${n} cups of lemonade at ${each} cents each. Each cup cost you ${cost} cents to make. How many cents do you keep?`, n * (each - cost), [`${each} ${MINUS} ${cost} = ${each - cost}`, ...explainMul(n, each - cost)]); } },
  'mk.each': { strand: 'life', dad: 'What one costs (the best buy)', ask: 'Which is the better buy: 4 for 60 cents or 6 for 78 cents?', needs: ['d.share'], make: r => { const n = ri(r, 2, 9), each = ri(r, 3, 15), [one, many] = pk(r, [['apple', 'apples'], ['egg', 'eggs'], ['pencil', 'pencils'], ['sticker', 'stickers'], ['marble', 'marbles']]); return div(n * each, n, `${n} ${many} cost ${n * each} cents. How many cents is one ${one}?`); } },
  'mk.grow': { strand: 'life', dad: 'Money that grows by a tenth a year', ask: 'A bank adds a dime for every dollar each year. What does 20 dollars become after a year? After two?', needs: ['d.share', 'a.tens'], make: r => { const d = ri(r, 1, 9) * 10; return num(`You have ${d} dollars in a bank that adds a tenth of your money every year. How many dollars do you have after 1 year?`, d + d / 10, [`${d} ÷ 10 = ${d / 10}`, `${d} + ${d / 10} = ${d + d / 10}`]); } },
  'sn.thunder': { strand: 'sound', dad: 'Timing thunder (5 seconds a mile)', ask: 'Next storm: count the seconds from the flash to the thunder. How far away is it?', needs: ['d.share'], make: r => { const m = ri(r, 2, 9); return div(m * 5, 5, `Sound takes about 5 seconds to go 1 mile. You see lightning, and count ${m * 5} seconds before the thunder. About how many miles away is the storm?`); } },
  'sn.string': { strand: 'sound', dad: 'A shorter string wobbles faster', ask: 'If a string wobbles 100 times a second, what does half the string do?', needs: ['m.tens', 'n.half'], make: r => { const open = pk(r, [110, 120, 200, 220, 240, 300]), [k, part] = pk(r, [[2, 'Half'], [3, 'A third'], [4, 'A quarter']]); return mul(open, k, `A string wobbles ${open} times a second. ${part} of the string wobbles ${k} times as fast. How many times a second is that?`); } },
  'sn.beats': { strand: 'sound', dad: 'Two near notes throb: the difference', ask: 'Two notes wobble 440 and 444 times a second. How many throbs a second do you hear?', needs: ['sn.string', 's.teen'], make: r => { const a = pk(r, [220, 330, 440, 660]), d = ri(r, 2, 9); return num(`Two notes play together. One wobbles ${a} times a second and the other ${a + d}. They throb once a second for each wobble of difference. How many throbs a second?`, d, [`${a + d} ${MINUS} ${a} = ${d}`]); } },
  'so.count': { strand: 'shape', dad: 'Faces, edges and corners of solid shapes', ask: 'How many corners does a box have? How many edges?', needs: ['sh.sides'], make: r => { const [name, what, n, why] = pk(r, [['a cube', 'faces', 6, 'Top, bottom, and 4 round the sides: 6 faces.'], ['a cube', 'corners', 8, '4 on top and 4 underneath: 8 corners.'], ['a cube', 'edges', 12, '4 round the top, 4 round the bottom and 4 standing up: 12 edges.'], ['a pyramid with a square floor', 'faces', 5, 'The square floor and 4 triangles: 5 faces.'], ['a pyramid with a square floor', 'corners', 5, '4 round the floor and 1 at the top: 5 corners.'], ['a pyramid with a square floor', 'edges', 8, '4 round the floor and 4 going up to the point: 8 edges.'], ['a tent shape (a triangle at each end)', 'faces', 5, '2 triangle ends and 3 rectangles: 5 faces.'], ['a tent shape (a triangle at each end)', 'corners', 6, '3 at each end: 6 corners.']]); return num(`How many ${what} does ${name} have?`, n, [why]); } },
  'so.euler': { strand: 'shape', dad: 'Corners + faces = edges + 2, for every solid', ask: 'A cube has 8 corners and 6 faces. Add them. Now count its edges. What do you notice?', needs: ['so.count', 'a.maketen'], make: r => { const [v, f, e] = pk(r, [[8, 6, 12], [4, 4, 6], [5, 5, 8], [6, 8, 12], [6, 5, 9], [12, 8, 18], [20, 12, 30], [12, 20, 30], [10, 7, 15]]); return num(`A solid shape has ${v} corners and ${f} faces. For every solid shape, corners plus faces is 2 more than the edges. How many edges does it have?`, e, [`${v} + ${f} = ${v + f}`, `${v + f} ${MINUS} 2 = ${e}`]); } },
  'ch.flips': { strand: 'chance', dad: 'Counting the ways coin flips can land', ask: 'Flip a coin twice. What are all the ways it could come out?', needs: ['a.double'], make: r => { const k = ri(r, 2, 6), lines = []; let v = 2; for (let i = 1; i < k; i++) { lines.push(`${v} × 2 = ${v * 2}`); v *= 2; } return num(`Flip a coin ${k} times. Each flip can land 2 ways. How many different ways can the ${k} flips come out altogether?`, v, ['Each new flip doubles the number of ways.', ...lines]); } },
  'ch.dice': { strand: 'chance', dad: 'Counting the ways two dice can add up', ask: 'With two dice, which total comes up most? How many ways can you make it?', needs: ['ch.flips'], make: r => { const t = ri(r, 3, 11), ps = []; for (let a = 1; a <= 6; a++) if (t - a >= 1 && t - a <= 6) ps.push(`${a} + ${t - a} = ${t}`); return num(`Roll two dice, a dark one and a white one. How many different ways can they add up to ${t}?`, ps.length, ['Go through what the dark one could show.', ...ps, `That's ${ps.length} ways.`]); } },
  'ch.triangle': { strand: 'chance', dad: 'The number triangle (each number is the two above it)', ask: 'In the number triangle, what goes under a 3 and a 3?', needs: ['ch.flips', 'a.maketen'], make: r => { const row = pk(r, [[1, 3, 3, 1], [1, 4, 6, 4, 1], [1, 5, 10, 10, 5, 1], [1, 6, 15, 20, 15, 6, 1]]), i = ri(r, 0, row.length - 2); return num(`In the number triangle each number is the two above it added. A row goes ${row.join(', ')}. What sits under the ${row[i]} and the ${row[i + 1]} in the next row?`, row[i] + row[i + 1], [`${row[i]} + ${row[i + 1]} = ${row[i] + row[i + 1]}`]); } },
};

// how deep each idea sits: 0 for the ones that lean on nothing
const depthOf = {};
function depth(id) { if (depthOf[id] != null) return depthOf[id]; const n = IDEAS[id].needs; return (depthOf[id] = n.length ? 1 + Math.max(...n.map(depth)) : 0); }
for (const id of Object.keys(IDEAS)) { IDEAS[id].id = id; IDEAS[id].depth = depth(id); }
const MAX_DEPTH = Math.max(...Object.values(depthOf));
const STRANDS = { add: 'Adding and taking away', times: 'Times and sharing', time: 'Time', numbers: 'Numbers', parts: 'Parts', life: 'Words and real life', machines: 'Machines and mysteries', think: 'Spot the mistake', shape: 'Shapes and turns', motion: 'Motion', chance: 'Chance', sound: 'Sound' };

// one fresh question for an idea
function ask(id, r, ctx, s = 0.5) { const it = IDEAS[id].make(r, ctx, s); it.idea = id; return it; }

export { IDEAS, STRANDS, MAX_DEPTH, ask, ri, pk, shuffle };

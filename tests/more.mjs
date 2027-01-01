// Checks the Sun, money, number words, rule-finding and the gear game's puzzles.
import { ok, eq, done, seeded, checkSums } from './t.mjs';
import { sun, hms } from '../src/core/sun.js';
import { COINS, cash, fewest, ways, total } from '../src/core/money.js';
import { WORDS, GAMES, letters, wordPlay } from '../src/core/life.js';
import { KINDS, OPS, OUTS, members, sentence, hunt, why, FAMOUS, tryFamous } from '../src/brain/rules.js';
import { make, run, solve, turn, gear, GAME_IDEAS } from '../src/play/gears.js';
import { fmt, words, isPrime, MINUS } from '../src/core/numbers.js';
import { addDays } from '../src/core/dates.js';
import { MISSIONS, guessLine } from '../src/core/missions.js';
import { ageSpecial, daySpecials, clockSpecial } from '../src/core/special.js';
import { SECRETS, REAL, HUNTS } from '../src/core/secrets.js';
import { IDLE, SLICE, worth, count, daysPlayed, insideLine, lastLine } from '../src/notes/clock.js';
import { shapeFacts, corners, loops, maxSkip } from '../src/core/shape.js';
import { layout, gathered, groupName, timesBox } from '../src/core/blocks.js';
import { lap, earthAt, sunFrom, AXIS, leanToSun, spin, facing, litPart, moonFrom, season, dot } from '../src/core/sky.js';
import { dayOfYear } from '../src/core/dates.js';
import { LAND } from '../src/three/land.js';
import { fallen, timeToFall, piece, swing, LENGTHS, rampGain, tiltFor, rolled, timeToRoll, RAMPS, BELLS } from '../src/core/motion.js';
import { SOLIDS, solid, net, laid } from '../src/core/solids.js';
import * as SC from '../src/core/scale.js';
import * as MK from '../src/core/market.js';
import * as SN from '../src/core/sound.js';
import * as CO from '../src/core/codes.js';
import * as RD from '../src/core/round.js';
import * as CI from '../src/core/circle.js';
import * as LT from '../src/core/little.js';
import { PEGS, HIGH, empty as noBlocks, turn as turnOf, count as blocksOn, lean, sum as sideSum, solve as levelWith, puzzle as seesaw } from '../src/core/balance.js';
import { triangle, ways as waysDown, trip, binOf, roll as rollDie, pairsFor, diceWays } from '../src/core/chance.js';
import { answer } from '../src/ask/parse.js';

// ---------- the Sun, against the almanac for Nashville, Tennessee (a big city, not anyone's house) ----------
const NASH = { lat: 36.1627, lon: -86.7816 }, mins = d => d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60, near = (a, b, tol) => Math.abs(a - b) <= tol;
{ const w = sun({ y: 2026, m: 12, d: 21 }, NASH); ok(near(w.light, 9 * 3600 + 41 * 60, 180), `shortest day is about 9 hours 41 minutes (${JSON.stringify(hms(w.light))})`); ok(near(mins(w.rise), 12 * 60 + 54, 3), `winter sunrise about 6:54 Central (${mins(w.rise)})`); ok(near(mins(w.set), 22 * 60 + 36, 3), `winter sunset about 4:36 Central (${mins(w.set)})`); }
{ const s = sun({ y: 2026, m: 6, d: 21 }, NASH); ok(near(s.light, 14 * 3600 + 37 * 60, 180), `longest day is about 14 hours 37 minutes (${JSON.stringify(hms(s.light))})`); ok(near(mins(s.rise), 10 * 60 + 30, 3), `summer sunrise about 5:30 Central daylight time (${mins(s.rise)})`); ok(near((mins(s.set) + 1440) % 1440, 1 * 60 + 7, 3), `summer sunset about 8:07 (${mins(s.set)})`); }
{ const e = sun({ y: 2026, m: 3, d: 20 }, NASH); ok(near(e.light, 12 * 3600 + 8 * 60, 240), 'day and night are nearly equal at the equinox'); }
{ let shortest = [1e9, null], longest = [0, null]; for (let i = 0; i < 365; i++) { const d = addDays({ y: 2026, m: 1, d: 1 }, i), l = sun(d, NASH).light; if (l < shortest[0]) shortest = [l, d]; if (l > longest[0]) longest = [l, d]; } ok(shortest[1].m === 12 && near(shortest[1].d, 21, 1), 'the shortest day is the winter solstice'); ok(longest[1].m === 6 && near(longest[1].d, 21, 1), 'the longest day is the summer solstice'); }
{ const a = sun({ y: 2026, m: 12, d: 27 }, NASH).light, b = sun({ y: 2026, m: 12, d: 26 }, NASH).light; ok(a > b && a - b < 40, `just after the solstice the days grow by a few seconds (${a - b})`); }
ok(sun({ y: 2026, m: 6, d: 21 }, { lat: 80, lon: 0 }).light === 86400 && sun({ y: 2026, m: 12, d: 21 }, { lat: 80, lon: 0 }).light === 0, 'the far north: all day in summer, no day in winter'); eq(JSON.stringify(hms(35040)), '{"h":9,"m":44,"s":0}', 'hours, minutes, seconds');

// ---------- money ----------
eq(cash(67), '67¢', 'cents'); eq(cash(367), '$3.67', 'dollars'); eq(cash(1005), '$10.05', 'a nickel over ten dollars'); eq(cash(100), '$1.00', 'one dollar');
eq(fewest(67).join(' '), 'quarter quarter dime nickel penny penny', 'fewest coins for 67 cents'); eq(ways(25), 13, '13 ways to make a quarter'); eq(ways(100), 242, '242 ways to make a dollar'); eq(ways(10), 4, '4 ways to make a dime');
for (let c = 1; c <= 700; c++) { eq(total(fewest(c)), c, `fewest(${c}) adds up`); }
// taking the biggest coin first really is the fewest: checked against trying everything
{ const best = [0]; for (let c = 1; c <= 300; c++) best[c] = 1 + Math.min(...COINS.filter(k => k.v <= c).map(k => best[c - k.v])); for (let c = 1; c <= 300; c++) eq(fewest(c).length, best[c], `fewest(${c}) is fewest`); }

// ---------- number words ----------
ok(WORDS.every(w => w.w && w.n > 0 && w.say && w.where.length && w.group), 'every number word is filled in'); for (const w of WORDS) checkSums([w.say, ...w.where], `number word ${w.w}`);
ok(GAMES.every(g => g[1] * g[3] > 0), 'games'); eq(letters('twenty-one'), 9, 'letters skip the hyphen');
{ const own = []; for (let n = 0; n <= 2000; n++) if (letters(words(n)) === n) own.push(n); eq(own.join(), '4', 'four is the only number that counts its own letters'); }
{ const sorted = []; for (let n = 0; n <= 2000; n++) { const l = words(n).replace(/[^a-z]/g, ''); if ([...l].every((ch, i) => i === 0 || ch >= l[i - 1])) sorted.push(n); } eq(sorted.join(), '40', 'forty is the only one in alphabetical order'); }
{ let first = null; for (let n = 1; n <= 2000 && first == null; n++) if (words(n).includes('a')) first = n; eq(first, 1000, 'one thousand is the first with an a'); }
{ const names = []; for (let n = 0; n <= 3000; n++) names.push(words(n)); names.sort(); eq(names[0], 'eight', 'eight comes first in the alphabet'); eq(names.at(-1), 'zero', 'zero comes last'); }
ok(wordPlay(4, 'four').length === 2 && wordPlay(36, 'thirty-six')[0].includes('9 letters'), 'word play lines');

// ---------- rule-finding ----------
eq(members('square', 5).join(), '1,4,9,16,25', 'members'); eq(sentence('odd', '+', 'odd', 'even'), 'An odd number plus an odd number is always even.', 'a rule in words');
// every rule that can be built: if the hunt finds a break, the break is real; if there's a "why", the rule really holds
let built = 0, held = 0, explained = 0;
for (const A of Object.keys(KINDS)) for (const op of Object.keys(OPS)) for (const B of Object.keys(KINDS)) for (const C of Object.keys(OUTS)) {
  const h = hunt(A, op, B, C), reason = why(A, op, B, C); built++;
  if (h.breaks) { const { a, b, v } = h.breaks; ok(KINDS[A].is(a) && KINDS[B].is(b) && OPS[op].f(a, b) === v && !OUTS[C].is(v, a, b), `${sentence(A, op, B, C)} really breaks at ${h.breaks.text}`); checkSums([h.breaks.text], 'a break'); ok(!reason, `${sentence(A, op, B, C)} has no "why", since it's false`); }
  else {
    held++; if (reason) explained++;
    // nothing breaks it in a much wider search either
    let wide = true; for (let a = 1; a <= 160 && wide; a++) if (KINDS[A].is(a)) for (let b = 1; b <= 160; b++) if (KINDS[B].is(b) && (op !== MINUS || a > b) && !OUTS[C].is(OPS[op].f(a, b), a, b)) { wide = false; break; }
    ok(wide, `${sentence(A, op, B, C)} holds much further out too`);
  }
  checkSums(h.fits, 'examples that fit');
}
ok(built === 8 * 3 * 8 * 8 && held > 60 && explained > 40, `rules: ${built} can be built, ${held} hold, ${explained} of those come with a reason`);
eq(hunt('odd', '+', 'odd', 'odd').breaks.text, '1 + 1 = 2', 'the smallest break comes first'); eq(hunt('any', '×', 'any', 'bigger').breaks.text, '1 × 1 = 1', 'times isn\'t always bigger'); ok(why('even', '+', 'odd', 'odd') && why('m3', '×', 'any', 'm3') && why('square', '×', 'square', 'square') && !why('prime', '+', 'prime', 'even'), 'reasons where there should be');
// the famous ones
const by = id => FAMOUS.find(f => f.id === id), res = id => tryFamous(by(id));
for (const f of FAMOUS) { const t = tryFamous(f); eq(!!t.breaks, f.truth === 'false', `"${f.say.slice(0, 40)}..." ${f.truth === 'false' ? 'breaks' : 'holds'}`); checkSums(t.shown, f.id); if (t.breaks) checkSums([t.breaks.show, t.breaks.broke], f.id + ' break'); ok(f.truth === 'true' ? !!f.why : !!f.after, `${f.id} says what it means`); if (f.why) checkSums(f.why, f.id + ' why'); }
eq(res('euler').tried, 40, 'the prime machine works 39 times and breaks on the 40th'); eq(res('euler').breaks.broke, '1,681 = 41 × 41', 'and how'); eq(res('oddprime').breaks.broke, '9 = 3 × 3', '9 is the first odd number that isn\'t prime'); eq(res('mersenne').breaks.broke, '2,047 = 23 × 89', '11 twos'); ok(isPrime(2 ** 7 - 1) && !isPrime(2047), 'Mersenne numbers');
eq(res('oddsum').shown[2], '1 + 3 + 5 = 9', 'odd numbers add to squares'); eq(res('goldbach').shown[0], '4 = 2 + 2', 'Goldbach starts at 4'); eq(res('six').shown[0], '5 is next to 6, which is 6 × 1', 'primes next to sixes');

// ---------- real-life missions: whatever number he brings back, every line about it is true ----------
ok(MISSIONS.length >= 10 && MISSIONS.every(m => m.id && m.title && m.does && m.min <= m.max && typeof m.work === 'function'), 'missions are filled in');
for (const m of MISSIONS) { const span = m.max - m.min, tries = new Set([m.min, m.max, m.min + 1, Math.round(m.min + span / 2), m.min + 7, m.min + 12, m.min + 24, m.min + 59, m.min + 60, m.min + 61, m.min + 100, m.min + 365].filter(n => n >= m.min && n <= m.max));
  for (const n of tries) { const w = m.work(n, { year: 2026, birthYear: 2020 }); ok(w.lines.length >= 1 && w.lines.every(l => typeof l === 'string' && l && !/undefined|NaN/.test(l)), `${m.id}(${n}) has something to say`); checkSums(w.lines, `mission ${m.id}(${n})`);
    if (w.ask) { const a = answer(w.ask, { now: new Date(2026, 11, 27, 15), birth: null, extras: [] }); ok(a.ok, `mission ${m.id}(${n}): the machine can read "${w.ask}"`); } } }
eq(MISSIONS.find(m => m.id === 'pulse').work(90, {}).lines[1], 'In a day: 5,400 × 24 = 129,600 beats.', 'a heart at 90 beats a minute'); eq(MISSIONS.find(m => m.id === 'dozen').work(8, {}).lines[1], "What's left is 8/12 of a dozen, which is the same as 2/3.", 'eight eggs left');
eq(guessLine(40, 52), 'You guessed 40. It was 52: 52 − 40 = 12 away.', 'a guess'); eq(guessLine(null, 5), null, 'no guess'); checkSums([guessLine(40, 52), guessLine(900, 31)], 'guess lines');

// ---------- surprises: only on the days they're true ----------
const bd = { y: 2020, m: 3, d: 14 }, on = (y, m, d, o = {}) => daySpecials({ today: { y, m, d }, birth: o.birth === undefined ? bd : o.birth, place: o.place });
ok(ageSpecial(2500).includes('2,500 is 50 × 50') && ageSpecial(3000).includes('once every 1,000') && ageSpecial(2479) === null && ageSpecial(2477).includes('prime') && ageSpecial(2552).includes('backwards') && ageSpecial(2744).includes('14 × 14 × 14') && ageSpecial(2048).includes('double it 11 times') && ageSpecial(2222).includes('Every digit'), 'what is special about an age in days');
for (let n = 1; n < 6000; n++) { const t = ageSpecial(n); if (t) checkSums([t], `ageSpecial(${n})`); }
{ let some = 0; for (let n = 2400; n < 2800; n++) if (ageSpecial(n)) some++; ok(some > 30 && some < 110, `surprises come from time to time, not every day (${some} days in 400)`); }
ok(on(2027, 3, 14).some(x => x.includes('Pi Day')) && on(2027, 3, 14).some(x => x.includes('Happy birthday. You are 7')), 'Pi Day, and a birthday'); ok(on(2028, 2, 29).some(x => x.includes('leap day')), 'leap day'); ok(on(2036, 6, 6).some(x => x.includes('6 × 6 = 36')), 'Square Root Day');
ok(on(2026, 6, 2).some(x => x.includes('6226')) && !on(2026, 6, 3).some(x => x.includes('backwards:')), 'a date that reads the same backwards'); ok(on(2026, 9, 14).some(x => x.includes('exactly 6 and a half')) && on(2026, 12, 14).some(x => x.includes('6 years and 9 months')), 'half-birthdays and month days');
{ const days = (m, word) => [18, 19, 20, 21, 22, 23, 24].filter(d => on(2026, m, d, { place: NASH }).some(x => x.includes(word))), yr = word => { let n = 0; for (let i = 0; i < 365; i++) { const d = addDays({ y: 2026, m: 1, d: 1 }, i); if (on(d.y, d.m, d.d, { place: NASH }).some(x => x.includes(word))) n++; } return n; }; ok(days(12, 'shortest day').length === 1 && days(6, 'longest day').length === 1 && yr('shortest day') === 1 && yr('longest day') === 1, `the solstices, from the Sun itself: one shortest day (December ${days(12, 'shortest day')}) and one longest (June ${days(6, 'longest day')})`); }
ok(on(2026, 12, 27, { birth: null }).length === 0, 'an ordinary day with no birthday set: nothing to say'); for (let i = 0; i < 800; i++) { const d = addDays({ y: 2026, m: 1, d: 1 }, i); checkSums(on(d.y, d.m, d.d, { place: NASH }), `specials on day ${i}`); }
eq(clockSpecial(12, 34), "It's 12:34. The clock is counting: 1, 2, 3, 4."); eq(clockSpecial(15, 14), "It's 3:14. Pi o'clock: pi starts 3.14."); eq(clockSpecial(16, 44), "It's 4:44. Every digit the same."); eq(clockSpecial(9, 30), null, 'an ordinary time');
{ let n = 0; for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) if (clockSpecial(h, m)) n++; ok(n >= 20 && n <= 30, `a few special clock times a day (${n})`); }

// ---------- secrets and real life ----------
for (const [n, lines] of Object.entries(SECRETS)) { ok(Number.isSafeInteger(Number(n)) && lines.length && lines.every(l => typeof l === 'string' && l.length < 240), `secret of ${n}`); checkSums(lines, `secret of ${n}`); }
for (const [n, lines] of Object.entries(REAL)) ok(Number(n) > 0 && lines.length && lines.every(l => l.includes(fmt(Number(n))) || l.includes(String(n))), `real life ${n} mentions its number`);
ok(HUNTS.length >= 28 && HUNTS.every(h => h.endsWith('?')) && !HUNTS.some(h => /address|phone|street|house number|name/i.test(h)), 'hunts ask for a number and nothing personal');
// the secrets, worked out again from scratch
{ const digits = n => String(n).split('').sort().join(''); ok([2, 3, 4, 5, 6].every(k => digits(142857 * k) === digits(142857)) && 142857 * 7 === 999999, '142,857 goes round'); let l = 1; const g = (a, b) => (b ? g(b, a % b) : a); for (let k = 1; k <= 10; k++) l = l * k / g(l, k); eq(l, 2520, 'the smallest number 1 to 10 all fit into');
  for (let n = 100; n <= 999; n++) { const a = Math.floor(n / 100), c = n % 10; if (Math.abs(a - c) < 2) continue; const rev = x => Number(String(x).padStart(3, '0').split('').reverse().join('')), d = Math.abs(n - rev(n)); ok(d + rev(d) === 1089, `the 1,089 trick from ${n}`); }
  for (let n = 1000; n <= 9998; n += 7) { if (new Set(String(n)).size === 1) continue; let x = n, steps = 0; while (x !== 6174 && steps < 8) { const s = String(x).padStart(4, '0').split('').sort(); x = Number([...s].reverse().join('')) - Number(s.join('')); steps++; } ok(x === 6174 && steps <= 7, `6,174 from ${n}`); }
  let sum = 0; for (let k = 1; k <= 100; k++) sum += k; eq(sum, 5050, '1 to 100'); const tri = n => { const r = Math.round((Math.sqrt(8 * n + 1) - 1) / 2); return r * (r + 1) / 2 === n; }, sq = n => Math.round(Math.sqrt(n)) ** 2 === n; let both = []; for (let n = 2; n <= 2000; n++) if (tri(n) && sq(n)) both.push(n); eq(both.join(), '36,1225', 'square and triangle at once');
  let fibs = [1, 2], sqf = []; while (fibs.at(-1) < 1e15) fibs.push(fibs.at(-1) + fibs.at(-2)); for (const f of fibs) if (sq(f) && f > 1) sqf.push(f); eq(sqf.join(), '144', 'the only square Fibonacci number past 1'); let most = 0, champ = 0; for (let n = 1; n <= 60; n++) { let d = 0; for (let k = 1; k <= n; k++) if (n % k === 0) d++; if (d > most) { most = d; champ = n; } } eq(champ, 60, '60 has more divisors than anything smaller');
  ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every(k => String(9 * k).split('').reduce((a, b) => a + +b, 0) === 9), 'the nines trick'); let taxi = null; for (let n = 2; n < 2000 && !taxi; n++) { let ways = 0; for (let a = 1; a * a * a < n; a++) { const b = Math.round(Math.cbrt(n - a * a * a)); if (b >= a && a * a * a + b * b * b === n) ways++; } if (ways >= 2) taxi = n; } eq(taxi, 1729, 'the smallest sum of two cubes two ways'); }

// ---------- shapes and turns ----------
for (let n = 3; n <= 12; n++) for (let k = 1; k <= maxSkip(n); k++) { const f = shapeFacts(n, k), ls = loops(n, k); checkSums(f.lines, `shape ${n}/${k}`);
  ok(ls.length === f.g && ls.every(l => l.length === n / f.g) && new Set(ls.flat()).size === n, `shape ${n}/${k}: every corner is used once, in ${f.g} ${f.g === 1 ? 'loop' : 'loops'}`); ok(f.total === 360 * k && (f.turn === null || f.turn * n === f.total) && f.name && f.lines.length >= 2, `shape ${n}/${k}: the turns add up`);
  ok(corners(n, 100).every(([x, y]) => Math.abs(Math.hypot(x, y) - 100) < 1e-9), `shape ${n}: corners sit on the circle`); }
eq(shapeFacts(5, 1).turn, 72, 'a pentagon turns 72 at each corner'); eq(shapeFacts(5, 2).name, 'A 5-pointed star'); eq(shapeFacts(5, 2).total, 720, 'a star turns you round twice'); eq(shapeFacts(6, 2).name, '2 triangles'); eq(shapeFacts(10, 4).name, '2 5-pointed stars'); eq(shapeFacts(4, 1).lines.at(-1), 'The corner itself is 180 − 90 = 90 degrees.'); eq(shapeFacts(7, 1).turn, null, 'a heptagon\'s turn doesn\'t come out even');

// ---------- blocks: every number, built ----------
{ const check = n => { const L = layout(n), where = `blocks for ${n}`; let total = 0n; const seen = new Set();
    for (const b of L.boxes) { total += 1000n ** BigInt(b.L); const key = `${b.L}:${b.i}`; ok(!seen.has(key) && b.s === 10 ** b.L && b.y >= b.s / 2 - 1e-9, `${where}: a sound box`); seen.add(key); }
    eq(total, BigInt(n), `${where}: the boxes add up`); eq(L.groups.reduce((t, g) => t + BigInt(g.digit) * 10n ** BigInt(g.k), 0n), BigInt(n), `${where}: the groups add up`);
    for (let l = 0; l < L.levels.length; l++) if (L.levels[l]) ok(L.levels[l].count === L.boxes.filter(b => b.L === l).length && L.levels[l].count <= 999, `${where}: level ${l} has the right number of boxes`);
    // nothing sits inside anything else: groups stand apart, left to right
    for (let i = 1; i < L.groups.length; i++) ok(L.groups[i].min[0] > L.groups[i - 1].max[0], `${where}: groups don't touch`);
    for (const g of L.groups) ok(L.boxes.some(b => b.x > g.min[0] && b.x < g.max[0]) && g.min[0] < g.max[0], `${where}: every group has its boxes`);
    return L; };
  for (const n of [0, 1, 9, 10, 11, 99, 100, 101, 110, 999, 1000, 1001, 2439, 9999, 10000, 100000, 999999, 1000000, 1000001, 216005650, 999999999, 1000000000, 9999999999]) check(n);
  for (let i = 0; i < 400; i++) check(Math.floor(seeded(i + 5)() * 10 ** (1 + i % 10)));
  eq(layout(2439).groups.map(groupName).join(', '), '2 thousands, 4 hundreds, 3 tens, 9 ones', 'the groups are named'); eq(layout(1000000).groups.map(groupName).join(), '1 million'); eq(layout(0).boxes.length, 0, 'nothing for zero'); eq(layout(999).boxes.length, 999); eq(layout(1000).boxes.length, 1, 'a thousand is one big cube');
  // gathered: a full level makes a solid 10 by 10 by 10 block, no two in the same spot
  const spots = new Set(Array.from({ length: 1000 }, (_, i) => { const g = gathered(0, 0, i); return `${g.x},${g.y},${g.z}`; })); eq(spots.size, 1000, 'a gathered thousand fills every spot once');
  // counting up keeps cubes where they can stay: 12 to 13 moves nothing that was already there
  { const a = layout(12).boxes, b = layout(13).boxes, shift = b[0].x - a[0].x; ok(a.every((p, i) => Math.abs(b[i].x - p.x - shift) < 1e-9 && b[i].z === p.z), 'adding one leaves the others in line'); }
  eq(timesBox(4, 3, 2).length, 24, 'a 4 by 3 by 2 box has 24 cubes'); ok(new Set(timesBox(5, 5, 5).map(b => `${b.x.toFixed(2)},${b.y.toFixed(2)},${b.z.toFixed(2)}`)).size === 125, 'no two cubes in the same place'); }

// ---------- the sky clock, against the almanac ----------
{ const deg = r => r * 180 / Math.PI, year = 2026, doy = (m, d) => dayOfYear({ y: year, m, d });
  ok(Math.abs(deg(leanToSun(lap(doy(6, 21)))) - 23.44) < 0.1 && Math.abs(deg(leanToSun(lap(doy(12, 21)))) + 23.44) < 0.1, 'the Sun stands 23 and a half degrees north in June and south in December');
  ok(Math.abs(deg(leanToSun(lap(doy(3, 20))))) < 0.6 && Math.abs(deg(leanToSun(lap(doy(9, 22))))) < 1.2, 'and over the equator at the equinoxes');
  for (let d = 1; d <= 365; d += 4) { const a = lap(d), e = earthAt(a, 9), s = sunFrom(a); ok(Math.abs(Math.hypot(...e) - 9) < 1e-9 && Math.abs(e[0] + 9 * s[0]) < 1e-9 && Math.abs(e[2] + 9 * s[2]) < 1e-9, 'the Sun is always seen straight across the lap'); }
  // the length of the day, from the model's geometry, against the almanac (which also counts the air bending the light: about 9 minutes more)
  let worst = 0; for (let i = 0; i < 365; i += 3) { const date = addDays({ y: year, m: 1, d: 1 }, i), model = litPart(NASH.lat, leanToSun(lap(i + 1))) * 86400, almanac = sun(date, NASH).light; worst = Math.max(worst, Math.abs(almanac - model - 9 * 60)); }
  ok(worst < 3 * 60, `the model's day length matches the almanac all year (worst ${(worst / 60).toFixed(1)} minutes out)`);
  ok(litPart(80, leanToSun(lap(doy(6, 21)))) === 1 && litPart(80, leanToSun(lap(doy(12, 21)))) === 0 && Math.abs(litPart(0, 0.3) - 0.5) < 1e-9, 'midnight sun, polar night, and 12 hours at the equator');
  // the town faces the Sun most squarely at its own midday
  for (const [m, d] of [[3, 20], [6, 21], [12, 21]]) { const a = lap(doy(m, d)), s = sunFrom(a); let best = [-2, 0]; for (let hh = 0; hh < 24; hh += 0.05) { const v = dot(facing(NASH.lat, NASH.lon, spin(a, hh)), s); if (v > best[0]) best = [v, hh]; } ok(Math.abs(best[1] - (12 - NASH.lon / 15)) < 0.2, `midday in the model is midday on the clock (${m}/${d}: ${best[1].toFixed(2)} hours Greenwich time)`); ok(Math.abs(Math.asin(best[0]) - (Math.PI / 2 - Math.abs(NASH.lat * Math.PI / 180 - leanToSun(a)))) < 0.01, 'and the Sun is as high as it should be'); }
  // the place stays the same distance from the axis, and the Moon is opposite the Sun when full
  { const a = lap(100); ok(Math.abs(dot(facing(36, -87, 1.3), AXIS) - Math.sin(36 * Math.PI / 180)) < 1e-9, 'latitude is kept as the Earth turns'); const s = sunFrom(a), full = moonFrom(a, 0.5), fresh = moonFrom(a, 0); ok(dot(full, s) < -0.999 && dot(fresh, s) > 0.999, 'new Moon toward the Sun, full Moon away from it'); }
  ok(/summer/.test(season(0.4)) && /winter/.test(season(-0.4)) && /same length/.test(season(0)), 'the seasons in words'); }

// ---------- the map: is the land where land is? ----------
{ const inside = (lon, lat) => LAND.some(r => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const xi = r[i] / 10, yi = r[i + 1] / 10, xj = r[j] / 10, yj = r[j + 1] / 10; if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c; } return c; });
  for (const [name, lat, lon, land] of [['Nashville', 36.16, -86.78, true], ['Cairo', 30.04, 31.24, true], ['Sydney', -33.87, 151.0, true], ['Beijing', 39.9, 116.4, true], ['the middle of Brazil', -10, -55, true], ['the South Pole', -89, 0, true], ['the middle of the Atlantic', 30, -40, false], ['the middle of the Pacific', 0, -150, false], ['where the equator meets Greenwich', 0, 0, false], ['the Indian Ocean', -30, 80, false], ['the North Pole', 89, 0, false]]) eq(inside(lon, lat), land, `${name} is ${land ? 'land' : 'sea'} on the map`);
  ok(LAND.length > 100 && LAND.every(r => r.length >= 8 && r.length % 2 === 0 && r.every((v, i) => Number.isInteger(v) && Math.abs(v) <= (i % 2 ? 900 : 1800))), 'the map is sound'); }

// ---------- motion: the ramp and its bells ----------
for (const R of RAMPS) { const t = BELLS.squares.map(s => timeToRoll(s, R.gain)), gaps = t.map((x, i) => x - (t[i - 1] || 0)), e = BELLS.even.map(s => timeToRoll(s, R.gain)), egaps = e.map((x, i) => x - (e[i - 1] || 0));
  ok(gaps.every(g => Math.abs(g - gaps[0]) < 1e-9), `${R.name} ramp: bells at the squares ring a steady beat`); ok(egaps.every((g, i) => i === 0 || g < egaps[i - 1] - 0.02), `${R.name} ramp: evenly spaced bells ring quicker and quicker`);
  ok(Math.abs(tiltFor(R.gain) - R.about) < 0.5 && Math.abs(rampGain(tiltFor(R.gain)) - R.gain) < 1e-9, `${R.name} ramp: about ${R.about} degrees`); for (let k = 1; k <= 6; k++) ok(Math.abs(rolled(k, R.gain) - R.gain / 2 * k * k) < 1e-9 && Math.abs(timeToRoll(rolled(k, R.gain), R.gain) - k) < 1e-9, 'rolling: time and distance agree'); }
eq(BELLS.squares.map(s => timeToRoll(s, RAMPS[0].gain).toFixed(1)).join(), '1.0,2.0,3.0,4.0', 'gentle ramp: a ring every second'); eq(BELLS.squares.map(s => timeToRoll(s, RAMPS[1].gain).toFixed(1)).join(), '0.5,1.0,1.5,2.0', 'steep ramp: a ring every half second');
eq(BELLS.even.map(s => timeToRoll(s, RAMPS[0].gain).toFixed(1)).join(), '2.0,2.8,3.5,4.0', 'gentle ramp, even bells'); ok(rampGain(90) < 32.17 && Math.abs(rampGain(90) / 32.17 - 5 / 7) < 1e-9 && rampGain(0) === 0, 'a rolling ball keeps 5 parts in 7 of the pull');
ok(BELLS.squares.every((s, i) => s === (i + 1) ** 2) && BELLS.squares.map((s, i) => s - (BELLS.squares[i - 1] || 0)).join() === '1,3,5,7', 'the bells sit at the squares, the odd numbers apart');

// ---------- motion: falling and swinging ----------
eq([1, 2, 3, 4].map(t => fallen(t)).join(), '16,64,144,256', 'how far a ball has fallen after each second'); eq([1, 2, 3, 4].map(k => piece(k)).join(), '16,48,80,112', 'how far it falls during each second: 16 times the odd numbers');
for (let k = 1; k <= 12; k++) { ok(Math.abs(piece(k) - 16 * (2 * k - 1)) < 1e-9 && Math.abs(fallen(k) - 16 * k * k) < 1e-9, `second ${k}: an odd number, adding up to a square`); ok(Math.abs(timeToFall(fallen(k)) - k) < 1e-9, 'time and distance agree'); }
ok(Math.abs(timeToFall(256, 'moon') / timeToFall(256, 'earth') - Math.sqrt(6)) < 1e-9 && Math.abs(timeToFall(256, 'moon') - 9.8) < 0.01, 'the same drop takes about 2 and a half times as long on the Moon');
ok(Math.abs(swing(LENGTHS[1].feet) - 1) < 0.005 && Math.abs(swing(LENGTHS[0].feet) - 0.5) < 0.005 && Math.abs(swing(LENGTHS[2].feet) - 2) < 0.005, 'a 39 inch pendulum swings across in 1 second; a quarter as long takes half the time; 4 times as long takes twice'); ok(Math.abs(swing(3.26, 'moon') / swing(3.26) - Math.sqrt(6)) < 1e-9, 'and slower on the Moon');

// ---------- solids: worked out from their corners ----------
{ const want = { cube: [8, 12, 6], tetra: [4, 6, 4], pyramid: [5, 8, 5], octa: [6, 12, 8], prism3: [6, 9, 5], prism6: [12, 18, 8], dodeca: [20, 30, 12], icosa: [12, 30, 20] };
  for (const s0 of SOLIDS) { const g = solid(s0.id), [v, e, f] = want[s0.id]; eq(`${g.corners.length} ${g.edges.length} ${g.faces.length}`, `${v} ${e} ${f}`, `${s0.name}: corners, edges, faces`); eq(g.corners.length - g.edges.length + g.faces.length, 2, `${s0.name}: corners − edges + faces = 2`); ok(g.shared.every(n => n === 2), `${s0.name}: every edge joins exactly two faces`); ok(g.corners.every(p => Math.hypot(...p) < 2.2) && s0.say && s0.name, `${s0.name} fits and is described`); }
  const sides = id => solid(id).faces.map(f => f.length).sort().join(''); eq(sides('cube'), '444444', 'a cube is all squares'); eq(sides('dodeca'), '5'.repeat(12), 'a dodecahedron is all pentagons'); eq(sides('icosa'), '3'.repeat(20), 'an icosahedron is all triangles'); eq(sides('prism6'), '44444466', 'a hexagon prism');
  const lens = id => { const g = solid(id); return g.edges.map(([a, b]) => Math.hypot(...g.corners[a].map((x, i) => x - g.corners[b][i]))); }; for (const id of ['cube', 'tetra', 'octa', 'dodeca', 'icosa']) { const L = lens(id); ok(Math.max(...L) - Math.min(...L) < 1e-9, `${id}: every edge is the same length`); } }

// ---------- solids opened flat: is every net a real net? ----------
{ const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // do two flat polygons (with no dents) overlap? Shrink each a hair so touching along an edge doesn't count.
  const overlap = (A, B) => { const shr = P => { const c = P.reduce((t, p) => [t[0] + p[0] / P.length, t[1] + p[1] / P.length], [0, 0]); return P.map(p => [c[0] + (p[0] - c[0]) * 0.995, c[1] + (p[1] - c[1]) * 0.995]); }; A = shr(A); B = shr(B);
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0], pa = A.map(p => p[0] * nx + p[1] * ny), pb = B.map(p => p[0] * nx + p[1] * ny); if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false; } return true; };
  for (const s0 of SOLIDS) { const g = solid(s0.id), n = net(g), shut = laid(g, 0), flat = laid(g, 1);
    ok(n.order.length === g.faces.length && n.parent.filter(x => x === -1).length === 1, `${s0.name}: every face is hinged into the net`);
    ok(shut.every((pts, i) => pts.every((p, k) => dist(p, g.corners[g.faces[i][k]]) < 1e-9)), `${s0.name}: closed, it is the solid`);
    const y0 = flat[n.root][0][1]; ok(flat.every(pts => pts.every(p => Math.abs(p[1] - y0) < 1e-7)), `${s0.name}: opened, every face lies flat`);
    for (const t of [0.3, 0.7, 1]) { const at = laid(g, t); ok(at.every((pts, i) => pts.every((p, k) => Math.abs(dist(p, pts[(k + 1) % pts.length]) - dist(g.corners[g.faces[i][k]], g.corners[g.faces[i][(k + 1) % pts.length]])) < 1e-7)), `${s0.name}: no face stretches while it opens (${t})`);
      ok(at.every((pts, i) => { const par = n.parent[i]; if (par < 0) return true; const shared = g.faces[i].filter(c => g.faces[par].includes(c)); return shared.length === 2 && shared.every(c => dist(pts[g.faces[i].indexOf(c)], at[par][g.faces[par].indexOf(c)]) < 1e-7); }), `${s0.name}: every hinge holds while it opens (${t})`); }
    const flat2 = flat.map(pts => pts.map(p => [p[0], p[2]])); let clash = 0; for (let i = 0; i < flat2.length; i++) for (let j = i + 1; j < flat2.length; j++) if (overlap(flat2[i], flat2[j])) clash++; eq(clash, 0, `${s0.name}: no two faces of the net land on top of each other`); } }

// ---------- chance: the bean machine and the number triangle ----------
eq(triangle(4).map(r => r.join(' ')).join(' / '), '1 / 1 1 / 1 2 1 / 1 3 3 1 / 1 4 6 4 1', 'the number triangle'); for (let r = 0; r <= 12; r++) eq(waysDown(r).reduce((a, b) => a + b, 0), 2 ** r, `row ${r} of the triangle adds up to ${2 ** r}`);
{ const r = seeded(77), rows = 8, bins = Array(rows + 1).fill(0), N = 40000; for (let i = 0; i < N; i++) { const t = trip(rows, r); ok(i > 200 || (t.length === rows && t.every(x => x === 0 || x === 1)), 'a trip is lefts and rights'); bins[binOf(t)]++; }
  const w = waysDown(rows); for (let b = 0; b <= rows; b++) ok(Math.abs(bins[b] / N - w[b] / 256) < 0.012, `bin ${b} fills in step with its ${w[b]} ways (${(bins[b] / N).toFixed(3)} against ${(w[b] / 256).toFixed(3)})`); ok(bins[4] > bins[3] && bins[3] > bins[1] && bins[1] > bins[0], 'the middle fills up most'); }

// ---------- the market: the stall, the best buy, and growing ----------
eq(MK.crowd().join(), '5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100', 'what each passer-by would pay'); eq(MK.crowd(true)[0] + ' ' + MK.crowd(true)[19], '20 115', 'a hot day adds 15 cents for everyone');
eq(JSON.stringify(MK.day(45, 20, MK.crowd())), '{"price":45,"cost":20,"sold":12,"takings":540,"spent":240,"kept":300}', 'a day at 45 cents'); eq(MK.day(5, 20, MK.crowd()).kept, -300, 'selling below cost loses money'); eq(MK.day(120, 20, MK.crowd()).sold, 0, 'too dear, and nobody buys');
for (const hot of [false, true]) for (const cost of Object.values(MK.COSTS)) { const people = MK.crowd(hot), b = MK.best(cost, people); let top = -1e9;
  for (const p of MK.PRICES) { const d = MK.day(p, cost, people); checkSums(MK.sums(d), `the stall at ${p}`); ok(d.takings - d.spent === d.kept && d.sold >= 0 && d.sold <= MK.CROWD, 'the day adds up'); ok(d.sold === people.filter(w => w >= p).length, 'everyone who would pay that much buys'); top = Math.max(top, d.kept); if (p > 5) ok(d.sold <= MK.day(p - 5, cost, people).sold, 'a higher price never sells more'); }
  ok(b.kept === top && b.kept > 0 && b.prices.length >= 1 && b.prices.every(p => MK.day(p, cost, people).kept === top) && b.prices.every(p => p > cost), `the best price is found (${b.prices.join(' or ')} keeps ${b.kept})`); }
eq(MK.best(20, MK.crowd()).prices.join(), '60,65', 'an ordinary day: 60 or 65 cents keeps the most'); eq(MK.best(20, MK.crowd(true)).prices.join(), '70', 'a hot day: the best price is higher'); ok(Math.min(...MK.best(40, MK.crowd()).prices) > Math.max(...MK.best(20, MK.crowd()).prices), 'dearer lemons: the best price is higher');
for (const s of [0.3, 0.9]) { const r = seeded(s * 77); let bigCheaper = 0, N = 3000; for (let i = 0; i < N; i++) { const o = MK.offers(r, s); checkSums(o.lines, 'the best buy'); ok(o.a.price === o.a.n * o.a.each && o.b.price === o.b.n * o.b.each && o.a.each !== o.b.each && o.a.n !== o.b.n && o.a.price !== o.b.price && o.a.each >= 2 && o.b.each >= 2, 'two honest offers'); ok(o[o.better].each < o[o.better === 'a' ? 'b' : 'a'].each, 'the better buy is the one that costs less each'); const big = o.a.n > o.b.n ? 'a' : 'b'; if (o.better === big) bigCheaper++; }
  ok(bigCheaper > N * 0.3 && bigCheaper < N * 0.7, `the bigger pack is sometimes the better buy and sometimes not (${bigCheaper} of ${N})`); }
eq([0, 1, 2, 3, 4, 8].map(y => MK.grown(1000, y)).join(), '1000,1100,1210,1331,1464,2143', 'ten dollars growing by a tenth a year'); eq(MK.doubled(), 8, 'it has doubled by year 8'); eq(MK.tenth(1331), 133, 'a tenth, to the nearest cent');
for (let y = 1; y <= 100; y++) { const a = MK.grown(1000, y - 1), b = MK.grown(1000, y); ok(b === a + MK.tenth(a) && b > a && Math.abs(b / (1000 * 1.1 ** y) - 1) < 0.001, `year ${y}: a tenth more than the year before`); if (y > 1) ok(b - a > a - MK.grown(1000, y - 2), 'and it adds more each year'); ok(y < 2 || b > 1000 + 100 * y, 'ahead of adding a dollar a year, after the first year'); }
eq(MK.grown(1000, 1), 1000 + 100, 'in year 1 the bank and the dollar-a-year jar are level');

// ---------- sound: strings, throbs and thunder ----------
// ---------- the planets, against things that really happened in the sky ----------
{ const P = await import('../src/core/planets.js'), D = await import('../src/core/dates.js');
  const gap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180), lineUp = (id, ms) => gap(P.around(P.where(id, ms)), P.around(P.where('earth', ms)));
  // oppositions: the Sun, the Earth and the planet in one straight line (dates from the almanacs)
  for (const [id, ...at] of [['mars', 2003, 7, 28, 18], ['mars', 2020, 9, 13, 23], ['mars', 2022, 11, 8, 6], ['mars', 2025, 0, 16, 3], ['jupiter', 2022, 8, 26, 20], ['jupiter', 2026, 0, 10, 9], ['saturn', 2023, 7, 27, 8], ['saturn', 2025, 8, 21, 6], ['uranus', 2025, 10, 21, 12], ['neptune', 2025, 8, 23, 12]])
    ok(lineUp(id, Date.UTC(...at)) < 0.5, `${id} was opposite the Sun on ${at.slice(0, 3).join('/')}: off by ${lineUp(id, Date.UTC(...at)).toFixed(2)} degrees`);
  // transits: Venus or Mercury crossing the face of the Sun, so in line with us and almost exactly level with the Earth's lap
  for (const [id, ...at] of [['venus', 1882, 11, 6, 17], ['venus', 2004, 5, 8, 8], ['venus', 2012, 5, 6, 1], ['mercury', 2016, 4, 9, 15], ['mercury', 2019, 10, 11, 15]]) { const ms = Date.UTC(...at), p = P.where(id, ms), e = P.where('earth', ms);
    ok(lineUp(id, ms) < 0.3, `${id} crossed the Sun on ${at.slice(0, 3).join('/')}: in line`); ok(Math.abs(p[2] - e[2] * P.far(p) / P.far(e)) < 0.0035, `${id} crossed the Sun on ${at.slice(0, 3).join('/')}: level`); }
  // Jupiter and Saturn almost touching, seen from the Earth, on December 21, 2020
  { const ms = Date.UTC(2020, 11, 21, 18), e = P.where('earth', ms), seen = id => { const p = P.where(id, ms); return Math.atan2(p[1] - e[1], p[0] - e[0]) * 180 / Math.PI; }; ok(gap(seen('jupiter'), seen('saturn')) < 0.4, 'Jupiter and Saturn met in the sky on December 21, 2020'); }
  // nearest and furthest from the Sun, from the textbooks
  for (const [id, near, far] of [['mercury', 0.3075, 0.4667], ['venus', 0.7184, 0.7282], ['earth', 0.9833, 1.0167], ['mars', 1.381, 1.666], ['jupiter', 4.951, 5.455], ['saturn', 9.02, 10.05], ['uranus', 18.3, 20.1], ['neptune', 29.8, 30.3]]) { const r = P.reach(id); ok(Math.abs(r.near / near - 1) < 0.004 && Math.abs(r.far / far - 1) < 0.004, `${id}: nearest and furthest from the Sun`); }
  // the Earth is nearest the Sun in the first days of January, and never leaves its range
  { let best = [9, 0]; for (let d = 0; d < 366; d++) { const r = P.far(P.where('earth', Date.UTC(2026, 0, 1 + d))); ok(r > 0.983 && r < 1.0168, 'the Earth stays between its nearest and furthest'); if (r < best[0]) best = [r, d + 1]; } ok(best[1] >= 2 && best[1] <= 5, 'the Earth is nearest the Sun in early January'); }
  // the two sky models agree about where the Earth is (this one and the sky clock, which were made separately; the clock counts from the March equinox, half a turn round from where these tables start)
  for (let doy = 1; doy <= 365; doy += 7) ok(gap(P.around(P.where('earth', Date.UTC(2026, 0, doy, 12))), lap(doy) * 180 / Math.PI + 180) < 1, `day ${doy}: the planets and the sky clock put the Earth in the same place`);
  // a planet is always on its own lap, and comes back to where it was after one of its years
  for (const p of P.PLANETS) { const lapPts = P.path(p.id, Date.UTC(2026, 0, 1), 720), r = P.reach(p.id);
    for (const q of lapPts) ok(P.far(q) > r.near * 0.999 && P.far(q) < r.far * 1.001, `${p.name}: its drawn lap stays between nearest and furthest`);
    for (const ms of [Date.UTC(1800, 0, 1), Date.UTC(1969, 6, 20), Date.UTC(2026, 11, 29), Date.UTC(2049, 11, 31)]) { const here = P.where(p.id, ms); ok(Math.min(...lapPts.map(q => P.apart(q, here))) < r.a * 0.012, `${p.name} sits on its drawn lap`); ok(P.apart(here, P.where(p.id, ms + p.days * 86400000)) < r.a * 0.012, `${p.name} is back where it was after one of its years`); }
    ok(Math.abs(36000 / P.EL[p.id][1][3] * 365.25 / p.days - 1) < 0.001, `${p.name}: the length of its year matches how fast the tables say it goes round`); }
  // speeds, in kilometres a second, from the textbooks
  for (const [id, kms] of [['mercury', 47.36], ['venus', 35.02], ['earth', 29.78], ['mars', 24.07], ['jupiter', 13.07], ['saturn', 9.68], ['uranus', 6.80], ['neptune', 5.43]]) ok(Math.abs(P.speed(id) * 1.609344 / 3600 / kms - 1) < 0.006, `${id}: how fast it goes`);
  ok(Math.round(P.speed('earth') / 1000) === 67, 'the Earth goes about 67,000 miles an hour, as the sky page already says');
  // Kepler's rule holds for every planet, to the "1 part in 1,000" the page says (and the numbers shown agree to 3 figures or a hair)
  for (const p of P.PLANETS) { const k = P.cubeAndSquare(p.id); ok(Math.abs(k.cube / k.square - 1) < 0.0015, `${p.name}: far × far × far = year × year`); ok(Math.abs(Number(P.three(k.cube).replace(/,/g, '')) / Number(P.three(k.square).replace(/,/g, '')) - 1) < 0.003, `${p.name}: the two numbers shown match`); }
  eq(P.PLANETS.map(p => P.three(P.reach(p.id).a)).join(' '), '0.387 0.723 1.00 1.52 5.20 9.54 19.2 30.1', 'how far each planet is, as shown');
  eq([0.058, 3.54, 141, 7067, 27190, 0.5, 22].map(P.three).join(' '), '0.0580 3.54 141 7,070 27,200 0.500 22.0', 'numbers to 3 figures');
  ok(Math.abs(P.yearFor(1) - 1) < 1e-12 && Math.abs(P.yearFor(4) - 8) < 1e-12 && Math.abs(P.yearFor(9) - 27) < 1e-12 && Math.abs(P.yearFor(2.8) - 4.685) < 0.001, 'a planet 4 times as far has a year 8 times as long; 9 times as far, 27');
  // the doubling rule: right (to within 1 part in 20) as far as Uranus, and wrong at Neptune
  { const b = P.bode(); eq(b.map(r => r.dbl).join(' '), '0 3 6 12 24 48 96 192 384', 'doubling'); eq(b.map(r => r.rule).join(' '), '4 7 10 16 28 52 100 196 388', 'add 4'); eq(b.map(r => r.real).join(' '), '3.9 7.2 10 15.2 27.7 52 95.4 191.9 300.7', 'where they really are, with the Earth as 10');
    for (const r of b.slice(0, 8)) ok(Math.abs(r.rule / r.real - 1) < 0.055, `${r.name} fits the doubling rule`); ok(b[8].rule / b[8].real > 1.25, 'Neptune breaks it'); }
  // birthdays on other planets
  { const born = D.serial({ y: 2020, m: 3, d: 14 }), today = D.serial({ y: 2026, m: 12, d: 29 }), a = P.ages(born, today);
    eq(a.map(x => x.birthdays).join(' '), '28 11 6 3 0 0 0 0', 'birthdays on each planet for a child born March 14, 2020'); ok(a.every(x => x.next > today && x.next - today <= Math.ceil(x.days)), 'the next one is always ahead, and less than one of that planet\'s years away');
    eq(D.short(D.fromSerial(a[4].next)), 'January 24, 2032', 'a first birthday on Jupiter'); ok(a[2].birthdays === 6 && Math.abs(a[2].next - D.serial({ y: 2027, m: 3, d: 14 })) <= 1, 'on the Earth it agrees with his real birthday, to the day');
    let seen = 0; for (let t = born; t < born + 3000; t++) { const m = P.ages(born, t)[0]; if (m.isToday) { seen++; ok(P.ages(born, t - 1)[0].birthdays === m.birthdays - 1 && !P.ages(born, t + 1)[0].isToday, 'a Mercury birthday is one day, and the count goes up on it'); } } eq(seen, Math.floor(2999.5 / 87.969), 'a Mercury birthday comes every 88 days, none skipped'); }
  // which planet is nearest us
  { const n = P.nearest(Date.UTC(2026, 11, 29)); eq(n.name, 'Venus', 'nearest planet at the end of 2026'); ok(n.miles > 2.4e7 && n.miles < 1.7e8, 'and a sensible number of miles'); const tally = {}; for (let ms = Date.UTC(2000, 0, 1); ms < Date.UTC(2040, 0, 1); ms += 5 * 86400000) { const m = P.nearest(ms); tally[m.name] = (tally[m.name] || 0) + 1; ok(m.miles > 2.3e7, 'no planet ever comes nearer than Venus can'); } ok(tally.Mercury > tally.Venus && tally.Mercury > tally.Mars, 'over the years, Mercury is the nearest planet more often than any other'); }
  // ---------- family birthdays on the year wheel ----------
  { const fam = [{ name: 'Grandma\'s birthday', who: 'Grandma', m: 2, d: 3, y: 1950 }, { name: 'Pip\'s birthday', who: 'Pip', m: 9, d: 23, y: 2026 }, { name: 'The fair', m: 9, d: 12 }];
    const in27 = D.specialDays(2027, null, fam), g = in27.find(x => x.who === 'Grandma'), pip = y => D.specialDays(y, null, fam).find(x => x.who === 'Pip');
    eq(g.turns, 77, 'Grandma turns 77 in 2027'); eq(pip(2027).turns, 1, 'the puppy turns 1'); eq(pip(2026).turns, 0, 'the year the puppy was born'); ok(!pip(2025), 'no birthday before being born');
    ok(in27.find(x => x.name === 'The fair').turns === undefined && !in27.find(x => x.name === 'The fair').who, 'a plain day has nobody turning anything');
    const up = D.upcoming({ y: 2027, m: 1, d: 20 }, null, fam).find(x => x.who === 'Grandma'); eq(up.days + ' ' + up.turns, '14 77', 'coming up: in 14 days, Grandma turns 77'); }
}
// ---------- the mailbox from Dad's Mac, and reading a setup ----------
{ const M = await import('../src/notes/mailcrypt.js'), U = await import('../src/core/setup.js');
  const a = await M.makeKeys(), b = await M.makeKeys(), letter = { id: 'x1', set: { family: [['Grandma', '1950-02-03']] } }, sealed = await M.seal(a.pub, letter);
  eq(JSON.stringify(await M.unseal(a.priv, sealed)), JSON.stringify(letter), 'what the Mac locks, that iPad opens');
  ok(!JSON.stringify(sealed).includes('Grandma') && !JSON.stringify(sealed).includes('1950'), 'the locked file shows nothing of what is inside');
  let wrong = 0; try { await M.unseal(b.priv, sealed); } catch { wrong++; } try { await M.unseal(a.priv, { ...sealed, c: sealed.c.slice(0, -4) + (sealed.c.slice(-4) === 'AAA=' ? 'BBB=' : 'AAA=') }); } catch { wrong++; } eq(wrong, 2, 'another iPad can\'t open it, and a file that has been touched won\'t open at all');
  ok((await M.seal(a.pub, letter)).c !== sealed.c, 'locking the same thing twice never looks the same'); ok(/^[0-9a-f]{24}$/.test(await M.boxOf(a.pub)) && await M.boxOf(a.pub) === await M.boxOf(a.pub) && await M.boxOf(a.pub) !== await M.boxOf(b.pub), 'each iPad has its own mailbox name');
  const st = { name: 'Sam', birth: { y: 2020, m: 3, d: 14 }, place: null, send: false, allDoors: false, extras: [{ name: 'The fair', m: 9, d: 12 }, { name: 'Grandma\'s birthday', m: 2, d: 3 }, { name: 'Old day', m: 1, d: 2 }] };
  const r = U.readSetup({ family: [['Grandma', '1950-02-03'], ['Pip', '2026-09-23'], ['Nobody', '2026-02-30'], ['', '2000-01-01'], 'junk', ['Far', '1700-01-01']], drop: ['old day'], send: true, doors: true, place: { name: 'X', lat: 91, lon: 0 }, birth: 'tomorrow', name: 7 });
  eq(r.family.map(f => f.who).join(), 'Grandma,Pip', 'only real names with real dates, in years a person could have been born, are read'); ok(r.place === null && r.birth === null && r.name === null, 'a place off the map, a date that isn\'t one and a name that isn\'t words are dropped');
  const lines = U.applySetup(r, st, { fromMac: true });
  ok(st.send === false, 'the mailbox can never switch the sending of notes on'); ok(st.allDoors === true, 'it can open the doors'); eq(st.extras.map(e => e.name).join(' | '), 'The fair | Grandma\'s birthday | Pip\'s birthday', 'family days replace their old selves, dropped days go, the rest stay'); eq(st.extras.find(e => e.who === 'Grandma').y, 1950, 'and Grandma now has her year');
  ok(st.name === 'Sam' && st.birth.y === 2020, 'what the letter didn\'t mention is untouched'); ok(lines.length === 3 && !lines.some(l => /Notes go/.test(l)), 'it says what it set, and doesn\'t claim the sending');
  U.applySetup(U.readSetup({ send: true, name: 'Samuel', birth: '2020-03-15', time: '07:30' }), st); ok(st.send === true && st.name === 'Samuel' && st.birth.d === 15 && st.birthTime === '07:30', 'a link Dad opens himself can switch sending on');
  ok(U.readSetup(null) === null && U.readSetup([1]) === null && U.readSetup({}).lines.length === 0, 'nothing in, nothing set'); eq(JSON.stringify(U.familyDay('Grandma\'s birthday', 2, 3, 1950)), JSON.stringify(U.familyDay('Grandma', 2, 3, 1950)), 'with or without the word birthday'); }
{ const F = await import('../src/ui/fresh.js');
  eq(F.named('<script type="module" crossorigin src="./assets/index-DP04rh-P.js"></script>'), 'assets/index-DP04rh-P.js', 'the built page names its script');
  eq(F.named('<script type="module" src="/src/main.js"></script>'), null, 'an unbuilt page names none, so nothing is ever swapped'); eq(F.named(''), null, 'an empty page names none'); }
eq(SN.PARTS.map(p => SN.wobbles(p)).join(), '240,320,360,480,720,960', 'a shorter string wobbles faster, by the same part upside down'); eq(SN.fit(480, 240).join(':') + ' ' + SN.fit(360, 240).join(':') + ' ' + SN.fit(320, 240).join(':') + ' ' + SN.fit(720, 240).join(':'), '2:1 3:2 4:3 3:1', 'how the notes fit');
for (const p of SN.PARTS) ok(Number.isInteger(SN.wobbles(p)) && Math.abs(SN.wobbles(p) * p.top / p.bottom - SN.OPEN) < 1e-9 && p.top <= p.bottom, `${p.name}: length times wobbles stays the same`);
eq(SN.throbs(440, 446), 6, 'throbs are the difference'); eq(SN.throbs(446, 440), 6, 'either way round'); ok(Math.abs(SN.wait(SN.MILE) - 4.693) < 0.001 && Math.round(SN.wait(SN.MILE)) === 5, 'sound takes about 5 seconds to go a mile'); ok(SN.LIGHT / SN.SPEED > 8e5 && SN.LIGHT / SN.SPEED < 1e6, 'light is nearly a million times faster');
ok(Math.abs(SN.SPEED * 0.3048 - 343) < 1 && Math.abs(SN.LIGHT * 0.3048 - 299792458) < 1, 'the speeds match the measured ones in meters'); ok(Math.abs(SN.long(440) - 2.557) < 0.001, 'one wobble of a 440 note is about two and a half feet long');

// ---------- codes: the shift code and the lights ----------
eq(CO.shift('HELLO, DAD!', 3), 'KHOOR, GDG!', 'a shift of 3'); eq(CO.shift('xyz', 3), 'ABC', 'past Z it goes round'); eq(CO.unshift('KHOOR', 3), 'HELLO', 'and back'); eq(CO.number('A') + ' ' + CO.number('z') + ' ' + CO.number('?'), '1 26 0', 'letters have numbers'); eq(CO.letter(27) + CO.letter(0) + CO.letter(13), 'AZM', 'numbers have letters');
for (let key = 0; key <= 26; key++) for (const w of CO.WORDS) { ok(CO.unshift(CO.shift(w, key), key) === w, `${w} comes back after a shift of ${key}`); ok((key % 26 === 0) === (CO.shift(w, key) === w), `${w} only stays itself with no shift`); }
for (const ch of CO.ABC) for (let key = 1; key <= 25; key++) { const lines = CO.working(ch, key); checkSums(lines, `shifting ${ch} by ${key}`); ok(lines[lines.length - 1] === `Letter ${CO.number(CO.shift(ch, key))} is ${CO.shift(ch, key)}.` && lines.length === (CO.number(ch) + key > 26 ? 4 : 3), `the working for ${ch} + ${key} ends on the right letter`); }
ok(CO.WORDS.every(w => /^[A-Z]{4,7}$/.test(w)) && new Set(CO.WORDS).size === CO.WORDS.length, 'the secret words are plain words'); { const r = seeded(5); for (let i = 0; i < 2000; i++) { const s = CO.secret(r, 'MOON'); ok(s.key >= 1 && s.key <= 25 && s.word !== 'MOON' && CO.unshift(s.code, s.key) === s.word && s.code !== s.word, 'a secret can be cracked, and is never left unshifted'); } }
{ const seenSums = new Set(); for (let n = 0; n <= 31; n++) { const on = CO.lights(n); eq(CO.lit(on), n, `the lights for ${n} add up to ${n}`); checkSums([CO.litSum(on)], `lights for ${n}`); seenSums.add(on.join('')); } eq(seenSums.size, 32, 'every number from 0 to 31 has its own pattern of lights'); eq(CO.lights(13).join(''), '01101', '13 in lights'); eq(CO.litSum(CO.lights(13)), '8 + 4 + 1 = 13', '13 as a sum');
  ok(CO.LIGHTS.every((v, i) => i === 0 || CO.LIGHTS[i - 1] === v * 2), 'each light is worth double the next'); for (const ch of CO.ABC) ok((ch.charCodeAt(0) & 31) === CO.number(ch) && ch.charCodeAt(0) < 128, `a computer's own code for ${ch} ends in the same five lights`); }

// ---------- big and small: sizes and tens ----------
for (let k = 0; k <= SC.KMAX; k++) eq(SC.tens(k).replace(/^an? /, 'one '), words(10n ** BigInt(k)), `the name for ten, ${k} times over`);
eq([-1, -2, -3, -4, -5, -6, -9, -10, -15].map(SC.tens).join(' | '), 'a tenth | a hundredth | a thousandth | a ten-thousandth | a hundred-thousandth | a millionth | a billionth | a ten-billionth | a quadrillionth', 'the names going down');
for (let k = SC.KMIN; k <= SC.KMAX; k++) ok(typeof SC.tens(k) === 'string' && SC.tens(k).length > 2 && Array.isArray(SC.seen(10 ** k)), `step ${k} has a name`);
eq([12, 1.2, 8849, 1.2742e7, 3.844e8, SC.LY, 0.13, 0.009, 8e-5, 2e-6, 1e-7, 2e-9, 1.5e-10, 1.7e-15, 1, 0.001].map(SC.meters).join(' | '), '12 meters | 1.2 meters | 8,800 meters | 13 million meters | 380 million meters | 9.5 quadrillion meters | 13 hundredths of a meter | 9 thousandths of a meter | 80 millionths of a meter | 2 millionths of a meter | 100 billionths of a meter | 2 billionths of a meter | 150 trillionths of a meter | 1.7 quadrillionths of a meter | 1 meter | 1 thousandth of a meter', 'lengths in words');
eq([27272, 3e13, 109.3, 10, 2.5e6].map(SC.count).join(' | '), '27,000 | 30 trillion | 110 | 10 | 2.5 million', 'counts in words');
eq(SC.tens(27), 'an octillion', 'an, not a, before a vowel'); ok(Math.abs(SC.LY / 9.4607e15 - 1) < 1e-4, 'a light-year is how far light goes in a year'); ok(new Set(SC.THINGS.map(t => t.id)).size === SC.THINGS.length, 'no thing is listed twice');
{ const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), by = id => SC.THINGS.find(t => t.id === id), near = (a, b) => Math.abs(a / b - 1) < 1e-6;
  for (const t of SC.THINGS) { const l = SC.line(t); ok(t.size > 0 && t.span > 0 && t.say && !/NaN|undefined|null|Infinity/.test(l) && /about [\d.,]+ /.test(l), `${t.name}: its line reads properly (${l})`); ok(t.size >= 1e-15 && t.size <= 1e27, `${t.name}: fits in the picture's range`); }
  const chain = ['proton', 'nucleus', 'atom', 'dna', 'virus', 'bacterium', 'cell', 'hair', 'sand', 'nail', 'hand', 'you', 'bus', 'field', 'tower', 'everest', 'earth', 'sun', 'planets', 'lightyear', 'galaxy', 'universe'].map(by); ok(chain.every((t, i) => !i || t.size > chain[i - 1].size), 'each thing in the chain is bigger than the one before');
  ok(near(far(SC.SUN_AT, SC.EARTH_AT), SC.SUN_AWAY) && near(far(by('moon').at, SC.EARTH_AT), SC.MOON_AWAY), 'the Sun and the Moon are drawn as far away as they are');
  ok(near(far([0, 0], SC.EARTH_AT), SC.EARTH / 2 - SC.GROUND) && SC.GROUND < 0 && -SC.GROUND < SC.KID, 'his fingertip is above the ground, below the top of his head');
  for (const id of ['voyager', 'proxima', 'sirius', 'vega', 'orion', 'andromeda']) ok(near(far(by(id).at, SC.SUN_AT), by(id).size), `${by(id).name} is drawn as far from the Sun as it is`);
  ok(near(far(by('station').at, SC.EARTH_AT), SC.EARTH / 2 + 4e5) && near(far(by('galaxy').at, SC.SUN_AT), 2.6e4 * SC.LY), 'the Space Station and the middle of the galaxy are in the right places');
  ok(SC.PLANETS.length === 8 && SC.PLANETS.every((p, i) => !i || p[1] > SC.PLANETS[i - 1][1]) && SC.PLANETS[2][1] === SC.SUN_AWAY, 'eight planets, in order out from the Sun');
  ok(SC.seen(10).some(t => t.id === 'you') && SC.seen(10).some(t => t.id === 'bus') && SC.seen(1e7).some(t => t.id === 'earth') && SC.seen(1e-9).some(t => t.id === 'dna') && SC.seen(1e27).some(t => t.id === 'universe') && SC.seen(1e-15).some(t => t.id === 'proton'), 'the right things are pointed out at each size');
  ok(by('sun').say.includes('110 Earths') && by('moon').say.includes('30 Earths') && by('atom').say.includes('27,000 times') && by('planets').say.includes('about 30 times') && by('bus').say.includes('About 10 of you'), 'the comparisons come out of the sizes'); }

// ---------- balance: the seesaw ----------
eq(turnOf([0, 0, 2, 0, 0, 0]), 6, '2 blocks 3 steps out'); eq(turnOf([1, 0, 0, 0, 0, 1]), 7, 'two stacks add'); eq(lean([0, 0, 2, 0, 0, 0], [0, 0, 0, 0, 0, 1]), 0, '2 at 3 is level with 1 at 6'); eq(lean([0, 0, 2, 0, 0, 0], [0, 0, 0, 0, 1, 0]), -1, 'the heavier turn goes down'); eq(lean(noBlocks(), [1, 0, 0, 0, 0, 0]), 1, 'one block tips an empty beam');
eq(sideSum([0, 0, 2, 1, 0, 0]), '2 × 3 + 1 × 4 = 10', 'the sum for a side'); eq(sideSum(noBlocks()), '0', 'an empty side');
{ const r = seeded(99); for (let i = 0; i < 3000; i++) { const side = Array.from({ length: PEGS }, () => (r() < 0.5 ? 0 : Math.floor(r() * (HIGH + 1)))); checkSums([sideSum(side)], 'a side of the seesaw'); const way = levelWith(turnOf(side), blocksOn(side)); ok(way && turnOf(way) === turnOf(side) && blocksOn(way) === blocksOn(side) && way.every(n => n >= 0 && n <= HIGH), 'any side can be matched with the same number of blocks'); } }
for (let want = 0; want <= 40; want++) for (let k = 0; k <= 8; k++) { let any = false; const go = (peg, left, need) => { if (any) return; if (peg === 0) { if (!left && !need) any = true; return; } for (let n = 0; n <= Math.min(HIGH, left); n++) if (n * peg <= need) go(peg - 1, left - n, need - n * peg); }; go(PEGS, k, want); const way = levelWith(want, k); ok(!!way === any && (!way || (turnOf(way) === want && blocksOn(way) === k && way.every(n => n <= HIGH))), `${k} blocks making ${want}: found exactly when there is a way`); }
for (const s of [0.3, 0.9]) { const r = seeded(s * 1000); let twos = 0; for (let i = 0; i < 2000; i++) { const p = seesaw(r, s), way = levelWith(p.want, p.k); if (p.left.filter(Boolean).length === 2) twos++;
  ok(p.left.length === PEGS && p.left.every(n => n >= 0 && n <= HIGH) && p.want === turnOf(p.left) && p.want > 0, 'a seesaw puzzle is set up properly'); ok(way && lean(p.left, way) === 0 && blocksOn(way) === p.k, `a seesaw puzzle can be made level with exactly ${p.k}`); ok(p.k !== blocksOn(p.left) && p.k >= 1 && p.k <= 6, 'copying the other side is never the answer'); }
  ok(s > 0.6 ? twos > 600 : twos === 0, 'two stacks only once it is solid'); }

// ---------- chance: two dice ----------
eq(diceWays().slice(2).join(), '1,2,3,4,5,6,5,4,3,2,1', 'how many ways two dice make each total'); eq(diceWays().reduce((a, b) => a + b, 0), 36, 'two dice can land 36 ways'); ok(diceWays()[0] === 0 && diceWays()[1] === 0, 'nothing adds up to 0 or 1');
for (let t = 2; t <= 12; t++) { const ps = pairsFor(t); ok(ps.every(([a, b]) => a + b === t && a >= 1 && a <= 6 && b >= 1 && b <= 6) && new Set(ps.map(String)).size === ps.length, `every way to make ${t} is a real one, and none twice`); }
{ const r = seeded(4242), N = 72000, got = Array(13).fill(0), each = Array(7).fill(0); for (let i = 0; i < N; i++) { const a = rollDie(r), b = rollDie(r); ok(i > 300 || (Number.isInteger(a) && a >= 1 && a <= 6), 'a die shows 1 to 6'); each[a]++; got[a + b]++; }
  for (let f = 1; f <= 6; f++) ok(Math.abs(each[f] / N - 1 / 6) < 0.008, `a ${f} comes up one time in six`); const w = diceWays(); for (let t = 2; t <= 12; t++) ok(Math.abs(got[t] / N - w[t] / 36) < 0.008, `a total of ${t} comes up in step with its ${w[t]} ways`); ok(got[7] === Math.max(...got), '7 comes up most'); }

// ---------- the gear game ----------
eq(JSON.stringify(run(3, [gear('+', 4), gear('×', 2)])), '{"values":[7,14],"jam":null,"out":14}', 'a run'); ok(turn(15, gear('÷', 2)).jam && turn(3, gear(MINUS, 5)).jam && turn(12, gear('÷', 3)).v === 4, 'jams');
for (const id of GAME_IDEAS) for (const s of [0.3, 0.9]) { const r = seeded(id.length * 31 + s * 10);
  for (let i = 0; i < 300; i++) {
    const p = make(id, r, s), where = `${id} ${p.start} → ${p.secret.map(g => g.label).join(' ')} → ${p.target}`, secret = run(p.start, p.secret), sols = solve(p);
    ok(!secret.jam && secret.out === p.target && secret.values.every(v => v >= 0 && v <= 9999), `${where}: the answer works`);
    ok(p.target !== p.start && new Set(p.secret.map(g => g.label)).size === p.secret.length && new Set(p.tray.map(g => g.label)).size === p.tray.length, `${where}: no repeats`);
    if (id === 'g.back') ok(p.hideStart && p.slots.every(Boolean) && p.tray.length === 0, `${where}: all gears set, start hidden`);
    else { ok(sols.length >= 1 && sols.some(row => row.every((g, k) => g.label === p.secret[k].label)), `${where}: can be solved from the tray`); ok(sols.length <= 2, `${where}: not solved by nearly any order (${sols.length})`); }
    if (id === 'g.mystery') ok(sols.length === 1 && p.slots.filter(x => !x).length === 1 && p.tray.length === 4, `${where}: exactly one gear fits`);
    if (id === 'g.choose') ok(p.tray.length === p.slots.length + 2, `${where}: two spare gears`);
    if (id === 'g.two') ok(p.slots.length === 2 && (s > 0.6 || p.target <= 99), `${where}: small`);
  } }
// ----- the long shout: every distance on the slider, and what is known about the real places -----
{
  const at = id => SN.STOPS.find(x => x.id === id), T = id => SN.shout(at(id).feet), close = (a, b, part) => Math.abs(a - b) <= Math.abs(b) * part;
  ok(close(T('moon').light, 1.28, 0.01), `moonlight takes about 1.28 seconds to get here (${T('moon').light.toFixed(3)})`);
  ok(close(T('sun').light, 499, 0.002), `sunlight takes about 8 minutes 19 seconds (${T('sun').light.toFixed(1)} seconds)`); eq(SN.howLong(T('sun').light), '8 minutes and 19 seconds', 'and the page says so');
  ok(close(T('star').light / SN.YEAR_S, 4.2465, 0.002), `light from the nearest star takes about 4.25 years (${(T('star').light / SN.YEAR_S).toFixed(3)})`);
  ok(close(1 / T('world').light, 7.5, 0.01), 'light could go round the world about seven and a half times in a second');
  ok(close(T('volcano').sound / 3600, 4, 0.05), `the bang from Krakatoa was heard about 3,000 miles away about four hours later, and the sum agrees (${(T('volcano').sound / 3600).toFixed(2)} hours)`);
  ok(close(T('mile').sound, 4.693, 0.001) && close(T('sun').sound / SN.YEAR_S, 13.82, 0.002) && close(T('moon').sound / 86400, 12.97, 0.002), 'a mile in about 5 seconds, the Moon in about 13 days, the Sun in nearly 14 years');
  ok(close(T('star').sound / SN.YEAR_S, 4.2465 * SN.TIMES, 0.002) && Math.round(SN.TIMES) === 874285, 'a shout from the nearest star: as many years as light takes, times how much faster light is');
  eq(SN.howLong(T('sun').sound), 'about 13 years and 301 days', 'the Sun, in words'); eq(SN.howLong(T('moon').sound), '12 days and 23 hours', 'the Moon, in words'); eq(SN.howLong(T('star').sound), 'about 3,713,000 years', 'the star, in words'); eq(SN.howLong(T('room').light), '15 billionths of a second', 'light across a room'); eq(SN.howLong(T('room').sound), '13 thousandths of a second', 'sound across a room'); eq(SN.howLong(T('mile').sound), '4.7 seconds', 'a mile');
  // every place on the slider: further each step, each real place on its own step, and the words say the same as the sum
  let last = 0; const seen = new Set();
  for (let v = 0; v <= SN.LAST_STEP; v++) { const r = SN.reachAt(v), t = SN.shout(r.feet); ok(r.feet > last, `step ${v}: further than the step before (${r.far})`); last = r.feet; if (r.stop) seen.add(r.stop.id);
    ok(close(r.feet, 10 * 10 ** (v / 20), 0.07), `step ${v}: within a small step of where the slider is`);
    const n = Number(r.far.replace(/about |,/g, '').match(/[\d.]+/)[0]) * (/trillion/.test(r.far) ? 1e12 : /billion/.test(r.far) ? 1e9 : /million/.test(r.far) ? 1e6 : 1) * (/mile/.test(r.far) ? SN.MILE : 1);
    ok(close(n, r.feet, /about/.test(r.far) ? 0.01 : 1e-9), `step ${v}: "${r.far}" is the distance the sums use`);
    for (const [what, s] of [['sound', t.sound], ['light', t.light]]) { const w = SN.howLong(s), nums = (w.replace(/,/g, '').match(/[\d.]+/g) || []).map(Number), unit = u => ({ billionth: 1e-9, millionth: 1e-6, thousandth: 1e-3, second: 1, minute: 60, hour: 3600, day: 86400, year: SN.YEAR_S })[u.replace(/s$/, '')];
      const units = w.match(/billionths?|millionths?|thousandths?|seconds?|minutes?|hours?|days?|years?/g).filter((u, i, all) => !(/th/.test(all[0]) && i > 0)), back = nums.reduce((sum, x, i) => sum + x * unit(units[i]), 0), fine = /\./.test(w) ? 0.1 : unit(units[units.length - 1]), slack = /^about [\d,]+ years$/.test(w) ? s * 0.00051 : fine * 0.51;
      ok(Math.abs(back - s) <= slack && !/NaN|undefined|(^|[^\d.,])0 /.test(w), `step ${v}, ${what}: "${w}" is ${s} seconds`); }
    ok(close(t.sound / t.light, SN.TIMES, 1e-9), `step ${v}: light is always the same number of times faster`); }
  eq(seen.size, SN.STOPS.length, 'every real place can be reached by sliding'); eq(SN.reachAt(0).far, '10 feet', 'it starts ten feet away'); eq(SN.reachAt(SN.LAST_STEP).stop.id, 'star', 'and ends at the nearest star');
  eq(SN.sofar(211000000), 237375000000, 'a shout made 211 million seconds ago has gone 1,125 feet for each one'); ok(SN.sofar(211000000) / SN.MILE < at('sun').feet / SN.MILE / 2, 'which is not yet halfway to the Sun');
}
// ----- the notes' clock: minutes as he plays, the views inside a place, the days he played -----
{
  eq(worth(15000, 0), 15000, 'a slice while he is playing counts whole'); eq(worth(15000, -4000), 15000, 'and so does one he touched during');
  eq(worth(15000, IDLE + 1), 0, 'a slice after three quiet minutes counts for nothing'); eq(worth(8 * 3600000, 1000), SLICE, 'a night asleep counts as one slice at most'); eq(worth(0, 0), 0, 'no time, nothing'); eq(worth(-5, 0), 0, 'time never runs backwards');
  const S = { time: { chance: 26 * 60000 }, brain: { days: [98, 99] } };
  count(S, 'sky', 'earth', 60000, 100); count(S, 'sky', 'planets', 150000, 100); count(S, 'time', 'year', 90000, 100); count(S, 'sound', null, 20 * 60000, 100); count(S, 'dad', null, 60000, 101); count(S, null, null, 60000, 100); count(S, 'sky', 'far', 0, 100);
  eq(S.time.sky, 210000, 'the views add up to the place'); eq(S.time.chance, 26 * 60000, 'old minutes are kept'); eq(S.time.sound, 20 * 60000, 'a place with no views inside counts too'); eq(S.from, 100, 'it remembers the day the counting began');
  eq(insideLine(S), 'Inside The sky: All the planets 3, Close to the Earth 1. Inside Time: The year wheel 2.', 'the notes name the views, biggest first');
  eq(daysPlayed(S, 100), 3, 'a day he played with no question answered still counts'); eq(daysPlayed(S, 101), 3, 'a day only Dad looked does not'); eq(daysPlayed(S, 113), 1, 'and only the last fourteen days'); eq(daysPlayed({}, 100), 0, 'nothing yet');
  const names = { sky: 'The sky', time: 'Time', sound: 'Sound and waves', numbers: 'Numbers', n: 'Numbers', chance: 'Chance' };
  count(S, 'n', null, 1000, 97); count(S, 'numbers', null, 1000, 99);
  eq(lastLine(S, 101, names), 'The sky yesterday, Time yesterday, Sound and waves yesterday, Numbers 2 days ago', 'last in each: newest first, two doors to one place as one, nothing claimed for a place not seen since the counting began');
  count(S, 'sky', 'planets', 1000, 101); ok(lastLine(S, 101, names).startsWith('The sky today'), 'today says today'); eq(insideLine({ parts: { 'sky/zz': 5 } }), '', 'an unknown view says nothing'); ok(/^Inside The littlest number: (Halfway, for ever|Zoom in) \d+, (Halfway, for ever|Zoom in) \d+\.$/.test(insideLine({ parts: { 'little/half': 400000, 'little/zoom': 200000 } })), 'the littlest number has its own views in the notes');
  for (let d = 200; d < 300; d++) count(S, 'sky', null, 1, d); ok(S.days.length === 90 && S.days[89] === 299, 'ninety days are kept, the newest last');
}
// ----- rounding: against the long way round, and every sentence read back -----
{
  const r = seeded(77), N = s => Number(s.replace(/,/g, ''));
  for (let i = 0; i < 30000; i++) {
    const k = 1 + Math.floor(r() * 6), n = i < 2000 ? i : Math.floor(r() * 10 ** (1 + Math.floor(r() * 9))), step = 10 ** k, t = RD.sit(n, k), e = RD.sit(n, k, 'even'), where = `${n} to the nearest ${step}`;
    const lo = n - n % step, hi = lo + step, words = RD.tell(n, k), roll = RD.rolled(n, k);
    checkSums(words.map(x => x.text), where); checkSums(roll.map(x => x.text), where + ' (rolled)');
    if (n % step === 0) { ok(t.way === 'same' && t.to === n && t.miss === 0 && e.to === n, `${where}: a round number stays`); ok(/stays as it is/.test(words[0].text) && /already in a valley/.test(roll[0].text), `${where}: and the words say so`); continue; }
    const want = n - lo < hi - n ? lo : hi;
    ok(t.down === lo && t.up === hi && t.half * 2 === lo + hi, `${where}: its two neighbours and halfway`); eq(t.to, want, where); eq(t.to, Math.round(n / step) * step, where + ' (the built-in way)');
    ok(t.miss === Math.abs(want - n) && t.miss <= step / 2, `${where}: never more than half a step off`); ok(t.tie === (n - lo === hi - n), `${where}: a tie only when exactly halfway`);
    if (t.tie) ok((e.to === lo || e.to === hi) && (e.to / step) % 2 === 0, `${where}: the computer rule sends a tie to the even one`); else eq(e.to, t.to, where + ': the two rules only differ on a tie');
    let m = words[0].text.match(/^To the nearest (.+): ([\d,]+)\.$/); ok(m && m[1] === RD.NAMES[k] && N(m[2]) === want, `${where}: the headline`);
    m = words[1].text.match(/between ([\d,]+) and ([\d,]+)\. Halfway is ([\d,]+)\./); ok(m && N(m[1]) === lo && N(m[2]) === hi && N(m[3]) * 2 === lo + hi, `${where}: between and halfway`);
    ok(words[2].text.includes(want === hi ? 'goes up' : 'goes down') && /tie/.test(words[2].text) === t.tie, `${where}: the reason`);
    m = words.map(x => x.text).join(' ').match(/is ([\d,]+) (more|less) than the real number/); ok(m && N(m[1]) === Math.abs(want - n) && (m[2] === 'more') === (want > n), `${where}: how far off`);
    m = words.at(-1).text.match(/more than ([\d,]+) off/); ok(m && N(m[1]) * 2 === step, `${where}: the most it can be off`);
    m = roll[0].text.match(/^([\d,]+) rounds (up|down) to ([\d,]+)\.$/); ok(m && N(m[1]) === n && N(m[3]) === want && (m[2] === 'up') === (want > n), `${where}: the roll`);
    ok(/disappears/.test(words.map(x => x.text).join(' ')) === (want === 0), `${where}: "disappears" only when it rounds to nothing`);
  }
  eq([RD.sit(45, 1).to, RD.sit(45, 1, 'even').to, RD.sit(55, 1, 'even').to, RD.sit(250, 2, 'even').to, RD.sit(350, 2, 'even').to, RD.sit(5, 1, 'even').to, RD.sit(5, 1).to].join(), '50,40,60,200,400,0,10', 'ties, both rules');
  ok(RD.rolled(45, 1).some(x => /a tie goes up/.test(x.text)) && RD.rolled(45, 1, 'even').some(x => /even number of tens\. That is 40\./.test(x.text)), 'a tie on the hills says which rule sent it where');
  // ten ties in a row: sending them all up makes the total too big, sharing them out does not
  { const s = RD.tieSum(); eq(s.list.join(), '5,15,25,35,45,55,65,75,85,95', 'ten ties'); eq([s.real, s.upSum, s.evenSum].join(), '500,550,500', 'ties up overshoots by 50, ties to even lands on it'); eq(s.even.join(), '0,20,20,40,40,60,60,80,80,100', 'where the even rule sends each'); }
  // one place past the top: it disappears or grows a digit
  eq(RD.top(0), 1, 'nothing has one stop'); eq(RD.top(789), 3, 'top of 789'); for (let n = 1; n < 3000; n++) { const t = RD.sit(n, RD.top(n)); ok(t.to === 0 || t.to === 10 ** RD.top(n), `${n} rounded past its top is 0 or the next power of ten`); }
  eq(RD.sit(123456789, 9).to, 0, 'a number under half a billion, to the nearest billion'); eq(RD.sit(623456789, 9).to, 1e9, 'and one over');
  const said = (n, k) => RD.tell(n, k).map(x => x.text).join(' ');
  ok(/more digits/.test(said(789, 3)) && !/more digits/.test(said(789, 2)), '789 to the nearest thousand grows a digit');
  ok(/9s tip over like dominoes/.test(said(9999, 1)) && /the 9 tips over/.test(said(195, 1)) && /the 9 tips over/.test(said(96, 1)) && !/tip/.test(said(185, 1)) && !/tip/.test(said(194, 1)), 'nines tip over only when a 9 has to go up');
  eq([RD.nines(RD.sit(9999, 1)), RD.nines(RD.sit(19996, 1)), RD.nines(RD.sit(195, 1)), RD.nines(RD.sit(194, 1)), RD.nines(RD.sit(789, 3))].join(), '3,3,1,0,0', 'counting the nines');
  // rounding twice: it can only ever end one step too high
  { const t = RD.twice(445, 2); eq(t.chain.join(), '445,450,500', 'a step at a time'); ok(t.differs && t.straight === 400, 'and straight there'); ok(/445, then 450, then 500/.test(said(445, 2)) && !/Careful/.test(said(444, 2)), 'the trap is named only when it is there');
    let traps = 0; for (let n = 0; n < 20000; n++) for (let k = 2; k <= 4; k++) { const w = RD.twice(n, k); if (w.differs) { traps++; ok(w.end - w.straight === 10 ** k, `${n}: twice ends exactly one step high`); } } ok(traps > 100, `plenty of traps to find (${traps})`); }
  // the real numbers are the measured ones used elsewhere, and what people say is that number rounded
  const stop = id => SN.STOPS.find(x => x.id === id).feet / SN.MILE, real = id => RD.REAL.find(x => x.id === id);
  eq(real('moon').n, stop('moon'), 'the Moon'); eq(real('sun').n, stop('sun'), 'the Sun'); eq(real('world').n, stop('world'), 'round the Earth'); eq(real('light').n, Math.round(SN.LIGHT / SN.MILE), 'light in a second, in miles'); eq(real('mile').n, SN.MILE, 'a mile'); eq(real('day').n, 24 * 60 * 60, 'a day'); eq(real('everest').n, Math.round(8848.86 / 0.3048), 'Everest: 8,848.86 meters, in feet');
  for (const x of RD.REAL) { if (x.said == null) { ok(!x.say, `${x.id}: nothing claimed`); continue; } const to = RD.sit(x.n, x.said).to; ok(x.say.includes(fmt(to)) || (to % 1e6 === 0 && x.say.includes(`${to / 1e6} million`)), `${x.id}: what people say is the number rounded (${fmt(to)})`); ok(x.n < 1e12 && RD.sit(x.n, x.said).way !== 'same', `${x.id} has something to round`); }
  ok(RD.REAL.every(x => x.chip && x.name && x.name.length > x.chip.length), 'each has a short name for its button and a full one that says what is counted');
  // the world decides: cars go up, stickers go down
  for (let n = 1; n <= 150; n++) for (let k = 2; k <= 12; k++) {
    const s = RD.share(n, k), where = `${n} in ${k}s`;
    ok(s.up * k >= n && (s.up - 1) * k < n, `${where}: enough cars and no more`); ok(s.down * k <= n && (s.down + 1) * k > n, `${where}: as many stickers as the money buys`); eq(s.near, Math.round(n / k), where + ': the nearest'); ok(s.tie === (n % k * 2 === k), where + ': tie');
    for (const c of [s.down - 1, s.down, s.up, s.up + 1]) { if (c < 0) continue; const car = RD.carLine(n, k, c), st = RD.stickerLine(n, k, c); checkSums([car, st], where);
      ok(/Everyone fits/.test(car) === (c >= s.up) && /whole car is empty/.test(car) === (c > s.up) && /standing/.test(car) === (c < s.up), `${where}, ${c} cars: ${car}`); if (c < s.up) ok(car.includes(`${fmt(n - c * k)} friend`), `${where}: who is left standing`);
      ok(/short/.test(st) === (c > s.down) && /which is enough for another one/.test(st) === (c < s.down), `${where}, ${c} stickers: ${st}`); if (c > s.down) ok(st.includes(`${fmt(c * k - n)} cent`), `${where}: how short`); }
    const both = RD.bothLines(n, k); checkSums(both, where); ok((both.length === 1) === (n % k === 0), where + ': nothing to round only when it shares exactly');
    if (n % k) { ok(both[0].includes(`is ${fmt(s.full)}, with ${fmt(s.left)} left over`) && both[1].includes(`up to ${fmt(s.up)}.`) && both[1].includes(`down to ${fmt(s.down)}.`) && both[2].includes(`would be ${fmt(s.near)}:`), where + ': the words match'); ok(both[2].includes(s.left * 2 > k ? 'more than half' : s.left * 2 < k ? 'less than half' : 'exactly half'), where + ': which side of half'); }
  }
  eq(RD.carLine(23, 5, 4), '4 cars hold 4 × 5 = 20. 3 friends are still standing in the driveway.', 'four cars for 23'); eq(RD.carLine(23, 5, 5), '5 cars hold 5 × 5 = 25. Everyone fits, with 2 seats spare.', 'five cars for 23');
  eq(RD.stickerLine(23, 5, 5), '5 stickers cost 5 × 5 = 25 cents. You are 2 cents short.', 'five stickers with 23 cents'); eq(RD.stickerLine(23, 5, 4), '4 stickers cost 4 × 5 = 20 cents. You get 3 cents back. Not enough for another one.', 'four stickers');
  eq(RD.carLine(1, 5, 0), '0 cars hold 0 × 5 = 0. 1 friend is still standing in the driveway.', 'one friend, no car');
}
// ----- circles: the bike turn, the wheel, and how far you can see -----
{
  const N = s => Number(s.replace(/,/g, '')), said = lines => lines.map(x => x.text).join(' '), close = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);
  ok(CI.PI_DIGITS.startsWith(String(Math.PI).slice(0, 16)) && CI.PI_DIGITS.length === 52, 'pi, 50 places, agrees with the built-in one as far as that goes');
  // the bike: geometry, lean, and the words
  eq(Math.round(CI.bars(3)), 45, 'wheels 3 feet apart on a 3-foot circle: handlebars at 45 degrees'); ok(CI.bars(20) < CI.bars(10) && CI.bars(10) < CI.bars(3), 'a wider circle needs less turn');
  ok(close(CI.lean(10, 6), Math.atan(8.8 * 8.8 / 320) * 180 / Math.PI, 1e-9), 'lean: speed times speed over pull times radius (6 miles an hour is 8.8 feet a second)');
  for (const { mph } of CI.SPEEDS) { const t = CI.tightest(mph); ok(CI.lean(t, mph) <= CI.GRIP && (t === 1 || CI.lean(t - 1, mph) > CI.GRIP), `${mph} miles an hour: ${t} feet is the tightest whole-foot circle the tires hold`); }
  for (let r = CI.RADII[0]; r <= CI.RADII[1]; r++) for (const { mph } of CI.SPEEDS) {
    const lines = CI.turnLines(r, mph), t = said(lines), where = `radius ${r} at ${mph}`; checkSums(lines.map(x => x.text), where);
    let m = t.match(/Radius: (\d+) feet\.[\s\S]*is (\d+) feet across[\s\S]*Once round is about (\d+) feet\. At (\d+) miles an hour that takes about ([\d.]+) seconds[\s\S]*turned about (\d+) degrees[\s\S]*lean about (\d+) degrees/);
    ok(m && +m[1] === r && +m[2] === 2 * r && Math.abs(+m[3] - 2 * Math.PI * r) <= 0.5 && +m[4] === mph && Math.abs(+m[5] - 2 * Math.PI * r / (mph * 22 / 15)) <= (+m[5] < 10 ? 0.051 : 0.5) && Math.abs(+m[6] - Math.atan(3 / r) * 180 / Math.PI) <= 0.5 && Math.abs(+m[7] - CI.lean(r, mph)) <= 0.5, `${where}: ${t.slice(0, 80)}`);
    ok(/too tight/.test(t) === (CI.lean(r, mph) > CI.GRIP), `${where}: "too tight" only past the grip of the tires`);
    if ((m = t.match(/at least (\d+) feet/))) ok(+m[1] > r && CI.lean(+m[1], mph) <= CI.GRIP, `${where}: the radius it asks for would hold`);
    ok(CI.lean(r, mph) > (r < CI.RADII[1] ? CI.lean(r + 1, mph) : 0), `${where}: wider always leans less`);
  }
  ok(/too tight/.test(said(CI.turnLines(3, 6))) && !/too tight/.test(said(CI.turnLines(3, 3))) && !/too tight/.test(said(CI.turnLines(10, 6))), 'a 3-foot circle: fine at walking pace, too tight at an easy ride; 10 feet is fine');
  // the wheel: 3 and a bit, for every wheel
  for (const d of CI.WHEELS) { const lines = CI.wheelLines(d), t = said(lines); checkSums(lines.map(x => x.text), `wheel ${d}`);
    const m = t.match(/rolls about ([\d.]+) inches[\s\S]*left over is about ([\d.]+) inches[\s\S]*half of across: (\d+) inches[\s\S]*turns about ([\d,]+) times/);
    ok(m && Math.abs(+m[1] - Math.PI * d) <= 0.05 && Math.abs(+m[2] - (Math.PI - 3) * d) <= 0.05 && +m[3] * 2 === d && Math.abs(N(m[4]) - 63360 / (Math.PI * d)) <= 0.5, `wheel ${d}: ${t.slice(0, 60)}`); ok(d % 2 === 0, `wheel ${d} has a whole radius`); }
  eq(Math.round(CI.turnsInMile(20)), 1008, 'a 20-inch wheel turns about 1,008 times in a mile'); ok(Math.abs((Math.PI - 3) - 1 / 7) < 0.002, 'the bit left over is about a seventh of a wheel'); eq(CI.MILE_IN, 5280 * 12, 'inches in a mile');
  // the horizon
  ok(close(CI.R, SC.EARTH / 2 / 1609.344, 0.001), 'the Earth is 3,959 miles from middle to ground, the same ball as in Big and Small'); ok(close(CI.QUARTER * 4, SN.STOPS.find(x => x.id === 'world').feet / SN.MILE, 0.002), 'four quarters make the way round');
  for (const feet of [3, 4, 10, 100, 200, 1000, 2717, 29032, 35000]) { ok(close(CI.see(feet), 1.2247 * Math.sqrt(feet), 0.003), `from ${feet} feet: about 1.22 times the square root, in miles (${CI.see(feet).toFixed(2)})`); ok(close(CI.see(4 * feet), 2 * CI.see(feet), 0.003), `${feet} feet: four times as high sees twice as far`); ok(close(CI.need(CI.see(feet)), feet, 1e-6), `${feet} feet: need() undoes see()`); }
  eq(CI.milesSay(CI.see(4)), '2.4', 'a child sees about 2.4 miles'); eq(CI.milesSay(CI.see(29032)), '209', 'from Everest about 209 miles'); ok(CI.see(250 * 5280) > 1350 && CI.see(250 * 5280) < 1400, 'from the Space Station about 1,370 miles');
  ok(CI.see(1e12) < CI.QUARTER && CI.see(1e12) > CI.QUARTER * 0.99 && CI.need(CI.QUARTER) === Infinity && CI.need(CI.QUARTER - 1) < Infinity, 'never more than a quarter of the way round, from any height');
  { const [x, y] = CI.ground(100); ok(close(Math.hypot(x, CI.R - y), CI.R, 1e-9) && close(y, 100 * 100 / (2 * CI.R), 0.001), 'a point on the ground stays on the ball, and drops about distance squared over twice the radius'); }
  // the tangent: from the eye, the line to the horizon just touches the ball
  for (const feet of [4, 200, 35000, 250 * 5280]) { const h = feet / 5280, d = CI.see(feet), [x, y] = CI.ground(d); ok(Math.abs(x * x + (h + y) * (h + y) + CI.R * CI.R - (CI.R + h) * (CI.R + h)) < 1e-6 * CI.R * CI.R, `${feet} feet: eye, horizon and the middle of the Earth make a right angle`); }
  // the side-on picture: it always holds the horizon and, when it can, the place looked for
  for (const feet of [4, 200, 35000, 250 * 5280]) for (const miles of [null, 20, 160, 3188, 4900, 5100, 9202]) { const f = CI.frame(feet, miles), [wide, drop] = CI.ground(f.span);
    ok(f.span >= 2.2 * CI.see(feet) - 1e-9 && f.span < CI.QUARTER && close(f.kx * wide, CI.PIC.w, 1e-9) && close(f.ky * (feet / 5280 + drop), CI.PIC.h, 1e-9) && close(f.stretch, f.ky / f.kx, 1e-12), `the picture from ${feet} feet, looking for ${miles}`);
    ok(f.on === (miles != null && miles <= 0.8 * CI.QUARTER) && (!f.on || f.span >= miles), `${miles} miles is on the picture only when it fits`); }
  // the places to stand: each higher than the last, each with its own true headline
  { let last = 0; for (const x of CI.HEIGHTS) { ok(x.feet > last && x.name && x.far && x.note, `${x.id}: a real place, higher than the one before`); last = x.feet; const t = said(CI.farLines(x.feet, x.far, null)), m = t.match(/you can see about ([\d.,]+) miles/); ok(m && Math.abs(N(m[1]) - CI.see(x.feet)) <= (CI.see(x.feet) < 10 ? 0.051 : 0.5) && t.startsWith(`From ${x.far} up`), `${x.id}: ${t.slice(0, 60)}`); }
    eq(CI.HEIGHTS.map(x => CI.milesSay(CI.see(x.feet))).join(' '), '2.4 17 64 209 229 1,371', 'how far you can see from each'); ok(close(CI.HEIGHTS.find(x => x.id === 'tower').feet, 828 / 0.3048, 0.001) && close(CI.HEIGHTS.find(x => x.id === 'station').feet, SC.THINGS.find(x => x.id === 'station').size / 0.3048, 0.07), 'the tallest building is 828 meters, and the Space Station is where Big and Small puts it'); }
  ok(close(CI.HEIGHTS.find(x => x.id === 'everest').feet, RD.REAL.find(x => x.id === 'everest').n, 0), 'Everest is the same height here as in Rounding');
  // miles between real places, against the atlas
  { const c = n => CI.CITIES.find(x => x.name === n); for (const [a, b, miles] of [['New York', 'London', 3461], ['New York', 'Los Angeles', 2446], ['London', 'Paris', 213], ['Tokyo', 'Sydney', 4860], ['Chicago', 'St. Louis', 262], ['Nashville', 'Memphis', 197]]) ok(close(CI.apart(c(a), c(b)), miles, 0.012), `${a} to ${b}: about ${miles} miles (${Math.round(CI.apart(c(a), c(b)))})`); eq(new Set(CI.CITIES.map(x => x.name)).size, CI.CITIES.length, 'no city twice'); }
  // looking for a place: a made-up home in a big city
  { const home = { lat: 36.1627, lon: -86.7816 }, list = CI.lookFor(home); ok(list.length === 7 && list.every(x => x.miles >= 25) && !list.some(x => x.name === 'Nashville') && new Set(list.map(x => x.name)).size === 7, 'seven places, and his own town is never one of them'); ok(list.every((x, i, a) => !i || a[i - 1].miles <= x.miles) && list.slice(0, 4).every(x => x.miles < 250), 'nearest first: four close by, then three big ones'); eq(list.slice(4).map(x => x.name).join(), 'New York,Seattle,Tokyo', 'the three big ones'); ok(list.some(x => x.miles > CI.QUARTER) && list.some(x => x.miles > 500 && x.miles < CI.QUARTER), 'one that only a great height could see, and one that no height can');
    { const ny = CI.lookFor({ lat: 40.71, lon: -74.0 }); ok(!ny.some(x => x.name === 'New York') && ny.length === 6, 'living in one of the big ones, it is left out'); }
    for (const target of [...list, ...CI.lookFor(null)]) for (const feet of [4, 200, 35000, 250 * 5280]) { const t = said(CI.farLines(feet, 'x', target)), d = CI.see(feet), where = `${target.name} (${target.miles}) from ${feet} feet`;
      ok(!/NaN|undefined|Infinity|null/.test(t), `${where}: clean`); ok(/close enough/.test(t) === (target.miles <= d) && /round the other side/.test(t) === (target.miles >= CI.QUARTER) && /hidden behind the curve/.test(t) === (target.miles > d && target.miles < CI.QUARTER), `${where}: ${t.slice(-150)}`);
      const m = t.match(/you would have to be about ([\d.,]+) (feet|miles) up/); if (m) { const h = N(m[1]) * (m[2] === 'miles' ? 5280 : 1); ok(close(h, CI.need(target.miles), 0.06), `${where}: the height it names would do it`); for (const x of CI.HEIGHTS) if (x.than) { if (t.includes(`higher than ${x.than}`)) ok(CI.need(target.miles) > x.feet, `${where}: really higher than ${x.than}`); if (t.includes(`not as high as ${x.than}`)) ok(CI.need(target.miles) < x.feet, `${where}: really not as high as ${x.than}`); } } }
    const far = list.find(x => x.miles > 157 && x.miles < 165); ok(far && /hidden behind the curve[\s\S]*about 3\.\d miles up[\s\S]*higher than the tallest building, but not as high as Mount Everest/.test(said(CI.farLines(200, '200 feet', far))) || !far, 'a city about 160 miles off, from a 200-foot hill: you would need to be about 3 miles up'); }
}
// ----- the littlest number: halving for ever, and decimals a digit at a time. All of it exact. -----
{
  const said = lines => lines.map(x => x.text).join(' '), big = s => BigInt(s.replace(/[.,]/g, ''));
  // halving: what is left and what is gone are exact, and every hop adds one digit
  for (let n = 0; n <= LT.MAX_HOPS; n++) {
    const l = LT.leftDec(n), g = LT.goneDec(n), p = 10n ** BigInt(n), where = `${n} hops`;
    if (n) { ok(l.startsWith('0.') && l.length === n + 2 && g.length === n + 2, `${where}: exactly ${n} digits after the point`); ok(big(l.slice(2)) * LT.two(n) === p, `${where}: ${l} times ${LT.two(n)} is exactly 1`); ok(big(l.slice(2)) + big(g.slice(2)) === p, `${where}: left and gone make the whole way`); ok(!l.endsWith('0'), `${where}: the last digit is not a zero, so it really has that many`); }
    const t = LT.halfTime(n), [w, f = ''] = t.split('.'); ok(n === 0 ? t === '0' : BigInt(w + f) * LT.two(n) === (2n * LT.two(n) - 2n) * 10n ** BigInt(f.length) && w === (n === 1 ? '1' : '1') && (n === 1 ? t === '1' : t.startsWith('1.')), `${where}: hops that halve took ${t} seconds, which is 2 − 2/2^n, under 2`);
    for (const pace of ['same', 'half']) { const lines = LT.hopLines(n, pace), s = said(lines); checkSums(lines.filter(x => !x.text.includes('/')).map(x => x.text), where); ok(!/NaN|undefined|null|Infinity/.test(s), `${where}: clean`);
      if (n) { const m = s.match(/^([\d,]+) hops?\. Left to go: 1\/([\d,]+) of the way\./); ok(m && big(m[1]) === BigInt(n) && big(m[2]) === LT.two(n), `${where}: the headline`); ok(s.includes(`what is left is ${l} of the way: ${n} digit`), `${where}: the decimal`); ok(pace === 'same' ? s.includes(`that is ${n} second`) : n === 1 || s.includes(`took ${t} seconds`), `${where}: the time (${pace})`); } }
    if (n >= 2 && n <= 6) { let top = 0n; for (let i = 1; i <= n; i++) top += LT.two(n - i); eq(LT.sumSay(n).split(' = ')[1], `${top}/${LT.two(n)}`, `${where}: the halves so far add up`); ok(top === LT.two(n) - 1n && LT.sumSay(n).split(' + ').length === n, `${where}: one short of the whole`); }
    // how big the gap is, against real things
    const gap = LT.gapMeters(n), s = said(LT.hopLines(n)); let m;
    if ((m = s.match(/is about as big as ([^.]+)\./))) { const th = LT.SIZES.find(x => x.noun === m[1]); ok(th && gap / th.size < 1.5 && th.size / gap < 1.5, `${where}: about as big as ${m[1]}`); }
    if ((m = s.match(/is smaller than ([^,.]+), but bigger than ([^.]+)\./))) { const a = LT.SIZES.find(x => x.noun === m[1]), b = LT.SIZES.find(x => x.noun === m[2]); ok(a && b && a.size > gap && b.size < gap, `${where}: smaller than ${m[1]}, bigger than ${m[2]}`); }
    if (/smaller than a proton\. No real frog/.test(s)) ok(gap < LT.SIZES[0].size, `${where}: really smaller than a proton`);
  }
  eq([1, 2, 3, 4, 10].map(LT.leftDec).join(' '), '0.5 0.25 0.125 0.0625 0.0009765625', 'the first halves as decimals'); eq([1, 2, 3, 4].map(LT.halfTime).join(' '), '1 1.5 1.75 1.875', 'seconds used when each hop takes half as long'); eq(LT.sumSay(3), '1/2 + 1/4 + 1/8 = 7/8', 'three halves');
  eq([0, 1, 2, 3, 4, 5, 6].map(LT.gapSay).join(), '16 feet,8 feet,4 feet,2 feet,1 foot,6 inches,3 inches', 'the gap in feet and inches'); ok(Math.abs(LT.gapMeters(7) / 0.0254 - 1.5) < 1e-9 && Math.abs(LT.gapMeters(8) / 0.0254 - 0.75) < 1e-9, 'an inch and a half, then three quarters of an inch');
  eq(String(LT.two(64)), '18446744073709551616', 'the last hop on the page leaves one part in 2 to the 64'); ok(/fingernail/.test(said(LT.hopLines(9))) && /No real frog/.test(said(LT.hopLines(64))) && /stops counting here, at 64/.test(said(LT.hopLines(64))), 'nine hops leaves a fingernail; sixty-four leaves less than a proton');
  ok(/2,000 years/.test(said(LT.arrivedLines())) && /exactly 1/.test(said(LT.arrivedLines())), 'arriving says why');
  ok(LT.SIZES.length === 13 && LT.SIZES.every((x, i, a) => !i || a[i - 1].size < x.size) && LT.SIZES[0].id === 'proton', 'the real things, smallest first');
  // zooming: the number, the piece, and the words, for a walk of digits to the very bottom
  const r = seeded(9);
  for (let run = 0; run < 40; run++) { const digits = [];
    for (let n = 0; n <= LT.MAX_DIGITS; n++) { if (n) digits.push(run === 0 ? 0 : run === 1 ? 9 : Math.floor(r() * 10));
      const lines = LT.zoomLines(digits), s = said(lines), where = `zoom ${LT.numberOf(digits)}`; checkSums(lines.map(x => x.text), where); ok(!/NaN|undefined|null|Infinity|e-|e\+/.test(s), `${where}: clean`);
      const num = LT.numberOf(digits), next = LT.nextOf(digits), pc = LT.piece(n), P = 10n ** BigInt(n), asInt = d => { const [w, f = ''] = d.split('.'); return BigInt(w + f.padEnd(n, '0')); };
      ok(asInt(next) - asInt(num) === 1n && asInt(pc) === (n ? 1n : 1n) && asInt(next) <= P, `${where}: the right-hand end is one piece further on (${next})`);
      if (!n) continue;
      ok(s.startsWith(`You are at ${num}.`) && s.includes(`is one ${LT.placeName(n)} wide: ${pc}.`) && (n === 1 || s.includes(`${n} digits after the point`)) && (n === 1 || s.includes(`The last one, ${digits[n - 1]}, counts ${LT.placeName(n)}s.`)), `${where}: ${s.slice(0, 80)}`);
      ok(pc.length === n + 2 && asInt(pc) * P === P && /^0\.0*1$/.test(pc), `${where}: the piece is a 1 in place ${n}`);
      if (n <= 9) ok(s.includes(`It takes ${fmt(10 ** n)} pieces this size to make 1.`), `${where}: how many make 1`); else ok(/It takes (a|an|ten|a hundred) /.test(s), `${where}: how many make 1, in words`);
      let m; if ((m = s.match(/would be about as big as ([^.]+)\./))) { const th = LT.SIZES.find(x => x.noun === m[1]); ok(th && th.size / 10 ** -n < 1.5 && 10 ** -n / th.size < 1.5, `${where}: about as big as ${m[1]}`); }
      if ((m = s.match(/would be smaller than ([^,.]+), but bigger than ([^.]+)\./))) { const a = LT.SIZES.find(x => x.noun === m[1]), b = LT.SIZES.find(x => x.noun === m[2]); ok(a && b && a.size > 10 ** -n && b.size < 10 ** -n, `${where}: between ${m[2]} and ${m[1]}`); }
      ok(/Is 0\.0*1 the littlest number/.test(s) === digits.every(d => d === 0), `${where}: it asks about the littlest only on the first piece each time`); } }
  eq([1, 2, 3, 4, 6, 9, 12, 27].map(LT.placeName).join(), 'tenth,hundredth,thousandth,ten-thousandth,millionth,billionth,trillionth,octillionth', 'the names of the places'); eq(LT.nextOf([3, 7, 9]), '0.38', 'after 0.379 comes 0.38'); eq(LT.nextOf([9, 9]), '1', 'after 0.99 comes 1'); eq(LT.nextOf([0, 0, 0]), '0.001', 'the first piece ends one piece in');
  ok(/about as big as your fingernail/.test(said(LT.zoomLines([0, 0]))) && /about as big as your hand/.test(said(LT.zoomLines([0]))) && /smaller than an atom, but bigger than the middle of an atom/.test(said(LT.zoomLines(Array(12).fill(0)))) && /far smaller than a proton/.test(said(LT.zoomLines(Array(20).fill(0)))), 'a tenth of a meter is a hand, a hundredth a fingernail, and a trillionth is inside an atom');
}
done('more');

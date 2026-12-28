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
done('more');

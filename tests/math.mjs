// Checks the number, date and unit code against things known to be true.
import { ok, eq, done, checkSums, sumsIn } from './t.mjs';
import { fmt, words, ordinal, factors, factorPairs, primeFactors, isPrime, rootOf, triangleOf, cubeOf, pow2Of, fibOf, roman, collatz, kinds, explainAdd, explainSub, explainMul, explainDiv } from '../src/core/numbers.js';
import * as D from '../src/core/dates.js';
import { convert, spread, size, unitId } from '../src/core/units.js';
import { EVENTS, yearsAgo } from '../src/core/events.js';

// the checker itself
ok(sumsIn('7 × 300 = 2,100')[0].ok && !sumsIn('7 × 300 = 2,200')[0].ok && sumsIn('2 + 3 × 4 = 14')[0].ok && sumsIn('0 − 2 = −2')[0].ok, 'the sum checker works');

// writing and saying
eq(fmt(220752000), '220,752,000', 'fmt'); eq(fmt(-5), '−5', 'fmt negative'); eq(fmt(999), '999', 'fmt small'); eq(fmt(10n ** 18n), '1,000,000,000,000,000,000', 'fmt big');
for (const [n, w] of [[0, 'zero'], [7, 'seven'], [13, 'thirteen'], [40, 'forty'], [99, 'ninety-nine'], [100, 'one hundred'], [101, 'one hundred one'], [365, 'three hundred sixty-five'], [1000, 'one thousand'], [2026, 'two thousand, twenty-six'], [86400, 'eighty-six thousand, four hundred'], [1000000, 'one million'], [220752000, 'two hundred twenty million, seven hundred fifty-two thousand'], [31536000, 'thirty-one million, five hundred thirty-six thousand'], [10n ** 12n, 'one trillion'], [-3, 'negative three']]) eq(words(n), w, `words(${n})`);
eq(words(10n ** 40n), null, 'no everyday name past the decillions');
for (const [n, o] of [[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [11, '11th'], [12, '12th'], [13, '13th'], [21, '21st'], [102, '102nd'], [361, '361st']]) eq(ordinal(n), o, `ordinal(${n})`);

// primes against a sieve, factors by multiplying back
const N = 5000, sieve = Array(N + 1).fill(true); sieve[0] = sieve[1] = false;
for (let i = 2; i * i <= N; i++) if (sieve[i]) for (let j = i * i; j <= N; j += i) sieve[j] = false;
for (let n = 0; n <= N; n++) ok(isPrime(n) === sieve[n], `isPrime(${n})`);
for (let n = 1; n <= 2000; n++) {
  ok(primeFactors(n).reduce((a, b) => a * b, 1) === n && primeFactors(n).every(p => sieve[p]), `primeFactors(${n})`);
  ok(factorPairs(n).every(([a, b]) => a * b === n) && factors(n).every(f => n % f === 0), `factors(${n})`);
  ok(factors(n).length === Array.from({ length: n }, (_, i) => i + 1).filter(f => n % f === 0).length, `all the factors of ${n}`);
}
eq(factors(36).join(' '), '1 2 3 4 6 9 12 18 36', 'factors of 36');
ok(isPrime(1000000007) && !isPrime(1000000007 * 3) && isPrime(999999999989), 'big primes');
eq(rootOf(361), 19, 'root of 361'); eq(rootOf(360), 0, '360 is not square'); eq(triangleOf(36), 8, '36 is the 8th triangle'); eq(triangleOf(37), 0, '37 is no triangle'); eq(cubeOf(729), 9, 'cube'); eq(pow2Of(1024), 10, '2 to the 10'); eq(pow2Of(1000), -1, 'not a power of 2');
eq(fibOf(144).join('+'), '55+89', 'fibonacci'); eq(fibOf(145), null, 'not fibonacci');
for (const [n, r] of [[1, 'I'], [4, 'IV'], [9, 'IX'], [14, 'XIV'], [40, 'XL'], [90, 'XC'], [400, 'CD'], [1969, 'MCMLXIX'], [2026, 'MMXXVI'], [3999, 'MMMCMXCIX']]) eq(roman(n), r, `roman(${n})`);
eq(collatz(27).length - 1, 111, '27 takes 111 steps'); eq(Math.max(...collatz(27)), 9232, '27 climbs to 9,232');
for (let n = 1; n <= 3000; n++) ok(collatz(n).at(-1) === 1, `the hailstone from ${n} lands on 1`);
eq(kinds(36).map(k => k.id).join(' '), 'even composite square triangle', 'kinds of 36'); eq(kinds(1).map(k => k.id).join(' '), 'odd unit', 'kinds of 1'); eq(kinds(8).map(k => k.id).join(' '), 'even composite cube pow2 fib', 'kinds of 8'); eq(kinds(6).map(k => k.id).includes('perfect'), true, '6 is perfect');
for (let n = 0; n <= 1200; n++) checkSums(kinds(n).map(k => k.say), `kinds(${n})`);

// every "here's how" is true, and ends on the answer
const last = lines => sumsIn(lines.at(-1)).at(-1);
for (let a = 0; a <= 130; a++) for (let b = 0; b <= 130; b += a < 20 ? 1 : 7) {
  checkSums(explainAdd(a, b), `explainAdd(${a},${b})`); ok(explainAdd(a, b).join(' ').includes(fmt(a + b)), `explainAdd(${a},${b}) reaches the answer`);
  if (a >= b) { checkSums(explainSub(a, b), `explainSub(${a},${b})`); ok(last(explainSub(a, b)).text.endsWith('= ' + fmt(a - b)), `explainSub(${a},${b}) ends on the answer`); }
  checkSums(explainMul(a, b), `explainMul(${a},${b})`); ok(last(explainMul(a, b)).text.endsWith('= ' + fmt(a * b)), `explainMul(${a},${b}) ends on the answer`);
  if (b > 0) checkSums(explainDiv(a, b), `explainDiv(${a},${b})`);
}
for (const [a, b] of [[2555, 24], [61320, 60], [7, 365], [365, 24], [999, 999], [1234, 5678], [348, 76], [1000, 637], [2026, 1969]]) { checkSums([...explainAdd(a, b), ...explainMul(a, b), ...explainSub(Math.max(a, b), Math.min(a, b)), ...explainDiv(a, b)], `explain ${a},${b}`); }
eq(explainAdd(8, 5).join(' | '), '8 + 2 = 10 | 10 + 3 = 13', 'making a ten'); eq(explainAdd(27, 15).join(' | '), '20 + 10 = 30 | 7 + 5 = 12 | 30 + 12 = 42', 'tens and ones'); eq(explainSub(52, 49).join(' | '), '49 + 1 = 50 | 50 + 2 = 52 | 1 + 2 = 3', 'counting up'); eq(explainMul(7, 365).join(' | '), '7 × 300 = 2,100 | 7 × 60 = 420 | 7 × 5 = 35 | 2,100 + 420 + 35 = 2,555', 'splitting');

// the calendar
ok(D.isLeap(2024) && !D.isLeap(2026) && !D.isLeap(1900) && D.isLeap(2000) && !D.isLeap(2100) && D.isLeap(2400), 'leap years');
for (const [y, m, d, w] of [[1969, 7, 20, 'Sunday'], [2000, 1, 1, 'Saturday'], [1776, 7, 4, 'Thursday'], [2020, 3, 14, 'Saturday'], [2026, 12, 27, 'Sunday'], [2027, 1, 1, 'Friday'], [1903, 12, 17, 'Thursday'], [2100, 3, 1, 'Monday']]) eq(D.weekday({ y, m, d }), w, `${y}-${m}-${d}`);
eq(D.dayOfYear({ y: 2026, m: 12, d: 27 }), 361, 'day of the year'); eq(D.dayOfYear({ y: 2024, m: 12, d: 31 }), 366, 'last day of a leap year'); eq(D.dayOfYear({ y: 2026, m: 3, d: 1 }), 60, 'March 1');
eq(D.between({ y: 2020, m: 3, d: 14 }, { y: 2026, m: 12, d: 27 }), 2479, 'days between'); eq(D.between({ y: 2026, m: 12, d: 27 }, { y: 2027, m: 12, d: 25 }), 363, 'days to next Christmas');
for (let n = -800000; n < 800000; n += 997) { const d = D.fromSerial(n); ok(D.serial(d) === n && D.validDate(d), `day ${n} goes there and back`); }
eq(D.serial({ y: 50, m: 3, d: 1 }) - D.serial({ y: 49, m: 3, d: 1 }), 365, 'early years work');
let total = 0; for (let y = 2001; y <= 2400; y++) total += D.daysInYear(y); eq(total, 146097, '400 years of days'); eq(total % 7, 0, 'the calendar repeats every 400 years');
eq(D.short(D.thanksgiving(2026)), 'November 26, 2026', 'Thanksgiving 2026'); eq(D.short(D.thanksgiving(2027)), 'November 25, 2027', 'Thanksgiving 2027');
// a made-up birthday, not Jasper's
const birth = { y: 2020, m: 3, d: 14 }, now = new Date(2026, 11, 27, 15, 0, 0), a = D.age(birth, D.todayOf(now));
eq(`${a.years} ${a.months} ${a.days} ${a.totalDays}`, '6 9 13 2479', 'age'); eq(D.nextBirthday(birth, D.todayOf(now)).days, 77, 'days to birthday'); eq(D.nextBirthday(birth, D.todayOf(now)).turning, 7, 'turning 7');
eq(D.age({ y: 2020, m: 2, d: 29 }, { y: 2021, m: 2, d: 28 }).years, 0, 'leap baby the day before'); eq(D.age({ y: 2020, m: 2, d: 29 }, { y: 2021, m: 3, d: 1 }).years, 1, 'leap baby on March 1');
// real seconds lived: 2,479 days and 3 hours, give or take the hour that daylight saving moves the clocks
ok(Math.abs(D.ageSeconds(D.bornAt(birth, '12:00'), now) - (2479 * 86400 + 3 * 3600)) <= 3600, 'seconds old');
const ms = D.milestones(birth, '12:00', now); ok(ms.some(x => x.kind === 'days' && x.n === 2500 && x.inDays === 21) && ms.some(x => x.kind === 'days' && x.n === 3000) && ms.some(x => x.kind === 'seconds' && x.n === 215000000) && ms.every(x => x.inDays >= 0), 'milestones');
const up = D.upcoming(D.todayOf(now), birth, [{ name: 'Grandma\'s birthday', m: 2, d: 3 }]); eq(up[0].name + ' ' + up[0].days, 'New Year\'s Day 5', 'next special day'); ok(up.some(x => x.name === 'your birthday' && x.days === 77) && up.some(x => x.name === 'Grandma\'s birthday' && x.days === 38), 'special days');
// full moons in 2026 and 2027 (from the almanac), to within a day
for (const [y, m, d] of [[2026, 1, 3], [2026, 5, 1], [2026, 8, 28], [2026, 12, 24], [2027, 1, 22], [2027, 6, 19], [2024, 3, 25], [2020, 4, 8]]) { const mo = D.moon(new Date(Date.UTC(y, m - 1, d, 12))); ok(Math.abs(mo.f - 0.5) < 0.035 && mo.name === 'Full Moon', `full moon ${y}-${m}-${d} (${mo.f.toFixed(3)})`); }
ok(D.moon(new Date(Date.UTC(2026, 7, 12, 17))).name === 'New Moon', 'new moon at the August 2026 eclipse'); ok(D.moon(now).name === 'Waning gibbous', 'the moon on December 27, 2026');

// units
const val = (n, f, t) => convert(n, f, t).value;
eq(val(7, 'year', 'second'), 220752000n, 'seconds in 7 years'); eq(val(1, 'day', 'second'), 86400n, 'seconds in a day'); eq(val(1, 'year', 'minute'), 525600n, 'minutes in a year'); eq(val(1, 'week', 'hour'), 168n, 'hours in a week'); eq(val(1, 'century', 'day'), 36500n, 'days in a century'); eq(val(10n ** 9n, 'year', 'second'), 31536000n * 10n ** 9n, 'seconds in a billion years');
eq(val(1, 'mile', 'inch'), 63360n, 'inches in a mile'); eq(val(20, 'dollar', 'penny'), 2000n, 'pennies in 20 dollars'); eq(val(3, 'kilometer', 'centimeter'), 300000n, 'cm in 3 km'); eq(val(2, 'ton', 'ounce'), 64000n, 'ounces in 2 tons'); eq(val(10, 'year', 'month'), 120n, 'months in 10 years'); eq(val(2, 'century', 'month'), 2400n, 'months in 2 centuries');
const mil = convert(1000000, 'second', 'day'); eq(`${mil.value} ${mil.rest.map(r => r.v + ' ' + r.unit).join(' ')}`, '11 13 hour 46 minute 40 second', 'a million seconds');
const wk = convert(1, 'year', 'week'); eq(`${wk.value} ${wk.rest.map(r => r.v + ' ' + r.unit).join(' ')}`, '52 1 day', 'weeks in a year');
const q = convert(3, 'dollar', 'quarter'); eq(q.value, 12n, 'quarters in 3 dollars'); eq(convert(30, 'month', 'year').value + ' ' + convert(30, 'month', 'year').rest[0].v, '2 6', '30 months');
ok(convert(1, 'mile', 'second') === null && convert(6, 'month', 'day') === null, 'things that can\'t be turned into each other');
eq(spread(1000000, 'second').map(x => x.v + ' ' + x.unit).join(' '), '11 day 13 hour 46 minute 40 second', 'spread'); eq(spread(10n ** 9n, 'second').map(x => x.v + ' ' + x.unit).join(' '), '31 year 259 day 1 hour 46 minute 40 second', 'a billion seconds'); eq(spread(90, 'minute').map(x => x.v + ' ' + x.unit).join(' '), '1 hour 30 minute', '90 minutes'); eq(spread(0, 'second').map(x => x.v + ' ' + x.unit).join(' '), '0 second', 'nothing');
for (const [f, t] of [['year', 'second'], ['week', 'minute'], ['mile', 'inch'], ['dollar', 'nickel'], ['century', 'hour'], ['second', 'year'], ['inch', 'mile'], ['day', 'week']]) for (const n of [1n, 7n, 365n, 99999n, 123456789n]) {
  const c = convert(n, f, t); let v = n;
  for (const s of c.steps) { ok(s.a === v, `${n} ${f} to ${t}: each gear starts where the last stopped`); v = s.op === '×' ? s.a * s.by : s.a / s.by; ok(v === s.out && (s.op === '×' || s.a === s.out * s.by + s.rem), `${n} ${f} to ${t}: gear is right`); }
  ok(c.value * size(t) + c.rest.reduce((a, r) => a + r.v * size(r.unit), 0n) === n * size(f), `${n} ${f} to ${t}: nothing lost`);
}
eq(unitId('Seconds'), 'second', 'unit names'); eq(unitId('feet'), 'foot', 'feet'); eq(unitId('sleeps'), 'day', 'sleeps'); eq(unitId('bananas'), null, 'not a unit');

// the timeline
ok(EVENTS.every(e => (e.year != null) !== (e.ago != null) && e.name && e.say), 'every event has one kind of date'); eq(yearsAgo(EVENTS.find(e => e.id === 'moon'), 2026), 57, 'the Moon landing'); eq(yearsAgo(EVENTS.find(e => e.id === 'pyramid'), 2026), 4585, 'the pyramid, with no year zero');
const ago = EVENTS.map(e => yearsAgo(e, 2026)); ok(ago.every((x, i) => i === 0 || x < ago[i - 1]), 'events run from oldest to newest');
done('math');

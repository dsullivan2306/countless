// Rounding: swapping a number for a rounder one close by, and knowing how far off that leaves you.
// Pure; the page is pages/round.js. Three things live here.
//   sit(): where a number sits between the two round numbers either side of it, which one is nearer, and by how much.
//   The tie: a number exactly halfway is nearer to neither, so which way it goes is an agreement, not arithmetic.
//   School sends a tie up. Most computers send it to the even one (the usual rule in IEEE 754 arithmetic, also
//   called banker's rounding) so that over a long list the ups and the downs cancel. Both rules are here, and
//   tieSum() is the sum that shows why anyone bothered.
//   share(): when the world decides instead of the rule. 23 friends and 5 seats a car is 5 cars; 23 cents and
//   5 cents a sticker is 4 stickers. The same sum, rounded opposite ways.
// Every sentence the page shows about a number is made here, so the tests can read the words back and check them.
import { fmt, MINUS } from './numbers.js';

const NAMES = ['one', 'ten', 'hundred', 'thousand', 'ten thousand', 'hundred thousand', 'million', 'ten million', 'hundred million', 'billion', 'ten billion', 'hundred billion', 'trillion'];
const placeName = k => NAMES[k];
const digits = n => String(n).length;
// how far "how round" can go for a number: one place past its first digit, where it becomes 0 or grows a digit
const top = n => (n === 0 ? 1 : digits(n));

// n to the nearest 10^k. rule 'up': a tie goes up. rule 'even': a tie goes to the one with an even count of steps.
function sit(n, k, rule = 'up') {
  const step = 10 ** k, down = Math.floor(n / step) * step, off = n - down;
  if (k === 0 || off === 0) return { n, k, step, down: n, up: n, half: null, to: n, way: 'same', tie: false, miss: 0 };
  const up = down + step, half = down + step / 2, tie = off * 2 === step;
  const goUp = tie ? (rule === 'even' ? (down / step) % 2 === 1 : true) : off * 2 > step, to = goUp ? up : down;
  return { n, k, step, down, up, half, to, way: goUp ? 'up' : 'down', tie, miss: Math.abs(to - n) };
}
// going up from a 9: how many 9s in a row tip over into the next place
function nines(t) { if (t.way !== 'up') return 0; let c = 0, q = t.down / t.step; while (q % 10 === 9) { c++; q = Math.floor(q / 10); } return c; }
// rounding a step at a time (to the ten, then that to the hundred, and so on) can end somewhere else: 445, 450, 500
function twice(n, k, rule = 'up') {
  const chain = [n]; let v = n;
  for (let j = 1; j <= k; j++) { v = sit(v, j, rule).to; if (v !== chain[chain.length - 1]) chain.push(v); }
  const straight = sit(n, k, rule).to; return { chain, end: v, straight, differs: v !== straight };
}

// What to say about n rounded to the nearest 10^k: a list of { t, text }, t being 'big', 'p', 'work' or 'fine'.
function tell(n, k, rule = 'up') {
  const t = sit(n, k, rule), name = placeName(k), out = [];
  if (k === 0) return [{ t: 'big', text: `${fmt(n)}, exactly.` }, { t: 'p', text: 'This is the real number. Nothing has been rounded yet.' }];
  if (t.way === 'same') return [{ t: 'big', text: `${fmt(n)} stays as it is.` }, { t: 'p', text: `It is already a round number of ${name}s, so there is nothing to do.` }];
  out.push({ t: 'big', text: `To the nearest ${name}: ${fmt(t.to)}.` });
  out.push({ t: 'p', text: `It sits between ${fmt(t.down)} and ${fmt(t.up)}. Halfway is ${fmt(t.half)}.` });
  out.push({ t: 'p', text: t.tie ? (rule === 'even' ? `It is exactly halfway: a tie. With the computer rule a tie goes to the even one, so it goes ${t.way}.` : 'It is exactly halfway: a tie. A tie goes up.') : t.way === 'up' ? 'It is past halfway, so it goes up.' : 'It has not reached halfway, so it goes down.' });
  out.push({ t: 'work', text: t.way === 'up' ? `${fmt(t.up)} ${MINUS} ${fmt(n)} = ${fmt(t.miss)}` : `${fmt(n)} ${MINUS} ${fmt(t.down)} = ${fmt(t.miss)}` });
  out.push({ t: 'p', text: `So ${fmt(t.to)} is ${fmt(t.miss)} ${t.way === 'up' ? 'more' : 'less'} than the real number.` });
  const nn = nines(t);
  if (t.to === 0) out.push({ t: 'p', text: `It is closer to nothing than to ${fmt(t.up)}. Round it this hard and it disappears.` });
  else if (nn > 1) out.push({ t: 'p', text: 'A place can only hold up to 9, so the 9s tip over like dominoes, each one into the next place.' });
  else if (nn === 1) out.push({ t: 'p', text: 'A place can only hold up to 9, so the 9 tips over into the next place.' });
  else if (digits(t.to) > digits(n)) out.push({ t: 'p', text: `It rounds up to a number with more digits than it began with.` });
  const tw = twice(n, k, rule);
  if (tw.differs) out.push({ t: 'p', text: `Careful. Round it one step at a time (${tw.chain.map(fmt).join(', then ')}) and you end at ${fmt(tw.end)}, which is not the nearest ${name}. Always round from the real number.` });
  out.push({ t: 'fine', text: `Rounding to the nearest ${name} never leaves you more than ${fmt(t.step / 2)} off.` });
  return out;
}

// What happened when the ball was let go on the hills.
function rolled(n, k, rule = 'up') {
  const t = sit(n, k, rule), name = placeName(k);
  if (t.way === 'same') return [{ t: 'big', text: `${fmt(n)} is already in a valley.` }, { t: 'p', text: `It is a round number of ${name}s. Push it up a hill and let go.` }];
  const a = n - t.down, b = t.up - n, out = [{ t: 'big', text: `${fmt(n)} rounds ${t.way} to ${fmt(t.to)}.` }];
  out.push({ t: 'work', text: `${fmt(n)} ${MINUS} ${fmt(t.down)} = ${fmt(a)}` }, { t: 'work', text: `${fmt(t.up)} ${MINUS} ${fmt(n)} = ${fmt(b)}` });
  if (t.tie) out.push({ t: 'p', text: `${fmt(a)} away from both. A tie: it could have rolled either way.` }, { t: 'p', text: rule === 'even' ? `With the computer rule a tie goes to the one with an even number of ${name}s. That is ${fmt(t.to)}.` : `So people agreed on a rule: a tie goes up. That is ${fmt(t.to)}.` });
  else out.push({ t: 'p', text: `${fmt(t.to)} is nearer, so that is the nearest ${name}.` });
  return out;
}

// Ten ties in a row, rounded both ways and added up: why computers share ties out.
function tieSum() {
  const list = Array.from({ length: 10 }, (_, i) => 5 + 10 * i), sum = a => a.reduce((x, y) => x + y, 0);
  const up = list.map(n => sit(n, 1, 'up').to), even = list.map(n => sit(n, 1, 'even').to);
  return { list, real: sum(list), up, upSum: sum(up), even, evenSum: sum(even) };
}

// Real numbers worth rounding. said: the place people round it to when they talk, and what they say.
const REAL = [
  { id: 'moon', chip: 'The Moon', n: 238855, name: 'Miles to the Moon', said: 3, say: 'People say the Moon is about 239,000 miles away. This is where that comes from.' },
  { id: 'sun', chip: 'The Sun', n: 92955807, name: 'Miles to the Sun', said: 6, say: 'People say the Sun is 93 million miles away. They rounded to the nearest million.' },
  { id: 'world', chip: 'Round the Earth', n: 24901, name: 'Miles round the middle of the Earth', said: 3, say: 'People say it is about 25,000 miles round the Earth. Now you know what they left out.' },
  { id: 'light', chip: 'Light in a second', n: 186282, name: 'Miles light goes in a second', said: 3, say: 'People say light goes about 186,000 miles every second.' },
  { id: 'everest', chip: 'Mount Everest', n: 29032, name: 'Feet up Mount Everest', said: 3, say: 'People say Mount Everest is about 29,000 feet high.' },
  { id: 'mile', chip: 'A mile', n: 5280, name: 'Feet in a mile', said: null, say: '' },
  { id: 'day', chip: 'A day', n: 86400, name: 'Seconds in a day', said: null, say: '' },
];

// ----- when the world decides -----
const many = (n, one, lots) => `${fmt(n)} ${n === 1 ? one : lots}`;
// n things in groups of k
function share(n, k) { const full = Math.floor(n / k), left = n % k; return { n, k, full, left, down: full, up: left ? full + 1 : full, near: left * 2 >= k ? full + 1 : full, tie: left > 0 && left * 2 === k }; }
// n friends, k seats in each car, and he says how many cars
function carLine(n, k, cars) {
  const seats = cars * k, head = `${many(cars, 'car holds', 'cars hold')} ${fmt(cars)} × ${fmt(k)} = ${fmt(seats)}.`;
  if (seats < n) return `${head} ${many(n - seats, 'friend is', 'friends are')} still standing in the driveway.`;
  if (seats === n) return `${head} Everyone fits, and every seat is full.`;
  return seats - n >= k ? `${head} Everyone fits, but a whole car is empty.` : `${head} Everyone fits, with ${many(seats - n, 'seat', 'seats')} spare.`;
}
// n cents, stickers at k cents each, and he says how many he can buy
function stickerLine(n, k, count) {
  const cost = count * k, head = `${many(count, 'sticker costs', 'stickers cost')} ${fmt(count)} × ${fmt(k)} = ${many(cost, 'cent', 'cents')}.`;
  if (cost > n) return `${head} You are ${many(cost - n, 'cent', 'cents')} short.`;
  if (cost === n) return `${head} That takes every cent you have.`;
  return n - cost >= k ? `${head} You get ${many(n - cost, 'cent', 'cents')} back, which is enough for another one.` : `${head} You get ${many(n - cost, 'cent', 'cents')} back. Not enough for another one.`;
}
// what the two stories had in common
function bothLines(n, k) {
  const s = share(n, k);
  if (!s.left) return [`${fmt(n)} ÷ ${fmt(k)} = ${fmt(s.full)} exactly. Nothing is left over, so there is nothing to round.`];
  return [`It was the same sum both times: ${fmt(n)} shared into ${fmt(k)}s is ${fmt(s.full)}, with ${fmt(s.left)} left over.`,
    `The cars had to go up to ${fmt(s.up)}. The stickers had to go down to ${fmt(s.down)}.`,
    `The nearest would be ${fmt(s.near)}: ${fmt(s.left)} left over is ${s.tie ? 'exactly half' : s.left * 2 > k ? 'more than half' : 'less than half'} of ${fmt(k)}${s.tie ? ', a tie, and a tie goes up' : ''}.`,
    'The rule finds the nearest. The world decides whether the nearest is any use.'];
}

export { NAMES, REAL, placeName, digits, top, sit, nines, twice, tell, rolled, tieSum, share, carLine, stickerLine, bothLines };

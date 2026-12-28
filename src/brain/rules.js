// Rule-finding: he states a rule ("an odd number plus an odd number is always even") and this hunts for a case
// that breaks it. If it finds one, the rule is broken, and that's the end of it. If it can't, that is still not
// proof, and the page says so: either here's the reason it must always be true, or nobody has one yet.
// Pure functions, checked by tests/rules.mjs.
import { fmt, isPrime, rootOf, collatz, MINUS } from '../core/numbers.js';

const KINDS = {
  any: { name: 'any number', is: () => true },
  even: { name: 'an even number', is: n => n % 2 === 0 },
  odd: { name: 'an odd number', is: n => n % 2 === 1 },
  m3: { name: 'a multiple of 3', is: n => n % 3 === 0, k: 3 },
  m5: { name: 'a multiple of 5', is: n => n % 5 === 0, k: 5 },
  m10: { name: 'a multiple of 10', is: n => n % 10 === 0, k: 10 },
  square: { name: 'a square number', is: n => rootOf(n) > 0 },
  prime: { name: 'a prime number', is: isPrime },
};
const OPS = { '+': { word: 'plus', f: (a, b) => a + b }, [MINUS]: { word: 'take away', f: (a, b) => a - b }, '×': { word: 'times', f: (a, b) => a * b } };
const OUTS = {
  even: { name: 'even', is: KINDS.even.is }, odd: { name: 'odd', is: KINDS.odd.is }, m3: { name: 'a multiple of 3', is: KINDS.m3.is }, m5: { name: 'a multiple of 5', is: KINDS.m5.is }, m10: { name: 'a multiple of 10', is: KINDS.m10.is },
  square: { name: 'a square number', is: KINDS.square.is }, prime: { name: 'a prime number', is: isPrime }, bigger: { name: 'bigger than both', is: (v, a, b) => v > a && v > b },
};
const members = (kind, count) => { const out = []; for (let n = 1; out.length < count; n++) if (KINDS[kind].is(n)) out.push(n); return out; };
const sentence = (A, op, B, C) => `${KINDS[A].name[0].toUpperCase() + KINDS[A].name.slice(1)} ${OPS[op].word} ${KINDS[B].name} is always ${OUTS[C].name}.`;

// Try pairs, smallest first. Gives how many were tried, the first one that breaks the rule (or null), and a few that fit.
function hunt(A, op, B, C, each = 45) {
  const pairs = [];
  for (const a of members(A, each)) for (const b of members(B, each)) if (op !== MINUS || a > b) pairs.push([a, b]);
  pairs.sort((x, y) => (x[0] + x[1]) - (y[0] + y[1]) || x[0] - y[0]);
  const fits = []; let tried = 0;
  for (const [a, b] of pairs) {
    const v = OPS[op].f(a, b); tried++;
    if (!OUTS[C].is(v, a, b)) return { tried, breaks: { a, b, v, text: `${fmt(a)} ${op} ${fmt(b)} = ${fmt(v)}` }, fits };
    if (fits.length < 6) fits.push(`${fmt(a)} ${op} ${fmt(b)} = ${fmt(v)}`);
  }
  return { tried, breaks: null, fits };
}
// For a rule that can't be broken: the reason it must always be true, when there's a simple one. Otherwise null.
function why(A, op, B, C) {
  const par = k => (k === 'even' || k === 'm10' ? 0 : k === 'odd' ? 1 : null), pa = par(A), pb = par(B);
  const mult = (k, by) => !!KINDS[k].k && KINDS[k].k % by === 0, K = { m3: 3, m5: 5, m10: 10 }[C];
  if ((C === 'even' || C === 'odd') && op !== '×' && pa != null && pb != null && (pa + pb) % 2 === (C === 'odd' ? 1 : 0)) {
    if (pa === 0 && pb === 0) return ['An even number is all pairs.', op === '+' ? 'Pairs put with more pairs are still all pairs.' : 'Take some pairs away from pairs, and what\'s left is still all pairs.'];
    if (pa === 1 && pb === 1) return ['An odd number is pairs, with one left over.', op === '+' ? 'Put two odd numbers together and the two leftovers make a pair of their own.' : 'Take one odd number from another and the two leftovers cancel out.'];
    return ['One of them is all pairs. The other has one left over.', 'That leftover has nothing to pair with, so the answer is odd.'];
  }
  if (C === 'even' && op === '×' && (pa === 0 || pb === 0)) return ['An even number is all pairs.', 'Make as many copies of pairs as you like: still all pairs.'];
  if (C === 'odd' && op === '×' && pa === 1 && pb === 1) return ['Picture an odd number of rows, each with an odd number of dots.', 'Pair the dots off along each row: every row has one left over.', 'That makes an odd number of leftovers, so one dot ends up with no partner.'];
  if (K && op !== '×' && mult(A, K) && mult(B, K)) return [`Both are made of groups of ${K}.`, op === '+' ? `Put them together and it's still all groups of ${K}.` : `Take some groups away and what's left is still groups of ${K}.`];
  if (K && op === '×' && (mult(A, K) || mult(B, K))) return [`One of them is made of groups of ${K}.`, `Copy groups of ${K} as many times as you like: still groups of ${K}.`];
  if (C === 'square' && op === '×' && A === 'square' && B === 'square') return ['Say the squares are a × a and b × b.', 'Multiplying can be done in any order, so a × a × b × b is the same as (a × b) × (a × b).', 'That\'s a number times itself: a square.'];
  if (C === 'bigger' && op === '+') return ['Every number here is at least 1.', 'Adding at least 1 to something always makes it bigger.'];
  return null;
}

// Famous statements to put to the test. Each tries its cases in order and says what happened.
//   truth: 'true' (there's a proof), 'false' (it breaks), 'open' (nobody on Earth knows)
const isSumOfTwoPrimes = n => { for (let p = 2; p <= n / 2; p++) if (isPrime(p) && isPrime(n - p)) return [p, n - p]; return null; };
const digitSum = n => String(n).split('').reduce((t, d) => t + Number(d), 0);
const FAMOUS = [
  { id: 'oddsum', say: 'Add up the odd numbers, starting from 1. However many you add, you get a square number.', truth: 'true', cases: 400,
    test: k => { const sum = k * k; return { ok: rootOf(sum) === k, show: k <= 6 ? `${Array.from({ length: k }, (_, i) => 2 * i + 1).join(' + ')} = ${fmt(sum)}` : `The first ${fmt(k)} odd numbers add up to ${fmt(sum)}, which is ${fmt(k)} × ${fmt(k)}` }; },
    why: ['Start with 1 dot. Wrap 3 dots around its corner and you have a 2 by 2 square.', 'Wrap 5 more around that corner: a 3 by 3 square. Then 7 more: 4 by 4.', 'Each wrap is the next odd number, and each one makes the next square.'] },
  { id: 'euler', say: 'Pick any number. Times it by itself, add the number, then add 41. You always get a prime.', truth: 'false', cases: 400, from: 1,
    test: n => { const v = n * n + n + 41; return { ok: isPrime(v), show: `${fmt(n)} × ${fmt(n)} + ${fmt(n)} + 41 = ${fmt(v)}`, broke: `${fmt(v)} = 41 × 41` }; },
    after: 'It works 39 times in a row, and then it doesn\'t. That\'s why trying lots of cases is never the same as proof.' },
  { id: 'oddprime', say: 'Every odd number bigger than 1 is prime.', truth: 'false', cases: 400,
    test: k => { const n = 2 * k + 1; return { ok: isPrime(n), show: `${fmt(n)} is prime`, broke: `${fmt(n)} = 3 × ${fmt(n / 3)}` }; }, after: '3, 5 and 7 make it look true. 9 gives it away.' },
  { id: 'mersenne', say: 'Take a prime number of 2s and multiply them together. Take away 1. You always get a prime.', truth: 'false', cases: 12,
    test: k => { const p = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37][k - 1], v = 2 ** p - 1; return { ok: isPrime(v), show: `${p} twos multiplied make ${fmt(2 ** p)}. Take away 1: ${fmt(v)}`, broke: `${fmt(v)} = 23 × 89` }; },
    after: 'It works for 2, 3, 5 and 7 twos, then breaks at 11. The ones that do work are called Mersenne primes, and the biggest primes ever found are this kind.' },
  { id: 'six', say: 'Every prime number bigger than 3 sits right next to a multiple of 6.', truth: 'true', cases: 600,
    test: k => { let p = 5, i = 0; for (;; p++) if (isPrime(p) && ++i === k) break; const m = (p + 1) % 6 === 0 ? p + 1 : p - 1; return { ok: m % 6 === 0, show: `${fmt(p)} is next to ${fmt(m)}, which is 6 × ${fmt(m / 6)}` }; },
    why: ['Look at any 6 numbers in a row, starting from a multiple of 6.', 'The multiple of 6, and the ones 2 and 4 after it, are even. The one 3 after it splits into 3s.', 'That leaves only the number just after and the number just before the next multiple of 6. A prime has to be one of those.'] },
  { id: 'ends', say: 'A square number never ends in 2, 3, 7 or 8.', truth: 'true', cases: 1000,
    test: n => { const v = n * n; return { ok: ![2, 3, 7, 8].includes(v % 10), show: `${fmt(n)} × ${fmt(n)} = ${fmt(v)}` }; },
    why: ['Only the last digit of a number decides the last digit of its square.', 'So there are just 10 cases to check: 0, 1, 4, 9, 16, 25, 36, 49, 64, 81.', 'Their last digits are 0, 1, 4, 9, 6, 5, 6, 9, 4, 1. No 2, 3, 7 or 8 anywhere.'] },
  { id: 'nines', say: 'Add up the digits of any multiple of 9. The answer is a multiple of 9 too.', truth: 'true', cases: 1000,
    test: k => { const n = 9 * k, d = digitSum(n); return { ok: d % 9 === 0, show: `${fmt(n)}: ${String(n).split('').join(' + ')} = ${d}` }; },
    why: ['10 is 9 + 1. 100 is 99 + 1. 1,000 is 999 + 1.', 'So each digit stands for some nines, plus itself left over.', 'Take all the nines away and the digits are what\'s left. If the whole number was nines, the leftovers must be too.'] },
  { id: 'goldbach', say: 'Every even number bigger than 2 is two prime numbers added together.', truth: 'open', cases: 3000,
    test: k => { const n = 2 * k + 2, p = isSumOfTwoPrimes(n); return { ok: !!p, show: p ? `${fmt(n)} = ${fmt(p[0])} + ${fmt(p[1])}` : `${fmt(n)}` }; },
    after: 'This is Goldbach\'s puzzle, from the year 1742. Computers have checked it past 4,000,000,000,000,000,000. Nobody on Earth has proved it, and nobody has broken it.' },
  { id: 'collatz', say: 'Start at any number. If it\'s even, halve it. If it\'s odd, triple it and add 1. Keep going and you always reach 1.', truth: 'open', cases: 3000,
    test: n => { const path = collatz(n, 5000); return { ok: path[path.length - 1] === 1, show: `${fmt(n)} reaches 1 in ${fmt(path.length - 1)} steps` }; },
    after: 'The hailstone puzzle. Every number anyone has tried comes down to 1, and nobody on Earth can prove it always will.' },
];
// run one famous statement: how many cases held, and the first that broke (or null)
function tryFamous(f) {
  const shown = [];
  for (let k = f.from || 1, n = 0; n < f.cases; k++, n++) {
    const r = f.test(k);
    if (!r.ok) return { tried: n + 1, breaks: r, shown };
    if (shown.length < 6 || n === f.cases - 1) shown.push(r.show);
  }
  return { tried: f.cases, breaks: null, shown };
}
export { KINDS, OPS, OUTS, members, sentence, hunt, why, FAMOUS, tryFamous };

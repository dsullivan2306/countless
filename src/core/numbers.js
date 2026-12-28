// Numbers: how they're written, said and built. Pure functions, no page, so tests/math.mjs can check every one.
// Whole numbers come in as a Number or a BigInt; anything that can get huge (seconds in a billion years) stays a BigInt.

const big = n => (typeof n === 'bigint' ? n : BigInt(Math.round(n)));
const MINUS = '−';

// 220752000 -> "220,752,000"
function fmt(n) {
  const b = big(n), neg = b < 0n;
  return (neg ? MINUS : '') + (neg ? -b : b).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];

function under1000(n) {
  const out = [];
  if (n >= 100) { out.push(ONES[Math.floor(n / 100)] + ' hundred'); n %= 100; }
  if (n >= 20) out.push(TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
  else if (n > 0) out.push(ONES[n]);
  return out.join(' ');
}

// 220752000 -> "two hundred twenty million, seven hundred fifty-two thousand". Past the decillions there's no everyday
// name, so it gives null and the page shows the digits alone.
function words(n) {
  let b = big(n);
  if (b === 0n) return 'zero';
  const neg = b < 0n; if (neg) b = -b;
  const groups = [];
  while (b > 0n) { groups.push(Number(b % 1000n)); b /= 1000n; }
  if (groups.length > SCALES.length) return null;
  const parts = [];
  for (let i = groups.length - 1; i >= 0; i--) if (groups[i]) parts.push(under1000(groups[i]) + (SCALES[i] ? ' ' + SCALES[i] : ''));
  return (neg ? 'negative ' : '') + parts.join(', ');
}

function ordinal(n) {
  const t = n % 100, o = n % 10;
  return fmt(n) + (t >= 11 && t <= 13 ? 'th' : o === 1 ? 'st' : o === 2 ? 'nd' : o === 3 ? 'rd' : 'th');
}

// ---------- what a number is built from (Numbers up to a trillion) ----------
function factorPairs(n) {
  const out = [];
  for (let a = 1; a * a <= n; a++) if (n % a === 0) out.push([a, n / a]);
  return out;
}
const factors = n => { const p = factorPairs(n); return [...p.map(x => x[0]), ...p.map(x => x[1]).reverse()].filter((x, i, a) => a.indexOf(x) === i); };
function primeFactors(n) {
  const out = [];
  for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) while (n % p === 0) { out.push(p); n /= p; }
  if (n > 1) out.push(n);
  return out;
}
const isPrime = n => n >= 2 && primeFactors(n).length === 1;
const rootOf = n => { const r = Math.round(Math.sqrt(n)); return r * r === n ? r : 0; };
const cubeOf = n => { const r = Math.round(Math.cbrt(n)); return r * r * r === n ? r : 0; };
// which triangle is it? 10 = 1 + 2 + 3 + 4, so 4
const triangleOf = n => { const r = rootOf(8 * n + 1); return r && n > 0 ? (r - 1) / 2 : 0; };
const pow2Of = n => { let k = 0, x = 1; while (x < n) { x *= 2; k++; } return x === n ? k : -1; };
const pow10Of = n => { let k = 0, x = 1; while (x < n) { x *= 10; k++; } return x === n ? k : -1; };
// where it sits in 1, 1, 2, 3, 5, 8...: gives the two before it, or null
function fibOf(n) {
  let a = 1, b = 1;
  while (b < n) [a, b] = [b, a + b];
  return b === n && n > 1 ? [b - a, a] : null;
}
const PERFECT = [6, 28, 496, 8128, 33550336, 8589869056];
const isPalindrome = n => { const s = String(n); return s.length > 1 && s === [...s].reverse().join(''); };

function roman(n) {
  if (n < 1 || n > 3999) return null;
  const T = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, r] of T) while (n >= v) { s += r; n -= v; }
  return s;
}

// The hailstone journey: even, halve it; odd, triple it and add 1. Stops at 1.
function collatz(n, cap = 2000) {
  const path = [n];
  while (n !== 1 && path.length < cap) { n = n % 2 === 0 ? n / 2 : 3 * n + 1; path.push(n); }
  return path;
}

// Everything true and interesting about one number, in the order the page shows it.
function kinds(n) {
  const out = [], add = (id, name, say) => out.push({ id, name, say });
  if (n === 0) { add('zero', 'Zero', 'Nothing at all, and still a number. Add it to anything and nothing changes.'); add('even', 'Even', 'Zero splits into two equal halves: nothing and nothing.'); return out; }
  if (n % 2 === 0) add('even', 'Even', `It splits into two equal halves: ${fmt(n / 2)} and ${fmt(n / 2)}.`);
  else add('odd', 'Odd', n === 1 ? 'Split it in two and it won\'t go evenly.' : `Split it in two and one is left over: ${fmt((n - 1) / 2)}, ${fmt((n - 1) / 2)} and 1.`);
  if (n === 1) add('unit', 'Neither prime nor composite', 'One is the only number like that. Multiply by it and nothing changes.');
  else if (isPrime(n)) add('prime', 'Prime', 'Its dots only fit in one long row. No rectangle works.');
  else add('composite', 'Composite', `It's built by multiplying smaller numbers: ${primeFactors(n).map(fmt).join(' × ')}.`);
  const r = rootOf(n); if (r > 1) add('square', 'Square', `${fmt(r)} rows of ${fmt(r)} make a perfect square.`);
  const c = cubeOf(n); if (c > 1) add('cube', 'Cube', `${fmt(c)} × ${fmt(c)} × ${fmt(c)}: a block ${fmt(c)} wide, ${fmt(c)} deep and ${fmt(c)} tall.`);
  const t = triangleOf(n); if (t > 1) add('triangle', 'Triangle number', t <= 6 ? `${Array.from({ length: t }, (_, i) => i + 1).join(' + ')} stacks into a triangle.` : `1 + 2 + 3 and so on up to ${fmt(t)} stacks into a triangle.`);
  const p2 = pow2Of(n); if (p2 > 0) add('pow2', 'Power of two', p2 === 1 ? 'Start at 1 and double once.' : `Start at 1 and double ${p2} times.`);
  const p10 = pow10Of(n); if (p10 > 0) add('pow10', 'Power of ten', `A 1 with ${p10 === 1 ? 'one zero' : p10 + ' zeros'}.`);
  const f = fibOf(n); if (f) add('fib', 'Fibonacci number', `Add the two before it: ${fmt(f[0])} + ${fmt(f[1])}.`);
  if (PERFECT.includes(n)) { const fs = factors(n).slice(0, -1); add('perfect', 'Perfect', `Add its smaller factors and you get the number itself: ${fs.map(fmt).join(' + ')}. Perfect numbers are very rare.`); }
  if (isPalindrome(n)) add('palindrome', 'Palindrome', 'It reads the same forwards and backwards.');
  return out;
}

// ---------- showing how a sum is done, the way you'd do it in your head ----------
// Every line with an equals sign is true arithmetic; tests/math.mjs finds each one and checks it.
const places = n => { const out = []; let p = 1; while (n > 0) { const d = n % 10; if (d) out.unshift(d * p); n = Math.floor(n / 10); p *= 10; } return out; };

function explainAdd(a, b) {
  const sum = a + b, [x, y] = a >= b ? [a, b] : [b, a];
  if (y === 0) return [`${fmt(x)} + 0 = ${fmt(x)}`];
  if (x < 10) {
    if (sum <= 10 || x === y) return [`${x} + ${y} = ${sum}`];
    const need = 10 - x;
    return [`${x} + ${need} = 10`, `10 + ${y - need} = ${sum}`];
  }
  if (y < 10) {
    const ones = x % 10;
    if (ones + y < 10) return ones ? [`${ones} + ${y} = ${ones + y}`, `${fmt(x - ones)} + ${ones + y} = ${fmt(sum)}`] : [`${fmt(x)} + ${y} = ${fmt(sum)}`];
    const need = 10 - ones;
    return need === y ? [`${fmt(x)} + ${y} = ${fmt(sum)}`] : [`${fmt(x)} + ${need} = ${fmt(x + need)}`, `${fmt(x + need)} + ${y - need} = ${fmt(sum)}`];
  }
  // same-size pieces together: hundreds with hundreds, tens with tens, ones with ones
  const lines = [], totals = [];
  for (let p = 10 ** (String(x).length - 1); p >= 1; p /= 10) {
    const da = Math.floor(a / p) % 10 * p, db = Math.floor(b / p) % 10 * p;
    if (da && db) { lines.push(`${fmt(da)} + ${fmt(db)} = ${fmt(da + db)}`); totals.push(da + db); } else if (da + db) totals.push(da + db);
  }
  if (totals.length > 1) lines.push(`${totals.map(fmt).join(' + ')} = ${fmt(sum)}`);
  return lines.length ? lines : [`${fmt(a)} + ${fmt(b)} = ${fmt(sum)}`];
}

function explainSub(a, b) {
  const d = a - b;
  if (b === 0 || a < 10 && d >= 0) return [`${a} ${MINUS} ${b} = ${d}`];
  if (d < 0) return a === 0 ? [`0 ${MINUS} ${fmt(b)} = ${fmt(d)}`] : [`${fmt(a)} ${MINUS} ${fmt(a)} = 0`, `0 ${MINUS} ${fmt(b - a)} = ${fmt(d)}`];
  // close together: count up from the smaller one
  if (d <= 9 && b >= 10) {
    const next = Math.ceil((b + 1) / 10) * 10;
    if (d === 0) return [`${fmt(a)} ${MINUS} ${fmt(b)} = 0`];
    return next < a && next > b ? [`${fmt(b)} + ${next - b} = ${fmt(next)}`, `${fmt(next)} + ${a - next} = ${fmt(a)}`, `${next - b} + ${a - next} = ${d}`] : [`${fmt(b)} + ${d} = ${fmt(a)}`, `So ${fmt(a)} ${MINUS} ${fmt(b)} = ${d}`];
  }
  if (a < 20) { const down = a - 10; return down && b > down ? [`${a} ${MINUS} ${down} = 10`, `10 ${MINUS} ${b - down} = ${d}`] : [`${a} ${MINUS} ${b} = ${d}`]; }
  // take it away a piece at a time, biggest piece first
  const lines = []; let cur = a;
  for (const p of places(b)) { lines.push(`${fmt(cur)} ${MINUS} ${fmt(p)} = ${fmt(cur - p)}`); cur -= p; }
  return lines;
}

// how a times splits into easy pieces: 7 × 365 is 7 × 300, 7 × 60 and 7 × 5
function splitMul(a, b) {
  const [keep, cut] = (a < 10 || (b >= 10 && String(a).replace(/0/g, '').length <= String(b).replace(/0/g, '').length && b > a)) ? [a, b] : [b, a];
  const parts = places(cut).map(p => ({ a: keep, b: p, v: keep * p }));
  return { keep, cut, parts };
}
function explainMul(a, b) {
  const p = a * b, lo = Math.min(a, b), hi = Math.max(a, b);
  if (lo <= 1 || hi <= 5 || (hi <= 10 && lo <= 2) || hi === 10) return [`${fmt(a)} × ${fmt(b)} = ${fmt(p)}`];
  if (hi < 10) {
    if (hi === 9) return [`${lo} × 10 = ${lo * 10}`, `${lo * 10} ${MINUS} ${lo} = ${p}`];
    return [`${lo} × 5 = ${lo * 5}`, `${lo} × ${hi - 5} = ${lo * (hi - 5)}`, `${lo * 5} + ${lo * (hi - 5)} = ${p}`];
  }
  const { parts } = splitMul(a, b);
  if (parts.length < 2) return [`${fmt(a)} × ${fmt(b)} = ${fmt(p)}`];
  return [...parts.map(x => `${fmt(x.a)} × ${fmt(x.b)} = ${fmt(x.v)}`), `${parts.map(x => fmt(x.v)).join(' + ')} = ${fmt(p)}`];
}
function explainDiv(a, b) {
  const q = Math.floor(a / b), r = a - q * b;
  return r ? [`${fmt(b)} × ${fmt(q)} = ${fmt(b * q)}`, `${fmt(a)} ${MINUS} ${fmt(b * q)} = ${fmt(r)}`] : [`${fmt(b)} × ${fmt(q)} = ${fmt(a)}`];
}

export { MINUS, big, fmt, words, ordinal, factorPairs, factors, primeFactors, isPrime, rootOf, cubeOf, triangleOf, pow2Of, pow10Of, fibOf, PERFECT, isPalindrome, roman, collatz, kinds, places, explainAdd, explainSub, splitMul, explainMul, explainDiv };

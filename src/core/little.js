// The littlest number: there isn't one. Pure; the views are in pages/little.js, inside Parts.
// It began with his own question (2027-01-01), "What is the littlest number?", and two things Dad told him:
//   Cut a distance in half, and in half again, and you never reach 0, because there is always half of what is
//   left. That is Zeno's paradox (the one called the Dichotomy): to arrive you must first get halfway, and then
//   halfway again, so how does anything arrive? The answer took about 2,000 years: hops without end can add up to
//   something that ends. 1/2 + 1/4 + 1/8 + ... is exactly 1, and if each hop takes half as long as the last, all
//   of them together take 2 seconds.
//   And decimals: each digit after the point counts pieces 10 times smaller than the digit before it, and you can
//   always write one more digit. How many digits there are says how small a piece you are counting with.
// The two meet: 1/2, 1/4, 1/8 written as decimals are 0.5, 0.25, 0.125: every halving adds exactly one digit.
// Everything is exact (BigInt), and every sentence the page shows is made here so the tests can read it back.
import { fmt } from './numbers.js';
import { THINGS, tens } from './scale.js';

// ----- real things, to say how small a length has become -----
const NOUN = { bus: 'a school bus', you: 'you', hand: 'your hand', nail: 'your fingernail', sand: 'a grain of sand', hair: 'the width of a hair', cell: 'a skin cell', bacterium: 'a bacterium', virus: 'a flu virus', dna: 'the width of DNA', atom: 'an atom', nucleus: 'the middle of an atom', proton: 'a proton' };
const SIZES = THINGS.filter(t => NOUN[t.id]).map(t => ({ id: t.id, size: t.size, noun: NOUN[t.id] })).sort((a, b) => a.size - b.size);
// a length in meters, said against real things: "about as big as your fingernail", "smaller than a grain of sand, but bigger than the width of a hair"
function against(m) {
  const near = SIZES.find(t => m / t.size < 1.5 && t.size / m < 1.5); if (near) return `about as big as ${near.noun}`;
  const above = SIZES.find(t => t.size > m), below = [...SIZES].reverse().find(t => t.size < m);
  return !below ? `smaller than ${SIZES[0].noun}` : !above ? `bigger than ${below.noun}` : `smaller than ${above.noun}, but bigger than ${below.noun}`;
}

// ----- halfway, for ever -----
const MAX_HOPS = 64, WHOLE_FEET = 16, FOOT = 0.3048;
const two = n => 2n ** BigInt(n);
const trim = s => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);
// what is left after n hops, as a share of the whole way: 1 / 2^n, which is 5^n with the point moved n places
const leftDec = n => (n === 0 ? '1' : '0.' + String(5n ** BigInt(n)).padStart(n, '0'));
const goneDec = n => (n === 0 ? '0' : '0.' + String(10n ** BigInt(n) - 5n ** BigInt(n)).padStart(n, '0'));
// seconds used by n hops when each takes half as long as the one before, starting at 1 second: 2 − 2/2^n
function halfTime(n) { if (n === 0) return '0'; const v = 2n * (10n ** BigInt(n) - 5n ** BigInt(n)), p = 10n ** BigInt(n); return trim(`${v / p}.${String(v % p).padStart(n, '0')}`); }
// the gap in feet and inches, while that is a tidy thing to say
const gapSay = n => (n <= 3 ? `${WHOLE_FEET >> n} feet` : n === 4 ? '1 foot' : n === 5 ? '6 inches' : n === 6 ? '3 inches' : n === 7 ? 'an inch and a half' : n === 8 ? 'three quarters of an inch' : null);
const gapMeters = n => WHOLE_FEET * FOOT / 2 ** n;
const sumSay = n => `${Array.from({ length: n }, (_, i) => `1/${fmt(two(i + 1))}`).join(' + ')} = ${fmt(two(n) - 1n)}/${fmt(two(n))}`;
const many = (n, one, lots) => `${fmt(n)} ${n === 1 ? one : lots}`;
// pace: 'same' (every hop takes 1 second) or 'half' (each takes half as long as the one before)
function hopLines(n, pace = 'same') {
  if (n === 0) return [{ t: 'big', text: `The pond is ${WHOLE_FEET} feet away.` }, { t: 'p', text: 'Every hop takes you exactly half of the way that is left. How many hops until you are in the water?' }];
  const out = [{ t: 'big', text: `${many(n, 'hop', 'hops')}. Left to go: 1/${fmt(two(n))} of the way.` }];
  out.push({ t: 'p', text: gapSay(n) ? `That is ${gapSay(n)} of dry ground.` : gapMeters(n) < SIZES[0].size ? `What is left is smaller than ${SIZES[0].noun}. No real frog could hop this little. The number does not mind.` : `What is left is ${against(gapMeters(n))}.` });
  out.push({ t: 'p', text: `As a decimal, what is left is ${leftDec(n)} of the way: ${many(n, 'digit', 'digits')} after the point. Every hop adds one more digit.` });
  if (n >= 2 && n <= 6) out.push({ t: 'work', text: sumSay(n) });
  out.push({ t: 'p', text: pace === 'half' ? (n === 1 ? 'The first hop takes 1 second, and each hop after it takes half as long as the one before.' : `Each hop took half as long as the one before, so all ${fmt(n)} took ${halfTime(n)} seconds. However many you make, it will never be more than 2 seconds.`)
    : `If every hop takes 1 second, that is ${many(n, 'second', 'seconds')} so far, and you are still not there.` });
  if (n >= MAX_HOPS) out.push({ t: 'p', text: `This page stops counting here, at ${MAX_HOPS} hops. You never have to: there is always half of what is left.` });
  return out;
}
const arrivedLines = () => [{ t: 'big', text: 'You are in the pond. It took 2 seconds.' },
  { t: 'p', text: 'Hop after hop after hop, without end. But each one was quicker than the last, and all of them together fit inside 2 seconds.' },
  { t: 'work', text: '1/2 + 1/4 + 1/8 + 1/16 + ... = 1' }, { t: 'p', text: 'Keep adding half of what is left, for ever, and it comes to exactly 1: the whole way.' },
  { t: 'p', text: 'It took people about 2,000 years to find that answer to Zeno. Hops without end can still add up to something that ends.' }];

// ----- zoom in: decimals, a digit at a time -----
const MAX_DIGITS = 27;                                            // down to octillionths
const placeName = n => tens(-n).replace(/^an? /, '');            // 'tenth', 'hundredth', 'ten-thousandth'
const piece = n => (n === 0 ? '1' : '0.' + '0'.repeat(n - 1) + '1');   // how wide the piece he is looking at is
const numberOf = digits => (digits.length ? '0.' + digits.join('') : '0');
// the number at the right-hand end of the piece he is looking at
function nextOf(digits) { const n = digits.length; if (!n) return '1'; const v = BigInt(digits.join('')) + 1n, p = 10n ** BigInt(n); return trim(`${v / p}.${String(v % p).padStart(n, '0')}`); }
function zoomLines(digits) {
  const n = digits.length;
  if (n === 0) return [{ t: 'big', text: 'The line from 0 to 1, cut into 10 pieces.' }, { t: 'p', text: 'Each piece is a tenth: 0.1. Tap any piece to zoom in on it.' }];
  const name = placeName(n), out = [{ t: 'big', text: `You are at ${numberOf(digits)}.` }];
  out.push({ t: 'p', text: `The piece you are looking at is one ${name} wide: ${piece(n)}.` });
  out.push({ t: 'p', text: n === 1 ? 'One digit after the point. The first digit counts tenths.' : `${fmt(n)} digits after the point. Each digit counts pieces 10 times smaller than the digit before it. The last one, ${digits[n - 1]}, counts ${name}s.` });
  if (n >= 2 && n <= 9) out.push({ t: 'work', text: `${Array(n).fill('10').join(' × ')} = ${fmt(10 ** n)}` });
  out.push({ t: 'p', text: `It takes ${n <= 9 ? fmt(10 ** n) : tens(n)} pieces this size to make 1.` });
  out.push({ t: 'p', text: 10 ** -n < SIZES[0].size / 10 ? `If the whole line were 1 meter long, this piece would be far smaller than ${SIZES[0].noun}. Nothing that small has ever had its size measured. The number is still here.` : `If the whole line were 1 meter long, this piece would be ${against(10 ** -n)}.` });
  if (digits.every(d => d === 0)) out.push({ t: 'p', text: `Is ${piece(n)} the littlest number? Tap the first piece again and see.` });
  if (n >= 3) out.push({ t: 'p', text: 'There is no littlest number. Whatever piece you are looking at can be cut into 10 again.' });
  if (n >= MAX_DIGITS) out.push({ t: 'fine', text: 'This page stops zooming here. The line does not.' });
  return out;
}

export { NOUN, SIZES, against, MAX_HOPS, WHOLE_FEET, FOOT, two, leftDec, goneDec, halfTime, gapSay, gapMeters, sumSay, hopLines, arrivedLines, MAX_DIGITS, placeName, piece, numberOf, nextOf, zoomLines };

// For real: things to go and do away from the iPad, each one bringing a number back. The number he finds is his
// own, and Countless does something true with it. Pure functions, checked by tests/more.mjs.
//   work(n, ctx) -> { lines: what his number means, ask: a question to hand to the machine (or null) }
//   ctx: { year, guess } (guess is what he said before he went and looked, if he made one)
import { fmt, MINUS } from './numbers.js';
import { spread, UNITS } from './units.js';
import { cash, fewest } from './money.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const span = (n, unit) => spread(n, unit).filter(x => x.v > 0n).map(x => `${fmt(x.v)} ${x.v === 1n ? UNITS[x.unit].one : UNITS[x.unit].many}`).join(', ').replace(/, ([^,]*)$/, ' and $1');
const MISSIONS = [
  { id: 'steps', title: 'Steps to the door', does: 'Count your steps from your bed to the front door.', unit: 'steps', min: 1, max: 2000, guess: true,
    work: n => ({ lines: [`There and back: ${fmt(n)} × 2 = ${fmt(n * 2)} steps.`, `Once every day for a year: ${fmt(n * 2)} × 365 = ${fmt(n * 730)} steps.`], ask: `${n * 2} × 365` }) },
  { id: 'pulse', title: 'Your heartbeat', does: 'Sit still. Find your pulse on your neck or your wrist. Count the beats for one whole minute, while someone watches the clock.', unit: 'beats', min: 30, max: 220, guess: true,
    work: n => ({ lines: [`In an hour: ${fmt(n)} × 60 = ${fmt(n * 60)} beats.`, `In a day: ${fmt(n * 60)} × 24 = ${fmt(n * 1440)} beats.`, 'Your heart does all of that without being asked, even while you sleep.'], ask: `${n * 1440} × 365` }) },
  { id: 'teeth', title: 'Brushing time', does: 'Time how long you brush your teeth, in seconds.', unit: 'seconds', min: 5, max: 900, guess: true,
    work: n => ({ lines: [`Morning and night: ${fmt(n)} × 2 = ${fmt(n * 2)} seconds a day.`, `In a year: ${fmt(n * 2)} × 365 = ${fmt(n * 730)} seconds.`, `That's ${span(n * 730, 'second')} of brushing every year.`], ask: `how long is ${n * 730} seconds` }) },
  { id: 'stairs', title: 'Stairs', does: 'Count the stairs in a staircase you know.', unit: 'stairs', min: 1, max: 500, guess: true,
    work: n => ({ lines: [`Up and back down: ${fmt(n)} × 2 = ${fmt(n * 2)} stairs.`, `Five trips a day: ${fmt(n * 2)} × 5 = ${fmt(n * 10)} stairs.`, `In a week: ${fmt(n * 10)} × 7 = ${fmt(n * 70)} stairs.`], ask: `${n * 70} × 52` }) },
  { id: 'coins', title: 'Real coins', does: 'Find some real coins: a jar, a pocket, a piggy bank. Count how many cents they make altogether.', unit: 'cents', min: 1, max: 100000, guess: true,
    work: n => { const q = Math.floor(n / 25), r = n % 25; return { lines: [`That's ${cash(n)}.`, `In quarters: 25 × ${fmt(q)} = ${fmt(q * 25)}${r ? `, with ${r} ${r === 1 ? 'cent' : 'cents'} left over` : ' exactly'}.`, `The fewest coins and bills that could make it: ${fmt(fewest(n).length)}.`], ask: null }; } },
  { id: 'fold', title: 'Three folds', does: 'Fold a sheet of paper in half. Fold it in half again, and once more. Guess how many pieces the folds will make. Then unfold it and count.', unit: 'pieces', min: 1, max: 64, guess: true,
    work: n => ({ lines: ['1 fold makes 2 pieces. Each new fold doubles them.', '2 × 2 = 4, and 4 × 2 = 8.', n === 8 ? 'And 8 is just what you counted.' : `You counted ${fmt(n)}. Three clean folds make 8: have another look at the creases.`, 'A fourth fold would make 8 × 2 = 16.'], ask: '2 to the power of 10' }) },
  { id: 'flips', title: 'Twenty flips', does: 'Flip a coin 20 times. Count how many times it lands heads.', unit: 'heads', min: 0, max: 20, guess: true,
    work: n => ({ lines: [`Tails: 20 ${MINUS} ${n} = ${20 - n}.`, n === 10 ? 'Exactly half. That happens less often than you\'d think.' : `Half of 20 is 10. You were ${Math.abs(n - 10)} away from half.`, 'Even a fair coin hardly ever lands on exactly half. Flip 20 more and see what changes.'], ask: null }) },
  { id: 'born', title: 'A grown-up\'s year', does: 'Ask a grown-up what year they were born.', unit: '', min: 1900, max: 2100, guess: false, plain: true,
    work: (n, c) => ({ lines: n > c.year ? ['That year hasn\'t happened yet. Ask again.'] : [`${c.year} ${MINUS} ${n} = ${c.year - n}`, `They turn ${c.year - n} this year.`, ...(c.birthYear && n < c.birthYear ? [`${c.birthYear} ${MINUS} ${n} = ${c.birthYear - n}`, `They were ${c.birthYear - n} when you were born.`] : [])], ask: `how many years since ${n}` }) },
  { id: 'feet', title: 'Your room in feet', does: 'Measure your room with your own feet: walk across it heel to toe and count.', unit: 'of your feet', min: 1, max: 300, guess: true,
    work: n => { const inches = n * 7, ft = Math.floor(inches / 12), rest = inches % 12; return { lines: ['A grown-up would count fewer, because their foot is longer. That\'s why everyone agreed on one fixed foot: 12 inches.', `If your foot is about 7 inches long: ${fmt(n)} × 7 = ${fmt(inches)} inches.`, `In real feet: 12 × ${fmt(ft)} = ${fmt(ft * 12)}${rest ? `, with ${rest} ${rest === 1 ? 'inch' : 'inches'} left over` : ' exactly'}.`, 'Measure your foot with a ruler to see how close 7 is.'], ask: `how many inches in ${Math.max(1, ft)} feet` }; } },
  { id: 'dozen', title: 'Dozen hunt', does: 'Find something in the kitchen that comes in a dozen. How many are left in it right now?', unit: 'left', min: 0, max: 12, guess: false,
    work: n => { const g = gcd(n, 12) || 12; return { lines: [`12 ${MINUS} ${n} = ${12 - n} have been used.`, n === 0 ? 'None left: time to go shopping.' : n === 12 ? 'A full dozen: 12/12, the whole thing.' : `What's left is ${n}/12 of a dozen${g > 1 ? `, which is the same as ${n / g}/${12 / g}` : ''}.`], ask: null }; } },
  { id: 'minute', title: 'A minute in your head', does: 'Close your eyes and count 60 seconds in your head, while someone times you. How many seconds really went by?', unit: 'seconds', min: 1, max: 600, guess: false,
    work: n => ({ lines: [n === 60 ? 'Exactly 60. That\'s very hard to do.' : n < 60 ? `60 ${MINUS} ${n} = ${60 - n}. You were ${60 - n} ${60 - n === 1 ? 'second' : 'seconds'} fast.` : `${n} ${MINUS} 60 = ${n - 60}. You were ${n - 60} ${n - 60 === 1 ? 'second' : 'seconds'} slow.`, 'Lots of people rush. Saying "one Mississippi, two Mississippi" helps keep a steady beat.'], ask: null }) },
];
// what a guess was worth, said plainly: how far off, never good or bad
function guessLine(guess, n) { if (guess == null) return null; const d = Math.abs(guess - n); return d === 0 ? `You guessed ${fmt(guess)}, and that's exactly what it was.` : `You guessed ${fmt(guess)}. It was ${fmt(n)}: ${fmt(Math.max(guess, n))} ${MINUS} ${fmt(Math.min(guess, n))} = ${fmt(d)} away.`; }
export { MISSIONS, guessLine };

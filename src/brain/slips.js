// Slips: when an answer isn't right, work out what probably happened, so the reply can be about that and not just
// "try again". Each slip has an id (counted on Dad's page) and a line to say. Nothing here says "wrong".
import { MINUS, fmt } from '../core/numbers.js';

const digits = n => String(Math.abs(n)).split('').map(Number).reverse();
// adding each column and forgetting the new ten: 27 + 15 -> 32
const noCarry = (a, b) => { const x = digits(a), y = digits(b); let out = 0; for (let i = Math.max(x.length, y.length) - 1; i >= 0; i--) out = out * 10 + ((x[i] || 0) + (y[i] || 0)) % 10; return out; };
// taking the smaller digit from the bigger one in every column: 52 - 37 -> 25
const flipSub = (a, b) => { const x = digits(a), y = digits(b); let out = 0; for (let i = x.length - 1; i >= 0; i--) out = out * 10 + Math.abs((x[i] || 0) - (y[i] || 0)); return out; };

function diagnose(item, given) {
  const right = item.answer;
  if (item.kind !== 'number' || given === right || !Number.isFinite(given)) return null;
  const op = item.op, d = Math.abs(given - right);
  if (item.neg && given === -right) return { id: 'sign', say: 'Right size. It went past zero, so it needs the minus sign.' };
  if (op) {
    const { t, a, b } = op;
    if (t === '+') {
      if (a >= 10 && b >= 10 && given === noCarry(a, b)) return { id: 'carry', say: `${a % 10} + ${b % 10} makes ${a % 10 + b % 10}. That's a whole new ten to carry over.` };
      if (given === Math.abs(a - b)) return { id: 'op', say: 'That\'s how far apart they are. This one puts them together.' };
      if (given === a * b && a > 2 && b > 2) return { id: 'op', say: `That's ${fmt(a)} × ${fmt(b)}. This one is adding.` };
    }
    if (t === MINUS) {
      if (a >= 10 && b >= 10 && given === flipSub(a, b) && a % 10 < b % 10) return { id: 'borrow', say: `In the ones, ${a % 10} is smaller than ${b % 10}. You need to open up one of the tens.` };
      if (given === a + b) return { id: 'op', say: 'That\'s the two put together. This one asks how much is left.' };
    }
    if (t === '×') {
      if (given === a + b) return { id: 'op', say: `That's ${fmt(a)} + ${fmt(b)}. Times means ${fmt(a)} groups of ${fmt(b)}.` };
      if (given === a * (b + 1)) return { id: 'neighbor', say: `That's ${fmt(a)} × ${fmt(b + 1)}. You want one ${fmt(a)} fewer.` };
      if (given === a * (b - 1)) return { id: 'neighbor', say: `That's ${fmt(a)} × ${fmt(b - 1)}. You want one more ${fmt(a)}.` };
      if (given === (a + 1) * b) return { id: 'neighbor', say: `That's ${fmt(a + 1)} × ${fmt(b)}. You want one ${fmt(b)} fewer.` };
      if (given === (a - 1) * b) return { id: 'neighbor', say: `That's ${fmt(a - 1)} × ${fmt(b)}. You want one more ${fmt(b)}.` };
    }
    if (t === '÷') {
      const rem = a % b;
      if (rem && given === rem) return { id: 'leftover', say: 'That\'s what\'s left over. How many full groups fit first?' };
      if (given === a * b) return { id: 'op', say: 'That\'s times. This one is sharing out.' };
    }
  }
  const g = String(Math.abs(given)), r = String(Math.abs(right));
  if (g.length > 1 && g.length === r.length && [...g].reverse().join('') === r) return { id: 'flip', say: 'Those are the right digits, in the other order.' };
  if (d === 1) return item.fence ? { id: 'fence', say: 'One away. Counting days is slippery: today itself doesn\'t count.' } : { id: 'one', say: 'So close. Just one away.' };
  if (Math.min(Math.abs(given), Math.abs(right)) >= 10 && (given === right * 10 || given * 10 === right || given === right * 100 || given * 100 === right)) return { id: 'zeros', say: 'Right digits. Count the zeros again.' };
  if (d === 10 || d === 100 || d === 1000) return { id: 'place', say: `The ${d === 10 ? 'ones are' : 'last digits are'} right. Look at the ${d === 10 ? 'tens' : d === 100 ? 'hundreds' : 'thousands'} again.` };
  return null;
}
// When there's no name for what happened, the world can still answer: say what his number would have made.
// Only when he's somewhere near, where that's a help and not a puzzle of its own.
function echo(item, given) {
  const op = item.op; if (!op || item.kind !== 'number' || !Number.isFinite(given) || given < 0) return null;
  const { t, a, b } = op, off = Math.abs(given - item.answer);
  if (t === '+' && given > a && off <= Math.max(10, b)) return `${fmt(a)} + ${fmt(given - a)} makes ${fmt(given)}. This one is ${fmt(a)} + ${fmt(b)}.`;
  if (t === MINUS && given < a && off <= Math.max(10, item.answer / 2)) return `Taking away ${fmt(a - given)} would leave ${fmt(given)}. This one takes away ${fmt(b)}.`;
  if (t === '×' && a > 1 && given > 0 && given % a === 0 && Math.abs(given / a - b) <= 3) return `${fmt(given)} is ${fmt(a)} × ${fmt(given / a)}. This one is ${fmt(a)} × ${fmt(b)}.`;
  if (t === '÷' && given > 0 && Math.abs(given - item.answer) <= 3) return `${fmt(given)} groups of ${fmt(b)} would be ${fmt(given * b)}. There are ${fmt(a)} to share.`;
  return null;
}
// A believable other answer, for "Are you sure? Someone else says...": what a well-known slip would have given.
// Only where there is one (a forgotten ten, a smaller-from-bigger, the times fact next door); otherwise null,
// and no challenge is made.
function rival(item) {
  if (item.kind !== 'number' || !item.op) return null;
  const right = item.answer, { t, a, b } = item.op;
  const v = t === '+' && a >= 10 && b >= 10 ? noCarry(a, b) : t === MINUS && a >= 10 && b >= 10 ? flipSub(a, b) : t === '×' && a >= 3 && b >= 3 && a <= 12 && b <= 12 ? a * (b + 1) : null;
  return v == null || v === right || v <= 0 ? null : v;
}
const SLIP_NAMES = { carry: 'Forgetting the new ten when adding', borrow: 'Taking the smaller digit from the bigger one', op: 'Using a different operation', neighbor: 'Landing on the next-door times fact', leftover: 'Giving the leftover instead of the groups', flip: 'Swapping the digits', fence: 'Counting days: off by one', one: 'One away', zeros: 'Losing or gaining a zero', place: 'One place off (tens or hundreds)', sign: 'Forgetting the minus sign' };

export { diagnose, echo, rival, SLIP_NAMES, noCarry, flipSub };

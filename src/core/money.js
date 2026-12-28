// Money: coins and bills as whole cents, so nothing is ever rounded.
const COINS = [
  { id: 'penny', v: 1, name: 'penny', many: 'pennies', r: 19 }, { id: 'nickel', v: 5, name: 'nickel', many: 'nickels', r: 21 }, { id: 'dime', v: 10, name: 'dime', many: 'dimes', r: 18 },
  { id: 'quarter', v: 25, name: 'quarter', many: 'quarters', r: 24 }, { id: 'dollar', v: 100, name: 'dollar', many: 'dollars', bill: true }, { id: 'five', v: 500, name: 'five-dollar bill', many: 'five-dollar bills', bill: true },
];
// 367 -> "$3.67", 67 -> "67¢"
const cash = c => (c < 100 ? `${c}¢` : `$${Math.floor(c / 100).toLocaleString('en-US')}.${String(c % 100).padStart(2, '0')}`);
// the fewest coins and bills that make an amount: always take the biggest that fits (this works for American money)
function fewest(cents) { const out = []; for (const c of [...COINS].reverse()) while (cents >= c.v) { out.push(c.id); cents -= c.v; } return out; }
// how many different ways to make an amount from the given kinds of coin
function ways(cents, values = [1, 5, 10, 25]) { const w = Array(cents + 1).fill(0); w[0] = 1; for (const v of values) for (let a = v; a <= cents; a++) w[a] += w[a - v]; return w[cents]; }
const total = ids => ids.reduce((t, id) => t + COINS.find(c => c.id === id).v, 0);
export { COINS, cash, fewest, ways, total };

// Chance: the bean machine. A ball falls through rows of pegs, and at every peg it goes left or right, like a coin
// flip. Where it lands is just how many times it went right. There's only one way to land at the very edge (the
// same way every time) and lots of ways to land near the middle, so the middle fills up. The numbers of ways are
// the rows of the number triangle (Pascal's triangle), where each number is the two above it added together.
function triangle(rows) { const out = [[1]]; for (let r = 1; r <= rows; r++) { const up = out[r - 1]; out.push(Array.from({ length: r + 1 }, (_, i) => (up[i - 1] || 0) + (up[i] || 0))); } return out; }
const ways = rows => triangle(rows)[rows];
// one ball's trip: a list of 0 (left) and 1 (right), one for each row
const trip = (rows, rng = Math.random) => Array.from({ length: rows }, () => (rng() < 0.5 ? 0 : 1));
const binOf = path => path.reduce((a, b) => a + b, 0);
// Two dice, a dark one and a white one. Each can land 6 ways, so together they can land 6 × 6 = 36 ways. A dark 1 with
// a white 6 is a different way from a dark 6 with a white 1. Only one way adds up to 2, and six ways add up to 7.
const SIDES = 6;
const roll = (rng = Math.random) => 1 + Math.floor(rng() * SIDES);
// every way two dice can add up to a total: [dark, white]
const pairsFor = total => { const out = []; for (let a = 1; a <= SIDES; a++) { const b = total - a; if (b >= 1 && b <= SIDES) out.push([a, b]); } return out; };
const diceWays = () => Array.from({ length: 2 * SIDES + 1 }, (_, total) => pairsFor(total).length);   // diceWays()[7] is 6
export { triangle, ways, trip, binOf, SIDES, roll, pairsFor, diceWays };

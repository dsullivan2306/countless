// Blocks: any number, built. One small cube is 1. Ten in a line make a rod, ten rods make a flat, ten flats make a
// big cube: a thousand. And then it starts again: that big cube is the "one" of the thousands, ten of them make a
// rod of ten thousand, and so on up to billions. This file only works out where every piece goes (so it can be
// tested); pages/blocks.js draws them.
//   layout(n) -> { boxes, groups, levels, width }
//     boxes: one per drawn cube: { L, i, x, y, z, s }. L is the level (0: ones, 1: thousands, 2: millions,
//            3: billions), i is its number within the level, s is how long its side is (10 for a thousand-cube).
//     groups: one per digit that isn't zero: { k (the place, as a power of ten), digit, min, max }.
const MAX = 9999999999;
const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands', 'millions', 'ten-millions', 'hundred-millions', 'billions'];
const PLACE1 = ['one', 'ten', 'hundred', 'thousand', 'ten-thousand', 'hundred-thousand', 'million', 'ten-million', 'hundred-million', 'billion'];
const GAP = 0.35, PAD = 2.5;
// where cube number i sits when a whole level is gathered into one solid 10 by 10 by 10 block
const gathered = (L, originX, i) => { const u = 10 ** L; return { x: originX + (i % 10 + 0.5) * u, y: (Math.floor(i / 100) + 0.5) * u, z: (Math.floor(i / 10) % 10 - 4.5) * u }; };

function layout(n) {
  const digits = String(Math.max(0, Math.min(MAX, Math.floor(n)))).split('').reverse().map(Number), top = Math.floor((digits.length - 1) / 3);
  const boxes = [], groups = [], levels = []; let x = 0;
  for (let L = top; L >= 0; L--) {
    const u = 10 ** L, ones = digits[3 * L] || 0, tens = digits[3 * L + 1] || 0, hundreds = digits[3 * L + 2] || 0, step = (1 + GAP) * u; let i = 0;
    levels[L] = { origin: x, count: hundreds * 100 + tens * 10 + ones };
    if (hundreds) {   // flats: ten by ten, stacked up
      for (let f = 0; f < hundreds; f++) for (let j = 0; j < 100; j++) boxes.push({ L, i: i++, s: u, x: x + (j % 10 + 0.5) * u, y: f * step + 0.5 * u, z: (Math.floor(j / 10) - 4.5) * u });
      groups.push({ k: 3 * L + 2, digit: hundreds, min: [x, 0, -5 * u], max: [x + 10 * u, (hundreds - 1) * step + u, 5 * u] }); x += 10 * u + PAD * u;
    }
    if (tens) {       // rods: ten in a line, laid side by side
      for (let r = 0; r < tens; r++) for (let j = 0; j < 10; j++) boxes.push({ L, i: i++, s: u, x: x + r * step + 0.5 * u, y: 0.5 * u, z: (j - 4.5) * u });
      groups.push({ k: 3 * L + 1, digit: tens, min: [x, 0, -5 * u], max: [x + (tens - 1) * step + u, u, 5 * u] }); x += (tens - 1) * step + u + PAD * u;
    }
    if (ones) {       // single cubes, in a row
      for (let k = 0; k < ones; k++) boxes.push({ L, i: i++, s: u, x: x + k * step + 0.5 * u, y: 0.5 * u, z: 0 });
      groups.push({ k: 3 * L, digit: ones, min: [x, 0, -0.5 * u], max: [x + (ones - 1) * step + u, u, 0.5 * u] }); x += (ones - 1) * step + u + PAD * u;
    }
  }
  // center the whole thing left to right
  const last = groups[groups.length - 1], width = last ? last.max[0] : 0, shift = -width / 2;
  for (const b of boxes) b.x += shift; for (const g of groups) { g.min[0] += shift; g.max[0] += shift; } for (const l of levels) if (l) l.origin += shift;
  return { boxes, groups, levels, width };
}
// "2 thousands", "1 hundred", "9 ones"
const groupName = g => `${g.digit} ${g.digit === 1 ? PLACE1[g.k] : PLACES[g.k]}`;
// a box of cubes: across by deep by tall, centered, for the times box
function timesBox(a, b, c) { const out = []; let i = 0; for (let y = 0; y < c; y++) for (let z = 0; z < b; z++) for (let x = 0; x < a; x++) out.push({ L: 0, i: i++, s: 1, x: x - (a - 1) / 2, y: y + 0.5, z: z - (b - 1) / 2 }); return out; }
export { MAX, PLACES, PLACE1, layout, gathered, groupName, timesBox };

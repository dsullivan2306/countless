// The market: three true things about money that a shop, a shopper and a saver each find out.
//   The stall: 20 people walk past. Each has a most they would pay for a cup of lemonade: 5 cents for the first,
//   10 for the next, up to a dollar. Everyone whose most is at or above the price buys. So a low price sells many
//   cups for little each, and a high price sells few for a lot each, and somewhere between is the price that keeps
//   the most. (The people are pretend, and the page says so. The sums about them are all true.)
//   The best buy: what one of something costs is the price shared between how many you get.
//   Growing: a bank that adds a tenth every year adds more each year, because there is more to take a tenth of.
// Everything is whole cents.
const CROWD = 20, PRICES = Array.from({ length: 24 }, (_, i) => (i + 1) * 5);     // prices he can set: 5 cents to $1.20
const COSTS = { usual: 20, dear: 40 };                                           // what one cup costs him to make
// the most each passer-by would pay; on a hot day everyone would pay 15 cents more
const crowd = (hot = false) => Array.from({ length: CROWD }, (_, i) => (i + 1) * 5 + (hot ? 15 : 0));
// one day at the stall
function day(price, cost, people) { const sold = people.filter(w => w >= price).length; return { price, cost, sold, takings: sold * price, spent: sold * cost, kept: sold * (price - cost) }; }
// the most that can be kept, and every price that keeps it
function best(cost, people) { const all = PRICES.map(p => day(p, cost, people)), top = Math.max(...all.map(d => d.kept)); return { kept: top, prices: all.filter(d => d.kept === top).map(d => d.price) }; }
// the day's sums, in cents: every line is true
const sums = d => [`${d.sold} × ${d.price} = ${d.takings}`, `${d.sold} × ${d.cost} = ${d.spent}`, d.kept >= 0 ? `${d.takings} − ${d.spent} = ${d.kept}` : `${d.spent} − ${d.takings} = ${-d.kept}`];

// two packs of the same thing: which costs less for each one? Bigger isn't always cheaper.
const GOODS = [['apple', 'apples'], ['egg', 'eggs'], ['pencil', 'pencils'], ['sticker', 'stickers'], ['marble', 'marbles'], ['cookie', 'cookies'], ['balloon', 'balloons'], ['crayon', 'crayons']];
function offers(r, s = 0.5) {
  const ri = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)), good = GOODS[ri(0, GOODS.length - 1)];
  for (;;) {
    const n1 = ri(2, s > 0.6 ? 9 : 5), n2 = ri(2, s > 0.6 ? 12 : 6), e1 = ri(s > 0.6 ? 6 : 2, s > 0.6 ? 25 : 12) * (s > 0.6 ? 1 : 5), e2 = e1 + (r() < 0.5 ? -1 : 1) * (s > 0.6 ? ri(1, 3) : 5);
    if (n1 === n2 || e1 === e2 || e2 < 2) continue;
    const a = { n: n1, each: e1, price: n1 * e1 }, b = { n: n2, each: e2, price: n2 * e2 };
    if (a.price === b.price) continue;
    return { good, a, b, better: e1 < e2 ? 'a' : 'b', lines: [`${a.price} ÷ ${a.n} = ${a.each}`, `${b.price} ÷ ${b.n} = ${b.each}`] };
  }
}

// a year in the bank: it adds a tenth of what's there (to the nearest cent)
const tenth = cents => Math.round(cents / 10);
const grown = (cents, years) => { for (let i = 0; i < years; i++) cents += tenth(cents); return cents; };
// the first year in which the money is at least double what it started as
const doubled = (cents = 1000) => { let y = 0, c = cents; while (c < 2 * cents) { c += tenth(c); y++; } return y; };
export { CROWD, PRICES, COSTS, crowd, day, best, sums, GOODS, offers, tenth, grown, doubled };

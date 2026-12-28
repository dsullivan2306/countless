// Shapes and turns: regular shapes and stars, made by putting n corners evenly round a circle and joining every
// k-th one. The facts here are the true geometry: how far you turn at each corner, and why all the turns of a
// plain shape add up to one full turn. Pure, checked by tests/more.mjs.
const NAMES = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 11: 'hendecagon', 12: 'dodecagon' };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const nth = k => (k === 2 ? '2nd' : k === 3 ? '3rd' : `${k}th`);
// the most you can skip and still get a shape rather than lines straight across
const maxSkip = n => Math.max(1, Math.floor((n - 1) / 2));
function shapeFacts(n, k) {
  const g = gcd(n, k), per = n / g, step = k / g, whole = (360 * k) % n === 0, turn = whole ? 360 * k / n : null, lines = [];
  let name;
  if (k === 1) { name = `A ${NAMES[n]}`; lines.push(`${n} sides and ${n} corners.`); }
  else if (g === 1) { name = `A ${n}-pointed star`; lines.push(`Made by joining every ${nth(k)} corner, all in one go without lifting the pencil.`); }
  else { name = step === 1 ? `${g} ${NAMES[per]}s` : `${g} ${per}-pointed stars`; lines.push(`Joining every ${nth(k)} corner of ${n} doesn't make one shape. It makes ${g}.`, `That's because ${g} fits into both ${k} and ${n}.`); }
  if (g === 1) {
    if (whole) lines.push(`Walk round it, and at every corner you turn ${turn} degrees.`, `${n} × ${turn} = ${360 * k}`, k === 1 ? 'All the turns add up to 360 degrees: exactly one full turn, however many corners there are.' : `That's ${k} full turns: a star makes you spin round ${k} times before you're back where you started.`);
    else lines.push(`Walk round it and all your turns add up to ${360 * k} degrees.`, `${360 * k} doesn't share evenly among ${n} corners, so each turn is a little more than ${Math.floor(360 * k / n)} degrees.`);
    if (k === 1 && whole) lines.push(`The corner itself is 180 − ${turn} = ${180 - turn} degrees.`);
  }
  return { g, per, step, turn, total: 360 * k, name, lines };
}
// the corners, as points round a circle of radius r, the first one at the top
const corners = (n, r) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [r * Math.cos(a), r * Math.sin(a)]; });
// the separate loops the pencil draws: each a list of corner numbers
function loops(n, k) { const g = gcd(n, k), out = []; for (let s = 0; s < g; s++) { const loop = []; for (let i = 0, c = s; i < n / g; i++, c = (c + k) % n) loop.push(c); out.push(loop); } return out; }
export { NAMES, shapeFacts, corners, loops, maxSkip, gcd };

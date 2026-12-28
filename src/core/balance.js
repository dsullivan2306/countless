// Balance: a seesaw with six pegs on each side, one step apart, and blocks that all weigh the same.
//   A stack turns the beam harder the further out it sits: how hard is its blocks times its steps from the middle.
//   (People who build things call that torque.) Add that up for each side. The side with more goes down, and when
//   the two sides come to the same the beam is level, even if the blocks and the pegs are nothing alike.
//   That is the rule of the lever, which Archimedes wrote down more than 2,200 years ago.
// A side is a list of six numbers: how many blocks sit on pegs 1 to 6, counting out from the middle.
const PEGS = 6, HIGH = 5;                     // six pegs a side, and a stack can be five blocks high
const empty = () => Array(PEGS).fill(0);
const turn = side => side.reduce((t, n, i) => t + n * (i + 1), 0);      // how hard a side turns the beam
const count = side => side.reduce((t, n) => t + n, 0);
const lean = (left, right) => Math.sign(turn(right) - turn(left));     // -1 the left goes down, 0 level, 1 the right goes down
// the sum for a side, as he'd write it: "2 × 3 + 1 × 4 = 10"
function sum(side) {
  const parts = side.map((n, i) => (n ? `${n} × ${i + 1}` : null)).filter(Boolean);
  return parts.length ? `${parts.join(' + ')} = ${turn(side)}` : '0';
}
// one way to make `want` with exactly k blocks on a side, or null when there isn't one
function solve(want, k, peg = PEGS, side = empty()) {
  if (peg === 0) return k === 0 && want === 0 ? side : null;
  for (let n = Math.min(HIGH, k, Math.floor(want / peg)); n >= 0; n--) { side[peg - 1] = n; const got = solve(want - n * peg, k - n, peg - 1, side); if (got) return got; }
  side[peg - 1] = 0; return null;
}
// A puzzle: the left side is set, and the right has to be made level with exactly k blocks. k is never the number of
// blocks on the left, so copying the left side is never the answer. s: how solid the idea is, so they grow with him.
function puzzle(r, s = 0.5) {
  const ri = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const left = empty(), d1 = ri(1, PEGS); left[d1 - 1] = ri(1, s > 0.6 ? 4 : 3);
    if (s > 0.6 && r() < 0.6) { let d2 = ri(1, PEGS); while (d2 === d1) d2 = ri(1, PEGS); left[d2 - 1] = ri(1, 3); }
    const want = turn(left), ks = []; for (let k = 1; k <= 6; k++) if (k !== count(left) && solve(want, k)) ks.push(k);
    if (ks.length) return { left, k: ks[Math.floor(r() * ks.length)], want };
  }
}
export { PEGS, HIGH, empty, turn, count, lean, sum, solve, puzzle };

// A tiny test helper: count what passed, print what didn't, and fail the run if anything's wrong.
import { MINUS } from '../src/core/numbers.js';
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; if (fail <= 40) console.log('  FAIL', msg); } };
const eq = (got, want, msg) => ok(String(got) === String(want), `${msg}: got ${got}, wanted ${want}`);
const done = name => { console.log(`${name}: ${pass} checks passed${fail ? ', ' + fail + ' FAILED' : ''}`); if (fail) process.exit(1); };
// a random-number function that gives the same numbers every run
const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Find every "a + b × c = d" inside a line of text and say whether each one is true. Whole numbers, exact division.
const num = s => BigInt(s.replace(/,/g, '').replace(MINUS, '-'));
function sumsIn(line) {
  const out = [], re = /((?:\d[\d,]*)(?:\s*[+−×÷]\s*\d[\d,]*)+)\s*=\s*(−?\d[\d,]*)/g; let m;
  while ((m = re.exec(line))) {
    const tok = m[1].match(/\d[\d,]*|[+−×÷]/g).map(t => (/\d/.test(t) ? num(t) : t)); let bad = false;
    for (let i = 1; i < tok.length;) { if (tok[i] === '×') tok.splice(i - 1, 3, tok[i - 1] * tok[i + 1]); else if (tok[i] === '÷') { if (tok[i + 1] === 0n || tok[i - 1] % tok[i + 1]) bad = true; tok.splice(i - 1, 3, tok[i + 1] ? tok[i - 1] / tok[i + 1] : 0n); } else i += 2; }
    let v = tok[0]; for (let i = 1; i < tok.length; i += 2) v = tok[i] === '+' ? v + tok[i + 1] : v - tok[i + 1];
    out.push({ text: m[0], ok: !bad && v === num(m[2]) });
  }
  return out;
}
const checkSums = (lines, where) => { for (const l of lines) for (const s of sumsIn(l)) ok(s.ok, `${where}: "${s.text}" is not true`); };
export { ok, eq, done, seeded, sumsIn, checkSums };

// Sound and waves: three true rules, in feet, seconds and wobbles a second.
//   A string: make it shorter and it wobbles faster, by exactly as much. Half as long, twice as fast; two thirds as
//   long, one and a half times as fast. Two notes sound sweet together when their wobbles fit in small whole
//   numbers: 2 for every 1, 3 for every 2, 4 for every 3. (The story goes that Pythagoras found this out.)
//   Two notes that are nearly the same throb when played together: one throb a second for each wobble of difference.
//   Sound is slow enough to time: about 1,125 feet every second in ordinary air, so about 5 seconds for a mile.
//   Light is nearly a million times faster, which is why the flash comes first and the thunder after.
const SPEED = 1125, MILE = 5280, LIGHT = 983571056;      // feet a second: sound in air at room warmth, and light
const OPEN = 240;                                          // the whole string wobbles this many times a second
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// the parts of the string he can stop it at: top over bottom of the whole length
const PARTS = [{ top: 1, bottom: 1, name: 'the whole string' }, { top: 3, bottom: 4, name: 'three quarters' }, { top: 2, bottom: 3, name: 'two thirds' }, { top: 1, bottom: 2, name: 'half' }, { top: 1, bottom: 3, name: 'a third' }, { top: 1, bottom: 4, name: 'a quarter' }];
const wobbles = (part, open = OPEN) => open * part.bottom / part.top;                    // shorter by a part, faster by the same part upside down
// how two notes fit: 360 and 240 -> [3, 2]: 3 wobbles of one for every 2 of the other
const fit = (a, b) => { const g = gcd(Math.round(a), Math.round(b)); return [Math.round(a) / g, Math.round(b) / g]; };
const throbs = (a, b) => Math.abs(a - b);                                                  // throbs a second when two notes play together
const wait = feet => feet / SPEED;                                                         // seconds for a sound to arrive
const long = hz => SPEED / hz;                                                             // how long one wobble is in the air, in feet

// ----- The long shout: what if there were air all the way? -----
// Sound needs something to wobble, so it cannot cross space at all. But suppose there were air the whole way, and
// sound kept the speed it has in a room. How long would a shout take from further and further away, and how long
// does the light take? He slides the distance himself, across 16 jumps of ten times, and some places on the way are real.
const TIMES = LIGHT / SPEED;                              // how many times faster light is: about 874,000
const YEAR_S = 365.25 * 86400;
// measured distances. The Moon and the Sun are their averages; the star is Proxima Centauri, 4.2465 years away at the speed of light.
const STOPS = [
  { id: 'room', feet: 15, far: '15 feet', name: 'Across a room' },
  { id: 'field', feet: 300, far: '300 feet', name: 'A football field' },
  { id: 'mile', feet: MILE, far: '1 mile', name: 'A mile' },
  { id: 'volcano', feet: 3000 * MILE, far: 'about 3,000 miles', name: 'The loudest bang' },
  { id: 'world', feet: 24901 * MILE, far: '24,901 miles', name: 'Round the world' },
  { id: 'moon', feet: 238855 * MILE, far: '238,855 miles', name: 'The Moon' },
  { id: 'sun', feet: 92955807 * MILE, far: '92,955,807 miles', name: 'The Sun' },
  { id: 'star', feet: 24.964e12 * MILE, far: 'about 25 trillion miles', name: 'The nearest star' },
];
// the slider: 20 steps for every ten times further, starting at 10 feet. Each real place sits on the step nearest to it.
const stepOf = feet => Math.round(20 * Math.log10(feet / 10)), LAST_STEP = stepOf(STOPS[STOPS.length - 1].feet);
const sig = (x, n) => Number(x.toPrecision(n));
const group = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
function milesSay(mi) { for (const [size, word] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (mi >= size) return `${sig(mi / size, 2)} ${word} miles`; return mi === 1 ? '1 mile' : `${group(mi)} miles`; }
// where the slider is: a real place if it is on one, or else a round distance (two figures, so the sums stay honest)
function reachAt(v) {
  const stop = STOPS.find(x => stepOf(x.feet) === v); if (stop) return { feet: stop.feet, far: stop.far, stop };
  const raw = 10 * 10 ** (v / 20); if (raw < MILE) { const f = sig(raw, 2); return { feet: f, far: `${group(f)} feet`, stop: null }; }
  const mi = sig(raw / MILE, 2); return { feet: mi * MILE, far: milesSay(mi), stop: null };
}
const shout = feet => ({ sound: feet / SPEED, light: feet / LIGHT });      // seconds for each to arrive
const sofar = seconds => seconds * SPEED;                                   // feet a sound has gone after this long
const many = (n, word) => `${group(n)} ${word}${n === 1 ? '' : 's'}`, pair = (a, u, b, w) => many(a, u) + (b ? ' and ' + many(b, w) : '');
// a length of time in words he can read, from billionths of a second to millions of years
function howLong(s) {
  for (const [per, word] of [[1e9, 'billionth'], [1e6, 'millionth'], [1e3, 'thousandth']]) { const n = Math.round(s * per); if (n < 1000) return `${many(Math.max(1, n), word)} of a second`; }
  if (s < 9.95) return `${s.toFixed(1)} seconds`; if (s < 119.5) return many(Math.round(s), 'second');
  const t = Math.round(s); if (t < 2 * 3600) return pair(Math.floor(t / 60), 'minute', t % 60, 'second');
  const m = Math.round(s / 60); if (m < 2 * 1440) return pair(Math.floor(m / 60), 'hour', m % 60, 'minute');
  const hr = Math.round(s / 3600); if (hr < 2 * 8766) return pair(Math.floor(hr / 24), 'day', hr % 24, 'hour');
  if (s >= 1000 * YEAR_S) return `about ${group(sig(s / YEAR_S, 4))} years`;
  let y = Math.floor(s / YEAR_S), d = Math.round((s - y * YEAR_S) / 86400); if (d >= 365) { y++; d = 0; }
  return 'about ' + pair(y, 'year', d, 'day');
}
export { SPEED, MILE, LIGHT, OPEN, PARTS, wobbles, fit, throbs, wait, long, TIMES, YEAR_S, STOPS, LAST_STEP, stepOf, reachAt, shout, sofar, howLong };

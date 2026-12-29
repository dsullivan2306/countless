// The eight planets: where each one really is on any day from 1800 to 2050, the true shape of its lap, how long
// its year is, and how fast it goes. Then two rules about them: one that always works (Kepler's: cube the distance,
// square the year, and they match) and one that worked until it didn't (start at 3 and keep doubling).
// The orbit numbers are the "Keplerian elements" published by NASA's Jet Propulsion Laboratory (Standish, "Approximate
// Positions of the Planets", table 1), which say they hold for 1800 to 2050 and no further; so neither do we.
// tests/more.mjs checks the positions against real line-ups in the sky (oppositions, and Venus and Mercury crossing the Sun).
//   Each row: the value in the year 2000, then how much it changes in a century, for:
//   a (half the long width of the lap, Earth = 1), e (how squashed the lap is), I (its tilt), L (where the planet is),
//   w (which way the lap's near point faces), N (where the lap crosses the Earth's).
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const EL = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
};
// days: one lap round the Sun, measured against the stars. wide: how many Earths would fit across it.
const PLANETS = [
  { id: 'mercury', name: 'Mercury', days: 87.969, wide: 0.383, color: '#a9a39b' },
  { id: 'venus', name: 'Venus', days: 224.701, wide: 0.949, color: '#e6cf9a' },
  { id: 'earth', name: 'Earth', days: 365.256, wide: 1, color: '#4f8fe6' },
  { id: 'mars', name: 'Mars', days: 686.980, wide: 0.532, color: '#d0603c' },
  { id: 'jupiter', name: 'Jupiter', days: 4332.59, wide: 11.21, color: '#d9b48a' },
  { id: 'saturn', name: 'Saturn', days: 10759.22, wide: 9.45, color: '#e3cf9c' },
  { id: 'uranus', name: 'Uranus', days: 30685.4, wide: 4.01, color: '#9fdbe0' },
  { id: 'neptune', name: 'Neptune', days: 60189, wide: 3.88, color: '#5a7fe8' },
];
const planet = id => PLANETS.find(p => p.id === id);
const FIRST = Date.UTC(1800, 0, 1), LAST = Date.UTC(2050, 0, 1), J2000 = Date.UTC(2000, 0, 1, 12);
const MILES = 92955807;   // from the Earth to the Sun, on average, in miles
const YEAR = 365.256;     // the Earth's own lap, in days
// the six numbers for a planet at a moment (ms since 1970, as JavaScript counts time)
function elements(id, ms) { const T = (ms - J2000) / 86400000 / 36525, [v, r] = EL[id]; return v.map((x, i) => x + r[i] * T); }
// Kepler's puzzle: the planet's place on its lap from how much of its year has gone by (it speeds up near the Sun)
function kepler(M, e) { let E = M + e * Math.sin(M); for (let i = 0; i < 12; i++) { const d = (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E)); E += d; if (Math.abs(d) < 1e-10) break; } return E; }
const onLap = (a, e, I, w, N, E) => {
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), cw = Math.cos(w), sw = Math.sin(w), cn = Math.cos(N), sn = Math.sin(N), ci = Math.cos(I), si = Math.sin(I);
  return [(cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y, (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y, sw * si * x + cw * si * y];
};
// where a planet is: [x, y, z] with the Sun at the middle, in Earth-distances. x and y lie in the flat of the Earth's lap; z is up out of it.
function where(id, ms) {
  const [a, e, I, L, lp, ln] = elements(id, ms), M = (((L - lp) % 360 + 540) % 360 - 180) * DEG;
  return onLap(a, e, I * DEG, (lp - ln) * DEG, ln * DEG, kepler(M, e));
}
// the whole lap as n points, for drawing its true shape (the Sun is not at its middle)
function path(id, ms, n = 256) { const [a, e, I, , lp, ln] = elements(id, ms); return Array.from({ length: n }, (_, i) => onLap(a, e, I * DEG, (lp - ln) * DEG, ln * DEG, i / n * TAU)); }
const far = p => Math.hypot(p[0], p[1], p[2]);
const around = p => ((Math.atan2(p[1], p[0]) / DEG) % 360 + 360) % 360;     // how far round the Sun, in degrees
const apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
// nearest and furthest it gets from the Sun
const reach = id => { const [a, e] = EL[id][0]; return { a, near: a * (1 - e), far: a * (1 + e), squash: e }; };
// how fast it goes on average, in miles an hour: once round its lap (an oval, so a touch shorter than a circle) in one of its years
function speed(id) { const { a, squash: e } = reach(id), round = TAU * a * (1 - e * e / 4 - 3 * e ** 4 / 64); return round * MILES / (planet(id).days * 24); }
// which planet is nearest the Earth at a moment, and how far in miles
function nearest(ms) { const e = where('earth', ms); return PLANETS.filter(p => p.id !== 'earth').map(p => ({ id: p.id, name: p.name, miles: apart(where(p.id, ms), e) * MILES })).sort((x, y) => x.miles - y.miles)[0]; }

// ----- Kepler's rule: (how far) × (how far) × (how far) = (its year) × (its year), with the Earth as 1 -----
const yearFor = a => Math.sqrt(a * a * a);            // the year, in ours, of anything going round the Sun this far out
const cubeAndSquare = id => { const a = reach(id).a, t = planet(id).days / YEAR; return { a, t, cube: a * a * a, square: t * t }; };
// a number to 3 figures that matter, written plainly: 0.0580, 3.54, 141, 7,070, 27,200
function three(x) { if (x === 0) return '0'; const p = Math.floor(Math.log10(Math.abs(x))), r = Number(x.toPrecision(3)); return p >= 3 ? Math.round(r).toLocaleString('en-US') : p >= 2 ? String(Math.round(r)) : r.toFixed(Math.max(0, 2 - p)); }

// ----- the doubling rule (Titius 1766, Bode 1772): 0, then 3 and keep doubling; add 4; call the Earth 10 -----
const CERES = 2.77;   // the biggest thing in the belt of small worlds between Mars and Jupiter, found in 1801
const BODE = [['Mercury', 'mercury'], ['Venus', 'venus'], ['Earth', 'earth'], ['Mars', 'mars'], ['Ceres', null], ['Jupiter', 'jupiter'], ['Saturn', 'saturn'], ['Uranus', 'uranus'], ['Neptune', 'neptune']];
function bode() { return BODE.map(([name, id], i) => { const dbl = i === 0 ? 0 : 3 * 2 ** (i - 1), real = (id ? reach(id).a : CERES) * 10; return { name, id, dbl, rule: dbl + 4, real: Math.round(real * 10) / 10 }; }); }

// ----- his age on other planets: how many laps each has made since the day he was born -----
// born and today are day numbers (dates.js serial). next: the day number of his next birthday there.
function ages(born, today) {
  const d = today - born;
  return PLANETS.map(p => { const n = Math.floor((d + 0.5) / p.days), next = born + Math.round((n + 1) * p.days), last = born + Math.round(n * p.days); return { id: p.id, name: p.name, laps: d / p.days, birthdays: n, next, isToday: n >= 1 && last === today, days: p.days }; });
}
export { PLANETS, EL, FIRST, LAST, MILES, YEAR, CERES, planet, elements, kepler, where, path, far, around, apart, reach, speed, nearest, yearFor, cubeAndSquare, three, bode, ages };

// The sky clock: where the Earth is on its yearly lap round the Sun, which way it leans, and how it has turned at a
// given moment. From those come the things he already counts: the length of the day, the seasons, the leap day.
// Pure geometry, checked against the almanac formulas in sun.js by tests/more.mjs.
//   The model's own directions: the Sun sits at the middle. The Earth's lap lies flat (x and z), with y pointing up
//   out of it, toward the north. The Earth goes round, and spins, counterclockwise seen from above the north.
const TILT = 23.44 * Math.PI / 180, TAU = Math.PI * 2;
// How far round its lap the Earth is, counted from the March equinox (about day 80). The lap isn't a perfect circle:
// the Earth is nearest the Sun in early January and goes a little faster then, so the angle runs a couple of
// degrees ahead or behind an even pace. That's what the two small "sin" terms are for.
function lap(dayOfYear) { const g = TAU * (dayOfYear - 3) / 365.25; return TAU * (dayOfYear - 81.28) / 365.25 + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI / 180; }
const earthAt = (a, r = 1) => [r * Math.sin(a), 0, r * Math.cos(a)];
const sunFrom = a => [-Math.sin(a), 0, -Math.cos(a)];            // which way the Sun is, seen from the Earth
const AXIS = [-Math.sin(TILT), Math.cos(TILT), 0];                // the line through the poles: it always points the same way
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
// how far north or south of the equator the Sun stands overhead (in radians): the reason for seasons
const leanToSun = a => Math.asin(dot(AXIS, sunFrom(a)));
// undo the tilt: a direction as the leaning Earth sees it
const tilt = v => [v[0] * Math.cos(TILT) - v[1] * Math.sin(TILT), v[0] * Math.sin(TILT) + v[1] * Math.cos(TILT), v[2]];
const untilt = v => [v[0] * Math.cos(TILT) + v[1] * Math.sin(TILT), -v[0] * Math.sin(TILT) + v[1] * Math.cos(TILT), v[2]];
// how far the Earth has turned on its axis at this moment (utcHours: 0 to 24, clock time in Greenwich)
function spin(a, utcHours) { const s = untilt(sunFrom(a)), sunSide = Math.atan2(-s[2], s[0]), overhead = -15 * (utcHours - 12) * Math.PI / 180; return sunSide - overhead; }
// where a place on the Earth is pointing, out in the model's space (lat and lon in degrees, east positive)
function facing(lat, lon, turn) { const f = lat * Math.PI / 180, l = lon * Math.PI / 180 + turn; return tilt([Math.cos(f) * Math.cos(l), Math.sin(f), -Math.cos(f) * Math.sin(l)]); }
// what part of a place's daily circle is in sunlight, from 0 to 1 (pure geometry: no bending of light by the air)
function litPart(lat, lean) { const x = -Math.tan(lat * Math.PI / 180) * Math.tan(lean); return x >= 1 ? 0 : x <= -1 ? 1 : Math.acos(x) / Math.PI; }
// where the Moon is, seen from the Earth, for a phase from 0 (new) through 0.5 (full) and round again
function moonFrom(a, phase, r = 1) { const s = sunFrom(a), at = Math.atan2(-s[2], s[0]) + TAU * phase; return [r * Math.cos(at), 0, -r * Math.sin(at)]; }
const season = lean => (lean > 0.17 ? 'The north of the Earth is leaning toward the Sun. Up here that means long days, and summer.' : lean < -0.17 ? 'The north of the Earth is leaning away from the Sun. Up here that means short days, and winter.' : 'Neither end of the Earth is leaning toward the Sun just now. Day and night are about the same length everywhere.');
export { TILT, TAU, lap, earthAt, sunFrom, AXIS, leanToSun, spin, facing, litPart, moonFrom, season, dot };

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
export { SPEED, MILE, LIGHT, OPEN, PARTS, wobbles, fit, throbs, wait, long };

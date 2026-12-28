// Motion: how things fall, and how a pendulum swings. The real rules, in feet and seconds.
//   Falling (with no air in the way): after t seconds a dropped thing has fallen half the pull times t times t.
//   On Earth the pull is about 32 feet per second, every second, so that's 16 × t × t feet: 16, 64, 144, 256.
//   The distances are 16 times the square numbers, and each second's own piece is 16 times an odd number:
//   16, 48, 80, 112. (Add up the odd numbers and you get the squares: that is what falling does.)
//   The Moon pulls 6 times more gently, so everything there takes about 2 and a half times as long to fall as far.
const PULL = { earth: 32, moon: 32 / 6 };             // feet per second, gained every second
const fallen = (t, where = 'earth') => PULL[where] / 2 * t * t;
const timeToFall = (feet, where = 'earth') => Math.sqrt(2 * feet / PULL[where]);
const piece = (k, where = 'earth') => fallen(k, where) - fallen(k - 1, where);   // how far it falls during second number k
// A pendulum: the time for one swing across depends on its length and the pull, and on nothing else. Not the weight.
// (This is the rule for gentle swings, which is how clock pendulums swing.)
const swing = (feet, where = 'earth') => Math.PI * Math.sqrt(feet / (where === 'earth' ? 32.17 : 32.17 / 6));
const LENGTHS = [{ feet: 0.815, name: 'about 10 inches' }, { feet: 3.26, name: 'about 39 inches' }, { feet: 13.04, name: 'about 13 feet' }];
export { PULL, fallen, timeToFall, piece, swing, LENGTHS };

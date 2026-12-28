// Big and Small: the sizes of real things, in meters, from a proton to everything we can see, and the words for
// "ten times bigger" and "ten times smaller" done over and over. The picture is always looking at one spot, the tip
// of his own finger: going in, everything is on or inside that fingertip; going out, he is standing on the Earth.
//   Every size here is a measured one, rounded, and the page says "about". Sizes that come in a range (a grain of
//   sand, a cell, a hair) use a middling one. Nothing a sentence says about a size is typed by hand: the numbers in
//   the sentences are worked out from the sizes below, so they can't disagree.
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion'];
const KMIN = -15, KMAX = 27;      // the picture goes from a quadrillionth of a meter tall to an octillion meters tall
// ten, done k times: "a thousand", "ten million"; and below one: "a thousandth", "a ten-millionth"
function tens(k) {
  const g = Math.floor(Math.abs(k) / 3), r = Math.abs(k) % 3;
  if (k >= 0) return g === 0 ? ['one', 'ten', 'a hundred'][r] : `${[/^o/.test(SCALES[g]) ? 'an' : 'a', 'ten', 'a hundred'][r]} ${SCALES[g]}`;
  return g === 0 ? ['', 'a tenth', 'a hundredth'][r] : `${['a ', 'a ten-', 'a hundred-'][r]}${SCALES[g]}th`;
}
// the everyday name for some of the steps
const UNIT = { 3: '1 kilometer', '-2': '1 centimeter', '-3': '1 millimeter', '-6': '1 micrometer', '-9': '1 nanometer' };
// a number to two figures: 8849 -> 8800, 1.2742e7 -> 1.3e7
const two = x => { const p = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
const tidy = n => (n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));
const commas = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
// a count in words a child can read: 27,000 or "30 trillion"
function count(x) { const r = two(x); if (r < 1e6) return r < 10 ? tidy(r) : commas(r); const g = Math.floor(Math.log10(r) / 3 + 1e-9); return `${tidy(r / 10 ** (3 * g))} ${SCALES[g]}`; }
// a length in words: "12 meters", "13 million meters", "2 billionths of a meter"
function meters(x) {
  if (x >= 1) { const c = count(x); return `${c} ${c === '1' ? 'meter' : 'meters'}`; }
  if (x >= 0.01) { const n = tidy(two(x) * 100); return `${n} ${n === '1' ? 'hundredth' : 'hundredths'} of a meter`; }
  const g = Math.ceil(-Math.log10(x) / 3 - 1e-9), n = tidy(two(x) * 10 ** (3 * g));
  return `${n} ${SCALES[g]}${n === '1' ? 'th' : 'ths'} of a meter`;
}

// ---------- the measured sizes ----------
const LIGHT = 299792458, YEAR = 365.25 * 24 * 3600, LY = LIGHT * YEAR;     // a light-year: how far light goes in a year
const EARTH = 1.2742e7, SUN_AWAY = 1.496e11, MOON_AWAY = 3.844e8, KID = 1.2, REACH = 0.78 * KID;   // his fingertip is this far above the ground
const GROUND = -REACH, EARTH_AT = [0, GROUND - EARTH / 2];
const from = (c, dist, deg) => [c[0] + dist * Math.cos(deg * Math.PI / 180), c[1] + dist * Math.sin(deg * Math.PI / 180)];
const SUN_AT = from(EARTH_AT, SUN_AWAY, 160);
// the planets' paths round the Sun: how far out, and how wide the planet is
const PLANETS = [['Mercury', 5.79e10, 4.879e6], ['Venus', 1.082e11, 1.2104e7], ['Earth', SUN_AWAY, EARTH], ['Mars', 2.279e11, 6.779e6], ['Jupiter', 7.785e11, 1.3982e8], ['Saturn', 1.4335e12, 1.1646e8], ['Uranus', 2.8725e12, 5.0724e7], ['Neptune', 4.4951e12, 4.9244e7]];

// Each thing: where its middle is (meters from the fingertip), how big it is, what kind of size that is, and a true
// line about it. `span` is how tall the picture is when the thing is worth pointing out (its size, unless it is a
// far-off dot, where it's how far away it is).
const T = (id, name, size, how, at, say, o = {}) => ({ id, name, size, how, at, say, span: o.span || size, ...o });
const NUCLEUS = 5.5e-15, ATOM = 1.5e-10, CELLS = 3e13, FIELD = 120 * 0.9144;
const THINGS = [
  T('proton', 'A proton', 1.7e-15, 'across', [0, 0], 'One of the 6 protons in the middle of a carbon atom. The other 6 pieces there are neutrons.'),
  T('nucleus', 'The middle of an atom', NUCLEUS, 'across', [0, 0], 'It is called the nucleus. Nearly all of the atom\'s weight is packed in here.'),
  T('atom', 'A carbon atom', ATOM, 'across', [0, 0], `An atom is nearly all empty space: it is about ${count(ATOM / NUCLEUS)} times wider than its own middle.`),
  T('dna', 'DNA', 2e-9, 'wide', [0, 6e-10], 'The long twisted ladder inside your cells that holds the plan for you.'),
  T('virus', 'A flu virus', 1e-7, 'across', [-1.5e-7, 1e-7], 'Too small to see, even with an ordinary microscope.'),
  T('bacterium', 'A bacterium', 2e-6, 'long', [3.2e-6, -2.6e-6], 'A living thing made of just one cell. Millions live on your skin, and most of them do no harm.'),
  T('cell', 'A skin cell', 3e-5, 'across', [-2e-6, -1e-6], `You are made of about ${count(CELLS)} cells.`),
  T('hair', 'A hair', 8e-5, 'wide', [0, 1.3e-4], 'About as thin as anything your eyes can see.'),
  T('sand', 'A grain of sand', 5e-4, 'across', [7e-4, -5e-4], 'Grains of sand come in lots of sizes. This is a middling one.'),
  T('nail', 'Your fingernail', 0.009, 'across', [-0.008, 0], 'Just under a centimeter.'),
  T('hand', 'Your hand', 0.13, 'long', [-0.06, 0], 'From your wrist to the tip of your finger.'),
  T('you', 'You', KID, 'tall', [-0.42 * KID, GROUND + KID / 2], 'Someone about your size.'),
  T('bus', 'A school bus', 12, 'long', [8.5, GROUND + 1.6], `About ${count(12 / KID)} of you, lying head to toe.`),
  T('field', 'A football field', FIELD, 'long', [0, GROUND], 'That\'s with both end zones.'),
  T('tower', 'The tallest building', 828, 'tall', [520, GROUND + 414], 'It is in Dubai, and it is called the Burj Khalifa.'),
  T('everest', 'Mount Everest', 8849, 'high', [9000, GROUND + 4424], 'The highest mountain on Earth, measured up from the sea.'),
  T('plane', 'Where big planes fly', 11000, 'up', [-9000, GROUND + 11000], 'Higher than the top of Everest.', { dot: true }),
  T('space', 'Where space begins', 1e5, 'up', [0, GROUND + 1e5], 'Above here there is almost no air left.', { ring: EARTH / 2 + 1e5 }),
  T('station', 'The Space Station', 4e5, 'up', from(EARTH_AT, EARTH / 2 + 4e5, 78), 'People live up here, going round the Earth every 90 minutes or so.', { dot: true }),
  T('earth', 'The Earth', EARTH, 'across', EARTH_AT, 'Everyone you have ever met lives on it.'),
  T('moon', 'The Moon', 3.4748e6, 'across', from(EARTH_AT, MOON_AWAY, 38), `It is ${meters(MOON_AWAY)} away: about ${count(MOON_AWAY / EARTH)} Earths side by side.`, { span: MOON_AWAY * 1.5 }),
  T('sun', 'The Sun', 1.3927e9, 'across', SUN_AT, `About ${count(1.3927e9 / EARTH)} Earths would fit across it. It is ${meters(SUN_AWAY)} away.`, { span: SUN_AWAY * 1.5 }),
  T('planets', 'The planets\' paths', 2 * PLANETS[7][1], 'across', SUN_AT, `Eight planets go round the Sun. Neptune, the furthest, is about ${count(PLANETS[7][1] / SUN_AWAY)} times as far from the Sun as we are.`),
  T('voyager', 'Voyager 1', 2.5e13, 'away', from(SUN_AT, 2.5e13, 20), 'The furthest thing people have ever sent. It left in 1977 and it is still going.', { dot: true, span: 4e13 }),
  T('lightyear', 'One light-year', 2 * LY, 'across', SUN_AT, `Light is the fastest thing there is. In one year it goes ${meters(LY)}: that distance is called a light-year.`, { ring: LY }),
  T('proxima', 'The nearest star', 4.2465 * LY, 'away', from(SUN_AT, 4.2465 * LY, 205), `After the Sun, that is. Its light takes ${tidy(4.2465)} years to get here.`, { dot: true, span: 4.2465 * LY * 1.6 }),
  T('sirius', 'Sirius', 8.6 * LY, 'away', from(SUN_AT, 8.6 * LY, 320), 'The brightest star in the night sky.', { dot: true, span: 8.6 * LY * 1.6 }),
  T('vega', 'Vega', 25 * LY, 'away', from(SUN_AT, 25 * LY, 70), `The light you see from it left about ${count(25)} years ago.`, { dot: true, span: 25 * LY * 1.6 }),
  T('orion', 'The Orion Nebula', 1344 * LY, 'away', from(SUN_AT, 1344 * LY, 250), 'A cloud where new stars are being made. You can just see it without a telescope.', { dot: true, span: 1344 * LY * 1.6 }),
  T('galaxy', 'Our galaxy, the Milky Way', 1e5 * LY, 'across', from(SUN_AT, 2.6e4 * LY, 30), 'A few hundred billion stars. The Sun is one of them, about halfway out from the middle.'),
  T('andromeda', 'The Andromeda galaxy', 2.5e6 * LY, 'away', from(SUN_AT, 2.5e6 * LY, 140), `The nearest big galaxy. Its light takes ${count(2.5e6)} years to reach us.`, { dot: true, span: 2.5e6 * LY * 1.6 }),
  T('universe', 'Everything we can see', 8.8e26, 'across', [0, 0], 'Light from further away hasn\'t had time to reach us yet. Nobody knows how much more there is.'),
];
// what's worth pointing out when the picture is `tall` meters from top to bottom
const seen = tall => THINGS.filter(t => t.span >= tall * 0.045 && t.span <= tall * 2.5).sort((a, b) => a.span - b.span);
// the line about one thing: "A school bus: about 12 meters long. About 10 of you, lying head to toe."
const line = t => `${t.name}: about ${meters(t.size)} ${t.how}. ${t.say}`;
export { KMIN, KMAX, SCALES, UNIT, tens, two, count, meters, THINGS, PLANETS, seen, line, LY, LIGHT, YEAR, EARTH, EARTH_AT, SUN_AT, SUN_AWAY, MOON_AWAY, GROUND, KID, FIELD, NUCLEUS, ATOM };

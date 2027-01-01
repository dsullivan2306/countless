// Circles: one number makes a circle, and it is the radius. Pure; the page is pages/circle.js.
// Three places the radius turns up, each from something that really happened (2026-12-31):
//   Turning a bike. "Don't turn so tight" means "make the radius bigger". A bike whose wheels are L apart, with its
//   handlebars turned by an angle, rides a circle of radius L / tan(angle): more turn, smaller circle. And going
//   round a circle at a speed takes a lean of atan(speed × speed / (pull × radius)), which is why a tight turn at
//   speed tips you over or slides the tires out.
//   A wheel. Once round is the same number of times across for every circle there is: pi, 3 and a bit.
//   How far you can see. The Earth is a ball 3,959 miles from middle to ground, so the ground curves down and away
//   and hides what is far off. From a height h the edge you can see (the horizon) is R × acos(R / (R + h)) along
//   the ground, and to see the ground d away you must be R / cos(d / R) − R up. Past a quarter of the way round,
//   no height is enough.
// Every sentence the page shows about a number is made here, so the tests can read the words back and check them.
import { fmt } from './numbers.js';
import { PULL } from './motion.js';

const PI_DIGITS = '3.14159265358979323846264338327950288419716939937510';
const deg = rad => rad * 180 / Math.PI;
const one = x => (Math.round(x * 10) / 10).toFixed(1);            // one place after the point, for "about" numbers
const sig = (x, n) => Number(x.toPrecision(n));

// ----- turning a bike -----
const WHEELBASE = 3;          // feet between the middles of the two wheels: about right for a child's bike
const MPH = 22 / 15;          // feet a second, for each mile an hour
const GRIP = 35;              // degrees of lean where good tires on a dry, clean road begin to slide (roughly)
const RADII = [3, 15];        // the tightest and widest circles the page lets him ride, in feet
const SPEEDS = [{ mph: 3, name: 'Walking pace' }, { mph: 6, name: 'An easy ride' }, { mph: 9, name: 'Fast' }, { mph: 12, name: 'Racing' }];
const across = r => 2 * r, round = r => 2 * Math.PI * r;
const bars = r => deg(Math.atan(WHEELBASE / r));                                   // how far the handlebars are turned, in degrees
const lean = (r, mph) => deg(Math.atan((mph * MPH) ** 2 / (PULL.earth * r)));      // how far he must lean to stay up
const lapTime = (r, mph) => round(r) / (mph * MPH);                                // seconds for once round
const tightest = mph => Math.ceil((mph * MPH) ** 2 / (PULL.earth * Math.tan(GRIP * Math.PI / 180)));   // the smallest whole-foot radius the tires will hold
function turnLines(r, mph) {
  const L = lean(r, mph), lap = lapTime(r, mph), out = [{ t: 'big', text: `Radius: ${fmt(r)} feet.` }];
  out.push({ t: 'p', text: `The radius is how far it is from the middle of a circle to its edge. Here it is ${fmt(r)} feet from the cone to your back wheel.` });
  out.push({ t: 'work', text: `${fmt(r)} + ${fmt(r)} = ${fmt(across(r))}` }, { t: 'p', text: `So the circle is ${fmt(across(r))} feet across. All the way across is called the diameter.` });
  out.push({ t: 'p', text: `Once round is about ${fmt(Math.round(round(r)))} feet. At ${fmt(mph)} miles an hour that takes about ${lap < 10 ? one(lap) : fmt(Math.round(lap))} seconds.` });
  out.push({ t: 'p', text: `The handlebars are turned about ${fmt(Math.round(bars(r)))} degrees. Turn them more and the radius gets smaller.` });
  out.push({ t: 'big', text: `You have to lean about ${fmt(Math.round(L))} degrees.` });
  if (L > GRIP) out.push({ t: 'p', text: `That is too much. Tires start to slide at about ${GRIP} degrees, so this turn is too tight for this speed. Go slower, or turn wider: at ${fmt(mph)} miles an hour the radius needs to be at least ${fmt(tightest(mph))} feet.` });
  else out.push({ t: 'p', text: L < 10 ? 'Hardly any lean at all. An easy turn.' : L < 25 ? 'A comfortable lean.' : `A lot of lean. Not far from the ${GRIP} degrees where tires start to slide.` });
  out.push({ t: 'fine', text: `The ${GRIP} degrees is a rough number for good tires on a dry, clean road. On wet leaves or gravel they let go much sooner.` });
  return out;
}

// ----- a wheel: round and across -----
const WHEELS = [12, 16, 20, 24, 26];            // inches across: real bike wheel sizes
const MILE_IN = 63360;
const rolled = d => Math.PI * d;                 // inches it rolls in one whole turn
const turnsInMile = d => MILE_IN / rolled(d);
function wheelLines(d) {
  const c = rolled(d);
  return [{ t: 'big', text: `One turn rolls about ${one(c)} inches.` },
    { t: 'p', text: 'Lay the wheel along its own track. It fits 3 times, with a little left over: about a seventh of a wheel.' },
    { t: 'work', text: `3 × ${fmt(d)} = ${fmt(3 * d)}` }, { t: 'p', text: `and the little bit left over is about ${one(c - 3 * d)} inches.` },
    { t: 'p', text: `The radius is half of across: ${fmt(d / 2)} inches from the middle of the wheel to the ground.` },
    { t: 'p', text: `In one mile this wheel turns about ${fmt(Math.round(turnsInMile(d)))} times.` }];
}

// ----- how far you can see -----
const R = 3959, FT = 5280, QUARTER = R * Math.PI / 2;      // miles: middle of the Earth to the ground; feet in a mile; a quarter of the way round
const see = feet => R * Math.acos(R / (R + feet / FT));    // miles along the ground to the horizon, from this many feet up
const need = miles => (miles >= QUARTER ? Infinity : (R / Math.cos(miles / R) - R) * FT);   // feet up, to see the ground this many miles off
// a point on the ground this far along, measured from under his feet: [sideways, down] in miles
const ground = s => [R * Math.sin(s / R), R * (1 - Math.cos(s / R))];
// The side-on picture: how much ground it shows, and how much taller than true it has to be drawn for the curve to
// show at all. A place to look for is put on the picture unless it is most of the way to a quarter round.
const PIC = { w: 730, h: 210 };
function frame(feet, miles) {
  const hm = feet / FT, on = miles != null && miles <= 0.8 * QUARTER, span = Math.max(2.2 * see(feet), on ? 1.12 * miles : 0), [wide, drop] = ground(span), kx = PIC.w / wide, ky = PIC.h / (hm + drop);
  return { span, on, kx, ky, stretch: ky / kx };
}
// miles between two places, over the ground
function apart(a, b) {
  const p = Math.PI / 180, h = Math.sin((b.lat - a.lat) * p / 2) ** 2 + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin((b.lon - a.lon) * p / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
// heights worth standing at. The hill is just an example; the rest are measured.
const HEIGHTS = [
  { id: 'eyes', feet: 4, far: '4 feet', name: 'Your eyes' },
  { id: 'hill', feet: 200, far: '200 feet', name: 'A 200-foot hill' },
  { id: 'tower', feet: 2717, far: '2,717 feet', name: 'The tallest building', than: 'the tallest building' },
  { id: 'everest', feet: 29032, far: '29,032 feet', name: 'Mount Everest', than: 'Mount Everest' },
  { id: 'jet', feet: 35000, far: 'about 35,000 feet', name: 'A jet plane', than: 'a jet plane flies' },
  { id: 'station', feet: 250 * FT, far: 'about 250 miles', name: 'The Space Station', than: 'the Space Station' },
];
// the slider: 20 steps for every ten times higher, starting at 3 feet
const stepOf = feet => Math.round(20 * Math.log10(feet / 3)), LAST_STEP = stepOf(HEIGHTS[HEIGHTS.length - 1].feet);
function heightAt(v) {
  const stop = HEIGHTS.find(x => stepOf(x.feet) === v); if (stop) return { feet: stop.feet, far: stop.far, stop };
  const raw = 3 * 10 ** (v / 20); if (raw < 2 * FT) { const f = sig(raw, 2); return { feet: f, far: `${fmt(f)} feet`, stop: null }; }
  const mi = sig(raw / FT, 2); return { feet: mi * FT, far: `${mi} miles`, stop: null };
}
const milesSay = mi => (mi < 10 ? one(mi) : fmt(Math.round(mi)));
const heightSay = feet => (feet < 2 * FT ? `${fmt(sig(feet, 2))} feet` : `${feet / FT < 100 ? one(feet / FT) : fmt(Math.round(feet / FT))} miles`);
// towns and cities to look for. Where he lives is never in here: it is set on the iPad, and the distance is worked out there.
const CITIES = [['Nashville', 36.163, -86.781], ['Knoxville', 35.961, -83.921], ['Memphis', 35.15, -90.049], ['Chattanooga', 35.046, -85.309], ['Atlanta', 33.749, -84.388], ['Birmingham', 33.519, -86.81], ['St. Louis', 38.627, -90.199], ['Cincinnati', 39.103, -84.512], ['Indianapolis', 39.768, -86.158],
  ['Chicago', 41.878, -87.63], ['Dallas', 32.777, -96.797], ['Houston', 29.76, -95.37], ['New Orleans', 29.951, -90.072], ['Miami', 25.762, -80.192], ['Washington', 38.907, -77.037], ['New York', 40.713, -74.006], ['Boston', 42.36, -71.059], ['Philadelphia', 39.953, -75.165], ['Pittsburgh', 40.441, -79.996],
  ['Denver', 39.739, -104.99], ['Phoenix', 33.448, -112.074], ['Los Angeles', 34.052, -118.244], ['San Francisco', 37.775, -122.419], ['Seattle', 47.606, -122.332], ['Minneapolis', 44.978, -93.265], ['Kansas City', 39.1, -94.579], ['Detroit', 42.331, -83.046], ['Charlotte', 35.227, -80.843], ['Orlando', 28.538, -81.379],
  ['Honolulu', 21.307, -157.858], ['Anchorage', 61.218, -149.9], ['Toronto', 43.653, -79.383], ['Mexico City', 19.433, -99.133], ['London', 51.507, -0.128], ['Paris', 48.857, 2.352], ['Cairo', 30.044, 31.236], ['Rio de Janeiro', -22.907, -43.173], ['Tokyo', 35.677, 139.65], ['Sydney', -33.869, 151.209]].map(([name, lat, lon]) => ({ name, lat, lon }));
// places to look for from where he is: the four nearest that are not his own town, then three big ones further and
// further off: one on each coast, and one across an ocean
const BIG = ['New York', 'Seattle', 'Tokyo'];
function lookFor(place) {
  if (!place) return [{ name: 'A town', miles: 20, vague: 'a town 20 miles away' }, { name: 'A far city', miles: 160, vague: 'a city 160 miles away' }, { name: 'Across the ocean', miles: 4000, vague: 'a city 4,000 miles away' }, { name: 'The other side', miles: 8000, vague: 'a city 8,000 miles away' }];
  const all = CITIES.map(c => ({ name: c.name, miles: Math.round(apart(place, c)) })).filter(c => c.miles >= 25).sort((a, b) => a.miles - b.miles);
  return [...all.filter(c => !BIG.includes(c.name)).slice(0, 4), ...all.filter(c => BIG.includes(c.name))];
}
function farLines(feet, far, target) {
  const d = see(feet), out = [{ t: 'big', text: `From ${far} up you can see about ${milesSay(d)} miles.` }];
  out.push({ t: 'p', text: 'Past that the ground curves down and away, out of sight. That edge is called the horizon.' });
  if (feet <= 35000) out.push({ t: 'p', text: `Go 4 times as high and you see only about twice as far: about ${milesSay(see(4 * feet))} miles.` });
  if (target) {
    const D = target.miles, h = need(D), vague = target.vague && target.vague[0].toUpperCase() + target.vague.slice(1), who = vague ? `${vague} is` : `${target.name} is about ${fmt(D)} miles away. It is`;
    if (D <= d) out.push({ t: 'big', text: vague ? `${vague} is close enough.` : `${target.name} is about ${fmt(D)} miles away: close enough.` }, { t: 'p', text: 'From up here you could see the ground that far away, if no hills, trees or haze were in the way.' });
    else if (h === Infinity) out.push({ t: 'big', text: `${who} round the other side.` }, { t: 'p', text: `A quarter of the way round the Earth is about ${fmt(Math.round(QUARTER))} miles. Anything further than that is on the half of the ball that is turned away from you. No height is enough.` });
    else {
      const below = HEIGHTS.filter(x => x.than && x.feet < h).pop(), above = HEIGHTS.find(x => x.than && x.feet > h);
      out.push({ t: 'big', text: `${who} hidden behind the curve.` }, { t: 'p', text: `To see the ground there you would have to be about ${heightSay(h)} up.${below && above ? ` That is higher than ${below.than}, but not as high as ${above.than}.` : below ? ` That is higher than ${below.than}.` : above ? ` That is not as high as ${above.than}.` : ''}` });
    }
  }
  out.push({ t: 'fine', text: 'This is the straight-line answer. Air bends light a little, so on a clear day you can really see a bit further.' });
  return out;
}

export { PI_DIGITS, WHEELBASE, MPH, GRIP, RADII, SPEEDS, across, round, bars, lean, lapTime, tightest, turnLines, WHEELS, MILE_IN, rolled, turnsInMile, wheelLines,
  R, FT, QUARTER, see, need, ground, apart, HEIGHTS, stepOf, LAST_STEP, heightAt, milesSay, heightSay, CITIES, lookFor, farLines, PIC, frame };

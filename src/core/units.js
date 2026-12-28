// Units and the chains between them. Each unit says what it's made of ("a day is 24 hours"), and a question like
// "seconds in 7 years" becomes a chain of those facts, one gear per fact. All BigInt, so a billion years is exact.

const U = (one, many, of, n, fam, extra = {}) => ({ one, many, of, n: n ? BigInt(n) : null, fam, ...extra });
const UNITS = {
  second: U('second', 'seconds', null, 0, 'time'),
  minute: U('minute', 'minutes', 'second', 60, 'time'),
  hour: U('hour', 'hours', 'minute', 60, 'time'),
  day: U('day', 'days', 'hour', 24, 'time'),
  week: U('week', 'weeks', 'day', 7, 'time'),
  year: U('year', 'years', 'day', 365, 'time', { leap: true }),
  decade: U('decade', 'decades', 'year', 10, 'time'),
  century: U('century', 'centuries', 'year', 100, 'time'),
  millennium: U('millennium', 'millennia', 'year', 1000, 'time'),
  month: U('month', 'months', null, 0, 'month'),

  inch: U('inch', 'inches', null, 0, 'length'),
  foot: U('foot', 'feet', 'inch', 12, 'length'),
  yard: U('yard', 'yards', 'foot', 3, 'length'),
  mile: U('mile', 'miles', 'foot', 5280, 'length'),

  millimeter: U('millimeter', 'millimeters', null, 0, 'metric'),
  centimeter: U('centimeter', 'centimeters', 'millimeter', 10, 'metric'),
  meter: U('meter', 'meters', 'centimeter', 100, 'metric'),
  kilometer: U('kilometer', 'kilometers', 'meter', 1000, 'metric'),

  penny: U('penny', 'pennies', null, 0, 'money'),
  nickel: U('nickel', 'nickels', 'penny', 5, 'money'),
  dime: U('dime', 'dimes', 'penny', 10, 'money'),
  quarter: U('quarter', 'quarters', 'penny', 25, 'money'),
  dollar: U('dollar', 'dollars', 'penny', 100, 'money'),

  ounce: U('ounce', 'ounces', null, 0, 'weight'),
  pound: U('pound', 'pounds', 'ounce', 16, 'weight'),
  ton: U('ton', 'tons', 'pound', 2000, 'weight'),
};
const ALIAS = { sec: 'second', secs: 'second', min: 'minute', mins: 'minute', hr: 'hour', hrs: 'hour', yr: 'year', yrs: 'year', cent: 'penny', cents: 'penny', ft: 'foot', cm: 'centimeter', mm: 'millimeter', km: 'kilometer', lb: 'pound', lbs: 'pound', oz: 'ounce', sleep: 'day', sleeps: 'day', fortnight: null };
// "seconds" or "feet" or "secs" -> the unit's id, or null
function unitId(word) {
  if (!word) return null;
  const w = word.toLowerCase();
  if (UNITS[w]) return w;
  if (ALIAS[w]) return ALIAS[w];
  for (const [id, u] of Object.entries(UNITS)) if (u.many === w) return id;
  return null;
}
const unitWord = (id, n) => (BigInt(n) === 1n ? UNITS[id].one : UNITS[id].many);
const factLine = id => `1 ${UNITS[id].one} is ${UNITS[id].n} ${UNITS[UNITS[id].of].many}`;
// the units underneath this one, down to the smallest: year -> day -> hour -> minute -> second
function down(id) { const out = [id]; while (UNITS[id].of) { id = UNITS[id].of; out.push(id); } return out; }
// how many of the smallest unit fit in one of these
function size(id) { let s = 1n; while (UNITS[id].of) { s *= UNITS[id].n; id = UNITS[id].of; } return s; }

// Turn n of one unit into another. Going down the ladder multiplies; going up divides and keeps what's left over.
// Gives null when the two can't be turned into each other (minutes into miles).
function convert(n, from, to) {
  n = BigInt(n);
  // months are the odd one: 12 to a year, but not all the same length, so they only talk to years
  if (from === 'month' || to === 'month') {
    if (from === to) return { steps: [], value: n, rest: [], unit: to };
    const other = from === 'month' ? to : from;
    if (!down(other).includes('year') && other !== 'year') return null;
    if (to === 'month') {
      const first = convert(n, from, 'year');
      const step = { op: '×', a: first.value, by: 12n, out: first.value * 12n, from: 'year', to: 'month', fact: '1 year is 12 months' };
      return { steps: [...first.steps, step], value: step.out, rest: [], unit: 'month' };
    }
    const years = n / 12n, rem = n % 12n;
    const step = { op: '÷', a: n, by: 12n, out: years, rem, from: 'month', to: 'year', fact: '12 months is 1 year' };
    if (to === 'year') return { steps: [step], value: years, rest: rem ? [{ v: rem, unit: 'month' }] : [], unit: 'year' };
    const up = convert(years, 'year', to);
    return { steps: [step, ...up.steps], value: up.value, rest: [...up.rest, ...(rem ? [{ v: rem, unit: 'month' }] : [])], unit: to };
  }
  if (UNITS[from].fam !== UNITS[to].fam) return null;
  const pf = down(from), pt = down(to), common = pf.find(u => pt.includes(u));
  if (!common) return null;
  const steps = []; let v = n, leap = false;
  for (let i = 0; pf[i] !== common; i++) {
    const u = UNITS[pf[i]]; if (u.leap) leap = true;
    steps.push({ op: '×', a: v, by: u.n, out: v * u.n, from: pf[i], to: u.of, fact: factLine(pf[i]) }); v *= u.n;
  }
  const rest = [], upPath = pt.slice(0, pt.indexOf(common)).reverse();
  for (const id of upPath) {
    const u = UNITS[id]; if (u.leap) leap = true;
    const q = v / u.n, r = v % u.n;
    steps.push({ op: '÷', a: v, by: u.n, out: q, rem: r, from: u.of, to: id, fact: `${u.n} ${UNITS[u.of].many} is 1 ${u.one}` });
    if (r) rest.unshift({ v: r, unit: u.of });
    v = q;
  }
  return { steps, value: v, rest, unit: to, leap };
}

// 1,000,000 seconds -> 11 days, 13 hours, 46 minutes, 40 seconds. The ladder says which units to use, biggest first.
const LADDERS = { time: ['year', 'day', 'hour', 'minute', 'second'], length: ['mile', 'foot', 'inch'], metric: ['kilometer', 'meter', 'centimeter', 'millimeter'], money: ['dollar', 'penny'], weight: ['ton', 'pound', 'ounce'] };
function spread(n, from) {
  const fam = UNITS[from].fam, ladder = LADDERS[fam]; if (!ladder) return [{ v: BigInt(n), unit: from }];
  let left = BigInt(n) * size(from); const out = [];
  for (const id of ladder) { const s = size(id); if (s > left && out.length === 0 && id !== ladder[ladder.length - 1]) continue; const q = left / s; left %= s; if (q || (out.length === 0 && id === ladder[ladder.length - 1])) out.push({ v: q, unit: id }); }
  return out;
}

export { UNITS, unitId, unitWord, factLine, down, size, convert, spread, LADDERS };

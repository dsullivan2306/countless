// Dates and time: calendar days as { y, m, d } (m is 1 to 12), counted as whole days so daylight saving never
// shifts anything. Pure functions; "now" is always passed in, so the tests can pick any day.

const DAY = 86400000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Every 4 years, except the century years, except every 400: 1900 no, 2000 yes, 2100 no.
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysInYear = y => (isLeap(y) ? 366 : 365);
const daysInMonth = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
const validDate = ({ y, m, d }) => Number.isInteger(y) && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);

// a day's number: days since January 1, 1970 (works for any year, including the first hundred)
function serial({ y, m, d }) { const t = new Date(Date.UTC(2000, m - 1, d)); t.setUTCFullYear(y, m - 1, d); return Math.round(t.getTime() / DAY); }
function fromSerial(n) { const t = new Date(n * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
const todayOf = now => ({ y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() });
const addDays = (date, n) => fromSerial(serial(date) + n);
const between = (a, b) => serial(b) - serial(a);
const weekdayIndex = date => ((serial(date) + 4) % 7 + 7) % 7;
const weekday = date => WEEKDAYS[weekdayIndex(date)];
const dayOfYear = date => serial(date) - serial({ y: date.y, m: 1, d: 1 }) + 1;
const sameDay = (a, b) => a.y === b.y && a.m === b.m && a.d === b.d;

const monthDay = date => `${MONTHS[date.m - 1]} ${date.d}`;
const short = date => `${monthDay(date)}, ${date.y}`;
const long = date => `${weekday(date)}, ${short(date)}`;
function clock(h, min) { const ap = h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : 'at night'; return `${(h + 11) % 12 + 1}:${String(min).padStart(2, '0')} ${ap}`; }
const hm = (h, min) => `${(h + 11) % 12 + 1}:${String(min).padStart(2, '0')}`;

// ---------- birthdays and ages ----------
// someone born on February 29 has their birthday on March 1 in the other years
function birthdayIn(birth, y) { return birth.m === 2 && birth.d === 29 && !isLeap(y) ? { y, m: 3, d: 1 } : { y, m: birth.m, d: birth.d }; }
function age(birth, on) {
  let years = on.y - birth.y;
  if (serial(on) < serial(birthdayIn(birth, on.y))) years--;
  const last = birthdayIn(birth, birth.y + years);
  let months = (on.y - last.y) * 12 + on.m - last.m; if (on.d < last.d) months--;
  let mm = last.m - 1 + months, my = last.y + Math.floor(mm / 12); mm = mm % 12 + 1;
  const anchor = { y: my, m: mm, d: Math.min(last.d, daysInMonth(my, mm)) };
  return { years, months, days: between(anchor, on), totalDays: between(birth, on) };
}
function nextBirthday(birth, today) {
  let b = birthdayIn(birth, today.y);
  if (serial(b) < serial(today)) b = birthdayIn(birth, today.y + 1);
  return { date: b, turning: b.y - birth.y, days: between(today, b) };
}
// the moment he was born, as a clock time on this iPad ("time" is "HH:MM", noon if nobody knows)
function bornAt(birth, time) { const [h, mi] = (time || '12:00').split(':').map(Number); return new Date(birth.y, birth.m - 1, birth.d, h || 0, mi || 0, 0, 0); }
const ageSeconds = (born, now) => Math.floor((now.getTime() - born.getTime()) / 1000);

// The next round numbers coming up in his life: days old (hundreds, thousands) and seconds old (millions and up).
function milestones(birth, time, now) {
  const born = bornAt(birth, time), today = todayOf(now), days = between(birth, today), secs = ageSeconds(born, now), out = [];
  const seen = new Set();
  for (const step of [1000, 100]) {
    const k = (Math.floor(days / step) + 1) * step; if (seen.has(k)) continue; seen.add(k);
    out.push({ kind: 'days', n: k, date: addDays(birth, k), inDays: k - days });
  }
  const sseen = new Set();
  for (const step of [1e9, 1e8, 1e7, 1e6]) {
    const k = (Math.floor(secs / step) + 1) * step; if (sseen.has(k)) continue; sseen.add(k);
    const at = new Date(born.getTime() + k * 1000);
    out.push({ kind: 'seconds', n: k, at, date: todayOf(at), inDays: between(today, todayOf(at)) });
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}

// ---------- days worth counting down to ----------
function thanksgiving(y) { const first = 1 + (4 - weekdayIndex({ y, m: 11, d: 1 }) + 7) % 7; return { y, m: 11, d: first + 21 }; }
const FIXED = [['New Year\'s Day', 1, 1], ['Valentine\'s Day', 2, 14], ['the Fourth of July', 7, 4], ['Halloween', 10, 31], ['Christmas', 12, 25]];
// extras: [{ name, m, d }] that Dad adds on his page. A family birthday also has who it is and the year they were born:
// { name: "Grandma's birthday", who: 'Grandma', m, d, y }. It isn't marked in years before they were born.
function specialDays(y, birth, extras = []) {
  const out = FIXED.map(([name, m, d]) => ({ name, date: { y, m, d } }));
  out.push({ name: 'Thanksgiving', date: thanksgiving(y) });
  if (birth) out.push({ name: 'your birthday', date: birthdayIn(birth, y), birthday: true });
  for (const e of extras) if (validDate({ y, m: e.m, d: e.d }) && !(e.y > y)) out.push({ name: e.name, date: { y, m: e.m, d: e.d }, extra: true, ...(e.who ? { who: e.who } : {}), ...(e.who && e.y ? { turns: y - e.y } : {}) });
  return out;
}
function upcoming(today, birth, extras = []) {
  return [...specialDays(today.y, birth, extras), ...specialDays(today.y + 1, birth, extras)]
    .map(s => ({ ...s, days: between(today, s.date) })).filter(s => s.days >= 0 && s.days <= 366)
    .sort((a, b) => a.days - b.days).filter((s, i, a) => a.findIndex(x => x.name === s.name) === i);
}

// ---------- the Moon ----------
// One trip from new moon to new moon takes about 29 and a half days. Counting from a known new moon
// (January 6, 2000) gets the phase right to within a few hours, which is plenty for a picture.
const SYNODIC = 29.530588853, NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
function moon(now) {
  const ageDays = (((now.getTime() - NEW_MOON) / DAY) % SYNODIC + SYNODIC) % SYNODIC, f = ageDays / SYNODIC;
  const lit = (1 - Math.cos(2 * Math.PI * f)) / 2;
  const name = f < 0.034 || f > 0.966 ? 'New Moon' : f < 0.216 ? 'Waxing crescent' : f < 0.284 ? 'First quarter' : f < 0.466 ? 'Waxing gibbous' : f < 0.534 ? 'Full Moon' : f < 0.716 ? 'Waning gibbous' : f < 0.784 ? 'Last quarter' : 'Waning crescent';
  const toFull = ((0.5 - f + 1) % 1) * SYNODIC, toNew = (1 - f) * SYNODIC;
  return { f, lit, name, ageDays, growing: f < 0.5, toFull: Math.round(toFull), toNew: Math.round(toNew) };
}

export { DAY, MONTHS, WEEKDAYS, isLeap, daysInYear, daysInMonth, validDate, serial, fromSerial, todayOf, addDays, between, weekdayIndex, weekday, dayOfYear, sameDay, monthDay, short, long, clock, hm, birthdayIn, age, nextBirthday, bornAt, ageSeconds, milestones, thanksgiving, specialDays, upcoming, moon, SYNODIC };

// The question machine's reader. It takes what he typed ("how many seconds in 7 years") and gives back the working:
// the steps, the answer, and anything true worth adding. No AI and no network: it's a list of question shapes it
// knows, and when a question doesn't fit any of them it says so, and the question is kept for Dad.
//
//   answer(question, ctx) -> working.   ctx: { now: Date, birth: {y,m,d} or null, birthTime: 'HH:MM', extras: [] }
//   working: { ok: true, kind, title, steps, answer: { big, unit, words, line }, notes, links, predict }
//     step: { say, eq, out, unit, rem, remUnit, how, op, idea }   (a step with "eq" is a gear he can turn)
//   or { ok: false, why: 'unknown' | 'birthday' | 'mix' | 'months' | 'zero' | 'big', say }
import { MINUS, fmt, words, explainAdd, explainSub, explainMul, explainDiv, isPrime, factors, primeFactors, triangleOf, roman, PERFECT } from '../core/numbers.js';
import { MONTHS, isLeap, daysInYear, daysInMonth, validDate, todayOf, addDays, between, weekday, weekdayIndex, dayOfYear, short, long, clock, monthDay, birthdayIn, age, nextBirthday, bornAt, specialDays, WEEKDAYS } from '../core/dates.js';
import { UNITS, unitId, unitWord, convert, size, LADDERS } from '../core/units.js';
import { EVENTS } from '../core/events.js';
import { sit, tell as roundTell, placeName } from '../core/round.js';
import { see, milesSay } from '../core/circle.js';

// ---------- reading numbers written as words ----------
const SMALL = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const MULT = { hundred: 100n, thousand: 1000n, million: 10n ** 6n, billion: 10n ** 9n, trillion: 10n ** 12n, quadrillion: 10n ** 15n, quintillion: 10n ** 18n };
function numify(s) {
  const tok = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(\w+)/g, '$1 $2').split(' '), out = [];
  for (let i = 0; i < tok.length;) {
    let total = 0n, cur = 0n, any = false, tens = false, j = i;
    for (; j < tok.length; j++) {
      const t = tok[j];
      if (/^\d+$/.test(t)) { if (any) break; cur = BigInt(t); any = true; tens = false; }
      else if (t in SMALL) {
        const v = BigInt(SMALL[t]);
        if (!any) { cur = v; any = true; tens = v >= 20n; }
        else if (v < 10n && tens) { cur += v; tens = false; }
        else if (cur % 100n === 0n && cur !== 0n && v < 100n) { cur += v; tens = v >= 20n; }
        else if (cur === 0n && total > 0n) { cur = v; tens = v >= 20n; }
        else break;
      }
      else if (t in MULT) {
        if (!any) { cur = 1n; any = true; }
        if (cur === 0n && total > 0n) break;
        if (MULT[t] === 100n) cur *= 100n; else { total += cur * MULT[t]; cur = 0n; }
        tens = false;
      }
      else if ((t === 'a' || t === 'an') && !any && tok[j + 1] in MULT) { cur = 1n; any = true; }
      else if (t === 'and' && any && (tok[j + 1] in SMALL)) continue;
      else break;
    }
    if (any) { out.push(String(total + cur)); i = j; } else { out.push(tok[i]); i++; }
  }
  return out.join(' ');
}
function clean(q) {
  let s = String(q).toLowerCase().replace(/[’‘`]/g, '\'').replace(/[?!]+/g, ' ').replace(/(\d),(?=\d{3})/g, '$1');
  s = s.replace(/[.,;]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
  return numify(s).replace(/\s+/g, ' ').trim();
}

// ---------- small helpers ----------
const N = x => Number(x);
const safe = x => (x < 0n ? -x : x) <= 9007199254740991n;
const plural = (n, one, many) => `${fmt(n)} ${BigInt(n) === 1n ? one : many}`;
const list = a => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const sorry = (why, say) => ({ ok: false, why, say });
const W = (kind, title) => ({ ok: true, kind, title, steps: [], answer: null, notes: [], links: [] });
const numLink = n => ({ label: `Visit ${fmt(n)}`, href: `#/n/${n}` });
// which idea a times belongs to, so doing a gear himself can count for something
function mulIdea(a, b) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  if (lo < 2) return null;
  if (hi <= 10) return [2, 5, 10].includes(lo) || [2, 5, 10].includes(hi) ? 'm.groups' : lo <= 4 ? 'm.facts' : 'm.facts2';
  if (lo <= 9) return hi % 10 === 0 && hi <= 900 && String(hi).replace(/0/g, '').length === 1 ? 'm.tens' : hi < 100 ? 'm.split' : hi < 1000 ? 'm.split3' : null;
  return hi < 100 ? 'm.twotwo' : null;
}
function timesStep(a, by, unit, say) {
  const out = a * by, step = { say, eq: `${fmt(a)} × ${fmt(by)}`, out, unit };
  if (safe(out)) { step.how = explainMul(N(a), N(by)); step.op = { t: '×', a: N(a), b: N(by) }; step.idea = mulIdea(N(a), N(by)); }
  return step;
}
function shareStep(a, by, unit, remUnit, say) {
  const step = { say, eq: `${fmt(a)} ÷ ${fmt(by)}`, out: a / by, rem: a % by, unit, remUnit };
  if (safe(a)) { step.how = explainDiv(N(a), N(by)); step.op = { t: '÷', a: N(a), b: N(by) }; step.idea = a % by ? 'd.left' : N(a / by) <= 10 && N(by) <= 10 ? 'd.share' : null; }
  return step;
}
const finish = (w, value, unit, line, extra = {}) => { w.answer = { big: typeof value === 'string' ? value : fmt(value), unit, words: typeof value === 'string' ? null : words(value), line, ...extra }; return w; };

// ---------- units: seconds in 7 years, hours in a million seconds ----------
function chain(n, from, to) {
  if (from === to) { const w = W('chain', `${plural(n, UNITS[from].one, UNITS[from].many)}`); w.steps.push({ say: 'Nothing to change. It\'s already counted that way.' }); return finish(w, n, unitWord(to, n), `${plural(n, UNITS[to].one, UNITS[to].many)}.`); }
  const c = convert(n, from, to);
  if (!c) {
    if (from === 'month' || to === 'month') return sorry('months', 'Months aren\'t all the same size: some have 30 days, some 31, and February has 28 or 29. So months only turn neatly into years. Ask about one month, like "How many days in March?"');
    return sorry('mix', `${UNITS[from].many[0].toUpperCase() + UNITS[from].many.slice(1)} and ${UNITS[to].many} measure different kinds of things, so one can't turn into the other.`);
  }
  const w = W('chain', `${plural(n, UNITS[from].one, UNITS[from].many)} in ${UNITS[to].many}`);
  for (const s of c.steps) w.steps.push(s.op === '×' ? timesStep(s.a, s.by, unitWord(s.to, s.out), s.fact + '.') : shareStep(s.a, s.by, unitWord(s.to, s.out), unitWord(s.from, s.rem), s.fact + '.'));
  const rest = c.rest.map(x => plural(x.v, UNITS[x.unit].one, UNITS[x.unit].many));
  const line = `${plural(n, UNITS[from].one, UNITS[from].many)} is ${plural(c.value, UNITS[to].one, UNITS[to].many)}${rest.length ? ', with ' + list(rest) + ' left over' : ''}.`;
  finish(w, c.value, unitWord(to, c.value), line, rest.length ? { extra: `and ${list(rest)} left over` } : {});
  if (c.value === 0n) w.notes.push(`Not even one ${UNITS[to].one}.${UNITS[from].fam === UNITS[to].fam && size(to) % size(from) === 0n ? ` It takes ${fmt(size(to) / size(from))} ${UNITS[from].many} to make one.` : ''}`);
  if (c.leap) w.notes.push('A year is really 365 days and about 6 hours. Those hours add up to an extra day every 4 years: a leap day. This counts plain 365-day years.');
  if (c.value >= 1000n && c.steps.every(s => s.op === '×')) w.predict = c.value;
  if (safe(c.value) && c.value <= 10n ** 12n && c.value > 0n) w.links.push(numLink(c.value));
  return w;
}
// "how long is 1,000,000 seconds": turn it into the biggest unit that fits, keeping the leftovers
function spreadOut(n, from) {
  const ladder = LADDERS[UNITS[from].fam]; if (!ladder) return null;
  const total = n * size(from), top = ladder.find(id => size(id) <= total && size(id) > size(from));
  return top ? chain(n, from, top) : chain(n, from, from);
}

// ---------- days: what date, what weekday, how many days until ----------
const MON3 = MONTHS.map(m => m.slice(0, 3).toLowerCase());
const MON_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const monthNo = w => MON3.indexOf(w.slice(0, 3)) + 1;
const NAMED = [[/^christmas(?: day)?$/, 'Christmas'], [/^halloween$/, 'Halloween'], [/^thanksgiving(?: day)?$/, 'Thanksgiving'], [/^valentine'?s?(?: day)?$/, 'Valentine\'s Day'], [/^new year'?s?(?: day)?$/, 'New Year\'s Day'], [/^(?:the )?(?:fourth|4th) of july$|^july (?:4th|fourth)$|^independence day$/, 'the Fourth of July']];
// reads "christmas", "my birthday", "june 9 2030", "saturday", "tomorrow"; a day without a year means the next one coming
function parseDay(text, ctx) {
  const today = todayOf(ctx.now); let t = text.trim().replace(/^(?:on |the |next |this )+/, '');
  if (/^(?:today|now)$/.test(t)) return { date: today, name: 'today' };
  if (t === 'tomorrow') return { date: addDays(today, 1), name: 'tomorrow' };
  if (t === 'yesterday') return { date: addDays(today, -1), name: 'yesterday' };
  const coming = (m, d, y) => { if (y) return { y, m, d }; const a = { y: today.y, m, d }; return between(today, a) >= 0 ? a : { y: today.y + 1, m, d }; };
  let m = t.match(new RegExp(`^(?:(\\d{1,2})(?:st|nd|rd|th)? of )?${MON_RE}(?: (\\d{1,2})(?:st|nd|rd|th)?)?(?: (\\d{4}))?$`));
  if (m) { const date = coming(monthNo(m[2]), Number(m[1] || m[3] || 1), m[4] && Number(m[4])); return validDate(date) ? { date, name: m[4] ? short(date) : monthDay(date), exact: !!m[4] } : null; }
  m = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
  if (m) { const date = coming(Number(m[1]), Number(m[2]), m[3] && Number(m[3])); return validDate(date) ? { date, name: m[3] ? short(date) : monthDay(date), exact: !!m[3] } : null; }
  m = t.match(/^(.*?)(?: (?:in |of )?(\d{4}))?$/); const name = m[1], year = m[2] && Number(m[2]);
  const from = (label, pick) => { const y0 = year || today.y; let s = pick(y0); if (!year && s && between(today, s.date) < 0) s = pick(y0 + 1); return s ? { date: s.date, name: year ? `${label} ${year}` : label, exact: !!year } : null; };
  if (/^(?:my |your )?(?:next )?birthday$/.test(name)) { if (!ctx.birth) return { need: 'birthday' }; return from('your birthday', y => ({ date: birthdayIn(ctx.birth, y) })); }
  for (const [re, label] of NAMED) if (re.test(name)) return from(label, y => specialDays(y, null).find(s => s.name === label));
  for (const e of ctx.extras || []) if (e.name && e.name.toLowerCase() === name) return from(e.name, y => ({ date: { y, m: e.m, d: e.d } }));
  const wd = WEEKDAYS.findIndex(d => d.toLowerCase() === name || (name === 'the weekend' && d === 'Saturday'));
  if (wd >= 0) { const ahead = (wd - weekdayIndex(today) + 6) % 7 + 1; return { date: addDays(today, ahead), name: WEEKDAYS[wd] }; }
  if (/^\d{4}$/.test(t)) return { date: { y: Number(t), m: 1, d: 1 }, name: `the start of ${t}`, exact: true, year: Number(t) };
  return null;
}
// the steps for counting the days from one date to a later one, month by month
function dayCount(a, b) {
  const n = between(a, b), steps = [];
  if (a.y === b.y && a.m === b.m) steps.push({ say: `Both are in ${MONTHS[a.m - 1]}.`, eq: `${b.d} ${MINUS} ${a.d}`, out: BigInt(n), unit: n === 1 ? 'day' : 'days', how: explainSub(b.d, a.d), op: { t: MINUS, a: b.d, b: a.d }, idea: 's.two' });
  else if (n <= 400) {
    const len = daysInMonth(a.y, a.m), left = len - a.d, mids = [];
    for (let y = a.y, m = a.m + 1; ; m++) { if (m > 12) { m = 1; y++; } if (y === b.y && m === b.m) break; mids.push({ name: MONTHS[m - 1], len: daysInMonth(y, m) }); }
    const parts = [];
    steps.push({ say: `${MONTHS[a.m - 1]} has ${len} days.`, eq: `${len} ${MINUS} ${a.d}`, out: BigInt(left), unit: `left in ${MONTHS[a.m - 1]}`, how: explainSub(len, a.d), op: { t: MINUS, a: len, b: a.d }, idea: 't.left' }); if (left) parts.push(left);
    if (mids.length === 1) { steps.push({ say: `Then all of ${mids[0].name}: ${mids[0].len} days.` }); parts.push(mids[0].len); }
    else if (mids.length) { const sum = mids.reduce((t, x) => t + x.len, 0); steps.push({ say: `Then all of ${list(mids.map(x => x.name))}.`, eq: mids.map(x => x.len).join(' + '), out: BigInt(sum), unit: 'days' }); parts.push(sum); }
    steps.push({ say: `Then ${b.d} ${b.d === 1 ? 'day' : 'days'} of ${MONTHS[b.m - 1]}.` }); parts.push(b.d);
    if (parts.length > 1) steps.push({ say: 'All together.', eq: parts.join(' + '), out: BigInt(n), unit: 'days' });
  } else steps.push({ say: 'Counted one day at a time on the calendar, leap days and all.' });
  return { n, steps };
}
function until(target, unit, ctx) {
  const today = todayOf(ctx.now), n = between(today, target.date), back = n < 0, a = back ? target.date : today, b = back ? today : target.date;
  const w = W('days', back ? `Days since ${target.name}` : `Days until ${target.name}`);
  if (n === 0) { w.steps.push({ say: `${long(today)}.` }); return finish(w, 'Today', null, `That's today.`); }
  const c = dayCount(a, b); w.steps.push({ say: `Today is ${long(today)}.` }, ...c.steps);
  const days = BigInt(c.n), tail = back ? 'ago' : 'to go';
  w.notes.push(`${target.name[0].toUpperCase() + target.name.slice(1)} ${back ? 'was' : 'is'} ${long(target.date)}.`);
  if (unit && unit !== 'day' && UNITS[unit] && unit !== 'month') {
    const conv = chain(days, 'day', unit);
    if (conv.ok) { w.steps.push(...conv.steps); w.notes.push('That counts whole days, starting from this morning\'s midnight.'); if (conv.predict) w.predict = conv.predict; w.links = conv.links; return finish(w, conv.answer.big, conv.answer.unit, `${conv.answer.big} ${conv.answer.unit}${conv.answer.extra ? ', ' + conv.answer.extra : ''} ${tail}.`, { extra: conv.answer.extra, words: conv.answer.words }); }
  }
  if (c.n > 13) w.notes.push(`That's ${plural(Math.floor(c.n / 7), 'week', 'weeks')}${c.n % 7 ? ' and ' + plural(c.n % 7, 'day', 'days') : ''}.`);
  w.links.push(numLink(c.n));
  return finish(w, days, c.n === 1 ? 'day' : 'days', `${plural(c.n, 'day', 'days')} ${tail}.`);
}
function whichDay(date, label, ctx) {
  const today = todayOf(ctx.now), n = between(today, date), far = Math.abs(n), w = W('weekday', label);
  if (n === 0) { w.steps.push({ say: 'That\'s today.' }); return finish(w, weekday(date), null, `${long(date)}.`, { extra: short(date) }); }
  const q = Math.floor(far / 7), r = far % 7;
  w.steps.push({ say: `Today is ${long(today)}.` }, { say: `${short(date)} is ${plural(far, 'day', 'days')} ${n > 0 ? 'from now' : 'ago'}.` });
  if (far >= 7) w.steps.push(shareStep(BigInt(far), 7n, q === 1 ? 'week' : 'weeks', r === 1 ? 'day' : 'days', 'Every 7 days the weekday comes round again.'));
  w.steps.push({ say: r ? `${plural(r, 'day', 'days')} ${n > 0 ? 'after' : 'before'} ${weekday(today)} is ${weekday(date)}.` : `Nothing left over, so it's a ${weekday(today)} too.` });
  w.links.push({ label: 'See it on the year wheel', href: `#/time/year/${date.y}/${date.m}/${date.d}` });
  return finish(w, weekday(date), null, `${long(date)}.`, { extra: short(date) });
}

// ---------- years: how long ago, how long until ----------
const apart = (from, to) => (from < 2000 && to > 2000 && from > 0 ? [`${from} + ${2000 - from} = 2000`, `2000 + ${to - 2000} = ${to}`, `${2000 - from} + ${to - 2000} = ${to - from}`] : [`${from} + ${to - from} = ${to}`]);
function yearSpan(from, to, title, tail) {
  const w = W('years', title), n = to - from;
  w.steps.push({ eq: `${to} ${MINUS} ${from}`, out: BigInt(n), unit: n === 1 ? 'year' : 'years', how: apart(from, to), op: { t: MINUS, a: to, b: from }, idea: 't.since', say: 'Count up from the earlier year to the later one.' });
  w.links.push(numLink(n));
  return finish(w, BigInt(n), n === 1 ? 'year' : 'years', `${plural(n, 'year', 'years')}${tail ? ' ' + tail : ''}.`);
}
function sinceYear(y, bc, ctx) {
  const now = ctx.now.getFullYear();
  if (bc) {
    const w = W('years', `Years since ${y} BC`), n = y + now - 1;
    w.steps.push({ say: `From ${y} BC to 1 BC, then on to ${now}.`, eq: `${y} + ${now} ${MINUS} 1`, out: BigInt(n), unit: 'years' });
    w.notes.push('There was no year zero. The year after 1 BC was the year 1, so one year comes off.');
    return finish(w, BigInt(n), 'years', `${plural(n, 'year', 'years')} ago.`);
  }
  if (y === now) { const w = W('years', `The year ${y}`); w.steps.push({ say: 'That\'s this year.' }); return finish(w, 0n, 'years', 'That\'s this year.'); }
  const w = y < now ? yearSpan(y, now, `Years since ${y}`, 'ago') : yearSpan(now, y, `Years until ${y}`, 'to go');
  w.steps.unshift({ say: `This year is ${now}.` });
  for (const e of EVENTS) if (e.year === y) w.notes.push(`${y}: ${e.name}. ${e.say}`);
  if (ctx.birth && y > now) w.notes.push(`You'll turn ${y - ctx.birth.y} that year.`);
  if (ctx.birth && y < ctx.birth.y) w.notes.push(`That's ${plural(ctx.birth.y - y, 'year', 'years')} before you were born.`);
  w.links.push({ label: 'See it on the timeline', href: '#/time/line' });
  return w;
}

// ---------- ages ----------
function howOld(unit, ctx) {
  if (!ctx.birth) return sorry('birthday');
  const today = todayOf(ctx.now), a = age(ctx.birth, today), w = W('age', unit ? `Your age in ${UNITS[unit].many}` : 'How old you are');
  const lastB = birthdayIn(ctx.birth, ctx.birth.y + a.years), since = between(lastB, today), leaps = between(ctx.birth, lastB) - a.years * 365;
  w.steps.push({ say: `You were born on ${long(ctx.birth)}.` });
  if (!unit || unit === 'year') {
    w.steps.push({ say: `Your last birthday was ${short(lastB)}. You turned ${a.years}.` }, { say: `Since then: ${plural(a.months, 'month', 'months')} and ${plural(a.days, 'day', 'days')}.` });
    w.notes.push(`That's ${plural(a.totalDays, 'day', 'days')} altogether.`); w.links.push(numLink(a.totalDays));
    return finish(w, BigInt(a.years), a.years === 1 ? 'year old' : 'years old', `${a.years} years, ${plural(a.months, 'month', 'months')} and ${plural(a.days, 'day', 'days')} old.`, { extra: `and ${plural(a.months, 'month', 'months')}, ${plural(a.days, 'day', 'days')}` });
  }
  if (unit === 'month') { const n = a.years * 12 + a.months; w.steps.push(timesStep(BigInt(a.years), 12n, 'months', `${a.years} birthdays so far. 1 year is 12 months.`), { say: `And ${plural(a.months, 'month', 'months')} since your last birthday.`, eq: `${a.years * 12} + ${a.months}`, out: BigInt(n), unit: 'months', how: explainAdd(a.years * 12, a.months) }); return finish(w, BigInt(n), 'months old', `${plural(n, 'month', 'months')} old${a.days ? ', and ' + plural(a.days, 'day', 'days') : ''}.`); }
  // days first: birthdays × 365, plus the leap days, plus the days since the last birthday
  const base = a.years * 365;
  w.steps.push(timesStep(BigInt(a.years), 365n, 'days', `${a.years} birthdays so far. Most years have 365 days.`));
  w.steps.push({ say: leaps ? `${leaps === 1 ? 'One of those years had' : leaps + ' of those years had'} a leap day, February 29.` : 'None of those years had a leap day.', eq: `${fmt(base)} + ${leaps}`, out: BigInt(base + leaps), unit: 'days', how: explainAdd(base, leaps) });
  w.steps.push({ say: `And ${plural(since, 'day', 'days')} since your last birthday.`, eq: `${fmt(base + leaps)} + ${since}`, out: BigInt(a.totalDays), unit: 'days', how: explainAdd(base + leaps, since) });
  if (unit === 'day') { w.links.push(numLink(a.totalDays)); return finish(w, BigInt(a.totalDays), 'days old', `${plural(a.totalDays, 'day', 'days')} old.`); }
  const conv = chain(BigInt(a.totalDays), 'day', unit); if (!conv.ok) return conv;
  w.steps.push(...conv.steps); w.predict = conv.predict; w.links = conv.links;
  if (size(unit) < size('day')) w.notes.push('That counts whole days, up to this morning\'s midnight. The counter on Today keeps going, second by second.');
  return finish(w, conv.answer.big, `${conv.answer.unit} old`, `${conv.answer.big} ${conv.answer.unit} old${conv.answer.extra ? ', ' + conv.answer.extra : ''}.`, { words: conv.answer.words, extra: conv.answer.extra });
}
function whenOld(n, unit, ctx) {
  if (!ctx.birth) return sorry('birthday');
  const today = todayOf(ctx.now), w = W('age', `When you'll be ${plural(n, UNITS[unit].one, UNITS[unit].many)} old`);
  let date, line;
  if (unit === 'year' || unit === 'decade' || unit === 'century') {
    const years = N(n * (size(unit) / size('year'))); if (years > 100000) return sorry('big', 'That\'s further off than the calendar goes.');
    date = birthdayIn(ctx.birth, ctx.birth.y + years);
    w.steps.push({ say: `You were born in ${ctx.birth.y}.`, eq: `${ctx.birth.y} + ${years}`, out: BigInt(date.y), unit: '', plain: true, how: [`${ctx.birth.y} + ${years} = ${date.y}`] }, { say: `Your birthday that year: ${long(date)}.` });
    line = `On ${long(date)}.`;
  } else if (unit === 'month') { const months = N(n), y = ctx.birth.y + Math.floor((ctx.birth.m - 1 + months) / 12), m = (ctx.birth.m - 1 + months) % 12 + 1; date = { y, m, d: Math.min(ctx.birth.d, daysInMonth(y, m)) }; w.steps.push({ say: `${fmt(months)} months after ${short(ctx.birth)}.` }); line = `On ${long(date)}.`; }
  else {
    const secs = n * size(unit); if (secs > 10n ** 13n) return sorry('big', 'That\'s further off than the calendar goes. Nobody lives that long.');
    const at = new Date(bornAt(ctx.birth, ctx.birthTime).getTime() + N(secs) * 1000); date = todayOf(at);
    const top = LADDERS.time.find(id => size(id) <= secs);
    if (top && top !== unit) { const c = chain(n, unit, top); if (c.ok) { w.steps.push(...c.steps, { say: `${c.answer.line} Those are plain 365-day years.` }); } }
    w.steps.push({ say: `Counted on the real calendar from when you were born, leap days and all, it lands on ${long(date)}.` });
    line = size(unit) < size('day') ? `On ${long(date)}, at about ${clock(at.getHours(), at.getMinutes())}.` : `On ${long(date)}.`;
    if (size(unit) < size('day') && !ctx.birthTime) w.notes.push('The time of day is a guess: it counts from noon on the day you were born. Dad can set the real time on his page.');
  }
  const d = between(today, date), a = age(ctx.birth, date);
  w.notes.push(d > 0 ? `That's ${plural(d, 'day', 'days')} from now. You'll be ${a.years}.` : d === 0 ? 'That\'s today.' : `That was ${plural(-d, 'day', 'days')} ago. You were ${a.years}.`);
  w.links.push({ label: 'See it on the year wheel', href: `#/time/year/${date.y}/${date.m}/${date.d}` });
  return finish(w, short(date), null, line, { extra: weekday(date) });
}

// ---------- the calendar itself ----------
function leapYear(y) {
  const w = W('leap', `Is ${y} a leap year?`), q = Math.floor(y / 4), leap = isLeap(y);
  const plainShare = (by, say) => ({ say, eq: `${y} ÷ ${by}`, out: BigInt(Math.floor(y / by)), rem: BigInt(y % by), unit: '', remUnit: '', plain: true, how: y % by ? [`${by} × ${Math.floor(y / by)} = ${by * Math.floor(y / by)}`, `${y} ${MINUS} ${by * Math.floor(y / by)} = ${y % by}`] : [`${by} × ${y / by} = ${y}`] });
  w.steps.push(plainShare(4, 'A leap year has to split evenly into 4.'));
  if (y % 4) w.steps.push({ say: `${y % 4} left over, so no.` });
  else if (y % 100) w.steps.push({ say: 'Nothing left over, so yes.' });
  else { w.steps.push({ say: 'It splits into 4. But years ending in 00 have a stricter rule: they must split evenly into 400.' }, plainShare(400, 'Try 400.')); w.steps.push({ say: y % 400 ? `${y % 400} left over, so no.` : 'Nothing left over, so yes.' }); }
  w.notes.push(leap ? `February ${y} has 29 days, and the year has 366.` : `February ${y} has 28 days, and the year has 365.`);
  if (!leap) { let n = y + 1; while (!isLeap(n)) n++; w.notes.push(`The next leap year after it is ${n}.`); }
  w.links.push({ label: 'See why on the year wheel', href: `#/time/year/${y}` });
  return finish(w, leap ? 'Yes' : 'No', null, leap ? `Yes, ${y} is a leap year.` : `No, ${y} is not a leap year.`, { q });
}
function monthDays(m, y, ctx) {
  const w = W('month', `Days in ${MONTHS[m - 1]}${y ? ' ' + y : ''}`), yy = y || ctx.now.getFullYear(), n = daysInMonth(yy, m);
  if (m === 2) { w.steps.push({ say: 'February is the short one: 28 days, and 29 in a leap year.' }, { say: isLeap(yy) ? `${yy} is a leap year.` : `${yy} is not a leap year.` }); }
  else w.steps.push({ say: 'September, April, June and November have 30. All the rest have 31, except February.' });
  w.links.push(numLink(n));
  return finish(w, BigInt(n), 'days', `${MONTHS[m - 1]}${m === 2 ? ' ' + yy : ''} has ${n} days.`);
}

// ---------- rounding: "round 4,567 to the nearest hundred" ----------
const ROUND_TO = { ten: 1, hundred: 2, thousand: 3, '10 thousand': 4, 'ten thousand': 4, '100 thousand': 5, 'hundred thousand': 5, million: 6, '10 million': 7, 'ten million': 7, '100 million': 8, 'hundred million': 8, billion: 9 };
const roundPlace = t => (/^10+$/.test(t) ? t.length - 1 : ROUND_TO[t.replace(/^(?:a|one|1) /, '')] || 0);
function roundTo(n, k) {
  if (n >= 10n ** 12n || k > 12) return sorry('big', 'That one is too big for me to round. Try one under a trillion.');
  const v = N(n), t = sit(v, k), w = W('number', `${fmt(v)} to the nearest ${placeName(k)}`), hills = k <= 3 && v <= 999999;
  for (const x of roundTell(v, k).slice(1)) if (x.t !== 'fine') w.steps.push({ say: x.text });
  w.links.push({ label: hills ? 'Roll it on the hills' : 'Make it rounder', href: `#/round/${hills ? 'roll' : 'much'}/${v}/${k}` }, numLink(t.to));
  return finish(w, BigInt(t.to), null, `${fmt(v)} to the nearest ${placeName(k)} is ${fmt(t.to)}.`);
}

// ---------- the horizon: "how far can you see from 200 feet up" ----------
function horizon(n, unit) {
  const feet = N(n) * (unit === 'feet' ? 1 : 5280); if (feet < 1 || feet > 5280e6) return sorry('big', 'Try a height between 1 foot and a million miles.');
  const d = see(feet), up = `${fmt(n)} ${unit === 'feet' ? (n === 1n ? 'foot' : 'feet') : n === 1n ? 'mile' : 'miles'}`, w = W('number', `How far you can see from ${up} up`);
  w.steps.push({ say: 'The Earth is a ball, so the ground curves down and away. The edge of what you can see is called the horizon.' }, { say: `From ${up} up, that edge is about ${milesSay(d)} miles away.` }, { say: 'Go 4 times as high and you see only about twice as far.' });
  if (feet >= 3 && feet <= 250 * 5280) w.links.push({ label: 'See it from the side', href: `#/circle/far/${feet}` });
  return finish(w, `About ${milesSay(d)}`, 'miles', `From ${up} up you can see about ${milesSay(d)} miles, if nothing is in the way.`, { small: true });
}

// ---------- about one number ----------
function numberFact(n, what) {
  if (n > 10n ** 12n) return sorry('big', 'That one is too big for me to take apart. Try one under a trillion.');
  const v = N(n), w = W('number', `${fmt(v)}`), yes = b => finish(w, b ? 'Yes' : 'No', null, '');
  w.links.push(numLink(v));
  if (what === 'prime' || what === 'composite') {
    const p = isPrime(v), pf = primeFactors(v);
    w.steps.push({ say: v < 2 ? `${v} is neither prime nor composite.` : p ? 'No smaller number, except 1, fits into it evenly. Its dots only make one long row.' : `${pf.map(fmt).join(' × ')} = ${fmt(v)}. So it's built from smaller numbers.` });
    yes(what === 'prime' ? p : v > 1 && !p); w.answer.line = `${fmt(v)} is ${p ? 'prime' : v < 2 ? 'neither prime nor composite' : 'not prime. It\'s composite'}.`; return w;
  }
  if (what === 'even' || what === 'odd') { const e = v % 2 === 0; w.steps.push({ say: `Only the last digit matters: ${v % 10}.` }); yes(what === 'even' ? e : !e); w.answer.line = `${fmt(v)} is ${e ? 'even' : 'odd'}.`; return w; }
  if (what === 'square') { const lo = Math.floor(Math.sqrt(v)), sq = lo * lo === v; w.steps.push({ say: sq ? `${fmt(lo)} × ${fmt(lo)} = ${fmt(v)}` : `${fmt(lo)} × ${fmt(lo)} = ${fmt(lo * lo)} is too small, and ${fmt(lo + 1)} × ${fmt(lo + 1)} = ${fmt((lo + 1) ** 2)} is too big.` }); yes(sq); w.answer.line = `${fmt(v)} is ${sq ? '' : 'not '}a square number.`; return w; }
  if (what === 'triangle') { const t = triangleOf(v); w.steps.push({ say: t ? `1 + 2 + 3 and so on up to ${fmt(t)} makes ${fmt(v)}.` : 'No stack of 1 + 2 + 3 and so on lands exactly on it.' }); yes(!!t); w.answer.line = `${fmt(v)} is ${t ? '' : 'not '}a triangle number.`; return w; }
  if (what === 'perfect') { const p = PERFECT.includes(v); w.steps.push({ say: p ? `Its smaller factors add up to itself: ${factors(v).slice(0, -1).map(fmt).join(' + ')} = ${fmt(v)}` : 'Its smaller factors don\'t add up to itself.' }); yes(p); w.answer.line = `${fmt(v)} is ${p ? '' : 'not '}a perfect number.`; return w; }
  if (what === 'factors') { const f = factors(v); w.steps.push({ say: v < 1 ? 'Zero is a special case.' : `These all fit into ${fmt(v)} with nothing left over.` }); return finish(w, f.map(fmt).join(', '), null, `The factors of ${fmt(v)} are ${list(f.map(fmt))}.`, { small: true }); }
  if (what === 'binary') { w.steps.push({ say: 'Binary counts with only 1 and 0. Each place is worth double the one to its right: 1, 2, 4, 8, 16.' }); return finish(w, v.toString(2), null, `${fmt(v)} in binary.`, { small: v > 255 }); }
  if (what === 'roman') { const r = roman(v); if (!r) return sorry('big', 'Roman numerals only go from 1 to 3,999. The Romans had no zero.'); w.steps.push({ say: 'I is 1, V is 5, X is 10, L is 50, C is 100, D is 500, M is 1,000.' }); return finish(w, r, null, `${fmt(v)} in Roman numerals.`); }
  w.steps.push({ say: 'That\'s how to say it.' }); return finish(w, fmt(v), null, words(v) + '.', { words: words(v) });
}

// ---------- plain sums, with fractions kept exact ----------
const gcd = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };
const R = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; };
const showR = x => { if (x.d === 1n) return fmt(x.n); const neg = x.n < 0n, a = neg ? -x.n : x.n, whole = a / x.d; return (neg ? MINUS : '') + (whole ? `${fmt(whole)} and ${a % x.d}/${x.d}` : `${a % x.d}/${x.d}`); };
const PREC = { '+': 1, [MINUS]: 1, '×': 2, '÷': 2, '^': 3 };
function sums(expr) {
  const tokens = expr.replace(/\s+/g, '').match(/\d+|[+−×÷^()]/g) || [], out = [], ops = [];
  if (tokens.join('') !== expr.replace(/\s+/g, '')) return null;
  let prev = null;
  for (const t of tokens) {
    if (/\d/.test(t)) out.push(R(BigInt(t)));
    else if (t === '(') ops.push(t);
    else if (t === ')') { while (ops.length && ops[ops.length - 1] !== '(') out.push(ops.pop()); if (!ops.length) return null; ops.pop(); }
    else { if (prev in PREC) return null; if (prev === null || prev === '(') { if (t !== MINUS) return null; out.push(R(0n)); } while (ops.length && ops[ops.length - 1] !== '(' && (PREC[ops[ops.length - 1]] > PREC[t] || (PREC[ops[ops.length - 1]] === PREC[t] && t !== '^'))) out.push(ops.pop()); ops.push(t); }
    prev = t;
  }
  while (ops.length) { const o = ops.pop(); if (o === '(') return null; out.push(o); }
  const st = [], steps = [];
  for (const t of out) {
    if (typeof t !== 'string') { st.push(t); continue; }
    const b = st.pop(), a = st.pop(); if (!a || !b) return null;
    let v;
    if (t === '+') v = R(a.n * b.d + b.n * a.d, a.d * b.d);
    else if (t === MINUS) v = R(a.n * b.d - b.n * a.d, a.d * b.d);
    else if (t === '×') v = R(a.n * b.n, a.d * b.d);
    else if (t === '÷') { if (b.n === 0n) return { zero: true }; v = R(a.n * b.d, a.d * b.n); }
    else { if (b.d !== 1n || b.n < 0n || b.n > 400n || a.d !== 1n) return { big: true }; v = R(a.n ** b.n); if (v.n.toString().length > 130) return { big: true }; }
    steps.push({ t, a, b, v }); st.push(v);
  }
  return st.length === 1 ? { value: st[0], steps } : null;
}
function arithmetic(s) {
  let e = s.replace(/^(?:what is|what's|whats|how much is|work out|calculate|what does|what do you get for|what are)\s+/, '').replace(/\s*(?:equals?|=|make|makes|is)$/, '');
  e = e.replace(/\bhalf of (\d+)/g, '($1 ÷ 2)').replace(/\b(?:double|twice) (\d+)/g, '($1 × 2)').replace(/\ba quarter of (\d+)/g, '($1 ÷ 4)');
  e = e.replace(/\bto the power of\b|\bto the\b(?= \d)/g, '^').replace(/\bsquared\b/g, '^ 2').replace(/\bcubed\b/g, '^ 3');
  e = e.replace(/\b(?:plus|added to|add|and)\b/g, '+').replace(/\b(?:minus|take away|takeaway|subtract|less)\b/g, MINUS).replace(/\b(?:times|multiplied by|lots of|groups of)\b/g, '×').replace(/\b(?:divided by|shared between|shared by|over)\b/g, '÷');
  e = e.replace(/([\d)])\s*[x*]\s*(?=[\d(])/g, '$1 × ').replace(/\//g, '÷').replace(/-/g, MINUS).replace(/\*/g, '×');
  if (!/^[\d\s+−×÷^()]+$/.test(e) || !/[+−×÷^]/.test(e)) return null;
  const res = sums(e); if (!res) return null;
  if (res.zero) return sorry('zero', 'You can\'t share something among zero groups. Dividing by zero has no answer, and that\'s true for everyone.');
  if (res.big) return sorry('big', 'That makes a number too enormous to write out here.');
  const w = W('sum', e.replace(/\s+/g, ' ').replace(/\^ ?/g, ' to the power of ').trim()), one = res.steps.length === 1;
  for (const st of res.steps) {
    const { t, a, b, v } = st, ints = a.d === 1n && b.d === 1n, small = ints && safe(a.n) && safe(b.n) && a.n >= 0n && b.n >= 0n && a.n < 10n ** 9n && b.n < 10n ** 9n, A = N(a.n), B = N(b.n);
    if (t === '^') { w.steps.push({ eq: `${showR(a)} to the power of ${showR(b)}`, out: v.n, unit: '', say: B === 0 ? 'Anything to the power of 0 is 1.' : B === 1 ? 'To the power of 1 is just the number itself.' : `That's ${fmt(A)} written ${fmt(B)} times, with × between them.`, how: B >= 2 && B <= 6 ? [`${Array(B).fill(fmt(A)).join(' × ')} = ${fmt(v.n)}`] : null }); continue; }
    if (t === '÷' && ints && one && v.d !== 1n && a.n >= 0n && b.n > 0n) { w.steps.push(shareStep(a.n, b.n, '', '', '')); continue; }
    const step = { eq: `${showR(a)} ${t} ${showR(b)}`, out: v.d === 1n ? v.n : showR(v), unit: '' };
    if (small && v.d === 1n) {
      step.how = t === '+' ? explainAdd(A, B) : t === MINUS ? explainSub(A, B) : t === '×' ? explainMul(A, B) : explainDiv(A, B);
      step.op = { t, a: A, b: B }; if (t === '×') step.idea = mulIdea(A, B);
    }
    w.steps.push(step);
  }
  const v = res.value, last = res.steps[res.steps.length - 1];
  if (v.d === 1n) {
    finish(w, v.n, null, `${fmt(v.n)}.`); if (!w.answer.words) w.notes.push(`That's a number with ${v.n.toString().length} digits. It's too big to have an everyday name.`);
    if (v.n >= 1000n && res.steps.some(x => x.t === '×' || x.t === '^')) w.predict = v.n;
    if (v.n >= 0n && v.n <= 10n ** 12n) w.links.push(numLink(v.n));
  } else if (one && last.t === '÷' && last.a.d === 1n && last.b.d === 1n && last.a.n >= 0n && last.b.n > 0n) {
    const q = last.a.n / last.b.n, r = last.a.n % last.b.n;
    finish(w, q, null, `${fmt(q)}, with ${fmt(r)} left over.`, { extra: `with ${fmt(r)} left over` });
    w.notes.push(`Shared out exactly, each gets ${showR(v)}.`);
  } else finish(w, showR(v), null, `${showR(v)}.`);
  return w;
}

// ---------- questions with a true answer that isn't a sum ----------
const SAY = [
  [/\b(?:littlest|smallest|tiniest|lowest|least) number\b/, 'The littlest number', 'There isn\'t one', 'Whatever number you name, half of it is smaller, and half of that is smaller still. And below zero you can always go one lower.', { label: 'Hunt for it', href: '#/little/zoom' }],
  [/\bzeno/, 'Zeno\'s paradox', 'A puzzle about halves', 'To get anywhere you first have to get halfway, then halfway again, for ever. Zeno asked how anything ever arrives. The answer: the halves get quicker and quicker, and all of them together add up to the whole way.', { label: 'Try it with a frog', href: '#/little/half' }],
  [/\b(?:biggest|largest|highest|last|final) number\b|\bnumbers? ever end\b|\bhow many numbers\b/, 'The biggest number', 'There isn\'t one', 'Whatever number you name, you can add 1 and get a bigger one. Numbers never end.'],
  [/\binfinity\b|\bforever\b/, 'Infinity', 'Not a number', 'Infinity isn\'t a number you can count to. It means going on and on with no end at all.'],
  [/\bgoogolplex\b/, 'A googolplex', '1 with a googol zeros', 'There isn\'t enough room in the whole universe to write it out, even with a zero on every atom.'],
  [/\bgoogol\b/, 'A googol', '1 with 100 zeros', 'That\'s more than all the atoms in everything we can see.'],
  [/\bpi\b/, 'Pi', 'A little more than 3', 'Pi is how many times a circle\'s width fits around its edge. It starts 3.14159, and its digits never end and never settle into a repeat.'],
  [/\bsmallest number\b/, 'The smallest number', 'There isn\'t one', 'Below zero the numbers keep going down forever: −1, −2, −3 and on.'],
];

// ---------- the reader ----------
function answer(question, ctx) {
  const s = clean(question); let m;
  if (!s) return sorry('unknown');
  const now = ctx.now.getFullYear(), today = todayOf(ctx.now);
  const U = w => unitId(w);

  // ages
  if (/^how old am i(?: now| today| right now)?$/.test(s)) return howOld(null, ctx);
  if ((m = s.match(/^how old am i in (\w+)$/)) && U(m[1])) return howOld(U(m[1]), ctx);
  if ((m = s.match(/^how many (\w+) (?:old am i|have i (?:been alive|lived|been around)(?: for)?|(?:since|ago was) (?:i was born|my birth))$/)) && U(m[1])) return howOld(U(m[1]), ctx);
  if ((m = s.match(/^how old (?:will i be|am i|will i turn|was i|would i be) in (?:the year )?(\d{4})$/))) {
    if (!ctx.birth) return sorry('birthday');
    const y = Number(m[1]); if (y < ctx.birth.y) { const w = yearSpan(y, ctx.birth.y, `Before you were born`, 'before you were born'); return w; }
    const w = yearSpan(ctx.birth.y, y, `Your age in ${y}`, 'old'); w.steps.unshift({ say: `You were born in ${ctx.birth.y}.` }); w.notes.push(`You turn ${y - ctx.birth.y} on your birthday that year. Before it, you're still ${y - ctx.birth.y - 1}.`); return w;
  }
  if ((m = s.match(/^how old (?:is|was|will|would) (?:someone|somebody|a person)(?: be)?(?: who (?:was|is))? born in (\d{4})(?: be)?(?: in (\d{4}))?$/))) { const by = Number(m[1]), y = m[2] ? Number(m[2]) : now; if (y >= by) { const w = yearSpan(by, y, `Born in ${by}`, 'old'); w.notes.push('That\'s after their birthday. Before it, one less.'); return w; } }
  if ((m = s.match(/^when (?:will i|do i|am i going to|did i|was i)(?: be| turn| be turning)? (\d+)(?: (\w+))?(?: old)?$/))) { const u = m[2] ? U(m[2]) : 'year'; if (u && UNITS[u].fam.match(/time|month/)) return whenOld(BigInt(m[1]), u, ctx); }

  // true answers that aren't sums
  for (const [re, title, big, say, link] of SAY) if (re.test(s) && !/\d/.test(s)) { const w = W('say', title); w.steps.push({ say }); if (link) w.links.push(link); return finish(w, big, null, `${big}. ${say}`, { small: big.length > 12 }); }

  // how far you can see
  if ((m = s.match(/^how far (?:can|could|would) (?:i|you|we|someone|a person) see (?:from|if (?:i|you|we) (?:am|are|were)) (\d+) (feet|foot|miles?)(?: up| high| tall| above the ground| in the air)*$/))) return horizon(BigInt(m[1]), /^f/.test(m[2]) ? 'feet' : 'miles');

  // rounding
  if ((m = s.match(/^(?:what is |what's |whats )?(?:round(?:ing)? (?:off )?)?(\d+) (?:rounded )?(?:off )?to the nearest (.+)$/)) && roundPlace(m[2])) return roundTo(BigInt(m[1]), roundPlace(m[2]));

  // years
  if ((m = s.match(/^(?:how many years|how long)(?: has it been| is it)? (?:since|ago was|ago is|from) (?:the year )?(\d{1,4})( bce?)?$/))) return sinceYear(Number(m[1]), !!m[2], ctx);
  if ((m = s.match(/^how many years (?:until|till|til|to|before|is it until|are there until) (?:the year )?(\d{4})$/))) return sinceYear(Number(m[1]), false, ctx);
  if ((m = s.match(/^how many years (?:are there |is it )?(?:from|between) (\d{1,4}) (?:to|and|until|till) (\d{1,4})$/))) { const a = Number(m[1]), b = Number(m[2]); return yearSpan(Math.min(a, b), Math.max(a, b), `From ${Math.min(a, b)} to ${Math.max(a, b)}`, ''); }
  if ((m = s.match(/^what year (?:was it|was|is) (\d+) years ago$/))) { const n = Number(m[1]), y = now - n, w = W('years', `${fmt(n)} years ago`); w.steps.push({ say: `This year is ${now}.` }, { eq: `${now} ${MINUS} ${n}`, out: y > 0 ? BigInt(y) : `${1 - y} BC`, unit: '', plain: true, how: y > 0 ? explainSub(now, n).map(x => x.replace(/,/g, '')) : null }); if (y <= 0) w.notes.push('It goes back past the year 1. There was no year zero, so the count skips straight from 1 to 1 BC.'); return finish(w, y > 0 ? String(y) : `${1 - y} BC`, null, `The year ${y > 0 ? y : (1 - y) + ' BC'}.`); }
  if ((m = s.match(/^what year (?:will it be|is it|is|will be) (?:in )?(\d+) years(?: from now| from today)?$/))) { const n = Number(m[1]), w = W('years', `${fmt(n)} years from now`); w.steps.push({ say: `This year is ${now}.` }, { eq: `${now} + ${n}`, out: String(now + n), unit: '', plain: true, how: [`${now} + ${n} = ${now + n}`] }); if (ctx.birth) w.notes.push(`You'll turn ${now + n - ctx.birth.y} that year.`); return finish(w, String(now + n), null, `The year ${now + n}.`); }

  // the calendar
  if ((m = s.match(/^(?:is|was|will) (?:the year )?(\d{1,4}) (?:be )?a leap year$/))) return leapYear(Number(m[1]));
  if (/^is (?:this year|it) a leap year$/.test(s)) return leapYear(now);
  if (/^(?:is|will) next year (?:be )?a leap year$/.test(s)) return leapYear(now + 1);
  if (/^(?:when is|what is|when's|whens) the next leap year$/.test(s)) { let y = now; if (!isLeap(y) || between(today, { y, m: 2, d: 29 }) < 0) { y++; while (!isLeap(y)) y++; } const w = leapYear(y); w.title = 'The next leap year'; w.answer.big = String(y); w.answer.line = `${y}. Its leap day is ${long({ y, m: 2, d: 29 })}.`; return w; }
  if ((m = s.match(new RegExp(`^how many days (?:are |were |will be |does |did )?(?:there )?(?:in )?${MON_RE}(?: have)?(?: (?:of |in )?(\\d{4}))?(?: have)?$`)))) return monthDays(monthNo(m[1]), m[2] && Number(m[2]), ctx);
  if ((m = s.match(/^how many days (?:are |were |will be )?(?:there )?in (?:the year )?(\d{4})$/))) { const y = Number(m[1]), w = leapYear(y); w.title = `Days in ${y}`; w.answer.big = String(daysInYear(y)); w.answer.unit = 'days'; w.answer.line = `${y} has ${daysInYear(y)} days.`; return w; }
  if (/^how many days (?:are )?(?:there )?in a leap year$/.test(s)) { const w = W('month', 'Days in a leap year'); w.steps.push({ say: 'One more than usual: February gets a 29th day.', eq: '365 + 1', out: 366n, unit: 'days' }); return finish(w, 366n, 'days', 'A leap year has 366 days.'); }
  if (/^how many days (?:are )?(?:there )?in this year$/.test(s)) { const w = leapYear(now); w.title = `Days in ${now}`; w.answer.big = String(daysInYear(now)); w.answer.unit = 'days'; w.answer.line = `${now} has ${daysInYear(now)} days.`; return w; }
  if (/^what day of the year is (?:it|today)$|^what number day is (?:it|today)$/.test(s)) { const n = dayOfYear(today), w = W('days', 'Day of the year'); w.steps.push(...(today.m === 1 ? [{ say: `January ${today.d}.` }] : dayCount({ y: today.y - 1, m: 12, d: 31 }, today).steps.slice(1))); w.links.push(numLink(n)); return finish(w, BigInt(n), null, `Today is day ${n} of ${daysInYear(today.y)}.`, { extra: `of ${daysInYear(today.y)}` }); }

  // which day, what date
  if (/^what(?:'s| is) (?:today|todays date|the date|the date today|today's date)$|^what day is it(?: today)?$|^what is the date today$/.test(s)) return whichDay(today, 'Today', ctx);
  if ((m = s.match(/^what (?:day|date)(?: of the week)? (?:was|is|will|were)(?: it)?(?: be)? (?:on )?(?:in )?(\d+) (day|week|year)s?(?: (ago|from now|from today|later|time))?$/)) || (m = s.match(/^what (?:is|was|will be) the date (?:in )?(\d+) (day|week|year)s?(?: (ago|from now|from today|later))?$/))) {
    const n = Number(m[1]) * (m[3] === 'ago' || /\bwas\b/.test(s) && !m[3] ? -1 : 1);
    const date = m[2] === 'year' ? birthdayIn(today, today.y + n) : addDays(today, n * (m[2] === 'week' ? 7 : 1));
    return whichDay(date, `${fmt(Math.abs(n))} ${m[2]}${Math.abs(n) === 1 ? '' : 's'} ${n < 0 ? 'ago' : 'from now'}`, ctx);
  }
  if ((m = s.match(/^what day(?: of the week)? (?:was|is|will|were)(?: it)?(?: be)?(?: on)? (.+?)(?: be| on)?$/))) { const t = parseDay(m[1], ctx); if (t && t.need) return sorry('birthday'); if (t) return whichDay(t.date, t.name[0].toUpperCase() + t.name.slice(1), ctx); }
  if ((m = s.match(/^when(?:'s| is| was) (.+)$/))) { const t = parseDay(m[1], ctx); if (t && t.need) return sorry('birthday'); if (t && !t.year) { const w = whichDay(t.date, t.name[0].toUpperCase() + t.name.slice(1), ctx), d = between(today, t.date); w.answer.big = monthDay(t.date); w.answer.extra = `${weekday(t.date)}, ${t.date.y}`; if (d > 0) w.notes.push(`${plural(d, 'day', 'days')} to go.`); return w; } }

  // counting days to or from something
  if ((m = s.match(/^how (?:many|long|much longer)(?: (\w+))?(?: (?:is it|are there|are left|left|is there|do i have))? (?:until|till|til|to|before) (?:it is |it's |its )?(.+)$/))) {
    const u = m[1] ? U(m[1]) : 'day', t = parseDay(m[2], ctx);
    if (t && t.need) return sorry('birthday');
    if (t && u) { if (t.year && u === 'year') return sinceYear(t.year, false, ctx); return until(t, u, ctx); }
  }
  if ((m = s.match(/^how (?:many|long)(?: (\w+))?(?: (?:is it|has it been|have there been|are there))? (?:since|ago was|from) (.+)$/))) {
    const u = m[1] ? U(m[1]) : 'day', text = m[2].replace(/^(?:last |this past )/, ''); let t = parseDay(text, ctx);
    if (t && t.need) return sorry('birthday');
    // "since" looks back: a day with no year means the last one, not the next
    if (t && !t.exact && between(today, t.date) > 0) { const back = parseDay(`${text} ${t.date.y - 1}`, ctx); if (back && !back.need) t = { ...back, name: t.name }; else t = { ...t, date: addDays(t.date, -7) }; }
    if (t && u) return until(t, u, ctx);
  }

  // units
  if ((m = s.match(/^how many (\w+) (?:are |is )?(?:there )?(?:in|make|makes|make up|is|are|are in|per|to|equal|equals) (?:a |an |one |each |every |the )?(?:(\d+) )?(\w+)$/))) { const a = U(m[1]), b = U(m[3]); if (a && b) return chain(BigInt(m[2] || 1), b, a); }
  if ((m = s.match(/^(?:what is |what's |convert |change |turn )?(\d+) (\w+) (?:in|to|into|as) (\w+)$/))) { const a = U(m[2]), b = U(m[3]); if (a && b) return chain(BigInt(m[1]), a, b); }
  if ((m = s.match(/^how (?:long|much|far|heavy|big) is (?:a |an )?(?:(\d+) )?(\w+)$/))) { const a = U(m[2]); if (a) { const w = spreadOut(BigInt(m[1] || 1), a); if (w) return w; } }

  // about one number
  if ((m = s.match(/^is (\d+) (?:a |an )?(prime|even|odd|square|composite|perfect|triangle|triangular)(?: number)?$/))) return numberFact(BigInt(m[1]), m[2] === 'triangular' ? 'triangle' : m[2]);
  if ((m = s.match(/^(?:what are )?(?:all )?(?:the )?factors of (\d+)$|^what (?:numbers? )?(?:goes|go|fits?|divides?) (?:evenly )?into (\d+)$/))) return numberFact(BigInt(m[1] || m[2]), 'factors');
  if ((m = s.match(/^(?:what is |what's |whats |write |show )?(\d+) (?:in|as) (binary|roman numerals?|roman|words)$/))) return numberFact(BigInt(m[1]), m[2].startsWith('roman') ? 'roman' : m[2]);
  if ((m = s.match(/^how do (?:you|i) (?:say|spell|write|read) (\d+)$/))) return numberFact(BigInt(m[1]), 'words');
  if ((m = s.match(/^what (?:comes|is|number is|number comes) (after|before) (\d+)$/))) { const n = BigInt(m[2]) + (m[1] === 'after' ? 1n : -1n), w = W('sum', `What comes ${m[1]} ${fmt(BigInt(m[2]))}`); w.steps.push({ eq: `${fmt(BigInt(m[2]))} ${m[1] === 'after' ? '+' : MINUS} 1`, out: n, unit: '' }); return finish(w, n, null, `${fmt(n)}.`); }

  // sums
  const sum = arithmetic(s); if (sum) return sum;

  // just a number: go and visit it
  if ((m = s.match(/^(?:what is |what's |tell me about |show me |visit |go to )?(?:the number )?(\d+)$/))) { const n = BigInt(m[1]); if (n <= 10n ** 12n) return { ok: true, kind: 'goto', href: `#/n/${n}` }; return numberFact(n, 'words').ok ? { ...W('number', fmt(n)), steps: [{ say: 'Too big to visit, but here\'s how to say it.' }], answer: { big: fmt(n), words: words(n), line: (words(n) || fmt(n)) + '.', small: true } } : sorry('big'); }
  return sorry('unknown');
}

export { answer, clean, numify, parseDay, mulIdea, chain };

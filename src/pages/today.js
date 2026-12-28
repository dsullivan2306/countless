// Today: the date as a number, how long he's been alive (ticking), what's coming up, the Moon, and one wonder.
// The date itself is the reason to come back: every day the numbers are new.
import { h, s, num, rich } from '../ui/dom.js';
import { load, ctx, now } from '../core/store.js';
import { fmt, kinds, primeFactors } from '../core/numbers.js';
import { MONTHS, weekday, dayOfYear, daysInYear, daysInMonth, age, bornAt, ageSeconds, milestones, upcoming, moon, clock, short } from '../core/dates.js';
import { wonder } from './wonders.js';
import { sun, hms } from '../core/sun.js';
import { addDays } from '../core/dates.js';

// a row of number wheels, like a car's mileage counter; only the digits that change get the little roll
function odometer() {
  const el = h('div', { class: 'odo', role: 'img' }); let shown = '';
  const set = n => {
    const text = fmt(n); if (text === shown) return;
    if (text.length !== shown.length) { el.textContent = ''; for (const ch of text) el.append(h('span', { class: ch === ',' ? 'odo-sep' : 'odo-d' }, ch)); }
    else [...text].forEach((ch, i) => { const c = el.children[i]; if (c.textContent !== ch) { c.textContent = ch; c.classList.remove('roll'); void c.offsetWidth; c.classList.add('roll'); } });
    shown = text; el.setAttribute('aria-label', text);
  };
  return { el, set };
}
// the Moon as it looks tonight from the northern half of the world: lit on the right while it grows
function moonPic(mo, size = 96) {
  const R = 44, k = Math.abs(Math.cos(2 * Math.PI * mo.f)) * R, gibbous = mo.lit > 0.5;
  const lit = `M0,${-R} A${R},${R} 0 0 1 0,${R} A${k.toFixed(2)},${R} 0 0 ${gibbous ? 1 : 0} 0,${-R} Z`;
  return s('svg', { class: 'moon', viewBox: '-50 -50 100 100', width: size, height: size, role: 'img', 'aria-label': mo.name }, s('circle', { r: R, class: 'moon-dark' }), s('path', { d: lit, class: 'moon-lit', transform: mo.growing ? null : 'scale(-1,1)' }));
}
const days = n => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : ['In ', num(n), ' days']);

function render(root) {
  const set = load().settings, c = ctx(), t = c.today, n = dayOfYear(t), len = daysInYear(t.y), left = len - n;
  const main = h('div', { class: 'today-main' }), side = h('aside', { class: 'today-side' });
  root.append(h('div', { class: 'today' }, main, side));

  // the date, and where today sits in the year
  const bar = h('div', { class: 'yearbar', 'aria-hidden': 'true' }, MONTHS.map((name, i) => { const dm = daysInMonth(t.y, i + 1), done = i + 1 < t.m ? 1 : i + 1 > t.m ? 0 : t.d / dm; return h('span', { class: 'yb-m' + (done > 0.5 ? ' gone' : ''), style: `flex:${dm}` }, h('i', { style: `width:${(done * 100).toFixed(1)}%` }), h('b', null, name[0])); }));
  main.append(h('header', { class: 'today-head' }, h('p', { class: 'today-wd' }, weekday(t)), h('h1', { class: 'today-date' }, `${MONTHS[t.m - 1]} ${t.d}`), h('p', { class: 'today-year' }, num(t.y, String(t.y)))),
    h('div', { class: 'today-day' }, bar, h('p', null, 'Day ', num(n), ' of ', num(len), '. ', left === 0 ? 'The last day of the year.' : [num(left), left === 1 ? ' day left this year.' : ' days left this year.'])));

  // how long he's been alive
  let odo = null, born = null;
  if (set.birth) {
    born = bornAt(set.birth, set.birthTime); odo = odometer();
    const a = age(set.birth, t), weeks = Math.floor(a.totalDays / 7), wd = a.totalDays % 7;
    main.append(h('section', { class: 'panel alive' }, h('p', { class: 'alive-lead' }, set.name ? `${set.name}, you have been alive for` : 'You have been alive for'), odo.el, h('p', { class: 'alive-unit' }, 'seconds, and counting'),
      h('dl', { class: 'alive-also' }, h('div', null, h('dt', null, 'In days'), h('dd', null, num(a.totalDays))), h('div', null, h('dt', null, 'In weeks'), h('dd', null, num(weeks), wd ? [' and ', num(wd), wd === 1 ? ' day' : ' days'] : '')), h('div', null, h('dt', null, 'The usual way'), h('dd', null, num(a.years), ' years, ', num(a.months), a.months === 1 ? ' month, ' : ' months, ', num(a.days), a.days === 1 ? ' day' : ' days'))),
      set.birthTime ? null : h('p', { class: 'fine' }, 'Counted from noon on the day you were born. Dad can set the real time on his page.')));
  } else main.append(h('section', { class: 'panel alive' }, h('p', { class: 'alive-lead' }, 'How many seconds have you been alive?'), h('p', null, 'Countless can count them, once it knows your birthday. ', h('a', { href: '#/dad' }, 'Dad can add it on his page.'))));

  // one wonder
  const card = h('div', { class: 'today-wonder' });
  main.append(h('section', { class: 'panel' }, h('h2', null, 'I wonder'), card));
  wonder(card, { quiet: true });

  // coming up: special days and his own round numbers
  const rows = upcoming(t, set.birth, set.extras).slice(0, 3).map(u => ({ d: u.days, what: u.birthday ? ['your birthday. You\'ll turn ', num(u.date.y - set.birth.y), '.'] : u.name[0].toUpperCase() + u.name.slice(1) }));
  if (set.birth) for (const m of milestones(set.birth, set.birthTime, c.now).slice(0, 3)) rows.push({ d: m.inDays, what: m.kind === 'days' ? ['you\'ll be ', num(m.n), ' days old'] : ['you\'ll be ', num(m.n), ' seconds old, at about ', clock(m.at.getHours(), m.at.getMinutes())] });
  rows.sort((a, b) => a.d - b.d);
  side.append(h('section', { class: 'panel' }, h('h2', null, 'Coming up'), h('ul', { class: 'coming' }, rows.slice(0, 6).map(r => h('li', null, h('span', { class: 'coming-when' }, days(r.d)), h('span', { class: 'coming-what' }, r.what))))));

  // daylight: sunrise, sunset, and how today compares with yesterday
  if (set.place) {
    const a = sun(t, set.place), diff = a.light - sun(addDays(t, -1), set.place).light, L = hms(a.light), far = Math.abs(diff), at = d => clock(d.getHours(), d.getMinutes()), dayFrac = d => (d.getHours() * 60 + d.getMinutes()) / 1440;
    const change = far === 0 ? 'The same as yesterday.' : [far >= 120 ? [num(Math.floor(far / 60)), ' minutes and ', num(far % 60), ' seconds '] : [num(far), far === 1 ? ' second ' : ' seconds '], diff > 0 ? 'more than yesterday.' : 'less than yesterday.'];
    side.append(h('section', { class: 'panel' }, h('h2', null, 'Daylight'),
      a.rise ? h('div', { class: 'daybar', role: 'img', 'aria-label': 'The 24 hours of today, with the daylight marked' }, h('i', { style: `left:${(dayFrac(a.rise) * 100).toFixed(1)}%;width:${((dayFrac(a.set) - dayFrac(a.rise)) * 100).toFixed(1)}%` }), h('b', { style: `left:${(((c.now.getHours() * 60 + c.now.getMinutes()) / 1440) * 100).toFixed(1)}%` })) : null,
      a.rise ? h('p', null, 'Sunrise at ', at(a.rise), '. Sunset at ', at(a.set), '.') : h('p', null, a.light ? 'The Sun stays up all day.' : 'The Sun stays down all day.'),
      h('p', null, num(L.h), ' hours and ', num(L.m), ' minutes of daylight.'), h('p', null, change)));
  }

  // the Moon
  const mo = moon(c.now);
  side.append(h('section', { class: 'panel moonbox' }, moonPic(mo), h('div', null, h('h2', null, mo.name), h('p', null, 'About ', num(Math.round(mo.lit * 100)), ' parts in 100 lit up.'), h('p', null, mo.name === 'Full Moon' ? 'As round as it gets.' : mo.name === 'New Moon' ? 'Too dark to see tonight.' : mo.growing ? ['Full Moon in about ', num(mo.toFull), mo.toFull === 1 ? ' day.' : ' days.'] : ['New Moon in about ', num(mo.toNew), mo.toNew === 1 ? ' day.' : ' days.']))));

  // today's number
  const ks = kinds(n).filter(k => !['even', 'odd', 'composite', 'unit'].includes(k.id)), pf = primeFactors(n);
  side.append(h('section', { class: 'panel' }, h('h2', null, 'Day ', num(n)), ks.length ? ks.slice(0, 2).map(k => h('p', null, h('b', null, k.name + '. '), rich(k.say))) : h('p', null, rich(`${fmt(n)} is ${pf.map(fmt).join(' × ')}.`)), h('p', null, h('a', { class: 'more', href: `#/n/${n}` }, `Everything about ${fmt(n)}`))));

  if (!odo) return null;
  const tick = () => odo.set(ageSeconds(born, now()));
  tick(); const timer = setInterval(tick, 250);
  return () => clearInterval(timer);
}
export { render, moonPic, short };

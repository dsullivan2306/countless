// Today: the date as a number, how long he's been alive (ticking), what's coming up, the Moon, and one wonder.
// The date itself is the reason to come back: every day the numbers are new.
import { h, s, num, rich } from '../ui/dom.js';
import { load, ctx, now } from '../core/store.js';
import { fmt, kinds, primeFactors } from '../core/numbers.js';
import { MONTHS, weekday, dayOfYear, daysInYear, daysInMonth, age, bornAt, ageSeconds, milestones, upcoming, moon, clock, short } from '../core/dates.js';
import { wonder } from './wonders.js';
import { sun, hms } from '../core/sun.js';
import { addDays } from '../core/dates.js';
import { daySpecials, clockSpecial } from '../core/special.js';
import { HUNTS, SECRETS, REAL } from '../core/secrets.js';
import { checkDoors, newOpen } from './explore.js';
import { Pad } from '../ui/pad.js';
import { tellBtn } from '../notes/tell.js';
import { sfx } from '../ui/sound.js';
import { save, dayNo } from '../core/store.js';
import { interest } from '../brain/model.js';
import { clear } from '../ui/dom.js';

// a row of number wheels, like a car's mileage counter; only the digits that change get the little roll
function odometer() {
  const el = h('div', { class: 'odo', role: 'img' }); let shown = '';
  const set = n => {
    const text = fmt(n); if (text === shown) return;
    if (text.length !== shown.length) { el.textContent = ''; [...text].forEach((ch, i) => el.append(h('span', { class: ch === ',' ? 'odo-sep' : 'odo-d', style: `--i:${i}` }, ch))); }
    else [...text].forEach((ch, i) => { const c = el.children[i]; if (c.textContent !== ch) { c.textContent = ch; c.classList.remove('roll'); void c.offsetWidth; c.classList.add('roll'); } });
    shown = text; el.setAttribute('aria-label', text);
  };
  // a wave through the tiles, for the moment a round number goes by
  const ripple = () => { el.classList.remove('ripple'); void el.offsetWidth; el.classList.add('ripple'); };
  return { el, set, ripple };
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

  // something special about today, on the days there is something (most days there isn't)
  const specials = daySpecials({ today: t, birth: set.birth, place: set.place }), clockLine = h('p', { class: 'special-clock', 'aria-live': 'polite' });
  if (specials.length) main.append(h('section', { class: 'panel special' }, specials.map(x => h('p', null, rich(x, { plain: /\d\/\d/.test(x) })))));
  for (const d of newOpen()) if (d.recent) main.append(h('a', { class: 'panel special door-note', href: d.href }, h('b', null, `There is something new in ${d.where || 'Explore'}.`), h('span', null, ` ${d.title}: ${d.say}`)));
  for (const d of checkDoors()) main.append(h('a', { class: 'panel special door-note', href: d.href }, h('b', null, 'A new door has opened in Explore.'), h('span', null, ` ${d.title}: ${d.say}`)));

  // how long he's been alive
  let odo = null, born = null;
  if (set.birth) {
    born = bornAt(set.birth, set.birthTime); odo = odometer();
    const a = age(set.birth, t), weeks = Math.floor(a.totalDays / 7), wd = a.totalDays % 7;
    main.append(h('section', { class: 'panel alive' }, h('p', { class: 'alive-lead' }, set.name ? `${set.name}, you have been alive for` : 'You have been alive for'), odo.el, h('p', { class: 'alive-unit' }, 'seconds, and counting'), clockLine,
      h('dl', { class: 'alive-also' }, h('div', null, h('dt', null, 'In days'), h('dd', null, num(a.totalDays))), h('div', null, h('dt', null, 'In weeks'), h('dd', null, num(weeks), wd ? [' and ', num(wd), wd === 1 ? ' day' : ' days'] : '')), h('div', null, h('dt', null, 'The usual way'), h('dd', null, num(a.years), ' years, ', num(a.months), a.months === 1 ? ' month, ' : ' months, ', num(a.days), a.days === 1 ? ' day' : ' days'))),
      set.birthTime ? null : h('p', { class: 'fine' }, 'Counted from noon on the day you were born. Dad can set the real time on his page.')));
  } else main.append(h('section', { class: 'panel alive' }, h('p', { class: 'alive-lead' }, 'How many seconds have you been alive?'), h('p', null, 'Countless can count them, once it knows your birthday. ', h('a', { href: '#/dad' }, 'Dad can add it on his page.'))));

  // one wonder
  const card = h('div', { class: 'today-wonder' });
  main.append(h('section', { class: 'panel' }, h('h2', null, 'I wonder'), card));
  wonder(card, { quiet: true });

  // number hunt: one a day. A number from real life, brought back to the page it belongs to.
  const S = load(), hunt = HUNTS[dayNo() % HUNTS.length], huntBox = h('div', { class: 'hunt-body' });
  const found = n => {
    const ks = kinds(n).filter(k => !['even', 'odd', 'composite', 'unit'].includes(k.id)), pf = primeFactors(n);
    clear(huntBox).append(h('p', { class: 'hunt-n' }, num(n)), ks.length ? h('p', null, h('b', null, ks[0].name + '. '), rich(ks[0].say)) : n > 3 && pf.length > 1 ? h('p', null, rich(`${fmt(n)} is ${pf.map(fmt).join(' × ')}.`)) : n > 1 ? h('p', null, rich(`${fmt(n)} is prime: nothing fits into it but 1 and itself.`)) : null,
      REAL[n] ? h('p', null, rich(REAL[n][0])) : null, SECRETS[n] ? h('p', { class: 'hunt-secret' }, 'This number has a secret. Go and open it.') : null,
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: `#/n/${n}` }, `Visit ${fmt(n)}`), tellBtn(`I found ${fmt(n)}. ${hunt}`, { answer: fmt(n) }), h('button', { type: 'button', class: 'quiet', onclick: ask }, 'I found another')));
  };
  function ask() { const pad = Pad({ go: 'That\'s what I found', max: 7, onGo: n => { S.book.finds = [{ n, q: dayNo() % HUNTS.length, d: dayNo() }, ...(S.book.finds || [])].slice(0, 60); interest(S.brain, 'life', 2); save(); sfx.land(); found(n); } }); clear(huntBox).append(pad.el); }
  const today1 = (S.book.finds || []).find(x => x.d === dayNo());
  if (today1) found(today1.n); else huntBox.append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', onclick: ask }, 'I found one')));
  main.append(h('section', { class: 'panel hunt' }, h('h2', null, 'Number hunt'), h('p', { class: 'hunt-q' }, hunt), huntBox));

  // coming up: special days and his own round numbers
  const rows = upcoming(t, set.birth, set.extras).slice(0, 3).map(u => ({ d: u.days, what: u.birthday ? ['your birthday. You\'ll turn ', num(u.date.y - set.birth.y), '.'] : u.turns > 0 ? [u.name[0].toUpperCase() + u.name.slice(1) + `. ${u.who} will turn `, num(u.turns), '.'] : u.name[0].toUpperCase() + u.name.slice(1) }));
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
      h('p', null, num(L.h), ' hours and ', num(L.m), ' minutes of daylight.'), h('p', null, change), h('p', null, h('a', { class: 'more', href: '#/sky' }, 'See why, from space'))));
  }

  // the Moon
  const mo = moon(c.now);
  side.append(h('section', { class: 'panel moonbox' }, moonPic(mo), h('div', null, h('h2', null, mo.name), h('p', null, 'About ', num(Math.round(mo.lit * 100)), ' parts in 100 lit up.'), h('p', null, mo.name === 'Full Moon' ? 'As round as it gets.' : mo.name === 'New Moon' ? 'Too dark to see tonight.' : mo.growing ? ['Full Moon in about ', num(mo.toFull), mo.toFull === 1 ? ' day.' : ' days.'] : ['New Moon in about ', num(mo.toNew), mo.toNew === 1 ? ' day.' : ' days.']))));

  // today's number
  const ks = kinds(n).filter(k => !['even', 'odd', 'composite', 'unit'].includes(k.id)), pf = primeFactors(n);
  side.append(h('section', { class: 'panel' }, h('h2', null, 'Day ', num(n)), ks.length ? ks.slice(0, 2).map(k => h('p', null, h('b', null, k.name + '. '), rich(k.say))) : h('p', null, rich(`${fmt(n)} is ${pf.map(fmt).join(' × ')}.`)), h('p', null, h('a', { class: 'more', href: `#/n/${n}` }, `Everything about ${fmt(n)}`))));

  if (!odo) return null;
  let lastK = null, lastMin = null;
  const tick = () => {
    const n = now(), secs = ageSeconds(born, n), k = Math.floor(secs / 1000), min = n.getHours() * 60 + n.getMinutes();
    odo.set(secs);
    if (lastK !== null && k !== lastK) { odo.ripple(); sfx.tick(k); if (secs % 1000000 < 1000) { clockLine.textContent = `Right now, you turned ${fmt(k * 1000)} seconds old.`; sfx.land(); } }
    if (min !== lastMin) { const c = clockSpecial(n.getHours(), n.getMinutes()); if (c) clockLine.textContent = c; else if (lastMin !== null && !/Right now/.test(clockLine.textContent)) clockLine.textContent = ''; }
    lastK = k; lastMin = min;
  };
  tick(); const timer = setInterval(tick, 250);
  return () => clearInterval(timer);
}
export { render, moonPic, short };

// Time: two instruments. The year wheel is a whole year as a ring of days he can turn through; the ladder is
// everything that ever happened, where each rung down is ten times longer ago.
import { h, s, num, rich, clear } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx } from '../core/store.js';
import { fmt, MINUS } from '../core/numbers.js';
import { MONTHS, isLeap, daysInYear, daysInMonth, serial, fromSerial, between, weekday, weekdayIndex, monthDay, sameDay, specialDays, birthdayIn, moon } from '../core/dates.js';
import { EVENTS, yearsAgo, yearLabel } from '../core/events.js';
import { interest } from '../brain/model.js';
import { sun, hms } from '../core/sun.js';
import { part } from '../ui/where.js';

const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

// ---------- the year wheel ----------
function wheel(root, args) {
  const c = ctx(), set = load().settings, today = c.today;
  let y = Number(args[1]) || today.y, sel = args[2] && args[3] ? { y, m: Number(args[2]), d: Number(args[3]) } : y === today.y ? today : { y, m: 1, d: 1 };
  const famBox = h('section', { class: 'fam-box' }), wheelEl = h('div', { class: 'wheel' }), wrapEl = h('div', { class: 'wheel-wrap' }), svgBox = h('div', { class: 'wheel-svg' }), mid = h('div', { class: 'wheel-mid', 'aria-live': 'polite' }), fact = h('p', { class: 'wheel-fact' }), yearOut = h('b', { class: 'wheel-year' });
  const angle = (i, len) => -Math.PI / 2 + (i / len) * Math.PI * 2; let swept = false;

  function draw() {
    const len = daysInYear(y), first = serial({ y, m: 1, d: 1 }), marks = specialDays(y, set.birth, set.extras), family = marks.some(mk => mk.who), names = family && !(typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches), box = names ? 376 : 310;   // with family names round the outside, the picture needs a wider edge (on a phone there's no room: the list below has them)
    wheelEl.classList.toggle('named', names); wrapEl.classList.toggle('named', names);
    const svg = s('svg', { viewBox: `${-box} ${-box} ${box * 2} ${box * 2}`, class: 'wheel-ring', tabindex: '0', role: 'slider', 'aria-label': 'Pick a day of the year', 'aria-valuemin': '1', 'aria-valuemax': String(len) });
    // how long the daylight is, all year: a band inside the ring, fattest at midsummer
    if (set.place) { const ls = Array.from({ length: len }, (_, d) => sun(fromSerial(first + d), set.place).light), lo = Math.min(...ls), hi = Math.max(...ls), pts = []; for (let d = 0; d <= len; d++) pts.push(polar(158 + 44 * (hi > lo ? (ls[d % len] - lo) / (hi - lo) : 0.5), angle(d + 0.5, len)).map(v => v.toFixed(1)).join(',')); svg.append(s('path', { d: `M${pts.join('L')}Z M${polar(150, 0).join(',')} A150,150 0 1 0 ${polar(150, Math.PI).map(v => v.toFixed(1)).join(',')} A150,150 0 1 0 ${polar(150, 0).join(',')}Z`, class: 'w-light', 'fill-rule': 'evenodd' })); }
    const isToday = i => y === today.y && sameDay(fromSerial(first + i), today);
    let i = 0;
    for (let m = 1; m <= 12; m++) {
      const dm = daysInMonth(y, m), a0 = angle(i, len), a1 = angle(i + dm, len), [x0, y0] = polar(270, a0), [x1, y1] = polar(270, a1);
      svg.append(s('path', { d: `M${x0.toFixed(1)},${y0.toFixed(1)} A270,270 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`, class: 'w-month' + (m % 2 ? ' odd' : '') }));
      const [lx, ly] = polar(222, angle(i + dm / 2, len)); svg.append(s('text', { x: lx.toFixed(1), y: (ly + 6).toFixed(1), class: 'w-label' }, MONTHS[m - 1].slice(0, 3)));
      const [dx0, dy0] = polar(244, a0), [dx1, dy1] = polar(296, a0); svg.append(s('line', { x1: dx0, y1: dy0, x2: dx1, y2: dy1, class: 'w-div' }));
      i += dm;
    }
    for (let d = 0; d < len; d++) {
      const date = fromSerial(first + d), a = angle(d + 0.5, len), sunday = weekdayIndex(date) === 0, leapDay = date.m === 2 && date.d === 29;
      const [ax, ay] = polar(sunday ? 252 : 259, a), [bx, by] = polar(281, a);
      svg.append(s('line', { x1: ax.toFixed(1), y1: ay.toFixed(1), x2: bx.toFixed(1), y2: by.toFixed(1), class: 'w-day' + (sunday ? ' sun' : '') + (leapDay ? ' leap' : '') + (isToday(d) ? ' today' : '') }));
    }
    // names for birthdays only a few days apart are fanned out a little, so one doesn't sit on top of the other
    const named = marks.filter(mk => mk.who || mk.birthday).sort((p, q) => serial(p.date) - serial(q.date)), nudge = new Map();
    for (let k = 1; k < named.length; k++) { const gap = serial(named[k].date) - serial(named[k - 1].date); if (gap < 6) { nudge.set(named[k - 1], (nudge.get(named[k - 1]) || 0) - (6 - gap) / 2); nudge.set(named[k], (6 - gap) / 2); } }
    for (const mk of marks) {
      const a = angle(serial(mk.date) - first + 0.5, len), [mx, my] = polar(296, a); svg.append(s('circle', { cx: mx.toFixed(1), cy: my.toFixed(1), r: mk.birthday ? 7 : mk.who ? 5.5 : 4.5, class: 'w-mark' + (mk.birthday ? ' bday' : mk.who ? ' fam' : '') }));
      // whose birthday: the name, written outward from the dot (turned round on the left side, so it's never upside down)
      if (names && (mk.who || mk.birthday)) { const la = angle(serial(mk.date) - first + 0.5 + (nudge.get(mk) || 0), len), [tx, ty] = polar(310, la), left = Math.cos(la) < 0, deg = la * 180 / Math.PI + (left ? 180 : 0); svg.append(s('text', { x: tx.toFixed(1), y: ty.toFixed(1), dy: '.35em', 'text-anchor': left ? 'end' : 'start', transform: `rotate(${deg.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})`, class: 'w-who' + (mk.birthday ? ' me' : '') }, mk.birthday ? 'You' : mk.who.length > 9 ? mk.who.slice(0, 8) + '…' : mk.who)); }
    }
    const hand = s('g', { class: 'w-hand' }, s('line', { x1: 0, y1: -150, x2: 0, y2: -288 }), s('circle', { cx: 0, cy: -288, r: 9 }));
    svg.append(hand);
    const place = () => {
      const idx = serial(sel) - first, n = idx + 1, diff = between(today, sel), mo = moon(new Date(sel.y, sel.m - 1, sel.d, 21));
      hand.style.transform = `rotate(${((idx + 0.5) / len * 360).toFixed(2)}deg)`; svg.setAttribute('aria-valuenow', String(n)); svg.setAttribute('aria-valuetext', `${weekday(sel)}, ${monthDay(sel)}`);
      const past = sel.y < today.y || (sel.y === today.y && diff <= 0), cap = t => t[0].toUpperCase() + t.slice(1);
      const special = marks.filter(mk => sameDay(mk.date, sel)).map(mk => (mk.birthday ? `Your birthday. You ${past ? 'turned' : 'turn'} ${sel.y - set.birth.y}.` : mk.turns === 0 ? `The day ${mk.who} was born.` : mk.turns > 0 ? `${cap(mk.name)}. ${mk.who} ${past ? 'turned' : 'turns'} ${mk.turns}.` : cap(mk.name) + '.'));
      clear(mid).append(h('p', { class: 'wm-wd' }, weekday(sel)), h('p', { class: 'wm-date' }, monthDay(sel)), h('p', { class: 'wm-n' }, 'Day ', num(n), ' of ', num(len)),
        h('p', { class: 'wm-diff' }, diff === 0 ? 'Today' : [num(Math.abs(diff)), Math.abs(diff) === 1 ? ' day ' : ' days ', diff > 0 ? 'from today' : 'ago']), ...special.map(t => h('p', { class: 'wm-special' }, t)), set.place ? h('p', { class: 'wm-moon' }, (L => `${L.h} h ${L.m} min of daylight`)(hms(sun(sel, set.place).light))) : null, h('p', { class: 'wm-moon' }, mo.name));
    };
    const pick = e => { const b = svg.getBoundingClientRect(), a = Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)), i2 = Math.floor((((a + Math.PI / 2) / (Math.PI * 2)) % 1 + 1) % 1 * len); const next = fromSerial(first + Math.min(len - 1, i2)); if (!sameDay(next, sel)) { sel = next; place(); sfx.tick(i2); } };
    let down = false;
    svg.addEventListener('pointerdown', e => { down = true; svg.classList.add('drag'); svg.setPointerCapture(e.pointerId); pick(e); });
    svg.addEventListener('pointermove', e => { if (down) pick(e); });
    for (const ev of ['pointerup', 'pointercancel']) svg.addEventListener(ev, () => { down = false; svg.classList.remove('drag'); history.replaceState(null, '', `#/time/year/${sel.y}/${sel.m}/${sel.d}`); });
    svg.addEventListener('keydown', e => { const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]; if (!step) return; e.preventDefault(); const k = Math.max(0, Math.min(len - 1, serial(sel) - first + step)); sel = fromSerial(first + k); place(); });
    // the family's birthdays this year, in order: tap a name and the hand goes there
    clear(famBox); if (family) { const rows = marks.filter(mk => mk.who || mk.birthday).sort((p, q) => serial(p.date) - serial(q.date));
      famBox.append(h('h2', null, `Birthdays in ${y}`), h('ul', { class: 'fam-list' }, rows.map(mk => { const n = mk.birthday ? y - set.birth.y : mk.turns, before = serial(mk.date) <= serial(today);
        return h('li', null, h('button', { type: 'button', class: 'linkish', onclick: () => { sel = mk.date; place(); sfx.tick(serial(sel) - first); history.replaceState(null, '', `#/time/year/${sel.y}/${sel.m}/${sel.d}`); } }, mk.birthday ? 'You' : mk.who), h('span', { class: 'fam-day' }, monthDay(mk.date)), h('span', { class: 'fam-age' }, n === 0 ? 'born' : n > 0 ? [mk.birthday ? (before ? 'turned ' : 'turn ') : (before ? 'turned ' : 'turns '), num(n)] : '')); }))); }
    clear(svgBox).append(svg); if (swept) place(); else { swept = true; requestAnimationFrame(() => requestAnimationFrame(place)); }   // the first time, the hand sweeps round from the top
    yearOut.textContent = String(y);
    clear(fact).append(...rich(`${y} has ${len} days. It starts on a ${weekday({ y, m: 1, d: 1 })} and ends on a ${weekday({ y, m: 12, d: 31 })}.`, { plain: false }), isLeap(y) ? h('b', null, ' A leap year: look for the blue tick, February 29.') : '');
  }
  const jump = dy => { y = Math.max(1, Math.min(9999, y + dy)); const d = Math.min(sel.d, daysInMonth(y, sel.m)); sel = { y, m: sel.m, d }; draw(); history.replaceState(null, '', `#/time/year/${y}`); };
  wheelEl.append(svgBox, mid); root.append(wrapEl); wrapEl.append(wheelEl,
    h('div', { class: 'wheel-side' },
      h('div', { class: 'wheel-ctl' }, h('button', { type: 'button', 'aria-label': 'The year before', onclick: () => jump(-1) }, '−'), yearOut, h('button', { type: 'button', 'aria-label': 'The year after', onclick: () => jump(1) }, '+'), h('button', { type: 'button', onclick: () => { y = today.y; sel = today; draw(); } }, 'Today')),
      fact, famBox, h('p', null, h('a', { class: 'more', href: '#/sky' }, 'See the year from space')), h('p', { class: 'fine' }, 'Drag around the ring to pick a day. The longer ticks are Sundays, so each gap between them is one week. Dots outside the ring are days worth counting down to.' + (set.extras.some(e => e.who) ? ' The ones with names are birthdays.' : '') + (set.place ? ' The yellow band inside shows how long the daylight lasts: fattest in June, thinnest in December.' : '')),
      leapBox()));
  draw();
}
// why leap years: four spare quarter-days slide together into one whole day
function leapBox() {
  const quarter = i => s('path', { d: 'M0,0 L0,-26 A26,26 0 0 1 26,0 Z', class: 'lq', style: `--to: translate(250px, 62px) rotate(${i * 90}deg); --from: translate(170px, ${22 + i * 27}px)` });
  const pic = s('svg', { viewBox: '0 0 300 124', class: 'leap-pic', role: 'img', 'aria-label': 'Four years, each with a quarter of a day left over' },
    [0, 1, 2, 3].map(i => [s('rect', { x: 4, y: 6 + i * 27, width: 132, height: 19, rx: 4, class: 'ly' }), s('text', { x: 12, y: 20 + i * 27, class: 'ly-t' }, `Year ${i + 1}: 365 days`), quarter(i)]));
  const said = h('p', { class: 'leap-said' }, 'Each year has a quarter of a day left over.');
  const btn = h('button', { type: 'button', onclick: () => { const on = pic.classList.toggle('joined'); btn.textContent = on ? 'Take them apart' : 'Put them together'; clear(said).append(...rich(on ? '6 + 6 + 6 + 6 = 24 hours. One whole spare day, and it becomes February 29.' : 'Each year has a quarter of a day left over.')); if (on) sfx.yes(); } }, 'Put them together');
  return h('section', { class: 'panel leap' }, h('h2', null, 'Why leap years?'),
    h('p', null, rich('The Earth takes 365 days and almost 6 hours to go once around the Sun. A calendar can only count whole days, so every year about 6 hours are left over.')), pic, said, btn,
    h('p', { class: 'fine' }, rich('It\'s really 5 hours, 48 minutes and 46 seconds: a little under 6. To make up for that, 3 leap days get skipped every 400 years. So 1700, 1800 and 1900 had no leap day, and 2000 did.')));
}

// ---------- the ladder of time ----------
const RUNGS = ['1 year ago', '10 years', '100 years', '1,000 years', '10,000 years', '100,000 years', '1 million years', '10 million years', '100 million years', '1 billion years', '10 billion years'];
function ladder(root) {
  const c = ctx(), set = load().settings, year = c.today.y, STEP = 150, TOP = 30, GAP = 34;
  const events = EVENTS.map(e => ({ ...e, yrs: yearsAgo(e, year) }));
  if (set.birth) { const yrs = between(set.birth, c.today) / 365.25; if (yrs >= 1) events.push({ id: 'me', name: `${set.name || 'You'} ${set.name ? 'is' : 'are'} born`, year: set.birth.y, yrs: Math.floor(yrs), exact: yrs, say: 'The newest thing on this whole ladder.', me: true }); }
  events.sort((a, b) => (a.exact || a.yrs) - (b.exact || b.yrs));
  let lastY = -99; for (const e of events) { e.y = TOP + Math.log10(Math.max(1, e.exact || e.yrs)) * STEP; e.ly = Math.max(e.y, lastY + GAP); lastY = e.ly; }
  const height = Math.max(TOP + 10 * STEP, lastY) + 60, card = h('div', { class: 'panel ladder-card', 'aria-live': 'polite' }, h('h2', null, 'How long ago?'), h('p', null, 'Tap anything on the ladder.'), h('p', { class: 'fine' }, 'Each rung down is 10 times longer ago than the one above. That\'s how the dinosaurs and last year can fit on one page.'));
  let prev = null;
  const show = e => {
    sfx.tap(); interest(load().brain, 'time', 0.5); save();
    const kids = [h('h2', null, e.name), h('p', { class: 'ladder-ago' }, e.about ? 'About ' : '', num(e.yrs), e.yrs === 1 ? ' year ago' : ' years ago'), h('p', null, e.say)];
    if (e.year != null && e.year > 0) kids.push(h('p', { class: 'ladder-sum' }, rich(`${year} ${MINUS} ${e.year} = ${e.yrs}`, { plain: true })));
    else if (e.year != null) kids.push(h('p', { class: 'ladder-sum' }, `${-e.year} + ${year} ${MINUS} 1 = ${fmt(e.yrs)}`), h('p', { class: 'fine' }, `That's ${yearLabel(e.year)}. There was no year zero, so one comes off.`));
    else kids.push(h('p', { class: 'fine' }, e.id === 'bigbang' ? 'Nobody was there to see it. This is worked out from the oldest light in the sky.' : 'Nobody was there to write the date down. This is worked out from rocks and fossils.'));
    if (prev && prev !== e) { const gap = Math.abs(prev.yrs - e.yrs); const [old, young] = prev.yrs >= e.yrs ? [prev, e] : [e, prev]; kids.push(h('p', { class: 'ladder-gap' }, 'From ', h('b', null, old.name), ' to ', h('b', null, young.name), ': ', prev.about || e.about ? 'about ' : '', num(gap), gap === 1 ? ' year.' : ' years.')); }
    clear(card).append(...kids); for (const b of rail.querySelectorAll('.ev')) b.setAttribute('aria-pressed', String(b.dataset.id === e.id)); prev = e;
  };
  const rail = h('div', { class: 'ladder-rail', style: `height:${height}px` },
    RUNGS.map((label, i) => h('div', { class: 'rung', style: `top:${TOP + i * STEP}px` }, h('span', null, label))),
    events.map(e => [h('i', { class: 'ev-tick' + (e.me ? ' me' : ''), style: `top:${e.y}px` }), h('i', { class: 'ev-link', style: `top:${Math.min(e.y, e.ly)}px;height:${Math.abs(e.ly - e.y)}px` }),
      h('button', { type: 'button', class: 'ev' + (e.me ? ' me' : ''), style: `top:${e.ly}px`, 'data-id': e.id, 'aria-pressed': 'false', onclick: () => show(e) }, h('b', null, e.year != null ? yearLabel(e.year) : shortAgo(e.yrs)), ' ', e.name)]));
  root.append(h('div', { class: 'ladder' }, h('div', { class: 'ladder-scroll' }, h('p', { class: 'ladder-now' }, `Now: ${year}`), rail), card));
}
const shortAgo = n => (n >= 1e9 ? `${n / 1e9} billion` : n >= 1e6 ? `${n / 1e6} million` : fmt(n));

function render(root, args) {
  const tab = args && args[0] === 'line' ? 'line' : 'year';
  part(tab);
  root.append(h('header', { class: 'head' }, h('h1', null, 'Time'), h('p', { class: 'lede' }, tab === 'year' ? 'A whole year, one tick for every day.' : 'Everything that ever happened, on one ladder.')),
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Which instrument' }, h('a', { class: 'chip', href: '#/time/year', 'aria-pressed': String(tab === 'year') }, 'The year wheel'), h('a', { class: 'chip', href: '#/time/line', 'aria-pressed': String(tab === 'line') }, 'How long ago')));
  interest(load().brain, 'time', 0.5); save();
  if (tab === 'year') wheel(root, args || []); else ladder(root);
}
export { render };

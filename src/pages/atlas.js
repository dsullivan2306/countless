// Numbers: every number is a place. The front page is the way in (type one, or pick from the hundred chart);
// each number's own page shows what it's made of, what its dots can do, what it means as time, how else it's
// written, and where its hailstone journey goes.
import { h, s, num, rich, clear, go } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx } from '../core/store.js';
import { fmt, words, kinds, factorPairs, primeFactors, isPrime, rootOf, triangleOf, fibOf, roman, collatz } from '../core/numbers.js';
import { addDays, long, between, dayOfYear, age, birthdayIn } from '../core/dates.js';
import { spread, UNITS } from '../core/units.js';
import { EVENTS } from '../core/events.js';
import { interest } from '../brain/model.js';
import { sit } from '../core/round.js';
import { speaker } from './wonders.js';
import { wordPlay, WORDS } from '../core/life.js';
import { livingDots } from '../ui/dots.js';
import { SECRETS, REAL } from '../core/secrets.js';
import { tellBtn } from '../notes/tell.js';
import { reduced } from '../ui/dom.js';

const MAX = 10 ** 12, DOTS = 400;
const span = (n, unit) => { const parts = spread(n, unit).filter(x => x.v > 0n); return parts.map(x => `${fmt(x.v)} ${x.v === 1n ? UNITS[x.unit].one : UNITS[x.unit].many}`).join(', ').replace(/, ([^,]*)$/, ' and $1'); };

// ---------- the front page ----------
const LIGHTS = {
  none: ['Nothing lit', () => false, 'Tap any number to visit it.'],
  even: ['Evens', n => n % 2 === 0, 'Every other one. Stripes.'],
  prime: ['Primes', isPrime, 'No pattern anyone can predict. People have hunted for one for more than 2,000 years.'],
  square: ['Squares', n => !!rootOf(n), 'The gaps between them grow: 3, 5, 7, 9. Always the next odd number.'],
  triangle: ['Triangle numbers', n => !!triangleOf(n), 'The gaps grow by one each time: 2, 3, 4, 5.'],
  fib: ['Fibonacci', n => n === 1 || !!fibOf(n), 'Each is the two before it added together. They thin out fast.'],
  by: ['Counting by', null, 'Look at the shape they make. Try 9, then 11.'],
};
function front(root) {
  const c = ctx(), set = load().settings; let base = 0, light = 'none', k = 3;
  const grid = h('div', { class: 'hundred' }), cap = h('p', { class: 'hundred-cap' }), where = h('span', { class: 'hundred-where' });
  const lit = n => (light === 'by' ? n % k === 0 : LIGHTS[light][1](n));
  const paint = () => { clear(grid); let k = 0; for (let i = 1; i <= 100; i++) { const n = base + i, on = lit(n); grid.append(h('a', { href: `#/n/${n}`, class: 'cell' + (on ? ' lit' : '') + (SECRETS[n] ? ' secret' : ''), style: on ? `--i:${k}` : null }, fmt(n))); if (on && light === 'by' && k < 34 && !reduced()) { const j = k; setTimeout(() => { if (grid.isConnected) sfx.tick(j); }, j * 55); } if (on) k++; } grid.classList.toggle('slow', light === 'by'); cap.textContent = light === 'by' ? `Counting by ${k}. ${LIGHTS.by[2]}` : LIGHTS[light][2]; where.textContent = `${fmt(base + 1)} to ${fmt(base + 100)}`; };
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Light up' }, Object.entries(LIGHTS).map(([id, [name]]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === light), onclick: e => { light = id; for (const b of chips.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); stepper.hidden = id !== 'by'; paint(); } }, name)));
  const kOut = h('b', null, String(k)), stepper = h('span', { class: 'stepper', hidden: true }, h('button', { type: 'button', 'aria-label': 'Count by one less', onclick: () => { k = Math.max(2, k - 1); kOut.textContent = k; paint(); } }, '−'), kOut, h('button', { type: 'button', 'aria-label': 'Count by one more', onclick: () => { k = Math.min(25, k + 1); kOut.textContent = k; paint(); } }, '+'));
  const pad = Pad({ go: 'Go there', onGo: (v, b) => { if (b <= BigInt(MAX)) go(`#/n/${b}`); } });
  const doors = [[dayOfYear(c.today), 'today\'s day number'], ...(set.birth ? [[between(set.birth, c.today), 'your age in days']] : []), [c.today.y, 'this year'], [365, 'days in a year'], [1000000, 'a million'], [Math.floor(Math.random() * 9000) + 100, 'somewhere random'], [(sk => sk[Math.floor(Math.random() * sk.length)])(Object.keys(SECRETS).map(Number).filter(k => k > 20)), 'a number with a secret']];
  root.append(h('header', { class: 'head' }, h('h1', null, 'Numbers'), h('p', { class: 'lede' }, 'Every number is a place. Which one do you want to visit?')),
    h('div', { class: 'atlas-front' },
      h('section', { class: 'panel' }, h('h2', null, 'Go to any number'), pad.el),
      h('section', { class: 'panel' }, h('h2', null, 'Doors'), h('ul', { class: 'doors' }, doors.map(([n, what]) => h('li', null, num(n, n === c.today.y ? String(n) : undefined), h('span', null, what)))))),
    h('section', { class: 'panel' }, h('h2', null, 'The hundred chart'), chips, stepper, grid, cap,
      h('div', { class: 'hundred-nav' }, h('button', { type: 'button', onclick: () => { base = Math.max(0, base - 100); paint(); } }, 'Back a hundred'), where, h('button', { type: 'button', onclick: () => { base += 100; paint(); } }, 'On a hundred'))));
  paint();
}

// ---------- one number's dots: can they make a rectangle? ----------
function dots(n) {
  const top = Math.min(n, 40), found = new Set(), tried = new Set([1]), live = livingDots(n); let rows = 1, timer = null;
  const cap = h('p', { class: 'dots-cap', 'aria-live': 'polite' }), list = h('p', { class: 'dots-found' }), verdict = h('p', { class: 'dots-verdict' }), fall = h('div', { class: 'dots-fall' });
  const range = h('input', { type: 'range', min: '1', max: String(top), value: '1', 'aria-label': 'How many rows', oninput: () => set(Number(range.value)) });
  const need = []; for (let r = 2; r * r <= n && r <= top; r++) need.push(r);
  function set(r, quiet) {
    rows = Math.max(1, Math.min(top, r)); range.value = rows; tried.add(rows); live.setRows(rows); drawFall();
    const cols = Math.floor(n / rows), left = n - rows * cols, fits = left === 0, shape = fits && rows > 1 && cols > 1;
    if (shape) found.add(Math.min(rows, cols));
    clear(cap).append(...rich(rows === 1 ? `One long row of ${fmt(n)}.` : fits ? (cols === 1 ? `${fmt(rows)} rows of 1: the long row, standing up.` : rows === cols ? `${fmt(rows)} rows of ${fmt(cols)}. A perfect square.` : `${fmt(rows)} rows of ${fmt(cols)}. A rectangle, nothing left over.`) : `${fmt(rows)} rows of ${fmt(cols)}, and ${fmt(left)} left over.`));
    if (!quiet) (shape ? sfx.yes : sfx.tap)();
    clear(list); if (found.size) list.append('Rectangles so far: ', ...[...found].sort((a, b) => a - b).flatMap((a, i) => [i ? ', ' : '', h('button', { type: 'button', class: 'linkish', onclick: () => set(a) }, `${fmt(a)} × ${fmt(n / a)}`)]));
    if (need.every(x => tried.has(x))) clear(verdict).append(...rich(n < 4 || isPrime(n) ? (n < 2 ? `${fmt(n)} is too small to make anything but itself.` : `Every way leaves some over. Only the one long row works. That's what makes ${fmt(n)} prime.`) : `That's every rectangle ${fmt(n)} can make: ${found.size}.`));
  }
  // letting them go: a first taste of how things fall
  const WHERE = { earth: ['On Earth', 'Down they go. The Earth pulls everything toward its middle.'], moon: ['On the Moon', 'The Moon pulls about 6 times more gently than the Earth, so everything falls slower there.'], float: ['Far out in space', 'Away from any planet, nothing pulls them down at all. They just keep drifting.'] };
  function drawFall(where) {
    clear(fall);
    if (!where) return fall.append(h('button', { type: 'button', class: 'quiet', onclick: () => { live.drop('earth'); sfx.turn(); drawFall('earth'); } }, 'Let them go'));
    fall.append(h('div', { class: 'row' }, Object.entries(WHERE).map(([id, [name]]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === where), onclick: () => { live.lineUp(); setTimeout(() => { live.drop(id); drawFall(id); }, 650); } }, name)), h('button', { type: 'button', class: 'quiet', onclick: () => set(rows, true) }, 'Line them up again')), h('p', { class: 'fine' }, WHERE[where][1]));
  }
  const sweep = h('button', { type: 'button', onclick: () => { clearInterval(timer); let r = 1; set(1, true); timer = setInterval(() => { if (!live.el.isConnected || r >= top) return clearInterval(timer); set(++r, true); if (n % r === 0) sfx.tick(r); }, Math.max(160, 2400 / top)); } }, 'Try every way');
  set(1, true);
  return h('section', { class: 'panel dots' }, h('h2', null, 'Its dots'), h('p', null, `Here are ${fmt(n)} dots. Can they line up in equal rows with none left over? Poke them, too.`), live.el, cap,
    h('div', { class: 'dots-ctl' }, h('button', { type: 'button', 'aria-label': 'One row fewer', onclick: () => set(rows - 1) }, '−'), range, h('button', { type: 'button', 'aria-label': 'One row more', onclick: () => set(rows + 1) }, '+'), sweep), list, verdict, fall);
}

// ---------- one number's page ----------
function place(root, n) {
  const S = load(), c = ctx(), set = S.settings, year = c.today.y;
  S.book.visited[n] = (S.book.visited[n] || 0) + 1; interest(S.brain, 'numbers', 0.5); save();
  const name = words(n), ks = kinds(n), pf = n > 1 ? primeFactors(n) : [], pairs = n > 0 ? factorPairs(n) : [];
  const near = [n > 0 ? [n - 1, 'one less'] : null, [n + 1, 'one more'], n % 2 === 0 && n > 0 ? [n / 2, 'half'] : null, n * 2 <= MAX ? [n * 2, 'double'] : null, n * 10 <= MAX && n > 0 ? [n * 10, 'ten times'] : null, n > 0 && n * n <= MAX ? [n * n, 'times itself'] : null].filter(Boolean);
  root.append(h('header', { class: 'place-head' },
    h('div', { class: 'place-nav' }, n > 0 ? h('a', { class: 'btn', href: `#/n/${n - 1}`, 'aria-label': `Go to ${fmt(n - 1)}` }, '←') : h('span'), h('a', { class: 'btn', href: '#/numbers' }, 'All numbers'), n > 0 && n <= 9999999999 ? h('a', { class: 'btn', href: `#/blocks/${n}` }, 'See it built') : null, n < MAX ? h('a', { class: 'btn', href: `#/n/${n + 1}`, 'aria-label': `Go to ${fmt(n + 1)}` }, '→') : h('span')),
    h('h1', { class: 'place-n' + (String(n).length > 9 ? ' long' : '') }, fmt(n)), h('p', { class: 'place-words' }, name, ' ', speaker(name))));
  const col = h('div', { class: 'place' }); root.append(col);

  col.append(h('section', { class: 'panel' }, h('h2', null, 'What kind of number'), h('ul', { class: 'kinds' }, ks.map(k => h('li', null, h('b', null, k.name), h('span', null, rich(k.say)))))));
  const meet = REAL[n], secret = SECRETS[n];
  if (meet) col.append(h('section', { class: 'panel' }, h('h2', null, 'Where you meet it'), meet.map(l => h('p', null, rich(l)))));
  if (secret) {
    const box = h('div', { class: 'secret-lines' }), open = h('button', { type: 'button', class: 'primary', onclick: () => { open.remove(); sfx.land(); secret.forEach((l, i) => setTimeout(() => { if (box.isConnected) box.append(h('p', { class: 'secret-line' }, rich(l))); }, reduced() ? 0 : i * 420)); setTimeout(() => { if (box.isConnected) box.append(h('div', { class: 'row' }, tellBtn(`The secret of ${fmt(n)}`, { answer: secret[0] }))); }, reduced() ? 0 : secret.length * 420); } }, 'Open it');
    col.append(h('section', { class: 'panel secretbox' }, h('h2', null, `${fmt(n)} has a secret`), box, open));
  }
  col.append(h('section', { class: 'panel' }, h('h2', null, 'Next door'), h('ul', { class: 'doors' }, near.map(([v, what]) => h('li', null, num(v), h('span', null, what))))));
  if (n >= 2 && n <= DOTS) col.append(dots(n));
  if (n >= 2) col.append(h('section', { class: 'panel' }, h('h2', null, 'What it\'s built from'),
    pf.length > 1 ? h('p', { class: 'built' }, pf.flatMap((p, i) => [i ? ' × ' : '', num(p)]), ' = ', fmt(n)) : h('p', null, 'Nothing smaller multiplies to make it. It\'s one of the building blocks: a prime.'),
    pf.length > 1 ? h('p', { class: 'fine' }, 'Those are its primes. Every number has exactly one set of them, like a fingerprint.') : null,
    n > DOTS && pairs.length > 1 ? h('p', null, 'Rectangles it can make: ', pairs.slice(1, 13).flatMap(([a, b], i) => [i ? ', ' : '', num(a), ' × ', num(b)]), pairs.length > 13 ? ' and more.' : '.') : null,
    pairs.length <= 24 ? h('p', null, 'Everything that fits into it: ', [...pairs.map(p => p[0]), ...pairs.map(p => p[1]).reverse()].filter((x, i, a) => a.indexOf(x) === i).flatMap((f, i) => [i ? ', ' : '', num(f)]), '.') : h('p', null, rich(`${fmt(pairs.length * 2 - (rootOf(n) ? 1 : 0))} different numbers fit into it.`))));

  // as time
  const time = [];
  if (n >= 60) time.push(`${fmt(n)} seconds is ${span(n, 'second')}.`);
  if (n >= 60 && n <= 1e10) time.push(`${fmt(n)} minutes is ${span(n, 'minute')}.`);
  if (n >= 24 && n <= 1e9) time.push(`${fmt(n)} hours is ${span(n, 'hour')}.`);
  if (n >= 7 && n < 365) time.push(`${fmt(n)} days is ${fmt(Math.floor(n / 7))} ${Math.floor(n / 7) === 1 ? 'week' : 'weeks'}${n % 7 ? ` and ${n % 7} ${n % 7 === 1 ? 'day' : 'days'}` : ' exactly'}.`);
  if (n >= 365 && n <= 1e8) time.push(`${fmt(n)} days is ${span(n, 'day')}.`);
  if (n > 0 && n <= 3000000) time.push(`${fmt(n)} ${n === 1 ? 'day' : 'days'} ago was ${long(addDays(c.today, -n))}.`, `${fmt(n)} ${n === 1 ? 'day' : 'days'} from now will be ${long(addDays(c.today, n))}.`);
  if (n > 0 && n < year) time.push(`${fmt(n)} ${n === 1 ? 'year' : 'years'} ago was the year ${year - n}.`);
  if (n >= 1 && n <= 9999 && n !== year) time.push(n < year ? `The year ${n} was ${fmt(year - n)} years ago.` : `The year ${n} is ${fmt(n - year)} years away.`);
  for (const e of EVENTS) if (e.year === n) time.push(`${n}: ${e.name}. ${e.say}`);
  if (set.birth && n > 0) {
    const mine = between(set.birth, c.today), a = age(set.birth, c.today);
    if (n <= 40000) time.push(n < mine ? `You were ${fmt(n)} days old on ${long(addDays(set.birth, n))}.` : n === mine ? `You are exactly ${fmt(n)} days old today.` : `You'll be ${fmt(n)} days old on ${long(addDays(set.birth, n))}.`);
    if (n <= 120 && n !== a.years) time.push(n < a.years ? `You turned ${n} in ${set.birth.y + n}.` : `You'll turn ${n} on ${long(birthdayIn(set.birth, set.birth.y + n))}.`);
  }
  if (time.length) col.append(h('section', { class: 'panel' }, h('h2', null, 'As time'), h('ul', { class: 'lines' }, time.map(t => h('li', null, rich(t, { plain: /^\d+: |The year \d+ (was|is)/.test(t) }))))));

  // written other ways
  const ways = [];
  const rom = roman(n); if (rom) ways.push(h('li', null, h('b', null, 'Roman numerals'), h('span', { class: 'roman' }, rom)));
  if (n <= 65535) {
    const bits = Math.max(4, n.toString(2).length + (n.toString(2).length < 16 ? 1 : 0));
    ways.push(h('li', { class: 'binary' }, h('b', null, 'Binary: lights that are on or off'), h('div', { class: 'bits' }, Array.from({ length: bits }, (_, i) => { const v = 2 ** (bits - 1 - i), on = (n & v) !== 0; return h('a', { class: 'bit' + (on ? ' on' : ''), href: `#/n/${on ? n - v : n + v}`, 'aria-label': `${v}, ${on ? 'on' : 'off'}. Tap to switch.` }, h('i'), h('span', null, fmt(v))); })), h('span', { class: 'fine' }, n ? rich(`The lit ones add up: ${[...Array(bits)].map((_, i) => 2 ** (bits - 1 - i)).filter(v => n & v).map(fmt).join(' + ')}${(n & (n - 1)) === 0 ? '' : ' = ' + fmt(n)}. Tap a light to switch it and see where you land.`) : 'All off. Tap a light to switch it on.')));
  }
  if (n > 0 && n <= 30) ways.push(h('li', null, h('b', null, 'Tally marks'), h('span', { class: 'tally' }, Array.from({ length: Math.ceil(n / 5) }, (_, g) => { const k = Math.min(5, n - g * 5); return s('svg', { viewBox: '0 0 34 30', width: 34, height: 30, 'aria-hidden': 'true' }, Array.from({ length: Math.min(4, k) }, (_, i) => s('line', { x1: 5 + i * 7, y1: 4, x2: 5 + i * 7, y2: 26 })), k === 5 ? s('line', { x1: 1, y1: 22, x2: 30, y2: 8 }) : null); }))));
  if (name && n <= 1000000) ways.unshift(h('li', null, h('b', null, 'In words'), ...wordPlay(n, name).map(l => h('span', null, rich(l)))));
  if (n >= 11 && n < 1e12) ways.push(h('li', null, h('b', null, 'Rounded'), h('span', null, rich(`To the nearest ten: ${fmt(sit(n, 1).to)}.${n >= 101 ? ` To the nearest hundred: ${fmt(sit(n, 2).to)}.` : ''} `), h('a', { href: `#/round/${n <= 999999 ? 'roll' : 'much'}/${n}/1` }, n <= 999999 ? 'Roll it.' : 'Make it rounder.'))));
  const hidden = WORDS.filter(w => w.n === n);
  if (hidden.length) ways.push(h('li', null, h('b', null, 'Hiding in words'), h('span', null, hidden.map(w => w.w).join(', '), '. ', h('a', { href: '#/words' }, 'See them all.'))));
  if (ways.length) col.append(h('section', { class: 'panel' }, h('h2', null, 'Other ways to write it'), h('ul', { class: 'ways' }, ways)));

  // the hailstone journey
  if (n >= 1 && n <= 1000000) {
    const path = collatz(n), peak = Math.max(...path), W = 600, H = 150;
    const pts = path.map((v, i) => `${(10 + (path.length > 1 ? i / (path.length - 1) : 0) * (W - 20)).toFixed(1)},${(H - 8 - (v / peak) * (H - 20)).toFixed(1)}`).join(' ');
    col.append(h('section', { class: 'panel' }, h('h2', null, 'Its hailstone journey'),
      h('p', null, 'The rule: if the number is even, halve it. If it\'s odd, triple it and add 1. Then do it again.'),
      n === 1 ? h('p', null, rich('1 is where every journey ends up: 1, 4, 2, 1, round and round.')) : [
        s('svg', { class: 'hail', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `The journey from ${fmt(n)} down to 1` }, s('polyline', { points: pts }), path.length <= 80 ? path.map((v, i) => s('circle', { cx: 10 + i / (path.length - 1) * (W - 20), cy: H - 8 - (v / peak) * (H - 20), r: 2.6 })) : null),
        h('p', { class: 'hail-seq' }, path.slice(0, 14).flatMap((v, i) => [i ? ', ' : '', num(v)]), path.length > 14 ? ' and on.' : '.'),
        h('p', null, rich(`From ${fmt(n)} it takes ${fmt(path.length - 1)} ${path.length === 2 ? 'step' : 'steps'} to reach 1${peak > n ? `, climbing as high as ${fmt(peak)} on the way` : ''}.`))],
      h('p', { class: 'open' }, 'Every number anyone has ever tried ends at 1. But nobody on Earth has been able to prove it always will. It\'s one of the great unsolved puzzles.')));
  }
}

function render(root, args, name) {
  if (name === 'n') { let n; try { n = BigInt(args[0] || '0'); } catch { n = -1n; } if (n >= 0n && n <= BigInt(MAX)) return place(root, Number(n)); }
  front(root);
}
export { render };

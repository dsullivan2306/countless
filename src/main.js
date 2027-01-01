// Countless: Jasper's place for numbers, dates and time.
// This file is the frame: the row of places, getting from one to another, and remembering how long he stays.
import './style.css';
import { h, s, clear, gearPath } from './ui/dom.js';
import { load, save, flush, dayNo } from './core/store.js';
import { count, worth, played, his } from './notes/clock.js';
import { onPart } from './ui/where.js';
import { hush } from './ui/voice.js';
import * as today from './pages/today.js';
import * as ask from './pages/ask.js';
import * as atlas from './pages/atlas.js';
import * as time from './pages/time.js';
import * as wonders from './pages/wonders.js';
import * as book from './pages/book.js';
import * as dad from './pages/dad.js';
import * as explore from './pages/explore.js';
import * as play from './pages/play.js';
import * as parts from './pages/parts.js';
import * as money from './pages/money.js';
import * as rules from './pages/rules.js';
import * as words from './pages/words.js';
import * as real from './pages/real.js';
import * as shape from './pages/shape.js';
import * as blocks from './pages/blocks.js';
import * as sky from './pages/sky.js';
import * as motion from './pages/motion.js';
import * as solids from './pages/solids.js';
import * as chance from './pages/chance.js';
import * as lock from './pages/lock.js';
import * as balance from './pages/balance.js';
import * as big from './pages/big.js';
import * as codes from './pages/codes.js';
import * as market from './pages/market.js';
import * as sound from './pages/sound.js';
import * as round from './pages/round.js';
import * as circle from './pages/circle.js';
import * as little from './pages/little.js';
import { sendNotes } from './notes/send.js';
import { look, swap } from './ui/fresh.js';
import { collect } from './notes/mail.js';

const icon = (...kids) => s('svg', { viewBox: '0 0 24 24', width: 26, height: 26, 'aria-hidden': 'true', class: 'nav-icon' }, ...kids);
const PLACES = [
  ['today', 'Today', today, () => icon(s('circle', { cx: 12, cy: 12, r: 8.5 }), s('path', { d: 'M12 7v5l3.2 2' }))],
  ['ask', 'Ask', ask, () => icon(s('path', { d: gearPath(8, 9.6, 7), transform: 'translate(12 12)' }), s('circle', { cx: 12, cy: 12, r: 2.4 }))],
  ['numbers', 'Numbers', atlas, () => icon([6, 12, 18].flatMap(y => [6, 12, 18].map(x => s('circle', { cx: x, cy: y, r: 1.7, class: 'solid' }))))],
  ['explore', 'Explore', explore, () => icon(s('circle', { cx: 12, cy: 12, r: 8.5 }), s('path', { d: 'M15.6 8.4l-2 5.2-5.2 2 2-5.2z' }), s('circle', { cx: 12, cy: 12, r: 0.9, class: 'solid' }))],
  ['play', 'Play', play, () => icon(s('path', { d: gearPath(8, 6, 4.3), transform: 'translate(8.2 9)' }), s('circle', { cx: 8.2, cy: 9, r: 1.3 }), s('path', { d: gearPath(7, 5, 3.5), transform: 'translate(16.4 15.6) rotate(12)' }), s('circle', { cx: 16.4, cy: 15.6, r: 1.1 }))],
  ['wonders', 'Wonders', wonders, () => icon(s('path', { d: 'M8.6 9a3.4 3.4 0 1 1 5.3 2.8c-1.1.8-1.9 1.4-1.9 2.9' }), s('circle', { cx: 12, cy: 18.3, r: 1.1, class: 'solid' }))],
  ['book', 'My book', book, () => icon(s('path', { d: 'M3.5 5.6c2.8-1.1 5.6-1 8.5.8 2.9-1.8 5.7-1.9 8.5-.8v12.6c-2.8-1.1-5.6-1-8.5.8-2.9-1.8-5.7-1.9-8.5-.8z' }), s('path', { d: 'M12 6.4v12.6' }))],
];
const ROUTES = { ...Object.fromEntries(PLACES.map(p => [p[0], p[2]])), n: atlas, dad, time, parts, money, rules, words, real, shape, blocks, sky, motion, solids, chance, lock, balance, big, codes, market, sound, round, circle, little, setup: { render: dad.setup } };
// which place in the row lights up for pages that live behind another one
const UNDER = { n: 'numbers', time: 'explore', parts: 'explore', money: 'explore', rules: 'explore', words: 'explore', real: 'explore', shape: 'explore', blocks: 'explore', sky: 'explore', motion: 'explore', solids: 'explore', chance: 'explore', lock: 'explore', balance: 'explore', big: 'explore', codes: 'explore', market: 'explore', sound: 'explore', round: 'explore', circle: 'explore', little: 'explore' };
const nav = document.getElementById('nav'), page = document.getElementById('page');
let cleanup = null, here = null, bit = null, since = 0, touched = 0;
// Minutes for the notes are counted as he plays (notes/clock.js says why): a slice every few seconds while the app is in front and has been touched lately.
const front = () => document.visibilityState === 'visible';
function tally(on = front()) { const t = performance.now(), ms = on ? worth(t - since, since - touched) : 0; since = t; if (ms) { count(load(), here, bit, ms, dayNo()); save(); } }
for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(e, () => { touched = performance.now(); }, { capture: true, passive: true });
onPart(name => { tally(); bit = name; });
setInterval(() => { if (front()) tally(); }, 15000);

function buildNav() {
  const S = load();
  const talk = h('button', { type: 'button', class: 'nav-talk', 'aria-pressed': String(S.settings.talk), 'aria-label': 'Read things aloud', onclick: () => { S.settings.talk = !S.settings.talk; talk.setAttribute('aria-pressed', String(S.settings.talk)); if (!S.settings.talk) hush(); save(); } }, icon(s('path', { d: 'M4 9.5h3.2L12 5.5v13l-4.8-4H4z' }), s('path', { d: 'M15.5 9a4.2 4.2 0 0 1 0 6', class: 'waves' }), s('path', { d: 'M18 6.5a7.6 7.6 0 0 1 0 11', class: 'waves' })), h('span', null, 'Voice'));
  // Dad's page: hold for a second and a half, so it isn't something he bumps into
  const dadBtn = h('button', { type: 'button', class: 'nav-dad' }, 'Dad: hold'); let hold = null;
  const stop = () => { clearTimeout(hold); hold = null; dadBtn.classList.remove('holding'); };
  dadBtn.addEventListener('pointerdown', () => { dadBtn.classList.add('holding'); hold = setTimeout(() => { stop(); location.hash = '#/dad'; }, 1500); });
  for (const e of ['pointerup', 'pointercancel', 'pointerleave']) dadBtn.addEventListener(e, stop);
  dadBtn.addEventListener('contextmenu', e => e.preventDefault()); dadBtn.addEventListener('keydown', e => { if (e.key === 'Enter') location.hash = '#/dad'; });
  nav.append(h('a', { class: 'nav-name', href: '#/today' }, 'Countless'), h('div', { class: 'nav-places' }, PLACES.map(([id, label, , draw]) => h('a', { href: '#/' + id, 'data-id': id }, draw(), h('span', null, label)))), h('div', { class: 'nav-end' }, talk, dadBtn));
}
function route() {
  const [name = 'today', ...args] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean), mod = ROUTES[name] || today, id = ROUTES[name] ? name : 'today';
  tally(); touched = since; here = id; bit = null; if (his(id)) played(load(), dayNo()); save();
  if (cleanup) { try { cleanup(); } catch { /* the old page is gone anyway */ } cleanup = null; }
  hush(); clear(page); page.className = 'page-' + id; scrollTo(0, 0);
  for (const a of nav.querySelectorAll('.nav-places a')) a.toggleAttribute('aria-current', a.dataset.id === (UNDER[id] || id));
  cleanup = mod.render(page, args, name) || null;
  document.title = id === 'n' ? `${args[0]} · Countless` : 'Countless';
}
buildNav();
// this copy gets a made-up name once, so the notes can say which copy wrote them (a Safari tab and the Home Screen copy each have their own)
{ const S = load(); if (!S.device) { S.device = Math.random().toString(36).slice(2, 10); save(); } }
// a newer copy, if one is out, is swapped in as he changes page: the page he's leaving is finished with anyway
addEventListener('hashchange', () => { if (!swap()) route(); });
addEventListener('pagehide', () => { tally(); flush(); });
route();
// Notes to Dad's Mac, only if he's switched that on: a little after opening, every so often while in use, and on leaving.
setTimeout(() => sendNotes(), 6000); setInterval(() => { sendNotes(); if (document.visibilityState === 'visible') look(); }, 10 * 60000);
// when he puts it down, the notes go if it's been ten minutes since the last ones; when he picks it up, it asks whether a newer copy is out
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { tally(true); flush(); sendNotes({ soon: true }); } else { since = touched = performance.now(); if (his(here)) { played(load(), dayNo()); save(); } look(); sendNotes(); collect().then(got => { if (got.length) sendNotes(); }); } });
// settings from Dad's Mac, if any are waiting in this copy's locked mailbox (notes/mail.js). They show on the next page he opens.
setTimeout(() => collect().then(got => { if (got.length) sendNotes(); }), 2500);   // and Dad's Mac hears straight away that they arrived
addEventListener('online', () => sendNotes());   // the internet came back: anything that couldn't go can go now
// keep working with no internet once it's been opened
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

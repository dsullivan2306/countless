// Picking the lock on a shut door (the rules are in brain/lock.js). A round vault door with three bolts: each right
// answer slides one back and turns the wheel, and when the third is back the door swings open on what's behind it.
// No clues in here, no clock and no count of tries. A miss shows the working and the bolt asks something fresh.
import { h, s, rich, clear, gearPath, reduced } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx, dayNo } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { ask } from '../brain/ideas.js';
import { note, judge, strength } from '../brain/model.js';
import { diagnose, echo } from '../brain/slips.js';
import { BOLTS, bolts } from '../brain/lock.js';
import { GATED, checkDoors } from './explore.js';
import { speaker } from './wonders.js';
import { tellBtn } from '../notes/tell.js';

const ANGLES = [-34, 0, 34], OUT = 96, IN = 70;   // where the three bolts sit round the right-hand edge, and how far each slides
// move something smoothly from a to b; straight there if he's asked for stillness
function glide(ms, a, b, set, done) {
  if (reduced()) { set(b); done && done(); return; }
  const t0 = performance.now(), step = t => { const u = Math.min(1, (t - t0) / ms), e = 1 - (1 - u) ** 3; set(a + (b - a) * e); if (u < 1) requestAnimationFrame(step); else done && done(); };
  requestAnimationFrame(step);
}

function render(root, args) {
  const d = GATED.find(x => x.key === args[0]);
  if (!d) { root.append(h('header', { class: 'head' }, h('h1', null, 'No door here'), h('p', { class: 'lede' }, 'That isn\'t one of the doors.')), h('p', null, h('a', { class: 'btn', href: '#/explore' }, 'Back to Explore'))); return; }
  checkDoors();
  const S = load(), m = S.brain, already = !!S.doors[d.key];
  let plan = bolts(m, d.idea), slid = already ? BOLTS : 0, item = null, t0 = 0, turned = 0;

  // ----- the door -----
  const bars = ANGLES.map((a, i) => { const bar = s('rect', { x: 0, y: -9, width: 40, height: 18, rx: 9, class: 'lock-bolt' }); bar.setAttribute('transform', `translate(${slid > i ? IN : OUT} 0)`); return { bar, g: s('g', { transform: `rotate(${a})` }, s('rect', { x: 62, y: -13, width: 50, height: 26, rx: 13, class: 'lock-slot' }), bar) }; });
  const wheel = s('g', null, s('path', { d: gearPath(12, 52, 42), class: 'lock-gear' }));
  const art = d.draw(); for (const [k, v] of [['x', -24], ['y', -24], ['width', 48], ['height', 48]]) art.setAttribute(k, v);
  const leaf = h('div', { class: 'lock-leaf' }, s('svg', { viewBox: '-140 -140 280 280', 'aria-hidden': 'true' }, s('circle', { r: 118, class: 'lock-rim' }), s('circle', { r: 104, class: 'lock-face' }), bars.map(b => b.g), wheel, s('circle', { r: 34, class: 'lock-hub' }), art));
  const big = d.draw(); big.setAttribute('width', 110); big.setAttribute('height', 110);
  const door = h('div', { class: 'lock-door' + (already ? ' open' : ''), role: 'img', 'aria-label': `The door to ${d.title}` }, h('div', { class: 'lock-beyond' }, big), leaf);
  const paint = () => bars.forEach((b, i) => b.bar.setAttribute('class', 'lock-bolt' + (i < slid ? ' back' : i === slid ? ' now' : '')));
  const spin = (by, ms) => glide(ms, turned, turned + by, v => wheel.setAttribute('transform', `rotate(${v.toFixed(2)})`), () => { turned += by; });

  const side = h('div', { class: 'lock-side' });
  root.append(h('header', { class: 'head' }, h('h1', null, `The lock on ${d.title}`), h('p', { class: 'lede' }, 'Three bolts hold this door shut. Every right answer slides one back.')), h('section', { class: 'panel lock' }, door, side));
  paint();

  function begin() {
    item = ask(plan[slid], Math.random, ctx(), strength(m, plan[slid])); t0 = performance.now(); paint();
    const said = h('p', { class: 'wonder-said', 'aria-live': 'polite' }), work = h('div', { class: 'lock-work' }), ans = h('div', { class: 'lock-ans' });
    const lead = slid === BOLTS - 1 ? 'The last bolt. This one comes from behind the door.' : slid === 0 ? 'The first bolt.' : 'The second bolt.';
    clear(side).append(h('p', { class: 'lock-lead' }, lead), h('div', { class: 'wonder-qrow' }, h('p', { class: 'wonder-q' }, item.text), speaker(item.text)), said, work, ans,
      slid === 0 ? h('p', { class: 'fine' }, 'No clues in here. A miss costs nothing, and the door also opens by itself as you go.') : null);
    const give = v => {
      if (v === item.answer) { note(m, item.idea, judge(item, { ms: performance.now() - t0, hinted: false, tries: 1 }), { day: dayNo(), ms: performance.now() - t0 }); save(); return slide(said, ans); }
      const slip = diagnose(item, v), answer = item.kind === 'number' ? fmt(item.answer) : item.answer;
      note(m, item.idea, 'miss', { day: dayNo(), far: true }); save(); sfx.hmm();   // by his own choice, so it doesn't count against him
      said.textContent = slip ? slip.say : echo(item, v) || 'The bolt didn\'t move.';
      clear(work).append(h('p', { class: 'lock-how' }, 'Here\'s how this one goes.'), h('p', { class: 'wonder-answer' + (item.flaw ? ' small' : '') }, h('b', null, rich(answer, { plain: item.plain }))), item.explain.map(l => h('p', { class: 'wonder-line' }, rich(l, { plain: item.plain }))));
      clear(ans).append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: begin }, 'Try this bolt again'), h('a', { class: 'btn', href: '#/explore' }, 'Leave it for now')), h('p', { class: 'fine' }, 'The bolt will ask you something new.'));
    };
    if (item.kind === 'number') ans.append(Pad({ neg: item.neg, onGo: give }).el);
    else ans.append(h('div', { class: 'choices' + (item.choices.length > 4 ? ' many' : '') + (item.flaw ? ' lines' : '') }, item.choices.map(c => h('button', { type: 'button', class: 'choice', onclick: () => give(c) }, c))));
    say(item.text);
  }
  function slide(said, ans) {
    const i = slid++; clear(ans); sfx.turn(); spin(120, 700);
    glide(520, OUT, IN, v => bars[i].bar.setAttribute('transform', `translate(${v.toFixed(1)} 0)`), () => { paint(); if (slid >= BOLTS) return open(); setTimeout(() => { if (root.isConnected) begin(); }, reduced() ? 0 : 650); });
    paint(); said.textContent = slid >= BOLTS ? 'The last bolt slides back.' : slid === 1 ? 'A bolt slides back. Two to go.' : 'Two are back. One to go.';
  }
  function open() {
    S.doors[d.key] = { d: dayNo(), seen: false, picked: true }; save();
    spin(360, 900); setTimeout(() => { if (!root.isConnected) return; door.classList.add('open'); sfx.land(); say(`${d.title} is open.`); opened(true); }, reduced() ? 0 : 950);
  }
  function opened(justNow) {
    clear(side).append(h('p', { class: 'lock-lead' }, justNow ? 'You picked the lock.' : 'This door is open.'), h('p', { class: 'wonder-q' }, `${d.title} is open, and it stays open.`),
      justNow ? h('p', null, 'All three bolts, with no clues. Nobody opened this one for you.') : null, h('p', null, d.say),
      h('div', { class: 'row' }, h('a', { class: 'btn primary big', href: d.href }, 'Go in'), justNow ? tellBtn(`I picked the lock on ${d.title}`, { answer: 'Three bolts, no clues' }) : null));
  }
  if (already) opened(false); else begin();
}
export { render };

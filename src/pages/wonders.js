// Wonders: one question at a time, chosen by the learner model. Nothing is scored on screen and nothing is timed
// where he can see it. A miss gets an answer from the world (what his number would have made), a clue is always
// there, and he can skip, or ask for something harder or gentler.
import { h, s, rich, clear } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx, dayNo } from '../core/store.js';
import { IDEAS, STRANDS, ask } from '../brain/ideas.js';
import { choose, note, judge, nudge, interest, strength } from '../brain/model.js';
import { diagnose, echo } from '../brain/slips.js';
import { fmt } from '../core/numbers.js';

const isSum = t => /^[\d,\s+−×÷]+$/.test(t);
const speaker = text => h('button', { type: 'button', class: 'say', 'aria-label': 'Read it to me', onclick: () => say(text, { force: true }) },
  s('svg', { viewBox: '0 0 24 24', width: 22, height: 22, class: 'nav-icon', 'aria-hidden': 'true' }, s('path', { d: 'M4 9.5h3.2L12 5.5v13l-4.8-4H4z' }), s('path', { d: 'M15.5 9a4.2 4.2 0 0 1 0 6' }), s('path', { d: 'M18 6.5a7.6 7.6 0 0 1 0 11' })));

// Puts a wonder into `root` and keeps going for as long as he wants. o: { flavor: () => strand or null, quiet: don't read the first one aloud }
function wonder(root, o = {}) {
  const m = load().brain; let item, why, t0, tries, hinted, first = true;
  root.classList.add('wonder');

  function next() {
    const c = choose(m, { flavor: o.flavor ? o.flavor() : null, day: dayNo() });
    item = ask(c.id, Math.random, ctx(), strength(m, c.id)); why = c.why; tries = 0; hinted = false; t0 = performance.now();
    save(); draw(); if (!(first && o.quiet)) say(item.text); first = false;
  }
  function finish(how, slip) {
    note(m, item.idea, how, { day: dayNo(), ms: performance.now() - t0, slip: slip && slip.id, far: why === 'far' }); save();
  }
  function draw() {
    clear(root);
    const said = h('p', { class: 'wonder-said', 'aria-live': 'polite' }), work = h('div', { class: 'wonder-work' }), ans = h('div', { class: 'wonder-ans' }), extra = h('div', { class: 'wonder-extra' });
    const q = h('p', { class: 'wonder-q' + (isSum(item.text) ? ' sum' : '') }, item.text);
    root.append(h('div', { class: 'wonder-ask' }, why === 'far' ? h('p', { class: 'wonder-far' }, 'A far-off one, just to wonder at. Nobody expects you to know it yet.') : null, h('div', { class: 'wonder-qrow' }, q, speaker(item.text)), said, work, extra), ans);

    const reveal = (lead, right) => {
      clear(ans); clear(extra); said.textContent = lead;
      const answerText = item.kind === 'number' ? fmt(item.answer) : item.answer;
      clear(work).append(h('p', { class: 'wonder-answer' }, isSum(item.text) ? [item.text, ' = ', h('b', null, rich(answerText, { plain: item.plain }))] : h('b', null, rich(answerText, { plain: item.plain }))), ...item.explain.filter(l => !(isSum(item.text) && item.explain.length === 1 && l === `${item.text} = ${answerText}`)).map(l => h('p', { class: 'wonder-line' }, rich(l, { plain: item.plain }))));
      const again = h('button', { type: 'button', class: 'primary big', onclick: next }, 'Another one');
      ans.append(h('div', { class: 'wonder-next' }, again, h('div', { class: 'wonder-nudge' }, h('button', { type: 'button', onclick: () => { nudge(m, 1); next(); } }, 'Something harder'), h('button', { type: 'button', onclick: () => { nudge(m, -1); next(); } }, 'Something gentler'))));
      if (right) sfx.yes();
    };
    const give = given => {
      tries++;
      if (given === item.answer) { finish(judge(item, { ms: performance.now() - t0, hinted, tries })); return reveal(tries === 1 && !hinted ? 'Yes.' : 'That\'s it.', true); }
      const slip = diagnose(item, given); sfx.hmm();
      const twoWay = item.kind === 'choice' && item.choices.length <= 2;
      if (tries >= 2 || twoWay) { finish('miss', slip); return reveal(twoWay ? 'It goes the other way. Here\'s why.' : 'Here\'s how it goes.'); }
      said.textContent = slip ? slip.say : echo(item, given) || (item.explain.length > 1 ? 'That isn\'t it yet. Have another go, or ask for a clue.' : 'That isn\'t it yet. Have another go, or tap Show me.');
      if (item.kind === 'number') pad.clear(); else for (const b of ans.querySelectorAll('.choice')) if (b.textContent === String(given)) b.disabled = true;
    };

    let pad = null;
    if (item.kind === 'number') { pad = Pad({ neg: item.neg, onGo: give }); ans.append(pad.el); }
    else ans.append(h('div', { class: 'choices' + (item.choices.length > 4 ? ' many' : '') }, item.choices.map(c => h('button', { type: 'button', class: 'choice', onclick: () => give(c) }, c))));
    const clueBtn = h('button', { type: 'button', onclick: () => {
      if (!hinted && item.explain.length > 1) { hinted = true; clear(work).append(...item.explain.slice(0, -1).map(l => h('p', { class: 'wonder-line' }, rich(l, { plain: item.plain })))); clueBtn.textContent = 'Show me'; said.textContent = 'A start. Can you finish it?'; }
      else { finish(hinted ? 'help' : 'miss'); reveal('Here\'s how it goes.'); }
    } }, item.explain.length > 1 ? 'Give me a clue' : 'Show me');
    extra.append(h('div', { class: 'wonder-help' }, clueBtn, h('button', { type: 'button', onclick: () => { interest(m, IDEAS[item.idea].strand, -0.5); next(); } }, 'Skip this one')));
  }
  next();
  return { next };
}

function render(root) {
  const m = load().brain; let flavor = null;
  const card = h('div', { class: 'panel' });
  const chip = (label, id) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(flavor === id), onclick: e => { flavor = id; if (id) interest(m, id, 2); for (const b of e.target.parentNode.children) b.setAttribute('aria-pressed', String(b === e.target)); w.next(); } }, label);
  root.append(h('header', { class: 'head' }, h('h1', null, 'Wonders'), h('p', { class: 'lede' }, 'One at a time. Take as long as you like.')),
    h('div', { class: 'chips', role: 'group', 'aria-label': 'What kind' }, chip('Anything', null), Object.entries(STRANDS).filter(([id]) => Object.values(IDEAS).some(i => i.strand === id && i.make)).map(([id, name]) => chip(name, id))), card);
  const w = wonder(card, { flavor: () => flavor });
}
export { render, wonder, speaker };

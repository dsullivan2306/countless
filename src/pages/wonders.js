// Wonders: one question at a time, chosen by the learner model. Nothing is scored on screen and nothing is timed
// where he can see it. Several habits here come from Jane Street's Socratic tutor:
//   - one question at a time, and when he's wrong the reply is about his answer, not the right one
//   - a clue is a smaller question, not an explanation: the working comes one step at a time, and he does each step
//   - "Are you sure?": now and then his answer is challenged with a believable other one, whether he was right or not,
//     so he learns to stand by an answer for a reason (and it's never a giveaway)
//   - getting there with help brings the same kind back soon, to do alone (that's in the model)
// And three of our own: he can dig deeper by choice, where nothing counts against him; anything can go on his list
// to tell Dad; and when something is said about how he did, it's specific and true, never just praise.
import { h, s, rich, clear } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx, dayNo } from '../core/store.js';
import { IDEAS, STRANDS, ask } from '../brain/ideas.js';
import { choose, note, judge, nudge, interest, strength, level, defend, dug, above, rec } from '../brain/model.js';
import { diagnose, echo, rival } from '../brain/slips.js';
import { fmt, MINUS } from '../core/numbers.js';
import { tellBtn } from '../notes/tell.js';

const isSum = t => /^[\d,\s+−×÷]+$/.test(t);
const speaker = text => h('button', { type: 'button', class: 'say', 'aria-label': 'Read it to me', onclick: () => say(text, { force: true }) },
  s('svg', { viewBox: '0 0 24 24', width: 22, height: 22, class: 'nav-icon', 'aria-hidden': 'true' }, s('path', { d: 'M4 9.5h3.2L12 5.5v13l-4.8-4H4z' }), s('path', { d: 'M15.5 9a4.2 4.2 0 0 1 0 6' }), s('path', { d: 'M18 6.5a7.6 7.6 0 0 1 0 11' })));
// the working, as steps he can do himself: a line that is just a sum becomes a small question
const stepsOf = item => item.explain.map(line => { const m = line.match(/^([\d,\s+−×÷]+?)\s*=\s*(−?[\d,]+)$/); return m ? { line, lhs: m[1].trim(), rhs: Number(m[2].replace(/,/g, '').replace(MINUS, '-')) } : { line }; });

// Puts a wonder into `root` and keeps going for as long as he wants. o: { flavor: () => strand or null, quiet: don't read the first one aloud }
function wonder(root, o = {}) {
  const m = load().brain; let item, why, t0, tries, hinted, first = true, depth = 0, before, missedBefore, challenged, wobbled;
  root.classList.add('wonder');

  function begin(c) {
    item = ask(c.id, Math.random, ctx(), strength(m, c.id)); why = c.why; tries = 0; hinted = false; challenged = false; wobbled = false; t0 = performance.now();
    before = level(m, item.idea); missedBefore = ((rec(m, item.idea) || {}).missed || 0) > 0;
    save(); draw(); if (!(first && o.quiet)) say(item.text); first = false;
  }
  const next = () => { depth = 0; begin(choose(m, { flavor: o.flavor ? o.flavor() : null, day: dayNo() })); };
  // by choice, to an idea that leans on this one. Down here a miss costs nothing.
  function deeper() {
    const ups = above(item.idea).sort((a, b) => strength(m, a) - strength(m, b)); if (!ups.length) return;
    depth++; dug(m, depth); interest(m, IDEAS[item.idea].strand, 1);
    begin({ id: ups[Math.floor(Math.random() * Math.min(2, ups.length))], why: 'far' });
  }
  const finish = (how, slip) => { note(m, item.idea, how, { day: dayNo(), ms: performance.now() - t0, slip: slip && slip.id, far: why === 'far' }); save(); };

  function draw() {
    clear(root); if (depth) root.dataset.depth = Math.min(depth, 3); else delete root.dataset.depth;
    const said = h('p', { class: 'wonder-said', 'aria-live': 'polite' }), work = h('div', { class: 'wonder-work' }), ans = h('div', { class: 'wonder-ans' }), extra = h('div', { class: 'wonder-extra' });
    const q = h('p', { class: 'wonder-q' + (isSum(item.text) ? ' sum' : '') }, item.text);
    const lead = depth > 0 ? `Deeper${depth > 1 ? `: ${depth} down` : ''}. Nothing counts against you down here.` : why === 'far' ? 'A far-off one, just to wonder at. Nobody expects you to know it yet.' : null;
    root.append(h('div', { class: 'wonder-ask' }, lead ? h('p', { class: 'wonder-far' }, lead) : null, h('div', { class: 'wonder-qrow' }, q, speaker(item.text)), said, work, extra), ans);
    const line = l => h('p', { class: 'wonder-line' }, rich(l, { plain: item.plain }));
    let pad = null, stepping = null;

    function reveal(leadText, right) {
      clear(ans); clear(extra); said.textContent = leadText;
      const answerText = item.kind === 'number' ? fmt(item.answer) : item.answer;
      clear(work).append(h('p', { class: 'wonder-answer' + (item.flaw ? ' small' : '') }, isSum(item.text) ? [item.text, ' = ', h('b', null, rich(answerText, { plain: item.plain }))] : item.flaw ? ['The wrong line: ', h('b', null, answerText)] : h('b', null, rich(answerText, { plain: item.plain }))),
        ...item.explain.filter(l => !(isSum(item.text) && item.explain.length === 1 && l === `${item.text} = ${answerText}`)).map(line));
      const ups = right ? above(item.idea) : [];
      ans.append(h('div', { class: 'wonder-next' }, h('button', { type: 'button', class: 'primary big', onclick: next }, 'Another one'),
        ups.length ? h('button', { type: 'button', class: 'dig', onclick: deeper }, depth ? 'Deeper still' : 'Dig deeper') : right && depth ? h('p', { class: 'fine' }, 'That\'s the deepest thing I know down this way. Dad should hear about that.') : null,
        h('div', { class: 'wonder-nudge' }, h('button', { type: 'button', onclick: () => { nudge(m, 1); next(); } }, 'Something harder'), h('button', { type: 'button', onclick: () => { nudge(m, -1); next(); } }, 'Something gentler')),
        tellBtn(item.text, { answer: answerText, idea: item.idea })));
      if (right) sfx.yes();
    }
    // something specific and true about how that went, when there is something; never just praise
    function proud() {
      const now = level(m, item.idea);
      if (depth > 0) return `Right, and ${depth} deeper than you had to go.`;
      if (before >= 0 && before < 4 && now >= 4) return 'No help, and not on a day you\'d just been shown. That kind is yours now.';
      if (missedBefore && tries === 1 && !hinted && before < 3) return 'This kind got away from you before. Not this time.';
      return null;
    }
    function settle(given, o2 = {}) {
      if (given === item.answer) {
        let how = judge(item, { ms: performance.now() - t0, hinted, tries }); if (wobbled && how === 'easy') how = 'right';
        finish(how); const stood = o2.stood ? diagnose(item, o2.other) : null;
        if (o2.stood) { reveal('You stood by it, and you were right.', true); if (stood) work.append(h('p', { class: 'wonder-other' }, `About the other answer: ${stood.say}`)); return; }
        return reveal(proud() || (tries === 1 && !hinted ? 'Yes.' : 'That\'s it.'), true);
      }
      const slip = diagnose(item, given); sfx.hmm();
      const twoWay = item.kind === 'choice' && item.choices.length <= 2;
      if (tries >= 2 || twoWay) { finish('miss', slip); return reveal(depth > 1 ? `That's as deep as today goes: ${depth - 1} further than you had to.` : depth === 1 ? 'That one was a long way down. Nothing lost.' : twoWay ? 'It goes the other way. Here\'s why.' : 'Here\'s how it goes.'); }
      said.textContent = slip ? slip.say : echo(item, given) || (stepsOf(item).some(x => x.lhs) ? 'That isn\'t it yet. Have another go, or take it a step at a time.' : 'That isn\'t it yet. Have another go, or tap Show me.');
      if (pad) pad.clear(); else for (const b of ans.querySelectorAll('.choice')) if (b.textContent === String(given)) b.disabled = true;
    }
    // "Are you sure?" A believable other answer is put up against his. If he was right it's what a slip would
    // give; if he was wrong it's the right one. He has to decide, with a reason, which to keep.
    function challenge(given) {
      challenged = true; const right = given === item.answer, other = right ? rival(item) : item.answer;
      said.textContent = `Are you sure? Someone else says ${fmt(other)}.`; say('Are you sure?');
      const box = h('div', { class: 'sure' }), back = () => { box.remove(); pad.el.hidden = false; }; pad.el.hidden = true;
      box.append(h('button', { type: 'button', class: 'primary big', onclick: () => { if (right) defend(m, item.idea, true, dayNo()); back(); settle(given, { stood: right, other }); } }, `I'm sure: ${fmt(given)}`),
        h('button', { type: 'button', class: 'big', onclick: () => { if (right) { defend(m, item.idea, false, dayNo()); wobbled = true; } else hinted = true; tries = 0; back(); pad.clear(); said.textContent = 'Have another look, then. Take your time.'; } }, 'Let me think again'));
      ans.append(box);
    }
    function give(given) {
      if (stepping) return stepping(given);
      tries++;
      const canAsk = tries === 1 && !hinted && !challenged && item.kind === 'number' && depth === 0 && why !== 'far' && (before >= 3 || before === -1) && rival(item) != null && rival(item) !== given;
      if (canAsk && Math.random() < 0.16) return challenge(given);
      settle(given);
    }
    // a clue is a smaller question: the working, one step at a time, with him doing each step
    function stepByStep() {
      const steps = stepsOf(item), total = steps.filter(x => x.lhs).length; let i = 0, got = 0; hinted = true; clear(work); clear(extra);
      extra.append(h('div', { class: 'wonder-help' }, h('button', { type: 'button', onclick: () => { stepping = null; finish('miss'); reveal('Here\'s how it goes.'); } }, 'Show me the rest')));
      const advance = () => {
        while (i < steps.length && !steps[i].lhs) work.append(line(steps[i++].line));
        if (i >= steps.length) {
          stepping = null;
          const last = [...steps].reverse().find(x => x.lhs);
          if (last && last.rhs === item.answer) { finish(got === total ? 'help' : 'miss'); return reveal(got === total ? 'You got there, one step at a time.' : 'That\'s how it goes.', got === total); }
          said.textContent = 'Now the question itself.'; pad.clear(); return;
        }
        const st = steps[i], row = h('p', { class: 'wonder-line now' }, rich(st.lhs), ' = ', h('b', null, '?')); work.append(row); said.textContent = total > 1 ? 'One step at a time. What goes in the gap?' : 'Try this smaller one first.'; pad.clear();
        stepping = v => { const ok = v === st.rhs; if (ok) { got++; sfx.tick(i); } else sfx.hmm(); row.className = 'wonder-line'; clear(row).append(...rich(st.line, { plain: item.plain })); if (!ok) said.textContent = `That step is ${fmt(st.rhs)}.`; i++; setTimeout(advance, ok ? 120 : 900); };
      };
      advance();
    }

    if (item.kind === 'number') { pad = Pad({ neg: item.neg, onGo: give }); ans.append(pad.el); }
    else ans.append(h('div', { class: 'choices' + (item.choices.length > 4 ? ' many' : '') + (item.flaw ? ' lines' : '') }, item.choices.map(c => h('button', { type: 'button', class: 'choice', onclick: () => give(c) }, c))));
    const canStep = item.kind === 'number' && stepsOf(item).some(x => x.lhs) && !(item.explain.length === 1 && isSum(item.text));
    const clueBtn = h('button', { type: 'button', onclick: () => {
      if (canStep) return stepByStep();
      if (!hinted && item.explain.length > 1) { hinted = true; clear(work).append(...item.explain.slice(0, -1).map(line)); clueBtn.textContent = 'Show me'; said.textContent = 'A start. Can you finish it?'; }
      else { finish(hinted ? 'help' : 'miss'); reveal('Here\'s how it goes.'); }
    } }, canStep ? 'A step at a time' : item.explain.length > 1 ? 'Give me a clue' : 'Show me');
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

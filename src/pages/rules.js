// Rules: he says a rule, and the machine hunts for a case that breaks it. One break and the rule is finished.
// No break is still not proof, and the page says which it is: here's the reason, or nobody knows.
// Rules he keeps go in his book under his name.
import { h, rich, clear } from '../ui/dom.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, dayNo } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { KINDS, OPS, OUTS, sentence, hunt, why, FAMOUS, tryFamous } from '../brain/rules.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';
import { reduced } from '../ui/dom.js';

// show lines one after another, like cases being tried, then call done
function stream(box, lines, done) {
  if (reduced()) { box.append(...lines.map(l => h('p', { class: 'try' }, rich(l)))); return done(); }
  let i = 0; const next = () => { if (!box.isConnected) return; if (i >= lines.length) return done(); box.append(h('p', { class: 'try' }, rich(lines[i++]))); sfx.tick(i); setTimeout(next, 170); };
  next();
}

function render(root) {
  const S = load(), who = S.settings.name || 'My';
  const pick = (obj, sel) => h('select', { 'aria-label': 'Choose' }, Object.entries(obj).map(([id, o]) => h('option', { value: id, selected: id === sel }, o.name || o.word)));
  const A = pick(KINDS, 'odd'), op = pick(OPS, '+'), B = pick(KINDS, 'odd'), C = pick(OUTS, 'even'), out = h('div', { class: 'rule-out', 'aria-live': 'polite' });
  const test = () => {
    const a = A.value, o = op.value, b = B.value, c = C.value, text = sentence(a, o, b, c), res = hunt(a, o, b, c), reason = why(a, o, b, c);
    clear(out).append(h('p', { class: 'rule-said' }, text)); interest(S.brain, 'numbers', 1); save();
    const box = h('div', { class: 'tries' }); out.append(box);
    stream(box, res.fits.slice(0, res.breaks ? 4 : 6), () => {
      const keep = h('button', { type: 'button', onclick: () => { S.book.rules = [{ text, holds: !res.breaks, broke: res.breaks ? res.breaks.text : null, d: dayNo() }, ...(S.book.rules || []).filter(r => r.text !== text)].slice(0, 60); save(); keep.disabled = true; keep.textContent = 'In your book'; } }, 'Keep this in my book');
      if (res.breaks) {
        sfx.hmm();
        out.append(h('p', { class: 'rule-break' }, rich(res.breaks.text)), h('p', { class: 'rule-verdict' }, rich(`${fmt(res.breaks.v)} is not ${OUTS[c].name}. The rule is broken.`)), h('p', null, 'It only takes one. However many cases fit, a single one that doesn\'t is enough to finish a rule.'), h('div', { class: 'row' }, keep, tellBtn(`I broke a rule: ${text}`, { answer: res.breaks.text })));
        say('The rule is broken.');
      } else {
        sfx.land();
        out.append(h('p', { class: 'rule-verdict' }, rich(`I tried ${fmt(res.tried)} pairs and couldn't break it.`)));
        if (reason) out.append(h('p', { class: 'rule-why-head' }, 'Trying lots is not the same as proof. But this one has a reason it must always be true:'), ...reason.map(l => h('p', { class: 'rule-why' }, rich(l))));
        else out.append(h('p', { class: 'rule-why-head' }, 'Trying lots is not the same as proof, and I don\'t have a reason to show you for this one.'), h('p', null, 'A rule that looks true but hasn\'t been proved is called a conjecture. Can you think of why it works?'));
        out.append(h('div', { class: 'row' }, keep, tellBtn(`A rule nothing could break: ${text}`, { answer: reason ? reason.join(' ') : 'No reason found yet.' }))); say('I could not break it.');
      }
    });
  };
  root.append(h('header', { class: 'head' }, h('h1', null, 'Rules'), h('p', { class: 'lede' }, 'Say a rule about numbers. The machine will try to break it.')),
    h('section', { class: 'panel' }, h('h2', null, 'Build a rule'), h('div', { class: 'rule-build' }, A, op, B, h('span', null, 'is always'), C), h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: test }, 'Hunt for one that breaks it')), out),
    h('section', { class: 'panel' }, h('h2', null, 'Famous ones to test'), h('p', { class: 'fine' }, 'Some of these are true. Some look true for a long time and then break. And two of them nobody on Earth has settled.'),
      h('ul', { class: 'famous' }, FAMOUS.map(f => {
        const box = h('div', { class: 'famous-out', 'aria-live': 'polite' }), btn = h('button', { type: 'button', onclick: () => {
          btn.disabled = true; clear(box); const res = tryFamous(f), tries = h('div', { class: 'tries' }); box.append(tries); interest(S.brain, 'numbers', 1); save();
          stream(tries, res.shown.slice(0, 5), () => {
            if (res.breaks) { sfx.hmm(); box.append(h('p', { class: 'rule-break' }, rich(res.breaks.show)), h('p', { class: 'rule-verdict' }, rich(`It breaks on try number ${fmt(res.tried)}. ${res.breaks.broke}.`)), h('p', null, f.after)); }
            else if (f.truth === 'true') { sfx.land(); box.append(h('p', { class: 'rule-verdict' }, rich(`It held for all ${fmt(res.tried)} I tried. And this one has been proved:`)), ...f.why.map(l => h('p', { class: 'rule-why' }, rich(l)))); }
            else { sfx.land(); box.append(h('p', { class: 'rule-verdict' }, rich(`It held for all ${fmt(res.tried)} I tried.`)), h('p', { class: 'open' }, f.after)); }
            btn.disabled = false; btn.textContent = 'Test it again';
          });
        } }, 'Test it');
        return h('li', null, h('p', { class: 'famous-say' }, f.say), btn, box);
      }))),
    (S.book.rules || []).length ? h('section', { class: 'panel' }, h('h2', null, who === 'My' ? 'My rules' : `${who}'s rules`), h('ul', { class: 'lines' }, S.book.rules.map(r => h('li', null, r.text, ' ', h('span', { class: 'fine' }, rich(r.holds ? 'Still standing.' : `Broken by ${r.broke}.`)))))) : '');
}
export { render };

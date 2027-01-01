// Ask: the question machine. He types (or builds) a question; the reader in ask/parse.js works out the steps; and
// here each step is a gear he turns, or does himself. Questions it can't read are kept for Dad.
import { h, rich, clear, go, gear, countUp, num } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx, dayNo } from '../core/store.js';
import { answer } from '../ask/parse.js';
import { fmt } from '../core/numbers.js';
import { UNITS } from '../core/units.js';
import { note, interest } from '../brain/model.js';
import { diagnose, echo } from '../brain/slips.js';
import { speaker } from './wonders.js';
import { sendNotes } from '../notes/send.js';
import { tellBtn } from '../notes/tell.js';

const TRY = ['How many seconds in a year?', 'How many days until my birthday?', 'What day will it be in 100 days?', 'How long is a million seconds?', 'When will I be 1 billion seconds old?', 'Is 91 prime?', 'How many minutes in a week?', 'How old am I in days?', 'What year was it 100 years ago?', '23 + 48', 'How many hours until Christmas?', 'Is 2100 a leap year?', '12 x 12', 'How many inches in a mile?', 'What is the biggest number?', 'What is the littlest number?', 'What day was July 20 1969?', 'How many weeks until Halloween?', 'How many seconds in 7 years?', 'Factors of 360', 'How many years since 1969?'];
const STRAND = { chain: 'time', days: 'time', weekday: 'time', years: 'time', age: 'time', leap: 'time', month: 'time', sum: 'add', number: 'numbers', say: 'numbers' };
const SIZES = [[3, 'the hundreds'], [6, 'the thousands'], [9, 'the millions'], [12, 'the billions'], [15, 'the trillions'], [99, 'more than trillions']];
const bucket = v => SIZES.findIndex(([d]) => String(v).length <= d);
const showOut = st => (typeof st.out === 'bigint' ? (st.plain ? String(st.out) : fmt(st.out)) : String(st.out));

function render(root, args) {
  const S = load(), m = S.brain, hasBirth = !!S.settings.birth;
  const input = h('input', { id: 'q', type: 'text', class: 'ask-input', placeholder: 'How many seconds in 7 years?', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Your question' });
  const out = h('div', { class: 'machine', 'aria-live': 'polite' });
  const form = h('form', { class: 'ask-form', onsubmit: e => { e.preventDefault(); run(input.value); input.blur(); } }, input, h('button', { type: 'submit', class: 'primary big' }, 'Ask'));
  const picks = TRY.filter(q => hasBirth || !/\b(my|I)\b/.test(q)).sort(() => Math.random() - 0.5).slice(0, 5);
  const time = Object.entries(UNITS).filter(([, u]) => u.fam === 'time'), opt = (id, u, sel) => h('option', { value: id, selected: id === sel }, u.many);
  const small = h('select', { 'aria-label': 'How many what' }, time.slice(0, 5).map(([id, u]) => opt(id, u, 'second'))), bigU = h('select', { 'aria-label': 'In what' }, time.slice(1).map(([id, u]) => opt(id, u, 'year'))), count = h('input', { type: 'number', min: '1', max: '999999', value: '7', inputmode: 'numeric', 'aria-label': 'How many of them' });
  const build = h('form', { class: 'ask-build', onsubmit: e => { e.preventDefault(); const q = `How many ${UNITS[small.value].many} in ${count.value || 1} ${UNITS[bigU.value][Number(count.value) === 1 ? 'one' : 'many']}?`; input.value = q; run(q); } }, h('span', null, 'Or build one: how many'), small, h('span', null, 'in'), count, bigU, h('button', { type: 'submit' }, 'Go'));
  root.append(h('header', { class: 'head' }, h('h1', null, 'Ask'), h('p', { class: 'lede' }, 'Ask a number question. The machine shows its working, one gear at a time.')), form,
    h('div', { class: 'chips ask-try' }, picks.map(q => h('button', { type: 'button', class: 'chip', onclick: () => { input.value = q; run(q); } }, q))), build, out);

  function run(q) {
    q = (q || '').trim(); if (!q) return;
    const w = answer(q, ctx());
    S.book.asked = [...S.book.asked, { q, ok: w.ok, kind: w.kind || w.why, d: dayNo() }].slice(-80);
    if (w.ok && STRAND[w.kind]) interest(m, STRAND[w.kind], 1);
    save(); history.replaceState(null, '', '#/ask/' + encodeURIComponent(q));
    if (w.ok && w.kind === 'goto') return go(w.href);
    draw(w, q); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function draw(w, q) {
    clear(out);
    if (!w.ok) {
      const kept = S.book.forDad.some(x => x.q === q), box = h('section', { class: 'panel cant' });
      if (w.why === 'birthday') box.append(h('h2', null, 'I need your birthday for that one.'), h('p', null, h('a', { href: '#/dad' }, 'Dad can add it on his page.')));
      else if (w.why === 'unknown') {
        const keep = h('button', { type: 'button', class: 'primary', disabled: kept, onclick: () => { S.book.forDad.push({ q, d: dayNo() }); save(); keep.disabled = true; keep.textContent = 'Kept for Dad'; setTimeout(() => sendNotes({ soon: true }), 1500); } }, kept ? 'Kept for Dad' : 'Keep it for Dad');
        box.append(h('h2', null, 'I can\'t work that one out yet.'), h('p', null, 'It might be a great question that I just don\'t know how to read. Keep it, and Dad can help teach me.'), keep,
          h('p', { class: 'fine' }, 'Things I\'m good at: how many of one thing fit in another, days until something, ages, days of the week, leap years, sums, and anything about one number.'));
      } else box.append(h('h2', null, w.why === 'zero' ? 'That one has no answer.' : w.why === 'big' ? 'Too big, even for me.' : 'Those don\'t go together.'), h('p', null, w.say));
      return out.append(box);
    }
    const stepsEl = h('ol', { class: 'steps' }), final = h('div', { class: 'final' }), panel = h('section', { class: 'panel works' }, h('h2', null, w.title), stepsEl);
    out.append(panel, final);
    const gears = w.steps.filter(x => x.eq).length; let at = 0, guess = null, allBtn = null;

    function landed() {
      if (allBtn) allBtn.remove();
      for (const g of panel.querySelectorAll('.gear')) g.classList.remove('spin'); panel.classList.add('landed');   // every gear turns together, each against its neighbor
      const a = w.answer, len = a.big.length, size = a.small || len > 22 ? 'sm' : len > 13 ? 'md' : len > 7 ? 'lg' : 'xl';
      const line = a.line || [a.big, a.unit].filter(Boolean).join(' ');
      const kept = S.book.kept.some(k => k.q === q), keep = h('button', { type: 'button', disabled: kept, onclick: () => { S.book.kept.unshift({ q, a: [a.big, a.unit, a.extra].filter(Boolean).join(' '), d: dayNo() }); S.book.kept = S.book.kept.slice(0, 200); save(); keep.disabled = true; keep.textContent = 'In your book'; } }, kept ? 'In your book' : 'Keep it in my book');
      final.append(h('section', { class: 'panel answer' },
        h('p', { class: 'answer-big ' + size }, rich(a.big, { plain: !/^[\d,]+$/.test(a.big) }), a.unit ? h('span', { class: 'answer-unit' }, ' ', a.unit) : null),
        a.extra ? h('p', { class: 'answer-extra' }, rich(a.extra)) : null,
        a.words && a.words !== a.big ? h('p', { class: 'answer-words' }, a.words, a.unit ? ' ' + a.unit : '', ' ', speaker(line)) : h('p', { class: 'answer-words' }, speaker(line)),
        guess != null ? h('p', { class: 'answer-guess' }, `It landed in ${SIZES[bucket(w.predict)][1]}. `, guess === bucket(w.predict) ? 'Just where you said.' : `You said ${SIZES[guess][1]}.`) : null,
        w.notes.map(n => h('p', { class: 'answer-note' }, rich(n))),
        h('div', { class: 'answer-do' }, w.links.map(l => h('a', { class: 'btn', href: l.href }, l.label)), /^[\d,]+$/.test(a.big) && a.big.replace(/,/g, '').length <= 10 && a.big !== '0' ? h('a', { class: 'btn', href: `#/blocks/${a.big.replace(/,/g, '')}` }, 'See it built') : null, keep, tellBtn(q, { answer: [a.big, a.unit, a.extra].filter(Boolean).join(' ') }))));
      if (guess != null) { note(m, 'e.mag', guess === bucket(w.predict) ? 'right' : 'miss', { day: dayNo() }); save(); }
      gears ? sfx.land() : sfx.yes(); say(line);
      final.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // show steps until the next gear that needs turning; when none are left, the answer lands
    function advance() {
      while (at < w.steps.length) {
        const st = w.steps[at], li = h('li', { class: 'step' }); stepsEl.append(li);
        if (st.say) li.append(h('p', { class: 'step-say' }, rich(st.say, { plain: st.plain })));
        if (!st.eq) { at++; continue; }
        const slot = h('span', { class: 'slot' }, '?'), unit = h('span', { class: 'slot-unit' }), g = gear(52, 8 + (at % 3) * 2), how = h('div', { class: 'step-how' }), mine = h('div', { class: 'step-mine' });
        const btn = h('button', { type: 'button', class: 'gear-btn', 'aria-label': 'Turn this gear', onclick: () => turn(false) }, g);
        li.append(h('div', { class: 'gear-row' }, h('span', { class: 'eq' }, rich(st.eq, { plain: st.plain })), btn, h('span', { class: 'eq-out' }, slot, unit)), mine, how);
        let done = false, missed = false; const t0 = performance.now();
        const settle = () => {
          if (st.unit) unit.textContent = ' ' + st.unit;
          if (st.rem != null) li.append(h('p', { class: 'step-rem' }, st.rem ? ['with ', num(st.rem), st.remUnit ? ' ' + st.remUnit : '', ' left over'] : 'with nothing left over'));
          if (st.how && st.how.length) { const b = h('button', { type: 'button', class: 'how-btn', 'aria-expanded': 'false', onclick: () => { const open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); clear(how); if (open) how.append(...st.how.map(l => h('p', null, rich(l, { plain: st.plain })))); } }, 'How?'); li.querySelector('.gear-row').append(b); }
          clear(mine); at++; setTimeout(advance, 260);
        };
        const turn = self => {
          if (done) return; done = true; btn.disabled = true; li.classList.add('done');
          if (self) { slot.textContent = showOut(st); return settle(); }
          g.classList.add('spin'); sfx.turn();
          if (typeof st.out === 'bigint' && !st.plain) countUp(slot, st.out, 620, settle); else setTimeout(() => { slot.textContent = showOut(st); settle(); }, 620);
        };
        li._turn = () => turn(false);
        // a gear he can turn himself, whenever the sum is one of the ideas on the map: he decides if it's in reach
        const mineOK = st.idea && st.op && typeof st.out === 'bigint' && st.out < 1000000n;
        if (mineOK) {
          const open = h('button', { type: 'button', class: 'mine-btn', onclick: () => {
            const said = h('p', { class: 'mine-said' }, 'Type what you think it comes to.');
            const pad = Pad({ go: 'Turn it', onGo: v => {
              if (BigInt(v) === st.out) { note(m, st.idea, missed ? 'help' : performance.now() - t0 < 12000 ? 'easy' : 'right', { day: dayNo() }); save(); sfx.yes(); li.classList.add('self'); turn(true); li.append(h('p', { class: 'step-self' }, 'You turned that one yourself.')); return; }
              const item = { kind: 'number', text: st.eq, op: st.op, answer: Number(st.out) }, slip = diagnose(item, v);
              if (!missed) { note(m, st.idea, 'miss', { day: dayNo(), slip: slip && slip.id }); save(); missed = true; }
              sfx.hmm(); said.textContent = slip ? slip.say : echo(item, v) || 'Not that. Try again, or tap the gear and let it turn.'; pad.clear();
            } });
            clear(mine).append(said, pad.el);
          } }, 'I know this one');
          mine.append(open);
        }
        return;
      }
      landed();
    }

    const start = () => {
      if (gears > 1) { allBtn = h('button', { type: 'button', class: 'all-btn', onclick: () => { const go1 = () => { const li = stepsEl.lastElementChild; if (li && li._turn && !li.classList.contains('done')) li._turn(); if (at < w.steps.length) setTimeout(go1, 950); }; allBtn.disabled = true; go1(); } }, 'Turn all the gears'); panel.append(allBtn); }
      advance();
    };
    // a guess first, when the answer is going to be big
    if (w.predict) {
      const b = bucket(w.predict), lo = Math.max(1, Math.min(b - 1, SIZES.length - 4)), opts = [lo, lo + 1, lo + 2, lo + 3].filter(i => i < SIZES.length);
      const box = h('div', { class: 'guess' }, h('p', null, 'Before the gears turn: how big do you think it will be?'), h('div', { class: 'choices' }, opts.map(i => h('button', { type: 'button', class: 'choice', onclick: () => { guess = i; box.replaceWith(h('p', { class: 'guess-said' }, `Your guess: ${SIZES[i][1]}. Now turn the gears.`)); start(); } }, SIZES[i][1][0].toUpperCase() + SIZES[i][1].slice(1))), h('button', { type: 'button', class: 'choice soft', onclick: () => { box.remove(); start(); } }, 'Just show me')));
      panel.insertBefore(box, stepsEl);
    } else start();
  }

  if (args && args[0]) { const q = decodeURIComponent(args.join('/')); input.value = q; run(q); }
  return null;
}
export { render };

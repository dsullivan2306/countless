// For real: things to go and do away from the iPad. Each one brings a number back from the real world, and
// that number is his own. He can guess first; then Countless shows what his number means, hands it to the
// question machine, and offers to put it on his list to tell Dad.
import { h, rich, clear } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx, dayNo } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { fromSerial, monthDay } from '../core/dates.js';
import { MISSIONS, guessLine } from '../core/missions.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

function render(root) {
  const S = load(), c = ctx(), wctx = { year: c.today.y, birthYear: S.settings.birth ? S.settings.birth.y : null };
  const show = n => fmt(n), found = id => (S.book.real || []).find(x => x.id === id);
  root.append(h('header', { class: 'head' }, h('h1', null, 'For real'), h('p', { class: 'lede' }, 'Numbers aren\'t only in here. Pick something, go and find out, and bring the number back.')));
  const listEl = h('div', { class: 'real-list' }); root.append(listEl);

  for (const mi of MISSIONS) {
    const body = h('div', { class: 'real-body' }), last = h('span', { class: 'real-last' }), card = h('section', { class: 'panel real' }, h('div', { class: 'real-top' }, h('h2', null, mi.title), last), h('p', { class: 'real-does' }, mi.does), body);
    const num = n => (mi.plain ? String(n) : show(n)), setLast = () => { const f = found(mi.id); last.textContent = f ? `Last time: ${num(f.n)}${mi.unit ? ' ' + mi.unit : ''}, ${monthDay(fromSerial(f.d))}` : ''; };
    const result = (n, guess) => {
      const w = mi.work(n, wctx), g = guessLine(guess, n);
      S.book.real = [{ id: mi.id, n, guess: guess ?? null, d: dayNo() }, ...(S.book.real || []).filter(x => x.id !== mi.id)].slice(0, 30); interest(S.brain, 'life', 2); save(); setLast(); sfx.land();
      const what = `${mi.title}: ${num(n)}${mi.unit ? ' ' + mi.unit : ''}`;
      clear(body).append(h('p', { class: 'real-n' }, num(n), mi.unit ? h('span', null, ' ', mi.unit) : null), g ? h('p', { class: 'real-guess' }, rich(g, { plain: mi.plain })) : null, ...w.lines.map(l => h('p', { class: 'real-line' }, rich(l, { plain: mi.plain }))),
        h('div', { class: 'row' }, w.ask ? h('a', { class: 'btn primary', href: '#/ask/' + encodeURIComponent(w.ask) }, 'Take it to the machine') : null, tellBtn(what, { answer: w.lines[0] }), h('button', { type: 'button', class: 'quiet', onclick: start }, 'Do it again')));
      say(w.lines[0]);
    };
    const enter = guess => {
      const pad = Pad({ go: 'That\'s what I found', max: String(mi.max).length, onGo: v => { if (v < mi.min || v > mi.max) { note.textContent = `That doesn't look right for this one. It should be between ${num(mi.min)} and ${num(mi.max)}.`; pad.clear(); return; } result(v, guess); } }), note = h('p', { class: 'real-note', 'aria-live': 'polite' }, guess != null ? `Your guess: ${num(guess)}. Now go and find out. Come back and put in what you found.` : 'Go and find out. Come back and put in what you found.');
      clear(body).append(note, pad.el);
    };
    function start() {
      if (!mi.guess) return enter(null);
      const pad = Pad({ go: 'That\'s my guess', max: String(mi.max).length, onGo: v => enter(v) });
      clear(body).append(h('p', { class: 'real-note' }, 'Before you go: what\'s your guess?'), pad.el, h('div', { class: 'row' }, h('button', { type: 'button', class: 'quiet', onclick: () => enter(null) }, 'No guess, just go')));
    }
    const idle = () => clear(body).append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', onclick: () => { for (const o of listEl.querySelectorAll('.real.open')) o._idle(); card.classList.add('open'); start(); card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }, 'I\'ll do this one')));
    card._idle = () => { card.classList.remove('open'); idle(); };
    setLast(); idle(); listEl.append(card);
  }
}
export { render };

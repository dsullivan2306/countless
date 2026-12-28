// Play: the gear game. A number goes in, passes through a row of gears, and has to come out as the target.
// He picks the gears and their order, runs the machine, and watches where the number lands. Nothing is lost by
// a run that misses: the machine just shows what happened, and he changes a gear and runs it again.
// Later puzzles hide the number that went in, or hide one gear.
import { h, s, rich, clear, gearPath, countUp, num } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, dayNo } from '../core/store.js';
import { fmt, MINUS } from '../core/numbers.js';
import { make, run, undo, same, GAME_IDEAS } from '../play/gears.js';
import { choose, note, nudge, interest, strength } from '../brain/model.js';

const WORD = { '+': 'add', [MINUS]: 'take away', '×': 'times by', '÷': 'split into' };
const gearPic = (g, size = 84) => s('svg', { class: 'gg-gear', viewBox: '-50 -50 100 100', width: size, height: size, 'aria-hidden': 'true' }, s('path', { d: gearPath(10, 47, 37) }), s('text', { x: 0, y: 9, class: 'gg-label' }, g ? g.label : '?'));
// the whole run as one line of sums: brackets only where the order would otherwise change
function oneLine(start, gears, out) {
  let text = String(start), loose = false;
  for (const g of gears) { const tight = g.t === '×' || g.t === '÷'; if (tight && loose) text = `(${text})`; text += ` ${g.t} ${g.n}`; loose = !tight; }
  return `${text} = ${fmt(out)}`;
}

function render(root) {
  const m = load().brain, board = h('section', { class: 'panel gg' });
  root.append(h('header', { class: 'head' }, h('h1', null, 'The gear game'), h('p', { class: 'lede' }, 'Set the gears so the number comes out right. Run it as often as you like.')), board);
  let p, placed, start, runs, hinted, solved, busy;

  function fresh(dir) {
    if (p && !solved && runs > 0) note(m, p.id, 'miss', { day: dayNo() });   // moved on from one he'd tried
    if (dir) nudge(m, dir);
    const c = choose(m, { ids: GAME_IDEAS, day: dayNo() });
    board.classList.remove('won'); p = make(c.id, Math.random, strength(m, c.id)); placed = [...p.slots]; start = p.hideStart ? null : p.start; runs = 0; hinted = false; solved = false; busy = false;
    save(); draw();
    say(p.hideStart ? `Something went in, and ${p.target} came out. What went in?` : `Make ${p.start} come out as ${p.target}.`);
  }
  const ready = () => start != null && placed.every(Boolean);
  const inTray = g => !placed.some(x => x && same(x, g));

  function draw(values = [], jam = null) {
    clear(board);
    const said = h('p', { class: 'gg-said', 'aria-live': 'polite' }), row = h('div', { class: 'gg-row' }), tray = h('div', { class: 'gg-tray' }), ctl = h('div', { class: 'gg-ctl' }), padBox = h('div', { class: 'gg-pad' });
    board.append(h('p', { class: 'gg-goal' }, p.hideStart ? ['Something went in. ', num(p.target), ' came out. What went in?'] : p.slots.filter(x => !x).length === 1 && p.tray.length > 1 ? ['One gear is missing. Which one makes ', num(p.start), ' come out as ', num(p.target), '?'] : ['Make ', num(p.start), ' come out as ', num(p.target), '.']), row, said, tray, padBox, ctl);

    // the machine: number, gear, number, gear ... number
    const plate = (v, cls = '') => h('span', { class: 'gg-plate ' + cls }, v == null ? '?' : fmt(v));
    const plates = [];
    if (p.hideStart) {
      const b = h('button', { type: 'button', class: 'gg-plate ask' + (start == null ? ' empty' : ''), 'aria-label': 'The number that went in', onclick: () => { if (busy || solved) return; const pad = Pad({ go: 'Put it in', max: 4, onGo: v => { start = v; draw(); } }); clear(padBox).append(h('p', null, 'What number do you think went in?'), pad.el); } }, start == null ? '?' : fmt(start));
      row.append(h('div', { class: 'gg-cell' }, b, h('span', { class: 'gg-tag' }, 'in')));
    } else row.append(h('div', { class: 'gg-cell' }, plate(p.start, 'in'), h('span', { class: 'gg-tag' }, 'in')));
    placed.forEach((g, i) => {
      const fixed = !!p.slots[i], btn = h('button', { type: 'button', class: 'gg-slot' + (g ? ' full' : '') + (fixed ? ' fixed' : ''), disabled: fixed || !g || solved, 'aria-label': g ? `${WORD[g.t]} ${g.n}${fixed ? '' : '. Tap to take it out.'}` : 'An empty place for a gear', onclick: () => { if (busy) return; placed[i] = null; sfx.tap(); draw(); } }, gearPic(g));
      const last = i === placed.length - 1, pl = plate(values[i], last ? 'out' : '');
      if (jam && jam.at === i) { pl.textContent = '✕'; pl.classList.add('jam'); btn.classList.add('jam'); }
      plates.push({ btn, pl });
      row.append(h('span', { class: 'gg-belt', 'aria-hidden': 'true' }), btn, h('span', { class: 'gg-belt', 'aria-hidden': 'true' }), h('div', { class: 'gg-cell' }, pl, last ? h('span', { class: 'gg-tag' }, 'target ', fmt(p.target)) : null));
    });

    // the tray of loose gears
    if (p.tray.length && !solved) tray.append(h('p', { class: 'gg-traylabel' }, 'Gears to use'), h('div', { class: 'gg-chips' }, p.tray.map(g => h('button', { type: 'button', class: 'gg-chip', disabled: !inTray(g) || solved, 'aria-label': `${WORD[g.t]} ${g.n}`, onclick: () => { if (busy) return; const i = placed.findIndex(x => !x); if (i < 0) return; placed[i] = g; sfx.tap(); draw(); } }, gearPic(g, 76)))));

    const goBtn = h('button', { type: 'button', class: 'primary big', disabled: !ready() || solved, onclick: go }, 'Run the machine');
    if (solved) ctl.append(h('button', { type: 'button', class: 'primary big', onclick: () => fresh(0) }, 'Another puzzle'), h('button', { type: 'button', class: 'quiet', onclick: () => fresh(1) }, 'A harder one'), h('button', { type: 'button', class: 'quiet', onclick: () => fresh(-1) }, 'A gentler one'));
    else ctl.append(goBtn, h('button', { type: 'button', class: 'quiet', onclick: hint }, 'Give me a clue'), h('button', { type: 'button', class: 'quiet', onclick: () => fresh(0) }, 'A different puzzle'));
    if (!ready() && !solved && !values.length) said.textContent = p.hideStart && start == null ? 'Tap the ? and put a number in.' : p.tray.length ? 'Tap a gear to put it in the machine.' : '';

    function go() {
      if (busy || !ready()) return; busy = true; runs++; goBtn.disabled = true; clear(padBox);
      const r = run(start, placed), steps = placed.length; let i = 0;
      for (const { pl } of plates) { pl.textContent = '?'; pl.classList.remove('jam', 'hit', 'miss'); }
      const next = () => {
        if (i >= steps || (r.jam && i > r.jam.at)) return end();
        const { btn, pl } = plates[i], here = i++; btn.querySelector('svg').classList.add('spin'); sfx.turn();
        setTimeout(() => { if (r.jam && r.jam.at === here) { pl.textContent = '✕'; pl.classList.add('jam'); btn.classList.add('jam'); sfx.hmm(); return end(); } countUp(pl, BigInt(r.values[here]), 380, () => setTimeout(next, 180)); }, 560);
      };
      const end = () => {
        busy = false;
        if (r.jam) { said.textContent = `The machine jams. ${r.jam.why}`; goBtn.disabled = false; return; }
        const last = plates[steps - 1].pl;
        if (r.out === p.target) {
          solved = true; last.classList.add('hit'); sfx.land();
          note(m, p.id, hinted ? 'help' : runs === 1 ? 'easy' : runs <= 3 ? 'right' : 'help', { day: dayNo() }); interest(m, 'machines', 1); save();
          draw(r.values); board.classList.add('won'); const line = oneLine(start, placed, r.out);
          board.querySelector('.gg-said').append(...rich(`${fmt(r.out)}. That's it. `), h('span', { class: 'gg-line' }, 'In one line: ', line));
          board.querySelector('.gg-plate.out').classList.add('hit'); say(`${r.out}. That's it.`);
        } else {
          last.classList.add('miss'); sfx.hmm(); goBtn.disabled = false;
          clear(said).append(...rich(p.hideStart ? `With ${fmt(start)} going in, it comes out as ${fmt(r.out)}. It needs to be ${fmt(p.target)}.` : `It came out as ${fmt(r.out)}. The target is ${fmt(p.target)}. ${r.out > p.target ? 'Too big' : 'Too small'}: change something and run it again.`));
        }
      };
      next();
    }
    function hint() {
      if (busy || solved) return; hinted = true;
      if (p.hideStart) {
        const back = [...p.secret].reverse(); let v = p.target; const lines = back.map(g => { const u = undo(g), was = v; v = u.t === '+' ? v + u.n : u.t === MINUS ? v - u.n : u.t === '×' ? v * u.n : v / u.n; return `${fmt(was)} ${u.t} ${u.n} = ${fmt(v)}`; });
        clear(said).append('Work backwards from the end, undoing each gear. ', ...rich(lines[0]), lines.length > 1 ? ' Then keep going.' : '');
        return;
      }
      const i = placed.findIndex((g, k) => !p.slots[k] && !(g && same(g, p.secret[k])));
      if (i < 0) return;
      for (let k = 0; k < placed.length; k++) if (!p.slots[k] && placed[k] && same(placed[k], p.secret[i])) placed[k] = null;
      placed[i] = p.secret[i]; p.slots[i] = p.secret[i]; sfx.tick(); draw();
      board.querySelector('.gg-said').textContent = 'That one goes there. Now the rest.';
    }
  }
  fresh(0);
  return null;
}
export { render };

// Money: coins and bills to count, amounts to make, and change to give. Tapping a coin adds it to the tray;
// tapping it in the tray takes it out. The tray always says what it's worth.
import { h, s, num, rich, clear } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, dayNo } from '../core/store.js';
import { fmt, words } from '../core/numbers.js';
import { COINS, cash, fewest, ways, total } from '../core/money.js';
import { note, interest, strength } from '../brain/model.js';

const coinPic = (c, scale = 1) => (c.bill
  ? s('svg', { viewBox: '0 0 96 44', width: 96 * scale, height: 44 * scale, class: 'bill', 'aria-hidden': 'true' }, s('rect', { x: 1.5, y: 1.5, width: 93, height: 41, rx: 6 }), s('circle', { cx: 48, cy: 22, r: 13, class: 'bill-o' }), s('text', { x: 48, y: 28 }, c.v === 100 ? '$1' : '$5'))
  : s('svg', { viewBox: '-28 -28 56 56', width: c.r * 2.6 * scale, height: c.r * 2.6 * scale, class: 'coin ' + c.id, 'aria-hidden': 'true' }, s('circle', { r: 26 }), s('circle', { r: 21, class: 'coin-in' }), s('text', { x: 0, y: 6 }, c.v + '¢')));
const said = (n, c) => `${n} ${n === 1 ? c.name : c.many}`;
const ri = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

function render(root) {
  const m = load().brain; let mode = 'free', tray = [], target = 0, price = 0, paid = 0, done = false, fresh = -1;
  const trayEl = h('div', { class: 'money-tray' }), totalEl = h('p', { class: 'money-total', 'aria-live': 'polite' }), sumEl = h('p', { class: 'money-sum' }), goal = h('div', { class: 'money-goal' }), reply = h('p', { class: 'money-said', 'aria-live': 'polite' });
  const newTask = () => {
    tray = []; done = false;
    if (mode === 'make') { const hard = strength(m, 'l.coins') > 0.6; target = hard ? ri(26, 499) : ri(2, 19) * 5 + (Math.random() < 0.5 ? ri(1, 4) : 0); }
    if (mode === 'change') { price = ri(11, 94); paid = price > 75 || Math.random() < 0.5 ? 100 : Math.ceil((price + 1) / 25) * 25; target = paid - price; }
    draw();
  };
  function draw() {
    const t = total(tray), counts = [...COINS].reverse().map(c => [c, tray.filter(id => id === c.id).length]).filter(x => x[1]);
    clear(trayEl).append(...(tray.length ? tray.map((id, i) => { const c = COINS.find(x => x.id === id); return h('button', { type: 'button', class: 'money-in' + (i === fresh ? ' new' : ''), 'aria-label': `${c.name}. Tap to take it out.`, onclick: () => { tray.splice(i, 1); done = false; sfx.tap(); draw(); } }, coinPic(c)); }) : [h('p', { class: 'fine' }, 'The tray is empty. Tap coins below to put them in.')]));
    clear(totalEl).append(h('b', null, cash(t)), t ? h('span', null, ' ', t < 100 ? `${words(t)} ${t === 1 ? 'cent' : 'cents'}` : `${words(Math.floor(t / 100))} ${t >= 200 ? 'dollars' : 'dollar'}${t % 100 ? ` and ${words(t % 100)} ${t % 100 === 1 ? 'cent' : 'cents'}` : ''}`) : '');
    clear(sumEl); if (counts.length) sumEl.append(...rich(counts.map(([c, k]) => `${said(k, c)} is ${c.v * k}`).join(', ') + (counts.length > 1 ? `. ${counts.map(([c, k]) => c.v * k).join(' + ')} = ${fmt(t)}` : '') + ' cents.'));
    clear(goal); clear(reply);
    if (mode === 'make') goal.append(h('p', { class: 'money-ask' }, 'Make ', h('b', null, cash(target)), '.'), h('button', { type: 'button', class: 'quiet', onclick: newTask }, 'A different amount'));
    if (mode === 'change') goal.append(h('p', { class: 'money-ask' }, 'Something costs ', h('b', null, cash(price)), '. You pay ', h('b', null, cash(paid)), '. Put the change in the tray.'), h('button', { type: 'button', class: 'quiet', onclick: newTask }, 'A different one'));
    if (mode === 'free') { if (t > 0 && t <= 200) reply.append(...rich(`There are ${fmt(ways(t))} different ways to make ${cash(t)} with pennies, nickels, dimes and quarters.`)); return; }
    if (!t) return;
    if (t === target) {
      const best = fewest(target).length, used = tray.length;
      if (mode === 'make') reply.append(...rich(`That's ${cash(target)}, with ${used} ${used === 1 ? 'piece' : 'pieces'}. ${used === best ? 'Nobody could do it with fewer.' : `It can be done with ${best}. Can you find how?`}`));
      else reply.append(...rich(`${price} + ${target} = ${paid}. That's the right change: ${cash(target)}.`));
      if (!done) { done = true; sfx.yes(); note(m, mode === 'make' ? 'l.coins' : 'l.change', 'right', { day: dayNo() }); interest(m, 'life', 1); save(); }
    } else if (mode === 'make') reply.append(...rich(t > target ? `That's ${cash(t - target)} too much.` : `${cash(target - t)} more to go.`));
    else reply.append(...rich(t > target ? `${price} + ${t} = ${price + t}. That's more than was paid.` : `${price} + ${t} = ${price + t}. Not up to ${paid} yet.`));
  }
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to do' }, [['free', 'Just count'], ['make', 'Make an amount'], ['change', 'Give change']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === mode), onclick: e => { mode = id; for (const b of modes.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); newTask(); } }, label)));
  const bank = h('div', { class: 'money-bank' }, COINS.map(c => h('button', { type: 'button', class: 'money-add', 'aria-label': `Add a ${c.name}`, onclick: () => { if (tray.length >= 40) return; tray.push(c.id); fresh = tray.length - 1; sfx.tick(tray.length); draw(); fresh = -1; } }, coinPic(c, 1.15), h('span', null, c.name))));
  root.append(h('header', { class: 'head' }, h('h1', null, 'Money'), h('p', { class: 'lede' }, 'A quarter is a quarter of a dollar. A dime is a tenth. A penny is a hundredth: that\'s what "cent" means.')), modes,
    h('section', { class: 'panel money' }, goal, trayEl, totalEl, sumEl, reply, h('div', { class: 'row' }, h('button', { type: 'button', class: 'quiet', onclick: () => { tray = []; done = false; draw(); } }, 'Empty the tray'))),
    h('section', { class: 'panel' }, h('h2', null, 'Coins and bills'), bank));
  interest(m, 'life', 0.5); save(); newTask();
}
export { render, coinPic };

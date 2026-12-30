// Rounding: three things to try (2026-12-30, because Daniel asked for "a module about rounding up or down").
//   Roll it: the number line drawn as hills, with a valley at every round number. He puts a ball anywhere and lets
//   go, and it rolls to the nearest valley, because downhill IS toward the nearer one. The top of each hill is
//   exactly halfway, where a ball could go either way: that is the tie, and which way a tie goes is a rule people
//   chose. He can swap the school rule for the one computers use inside (round half to even) and watch the same ball end up somewhere else.
//   How round?: one real number and a slider for how round to make it, from exact to one place past its first
//   digit, where it either disappears or grows a digit. Each stop says which two round numbers it sits between,
//   which side of halfway it is on, and how far off the round one is.
//   Up or down?: two stories with the same sum in them, where the world decides. Cars round up. Money rounds down.
// The rules, and every sentence about a number, are in core/round.js.
import { h, s, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { Pad } from '../ui/pad.js';
import { load, save, ctx, now } from '../core/store.js';
import { bornAt, ageSeconds } from '../core/dates.js';
import { fmt } from '../core/numbers.js';
import { part } from '../ui/where.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';
import { REAL, placeName, top, sit, tell, rolled, tieSum, share, carLine, stickerLine, bothLines } from '../core/round.js';

const MODES = [['roll', 'Roll it'], ['much', 'How round?'], ['world', 'Up or down?']];
const GRAINS = [[1, 'Tens'], [2, 'Hundreds'], [3, 'Thousands']];
// a row of hills: valleys where u is a whole number, tops halfway between. on() is where a ball of radius R rests.
const curve = (px, base, amp) => ({
  y: u => base - amp * (1 - Math.cos(2 * Math.PI * u)) / 2,
  on(x, u, R) { const m = -amp * Math.PI * Math.sin(2 * Math.PI * u) / px, len = Math.hypot(1, m); return [x + R * m / len, this.y(u) - R / len]; },
});
// lines from core/round.js as paragraphs; sums that follow one another share a box
function say(lines) {
  const out = [];
  for (const x of lines) {
    if (x.t === 'work') { const last = out[out.length - 1]; if (last && last.className === 'code-work') last.append(h('p', null, rich(x.text))); else out.push(h('div', { class: 'code-work' }, h('p', null, rich(x.text)))); }
    else out.push(h('p', { class: x.t === 'big' ? 'motion-big' : x.t === 'fine' ? 'fine' : null }, rich(x.text)));
  }
  return out;
}

function render(root, args = []) {
  const S = load(); interest(S.brain, 'numbers', 1); save();
  let mode = MODES.some(m => m[0] === args[0]) ? args[0] : 'roll', alive = true, raf = 0, anim = null;
  const numArg = /^\d{1,12}$/.test(args[1] || '') ? Number(args[1]) : null, kArg = /^\d{1,2}$/.test(args[2] || '') ? Number(args[2]) : null;
  // what each thing to try remembers while he is on the page
  let g = mode === 'roll' && kArg >= 1 && kArg <= 3 ? kArg : 1, v = mode === 'roll' && numArg != null ? Math.min(numArg, 999999) : 47, rule = 'up';
  let item = REAL[1], label = '', n2 = item.n, k2 = 3;
  if (mode === 'much' && numArg != null) { item = null; label = 'Your own number'; n2 = numArg; k2 = Math.min(kArg ?? 1, top(n2)); }
  let wn = 23, wk = 5;
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to try' }), panel = h('section', { class: 'panel round' });
  root.append(h('header', { class: 'head' }, h('h1', null, 'Rounding'), h('p', { class: 'lede' }, 'Swap a fiddly number for a round one close by. The trick is knowing which way to go, and how far off you end up.')), modes, panel);

  // a ball rolling from one number to another: it speeds up downhill, runs a little way up the far side, and settles
  function roll(from, to, o) {
    cancelAnimationFrame(raf); const st = anim = {}, t0 = performance.now(), wob = o.wob || 0, T = 1100;
    if (reduced()) { anim = null; o.pos(to); if (o.done) o.done(); return; }
    const frame = t => {
      if (!alive || anim !== st) return; const el = t - t0;
      if (el < wob) o.pos(from + o.amp * Math.sin(el / 1000 * 13.8) * (1 - el / wob));
      else { const k = Math.min(1, (el - wob) / T); o.pos(k >= 1 ? to : to + (from - to) * Math.exp(-4.2 * k) * Math.cos(5.2 * k)); if (k >= 1) { anim = null; if (o.done) o.done(); return; } }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  // ----- roll it: hills with a valley at every round number -----
  function hills() {
    const step = 10 ** g, q = g === 3 ? 10 : 1, PX = 240, R = 17, C = curve(PX, 200, 104), name = placeName(g);
    let lo = Math.max(0, Math.floor(v / step) * step - step), pos = v, held = false, shown = null, ticked = 0, sliding = null, hinted = null;
    const X = val => 390 + (val - (lo + 1.5 * step)) / step * PX;
    const land = s('path', { class: 'round-land' }), marks = s('g'), ball = s('circle', { r: R, class: 'round-ball held' }), numText = s('text', { class: 'round-num' });
    const svg = s('svg', { viewBox: '0 8 780 254', class: 'round-hills', role: 'img', 'aria-label': 'Hills, with a valley at every round number, and a ball you can drag' }, land, marks, ball, numText);
    const out = h('b', null), read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), padBox = h('div', { class: 'round-pad' }), ruleSay = h('div', { class: 'round-rule' });
    function drawLand() {
      const a = lo - step, b = lo + 4 * step, pts = [];
      for (let i = 0; i <= 120; i++) { const val = a + i * step / 24; pts.push(`${X(val).toFixed(1)},${C.y(val / step).toFixed(1)}`); }
      land.setAttribute('d', `M${X(a).toFixed(1)},300 L${pts.join(' L')} L${X(b).toFixed(1)},300 Z`); clear(marks);
      for (let j = Math.floor(a / step * 10); j <= Math.ceil(b / step * 10); j++) {
        const val = j * step / 10, x = X(val), y = C.y(j / 10), m = ((j % 10) + 10) % 10; if (val < 0) continue;
        if (m === 0) marks.append(s('text', { class: 'round-valley', x: x.toFixed(1), y: 247 }, fmt(val)));
        else marks.append(s('circle', { class: 'round-tick', cx: x.toFixed(1), cy: (y + 9).toFixed(1), r: m === 5 ? 4.5 : 2.8 }), m === 5 ? s('text', { class: 'round-half', x: x.toFixed(1), y: (y + 44).toFixed(1) }, fmt(val)) : null);
      }
    }
    function place() {
      const [cx, cy] = C.on(X(pos), pos / step, R), n = Math.max(0, Math.round(pos / q) * q);
      ball.setAttribute('cx', cx.toFixed(1)); ball.setAttribute('cy', cy.toFixed(1)); numText.setAttribute('x', Math.max(56, Math.min(724, cx)).toFixed(1)); numText.setAttribute('y', (cy - R - 14).toFixed(1));
      if (n !== shown) { const t = performance.now(); if (shown != null && t - ticked > 45) { sfx.tick(n); ticked = t; } shown = n; numText.textContent = fmt(n); out.textContent = fmt(n); }
    }
    // before he lets go, a question, not the answer
    function hint(force) {
      const flat = sit(v, g).way === 'same'; if (!force && hinted === flat) return; hinted = flat;
      clear(read).append(flat ? [h('p', { class: 'motion-big' }, rich(`${fmt(v)} is in a valley: a round number of ${name}s.`)), h('p', null, 'Drag the ball up a hill and let go.')] : h('p', { class: 'motion-big' }, 'Which way will it roll? Let go and see.'));
    }
    // finish at once whatever was moving, so the next touch starts from somewhere real
    function stop() {
      cancelAnimationFrame(raf); if (anim) { v = pos = Math.max(0, Math.round(pos / q) * q); anim = null; }
      if (sliding != null) { lo = sliding; sliding = null; drawLand(); place(); }
    }
    function rewindow() { if (v < lo || v > lo + 3 * step) { lo = Math.max(0, Math.floor(v / step) * step - step); drawLand(); } }
    function put(val) { stop(); v = pos = Math.max(0, Math.min(1000000, val)); rewindow(); ball.classList.add('held'); place(); hint(true); }
    // when the ball stops in a valley at the edge, the land moves along so there is always a hill either side
    function slide() {
      const dir = v === lo + 3 * step && lo + 4 * step <= 1000000 ? 1 : v === lo && lo > 0 ? -1 : 0; if (!dir) return;
      const from = lo, to = lo + dir * step, st = anim = {}, t0 = performance.now(); sliding = to;
      if (reduced()) { anim = null; sliding = null; lo = to; drawLand(); place(); return; }
      const frame = t => { if (!alive || anim !== st) return; const k = Math.min(1, (t - t0) / 520), e = k * k * (3 - 2 * k); lo = from + (to - from) * e; if (k >= 1) { lo = to; sliding = null; anim = null; } drawLand(); place(); if (k < 1) raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    }
    function release() {
      const from = v, t = sit(from, g, rule); held = false; hinted = null;
      const done = () => { v = pos = t.to; ball.classList.remove('held'); place(); if (t.way !== 'same') sfx.tap();
        clear(read).append(say(rolled(from, g, rule)), t.tie ? h('div', { class: 'row' }, tellBtn('Which way a tie rounds, and who decided', { answer: 'It is an agreement, not a sum. School says a tie goes up. Computers, deep down, send a tie to the even one.' })) : null);
        slide(); };
      if (t.way === 'same') return done();
      if (t.tie) clear(read).append(h('p', { class: 'motion-big' }, rich(`${fmt(from)} is exactly halfway. It could roll either way.`)));
      roll(from, t.to, { wob: t.tie ? 1200 : 0, amp: step * 0.018, pos: p => { pos = p; place(); }, done });
    }
    const at = e => { const r = svg.getBoundingClientRect(), val = lo + 1.5 * step + ((e.clientX - r.left) / r.width * 780 - 390) / PX * step; return Math.max(lo, Math.min(lo + 3 * step, Math.round(val / q) * q)); };
    svg.addEventListener('pointerdown', e => { e.preventDefault(); stop(); held = true; try { svg.setPointerCapture(e.pointerId); } catch { /* a made-up pointer can't be held */ } ball.classList.add('held'); v = pos = at(e); place(); hint(true); });
    svg.addEventListener('pointermove', e => { if (!held) return; const nv = at(e); if (nv !== v) { v = pos = nv; place(); hint(); } });
    for (const ev of ['pointerup', 'pointercancel']) svg.addEventListener(ev, () => { if (held) release(); });
    const ruleChips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Which way a tie goes' }, [['up', 'A tie goes up'], ['even', 'A tie goes to the even one']].map(([id, text]) => h('button', { type: 'button', class: 'chip', 'data-id': id, 'aria-pressed': String(rule === id), onclick: () => { if (rule === id) return; sfx.tap(); rule = id; for (const b of ruleChips.children) b.setAttribute('aria-pressed', String(b.dataset.id === rule)); sayRule(); } }, text)));
    function sayRule() {
      const a = 4.5 * step, b = 5.5 * step, ts = tieSum();
      clear(ruleSay).append(rule === 'up' ? h('p', null, rich(`This is the rule you learn at school. ${fmt(a)} goes up to ${fmt(sit(a, g).to)}, and ${fmt(b)} goes up to ${fmt(sit(b, g).to)}.`))
        : [h('p', null, rich(`This is the rule computers use deep down, when they do their own sums. A tie goes to the side with an even number of ${name}s: ${fmt(a)} goes down to ${fmt(sit(a, g, 'even').to)}, but ${fmt(b)} goes up to ${fmt(sit(b, g, 'even').to)}.`)),
          h('p', null, rich(`Why bother? Round ${ts.list.slice(0, -1).join(', ')} and ${ts.list[ts.list.length - 1]} to the nearest ten, then add them up. The real total is ${fmt(ts.real)}. If every tie goes up you get ${fmt(ts.upSum)}. If ties go to the even one you get ${fmt(ts.evenSum)}.`)),
          h('p', { class: 'fine' }, 'When every tie goes up, a long list of rounded numbers adds up a little too big. Sending half the ties up and half down keeps the total much closer.')]);
    }
    const grains = h('div', { class: 'chips round-grains', role: 'group', 'aria-label': 'What to round to' }, GRAINS.map(([k, text]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(g === k), onclick: () => { if (g === k) return; sfx.tap(); stop(); g = k; build(); } }, text)));
    const stepBtn = (d, text, aria) => h('button', { type: 'button', 'aria-label': aria, onclick: () => { sfx.tap(); put(v + d); } }, text);
    clear(panel).append(h('p', { class: 'round-lead' }, 'Every round number sits in a valley. Drag the ball to any number and let go.'), grains,
      h('div', { class: 'round-box' }, svg),
      h('div', { class: 'round-ctl' }, h('span', { class: 'stepper' }, stepBtn(-1, '−', 'One less'), out, stepBtn(1, '+', 'One more')), h('button', { type: 'button', class: 'primary', onclick: () => { stop(); release(); } }, 'Let it roll'),
        h('button', { type: 'button', class: 'quiet', onclick: () => { const pad = Pad({ go: 'Put it on the hills', max: 6, onGo: val => { clear(padBox); put(val); svg.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }); clear(padBox).append(pad.el); padBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }, 'Choose a number')),
      padBox, read,
      h('h3', null, 'What about a tie?'), h('p', { class: 'round-lead' }, 'The top of a hill is exactly halfway. A ball there could roll either way, so somebody has to choose.'), ruleChips, ruleSay,
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'quiet', onclick: () => { sfx.tap(); stop(); put(lo + 1.5 * step); svg.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }, 'Put the ball on a tie')));
    drawLand(); place(); hint(true); sayRule();
  }

  // ----- how round? one number, made rounder a place at a time -----
  function much() {
    const c = ctx(), born = c.birth ? bornAt(c.birth, c.birthTime) : null, C = curve(600, 160, 110), R = 15;
    const what = h('p', { class: 'round-what' }), real = h('p', { class: 'round-real' }), place = h('p', { class: 'round-place' }), outEl = h('p', { class: 'round-out', 'aria-live': 'polite' }), read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), padBox = h('div', { class: 'round-pad' });
    const pts = []; for (let i = -4; i <= 28; i++) pts.push(`${(90 + i / 24 * 600).toFixed(1)},${C.y(i / 24).toFixed(1)}`);
    const ball = s('circle', { r: R, class: 'round-ball held' }), lDown = s('text', { class: 'round-valley l', x: 22, y: 206 }), lUp = s('text', { class: 'round-valley r', x: 758, y: 206 }), lHalf = s('text', { class: 'round-half', x: 390, y: 104 });
    const svg = s('svg', { viewBox: '0 0 780 224', class: 'round-hills one', 'aria-hidden': 'true' }, s('path', { class: 'round-land', d: `M-10,224 L${pts.join(' L')} L790,224 Z` }), s('circle', { class: 'round-tick', cx: 390, cy: 59, r: 4.5 }), lHalf, lDown, lUp, ball), box = h('div', { class: 'round-box' }, svg);
    const slider = h('input', { type: 'range', min: '0', max: String(top(n2)), step: '1', value: String(k2), 'aria-label': 'How round to make it', oninput: () => { k2 = Number(slider.value); update(); } });
    function update() {
      const t = sit(n2, k2), name = placeName(k2), str = fmt(t.to); let idx = str.replace(/,/g, '').length;
      what.textContent = item ? item.name : label; clear(real).append('The real number is ', rich(fmt(n2)), '.'); place.textContent = k2 === 0 ? 'Exactly' : `To the nearest ${name}`;
      clear(outEl).append([...str].map(ch => { if (ch === ',') return h('span', { class: idx < k2 ? 'gone' : null }, ch); idx--; return h('span', { class: t.to === 0 ? null : idx < k2 ? 'gone' : idx === k2 && k2 > 0 ? 'here' : null }, ch); }));
      box.hidden = t.way === 'same';
      if (t.way !== 'same') {
        lDown.textContent = fmt(t.down); lUp.textContent = fmt(t.up); lHalf.textContent = fmt(t.half);
        const set = p => { const u = (p - t.down) / t.step, [cx, cy] = C.on(90 + u * 600, u, R); ball.setAttribute('cx', cx.toFixed(1)); ball.setAttribute('cy', cy.toFixed(1)); };
        set(n2); roll(n2, t.to, { wob: t.tie ? 700 : 250, amp: t.tie ? t.step * 0.012 : 0, pos: set });
      } else { cancelAnimationFrame(raf); anim = null; }
      for (const b of chips.children) b.setAttribute('aria-pressed', String(item ? b.dataset.id === item.id : b.dataset.id === (label === 'Your own number' ? 'own' : 'mine')));
      clear(read).append(say(tell(n2, k2).filter(x => x.t !== 'big')),
        item && item.said === k2 ? [h('p', { class: 'round-said' }, item.say), h('div', { class: 'row' }, tellBtn(`${item.name}: the real number and the round one`, { answer: `${fmt(n2)} really, and ${fmt(t.to)} to the nearest ${name}.` }))] : null);
    }
    const pick = (x, text, n) => { item = x; label = text; n2 = n; k2 = Math.min(k2, top(n2)); slider.max = String(top(n2)); slider.value = String(k2); clear(padBox); update(); };
    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Numbers to round' }, REAL.map(x => h('button', { type: 'button', class: 'chip', 'data-id': x.id, 'aria-pressed': 'false', onclick: () => { sfx.tap(); pick(x, '', x.n); } }, x.chip)),
      born ? h('button', { type: 'button', class: 'chip', 'data-id': 'mine', 'aria-pressed': 'false', onclick: () => { sfx.tap(); pick(null, 'Seconds you had been alive when you tapped', Math.max(0, Math.floor(ageSeconds(born, now())))); } }, 'Your seconds') : null,
      h('button', { type: 'button', class: 'chip', 'data-id': 'own', 'aria-pressed': 'false', onclick: () => { sfx.tap(); const pad = Pad({ go: 'Round this one', max: 12, onGo: val => pick(null, 'Your own number', val) }); clear(padBox).append(pad.el); padBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }, 'Your own number'));
    clear(panel).append(h('p', { class: 'round-lead' }, 'Pick a number. Then slide to make it rounder, one place at a time, and watch what gets left out.'), chips, padBox,
      what, real, h('div', { class: 'round-much' }, h('div', null, place, outEl, h('div', { class: 'big-slide' }, h('span', null, 'exact'), slider, h('span', null, 'rounder'))), box), read);
    update();
  }

  // ----- up or down? the same sum, and the world decides -----
  function world() {
    let car = null, st = null;
    const nOut = h('b', null), groups = h('div', { class: 'round-groups', role: 'img' }), carQ = h('p', { class: 'motion-big' }), stQ = h('p', { class: 'motion-big' }), carPick = h('div', { class: 'choices' }), stPick = h('div', { class: 'choices' });
    const carSay = h('p', { class: 'round-reply', 'aria-live': 'polite' }), stSay = h('p', { class: 'round-reply', 'aria-live': 'polite' }), both = h('div', { class: 'motion-read', 'aria-live': 'polite' });
    const choices = (box, sh, get, set) => clear(box).append([sh.full, sh.full + 1].map(c => h('button', { type: 'button', class: 'choice', 'aria-pressed': String(get() === c), onclick: () => { sfx.tap(); set(c); after(); } }, fmt(c))));
    function after() {
      const sh = share(wn, wk);
      choices(carPick, sh, () => car, c => { car = c; }); choices(stPick, sh, () => st, c => { st = c; });
      clear(carSay).append(car == null ? null : rich(carLine(wn, wk, car))); clear(stSay).append(st == null ? null : rich(stickerLine(wn, wk, st)));
      clear(both).append(car == null || st == null ? null : [bothLines(wn, wk).map((line, i) => h('p', { class: i === 0 ? 'motion-big' : null }, rich(line))),
        sh.left ? h('div', { class: 'row' }, tellBtn('The same sum, rounded two different ways', { answer: `${fmt(wn)} friends need ${fmt(sh.up)} cars with ${fmt(wk)} seats, but ${fmt(wn)} cents buys only ${fmt(sh.down)} stickers at ${fmt(wk)} cents.` })) : null]);
    }
    function update() {
      const sh = share(wn, wk), cols = wk <= 6 ? wk : wk / 2; nOut.textContent = fmt(wn);
      clear(groups).append(Array.from({ length: Math.max(1, sh.up) }, (_, gi) => h('span', { class: 'round-group' + (gi >= sh.full ? ' part' : ''), style: `--cols:${cols}` }, Array.from({ length: wk }, (_, i) => h('i', { class: gi * wk + i < wn ? 'on' : null })))));
      groups.setAttribute('aria-label', `${wn} dots in groups of ${wk}: ${sh.full} full, and ${sh.left} left over`);
      clear(carQ).append(rich(`${fmt(wn)} ${wn === 1 ? 'friend is' : 'friends are'} going to the lake. Each car has ${wk} seats. How many cars do they need?`));
      clear(stQ).append(rich(`You have ${fmt(wn)} ${wn === 1 ? 'cent' : 'cents'}. Stickers cost ${wk} cents each. How many can you buy?`));
      after();
    }
    const slider = h('input', { type: 'range', min: '1', max: '60', step: '1', value: String(wn), 'aria-label': 'How many friends, and how many cents', oninput: () => { wn = Number(slider.value); car = st = null; update(); } });
    const sizes = h('div', { class: 'chips', role: 'group', 'aria-label': 'Seats in a car, and the price of a sticker' }, [2, 3, 4, 5, 6, 8, 10, 12].map(k => h('button', { type: 'button', class: 'chip', 'data-k': k, 'aria-pressed': String(k === wk), onclick: () => { if (wk === k) return; sfx.tap(); wk = k; car = st = null; for (const b of sizes.children) b.setAttribute('aria-pressed', String(Number(b.dataset.k) === wk)); update(); } }, String(k))));
    clear(panel).append(h('p', { class: 'round-lead' }, 'Rounding to the nearest is a rule. But sometimes the world does not care which one is nearest. Pick two numbers, then answer both questions.'),
      h('h3', null, 'How many friends, and how many cents'), h('div', { class: 'big-slide round-count' }, nOut, slider),
      h('h3', null, 'Seats in a car, and cents for a sticker'), sizes, groups,
      h('div', { class: 'round-two' }, h('div', { class: 'round-story' }, carQ, carPick, carSay), h('div', { class: 'round-story' }, stQ, stPick, stSay)), both);
    update();
  }

  function build() {
    cancelAnimationFrame(raf); anim = null; part(mode);
    clear(modes).append(MODES.map(([id, text]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); mode = id; build(); } }, text)));
    if (mode === 'roll') hills(); else if (mode === 'much') much(); else world();
  }
  build();
  return () => { alive = false; cancelAnimationFrame(raf); };
}
export { render };

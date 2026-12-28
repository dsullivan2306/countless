// The market: a stall to run, two packs to choose between, and money left to grow.
//   The stall: he sets a price and opens for the day. Twenty pretend people walk by, each with a most they'd pay;
//   whoever would pay his price buys. Afterwards the page shows all twenty and what each would have paid, with his
//   price drawn across: the picture of why a price sells what it sells. It never tells him the best price.
//   The best buy: two packs, and which one costs less each. Growing: a jar he adds a dollar to, beside a bank that
//   adds a tenth. The rules and the sums are in core/market.js.
import { h, s, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, dayNo } from '../core/store.js';
import { cash } from '../core/money.js';
import { CROWD, PRICES, COSTS, crowd, day, best, sums, offers, tenth, grown } from '../core/market.js';
import { note, interest, strength } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const TONES = ['#2a63cf', '#4f86e0', '#7aa5ec', '#3a4f8a', '#6f7a86'];
function render(root) {
  const S = load(), m = S.brain; if (S.doors && S.doors.market) S.doors.market.seen = true; interest(m, 'life', 1); save();
  let mode = 'stall', price = 25, hot = false, dear = false, running = 0, last = null, days = 0, logs = {}, found = {}, pair = null, chose = null, years = 0, alive = true;
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to do' }), panel = h('section', { class: 'panel market' });
  root.append(h('header', { class: 'head' }, h('h1', null, 'The market'), h('p', { class: 'lede' }, 'Selling, buying and saving. Three things about money that people argue over all their lives.')), modes, panel);
  const chip = (on, label, f) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => { sfx.tap(); f(); } }, label);

  // ----- the stall -----
  const coinAt = i => s('ellipse', { cx: 484 + ((i - 1) % 3) * 12, cy: 228 - Math.floor((i - 1) / 3) * 10, rx: 5.5, ry: 4, class: 'stall-coin' });   // coins pile up in the jar, three to a row
  const key = () => `${hot}|${dear}`, cost = () => (dear ? COSTS.dear : COSTS.usual);
  function street() {
    const people = crowd(hot), order = people.map((w, i) => [w, i]).sort((a, b) => ((a[1] * 7 + 3) % CROWD) - ((b[1] * 7 + 3) % CROWD)).map(x => x[0]);   // mixed up, the same way each day
    const folk = order.map((w, i) => { const g = s('g', { class: 'walker' }, s('rect', { x: -9, y: -4, width: 18, height: 30, rx: 8, fill: TONES[i % TONES.length] }), s('circle', { cy: -16, r: 10, fill: TONES[i % TONES.length] })); g.setAttribute('transform', 'translate(-40 214)'); return { g, w }; });
    const coins = s('g', null), jarNo = s('text', { x: 496, y: 142, class: 'stall-no' }, '0');
    const svg = s('svg', { viewBox: '0 70 800 200', class: 'street', role: 'img', 'aria-label': 'The street, with your stall in the middle' }, s('rect', { x: 0, y: 236, width: 800, height: 34, class: 'street-road' }),
      s('g', { class: 'stall' }, s('rect', { x: 330, y: 158, width: 140, height: 78, rx: 8, class: 'stall-box' }), s('path', { d: 'M314 104h172l-14 48H328z', class: 'stall-roof' }), s('text', { x: 400, y: 138, class: 'stall-price' }, cash(price))),
      s('rect', { x: 474, y: 152, width: 44, height: 84, rx: 10, class: 'stall-jar' }), coins, jarNo, folk.map(f => f.g));
    return { svg, folk, coins, jarNo };
  }
  function bars(d) {
    const people = crowd(hot), top = Math.max(...people, d.price) + 10, W = 800, H = 230, bw = 30, x = i => 20 + i * 38.5, y = v => H - 26 - v / top * (H - 60);
    return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'crowd-bars', role: 'img', 'aria-label': `What each of the 20 people would pay. ${d.sold} would pay ${cash(d.price)} or more.` }, people.map((w, i) => [s('rect', { x: x(i), y: y(w), width: bw, height: H - 26 - y(w), rx: 6, class: w >= d.price ? 'cbar yes' : 'cbar' }), s('text', { x: x(i) + bw / 2, y: y(w) - 6, class: 'bar-no' }, String(w))]),
      s('line', { x1: 8, y1: y(d.price), x2: W - 8, y2: y(d.price), class: 'bar-line' }), s('text', { x: W - 10, y: y(d.price) - 7, class: 'bar-tag' }, `your price: ${cash(d.price)}`), s('text', { x: 20, y: H - 6, class: 'bar-foot' }, 'Each bar is one person: the most cents they would pay for a cup.'));
  }
  function stall() {
    const view = street(), b = best(cost(), crowd(hot)), log = logs[key()] || [], said = h('div', { class: 'motion-read', 'aria-live': 'polite' });
    const step = d => { const i = PRICES.indexOf(price) + d; if (i < 0 || i >= PRICES.length || running) return; price = PRICES[i]; sfx.tap(); last = null; stall(); };
    clear(panel).append(view.svg, h('div', { class: 'row stall-ctl' }, h('span', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': 'Price down 5 cents', onclick: () => step(-1) }, '−'), h('b', { 'aria-live': 'polite' }, cash(price)), h('button', { type: 'button', 'aria-label': 'Price up 5 cents', onclick: () => step(1) }, '+')), h('button', { type: 'button', class: 'primary big', onclick: open }, 'Open the stall'),
      chip(hot, 'A hot day', () => { if (running) return; hot = !hot; last = null; stall(); }), chip(dear, 'Lemons cost more', () => { if (running) return; dear = !dear; last = null; stall(); })), said);
    const words = () => {
      const d = last;
      clear(said).append(!d ? [h('p', null, rich(`You sell lemonade. Each cup costs you ${cost()} cents to make${dear ? ', because lemons are dear this week' : ''}. 20 people will walk past${hot ? ', and it is hot, so they are thirsty' : ''}.`)), h('p', null, rich(`Pick a price with the − and + buttons. At ${cash(price)}, how many of the 20 do you think will buy? Say your guess, then open the stall.`))]
        : [h('p', { class: 'motion-big' }, rich(`${d.sold} of the 20 bought. You keep ${d.kept < 0 ? 'nothing: you lost ' + cash(-d.kept) : cash(d.kept)}.`)), h('div', { class: 'code-work' }, h('p', null, rich(`Money in: ${sums(d)[0]} cents.`)), h('p', null, rich(`Making the cups: ${sums(d)[1]} cents.`)), h('p', null, rich(d.kept >= 0 ? `What you keep: ${sums(d)[2]} cents. That's ${cash(d.kept)}.` : `You spent more than came in: ${sums(d)[2]} cents lost.`))),
          bars(d), h('p', null, d.sold === 0 ? 'Nobody would pay that much, so nobody bought.' : d.sold === CROWD ? 'Everybody bought. But look how little each cup brought in.' : rich(`Everyone who would pay ${cash(d.price)} or more bought a cup. The others walked on.`)),
          d.kept === b.kept ? h('p', null, rich(`Nobody can keep more than ${cash(b.kept)} on a day like this one. A lower price sells more cups but each brings in less. A higher price brings in more for each cup but sells fewer.`)) : log.length >= 2 ? h('p', null, 'Is there a price that keeps more? Change it and open again.') : null]);
      if (log.length) said.append(h('div', { class: 'solids-table' }, h('table', null, h('thead', null, h('tr', null, ['Price', 'Cups sold', 'Money in', 'Cups cost you', 'You keep'].map(t => h('th', null, t)))), h('tbody', null, [...log].sort((a, b2) => a.price - b2.price).map(r => h('tr', null, h('th', null, cash(r.price)), h('td', null, String(r.sold)), h('td', null, cash(r.takings)), h('td', null, cash(r.spent)), h('td', null, h('b', null, r.kept < 0 ? '−' + cash(-r.kept) : cash(r.kept)))))))),
        h('p', { class: 'fine' }, 'The 20 people are pretend, and they want the same every day. Real customers change their minds, which is what makes a real stall harder.'), log.length >= 3 ? h('div', { class: 'row' }, tellBtn('Why a higher price doesn\'t always make more money', { answer: 'Fewer people buy. The best price is somewhere in the middle.' })) : null);
    };
    function open() {
      if (running) return; const d = day(price, cost(), crowd(hot)), mine = ++running, quick = days >= 2 || reduced(), T = quick ? 1500 : 3300, GAP = quick ? 90 : 250, t0 = performance.now(); days++; last = null; words(); sfx.turn(); let sold = 0;
      const done = view.folk.map(() => false);
      const frame = now => {
        if (!alive || running !== mine || !view.svg.isConnected) return; let moving = false;
        view.folk.forEach((f, i) => { const buys = f.w >= price, t = (now - t0 - i * GAP) / T; if (t < 0) { moving = true; return; } const stop = 0.42, hold = buys ? 0.16 : 0; let u = t < stop ? t : t < stop + hold ? stop : t - hold; if (u < 1) moving = true; u = Math.min(1.05, u);
          f.g.setAttribute('transform', `translate(${(-40 + u * 880).toFixed(1)} ${(214 + Math.sin(u * 60) * 1.5).toFixed(1)})`);
          if (buys && !done[i] && t >= stop + hold * 0.5) { done[i] = true; sold++; view.jarNo.textContent = String(sold); sfx.tick(sold); view.coins.append(coinAt(sold)); } });
        if (moving) return requestAnimationFrame(frame);
        running = 0; last = d; (logs[key()] = (logs[key()] || []).filter(r => r.price !== d.price)).push(d); if (d.kept === b.kept && !found[key()]) { found[key()] = true; sfx.yes(); note(m, 'mk.price', 'right', { day: dayNo() }); interest(m, 'life', 1); save(); } stall();
      };
      requestAnimationFrame(frame);
    }
    if (last) { view.jarNo.textContent = String(last.sold); for (let i = 1; i <= last.sold; i++) view.coins.append(coinAt(i)); }
    words();
  }

  // ----- the best buy -----
  function buy() {
    if (!pair) { pair = offers(Math.random, strength(m, 'mk.each')); chose = null; }
    const o = pair, name = x => `${x.n} ${o.good[1]}`, card = id => { const x = o[id]; return h('button', { type: 'button', class: 'pack' + (chose ? (o.better === id ? ' best' : ' other') : ''), disabled: !!chose, onclick: () => { chose = id; if (id === o.better) { sfx.yes(); note(m, 'mk.each', 'right', { day: dayNo() }); interest(m, 'life', 1); save(); } else sfx.hmm(); buy(); } }, h('span', { class: 'pack-dots' }, Array.from({ length: x.n }, () => h('i', null))), h('b', null, name(x)), h('span', { class: 'pack-price' }, cash(x.price)), chose ? h('span', { class: 'pack-each' }, `${x.each}¢ each`) : null); };
    const win = o[o.better], lose = o[o.better === 'a' ? 'b' : 'a'];
    clear(panel).append(h('p', { class: 'motion-big' }, `Two packs of ${o.good[1]}. Which is the better buy?`), h('div', { class: 'packs' }, card('a'), card('b')),
      chose ? h('div', { class: 'motion-read' }, h('p', { class: 'motion-big' }, chose === o.better ? rich(`Yes. ${win.each} cents each beats ${lose.each} cents each.`) : rich(`Look closer. That pack is ${lose.each} cents each, and the other is ${win.each} cents each.`)), h('div', { class: 'code-work' }, o.lines.map(l => h('p', null, rich(l)))),
        h('p', null, win.n > lose.n ? 'This time the bigger pack was the better buy.' : 'This time the smaller pack was the better buy. Bigger isn\'t always cheaper.'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: () => { sfx.tap(); pair = null; buy(); } }, 'Another pair'), tellBtn('How to tell which pack is the better buy', { answer: 'Share the price between how many you get. The one that costs less each wins.' })))
        : h('p', null, 'The better buy is the one where each one costs less. Work it out however you like, then tap a pack.'),
      h('p', { class: 'fine' }, 'Next time you are in a shop, look for the same thing in two sizes. Shops often print the price of each one in tiny numbers on the shelf.'));
  }

  // ----- growing -----
  function grow() {
    const START = 1000, jar = START + 100 * years, bank = grown(START, years), was = years ? grown(START, years - 1) : START, top = Math.max(jar, bank), doubles = []; for (let y = 1, c = START, mark = 2 * START; y <= years; y++) { c += tenth(c); if (c >= mark) { doubles.push(y); mark *= 2; } }
    const pot = (title, sub, cents, cls) => h('div', { class: 'pot ' + cls }, h('div', { class: 'pot-bar' }, h('i', { style: `height:${Math.max(2, cents / top * 100).toFixed(1)}%` })), h('b', null, cash(cents)), h('span', null, title), h('small', null, sub));
    const more = n => { years = Math.min(100, years + n); sfx.tick(years); grow(); };
    clear(panel).append(h('p', { class: 'motion-big' }, years ? `After ${years} ${years === 1 ? 'year' : 'years'}` : 'Two ways to keep 10 dollars'), h('div', { class: 'pots' }, pot('Your jar', 'You add 1 dollar every year.', jar, 'jar'), pot('The bank', 'It adds a tenth of what\'s there, every year.', bank, 'bank')),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', disabled: years >= 100, onclick: () => more(1) }, 'One more year'), h('button', { type: 'button', disabled: years >= 100, onclick: () => more(10) }, 'Ten more years'), h('button', { type: 'button', class: 'quiet', onclick: () => { years = 0; sfx.tap(); grow(); } }, 'Start again')),
      h('div', { class: 'motion-read' }, years === 0 ? h('p', null, rich('Both start with 10 dollars. A tenth of 10 dollars is 1 dollar, so in the first year they each get the same. What do you think happens after that?'))
        : [h('div', { class: 'code-work' }, h('p', null, `Jar: ${cash(jar - 100)} + $1.00 = ${cash(jar)}`), h('p', null, `Bank: a tenth of ${cash(was)} is ${cash(tenth(was))}, and ${cash(was)} + ${cash(tenth(was))} = ${cash(bank)}`)),
          years === 1 ? h('p', null, 'Level, so far. Keep going.') : h('p', null, rich(`This year the jar got 1 dollar, like every year. The bank added ${cash(tenth(was))}, because it takes a tenth of everything that is there, and there is more there every year.`)),
          doubles.length ? h('p', null, rich(`The bank's money has doubled ${doubles.length === 1 ? 'once' : doubles.length + ' times'}: by year ${doubles.length > 1 ? doubles.slice(0, -1).join(', ') + ' and ' : ''}${doubles[doubles.length - 1]}. Each doubling takes about 7 years, however much is in there.`)) : null,
          years >= 100 ? h('p', null, 'A hundred years. That\'s as far as this goes.') : null]),
      h('p', { class: 'fine' }, 'Real banks usually add much less than a tenth each year, so real money grows more slowly. The pattern is the same. Amounts are rounded to the nearest cent each year.'), years >= 20 ? h('div', { class: 'row' }, tellBtn('Why money in a bank grows faster and faster', { answer: 'It adds a tenth of what is there, and there is more there every year.' })) : null);
  }
  function build() {
    clear(modes).append([['stall', 'Your stall'], ['buy', 'The best buy'], ['grow', 'Let it grow']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); running = 0; mode = id; build(); } }, label)));
    if (mode === 'stall') stall(); else if (mode === 'buy') buy(); else grow();
  }
  build();
  return () => { alive = false; running = 0; };
}
export { render };

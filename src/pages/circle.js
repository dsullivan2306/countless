// Circles: three places the radius turns up (2027-01-01). Two of them came from things that really happened.
//   Turn the bike: seen from above, a bike rides round a cone. He drags it closer or further (or slides it), and
//   that distance is the radius. The handlebars turn more as the circle tightens; a second picture, from behind,
//   shows how far he has to lean at that speed. Past the grip of the tires the bike slides out. "Don't turn so
//   tight" means "make the radius bigger".
//   Roll a wheel: one whole turn leaves a line of paint, and the wheel fits along it 3 times and a bit, whatever
//   its size. He is asked first, and the wheel answers. That number is pi.
//   How far can you see?: the Earth from the side, with him standing at a height he slides from his own eyes to
//   the Space Station. The line from his eye just touches the ground at the horizon, and everything past it is
//   hidden by the curve: which is why a city a long way off can't be seen from a hilltop. The picture is stretched
//   upwards, and says by how much.
// The rules, and every sentence about a number, are in core/circle.js.
import { h, s, rich, clear, reduced, sayLines as say } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { part } from '../ui/where.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';
import * as C from '../core/circle.js';

const MODES = [['turn', 'Turn the bike'], ['wheel', 'Roll a wheel'], ['far', 'How far can you see?']];
const rad = d => d * Math.PI / 180;

function render(root, args = []) {
  const S = load(); interest(S.brain, 'shape', 1); save();
  let mode = MODES.some(m => m[0] === args[0]) ? args[0] : 'turn', alive = true, raf = 0;
  const numArg = /^\d{1,9}$/.test(args[1] || '') ? Number(args[1]) : null;
  // what each thing to try remembers while he is on the page
  let r = 8, mph = 6;
  let wd = 20, rolledOnce = false, before = null;
  let fv = C.stepOf(200), custom = mode === 'far' && numArg >= 3 && numArg <= 250 * C.FT ? { feet: numArg, far: `${fmt(numArg)} feet`, stop: null } : null, target = null;
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to try' }), panel = h('section', { class: 'panel circle' });
  root.append(h('header', { class: 'head' }, h('h1', null, 'Circles'), h('p', { class: 'lede' }, 'A circle is every spot that is the same distance from one middle. That distance is the radius, and it turns up in places you would not expect.')), modes, panel);
  const chip = (on, text, f, data) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), 'data-id': data, onclick: () => { sfx.tap(); f(); } }, text);

  // ----- turn the bike -----
  function turn() {
    const CX = 390, CY = 232, RP = x => 120 + (x - C.RADII[0]) / (C.RADII[1] - C.RADII[0]) * 85;   // how big the circle is drawn: tighter is smaller, but not as small as it really is, so the bike can be seen
    let K = RP(r) / r;
    let ang = -Math.PI / 2, last = 0, held = false, sk = 0, off = 0, spin = 0;
    const track = s('circle', { cx: CX, cy: CY, class: 'circle-track' }), outer = s('circle', { cx: CX, cy: CY, class: 'circle-track outer' }), radius = s('line', { x1: CX, y1: CY, class: 'circle-radius' });
    const body = s('line', { x1: 0, y1: 0, y2: 0, class: 'bike-frame' }), back = s('line', { y1: 0, y2: 0, class: 'bike-wheel' }), front = s('line', { class: 'bike-wheel' }), bars = s('line', { class: 'bike-bars' }), rider = s('circle', { cy: 0, class: 'bike-rider' });
    const bike = s('g', null, body, back, front, bars, rider);
    const svg = s('svg', { viewBox: '0 0 780 464', class: 'circle-yard', role: 'img', 'aria-label': 'A bike riding in a circle round a cone, seen from above. Drag the bike to change the circle.' }, track, outer, radius, s('circle', { cx: CX, cy: CY, r: 7, class: 'circle-cone' }), bike);
    const lean = s('g'), leanSvg = s('svg', { viewBox: '0 0 200 170', class: 'circle-lean', role: 'img' }, s('rect', { x: 0, y: 150, width: 200, height: 20, class: 'circle-ground' }), s('line', { x1: 110, y1: 150, x2: 110, y2: 30, class: 'lean-up' }), s('line', { x1: 110, y1: 150, x2: 110 - 124 * Math.sin(rad(C.GRIP)), y2: 150 - 124 * Math.cos(rad(C.GRIP)), class: 'lean-limit' }), lean);
    const read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), rOut = h('b', null);
    const tight = () => C.lean(r, mph) > C.GRIP;
    function place() {
      const px = RP(r), e = [Math.cos(ang), Math.sin(ang)], t = [-e[1], e[0]], x = CX + px * e[0] + t[0] * off, y = CY + px * e[1] + t[1] * off;
      radius.setAttribute('x2', x.toFixed(1)); radius.setAttribute('y2', y.toFixed(1));
      bike.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((ang + spin) * 180 / Math.PI + 90).toFixed(1)})`);
    }
    function shape() {
      const d = rad(C.bars(r)), c = Math.cos(d), sn = Math.sin(d), a = C.lean(r, mph), la = rad(Math.min(a, 80));
      K = RP(r) / r; const L = C.WHEELBASE * K, W = 0.85 * K, B = 0.7 * K;
      track.setAttribute('r', RP(r).toFixed(1)); outer.setAttribute('r', (Math.hypot(r, C.WHEELBASE) * K).toFixed(1));
      body.setAttribute('x2', L.toFixed(1)); back.setAttribute('x1', (-W).toFixed(1)); back.setAttribute('x2', W.toFixed(1)); rider.setAttribute('cx', (L * 0.42).toFixed(1)); rider.setAttribute('r', Math.max(9, 0.55 * K).toFixed(1));
      body.style.strokeWidth = Math.max(4, 0.2 * K).toFixed(1); bars.style.strokeWidth = Math.max(4, 0.17 * K).toFixed(1); for (const w of [back, front]) w.style.strokeWidth = Math.max(7, 0.34 * K).toFixed(1);
      for (const [k, v] of Object.entries({ x1: L - W * c, y1: -W * sn, x2: L + W * c, y2: W * sn })) front.setAttribute(k, v.toFixed(1));
      for (const [k, v] of Object.entries({ x1: L + B * sn, y1: -B * c, x2: L - B * sn, y2: B * c })) bars.setAttribute(k, v.toFixed(1));
      const at = len => [110 - len * Math.sin(la), 150 - len * Math.cos(la)], [wx, wy] = at(46), [bx, by] = at(96), [hx, hy] = at(112);
      clear(lean).append(s('line', { x1: 110, y1: 150, x2: wx.toFixed(1), y2: wy.toFixed(1), class: 'bike-wheel' }), s('line', { x1: wx.toFixed(1), y1: wy.toFixed(1), x2: bx.toFixed(1), y2: by.toFixed(1), class: 'bike-frame' }), s('circle', { cx: hx.toFixed(1), cy: hy.toFixed(1), r: 12, class: 'bike-rider' }));
      leanSvg.setAttribute('aria-label', `The bike from behind, leaning about ${Math.round(a)} degrees. The dashed line is ${C.GRIP} degrees.`);
      rOut.textContent = `${fmt(r)} feet`; slider.value = String(r); sk = off = spin = 0;
      clear(read).append(say(C.turnLines(r, mph)), h('div', { class: 'row' }, tellBtn('What "don\'t turn so tight" means', { answer: 'Make the radius bigger. A tight turn is a small circle, and a small circle needs more lean.' })));
      place();
    }
    // it rides at its real speed. When the turn is too tight for the tires, it slides out, waits, and tries again.
    const frame = t => {
      if (!alive || mode !== 'turn' || !svg.isConnected) return; const dt = Math.min(0.05, (t - last) / 1000 || 0), v = mph * C.MPH; last = t;
      if (!held) {
        if (!tight()) { ang += v / r * dt; off = spin = 0; }
        else { sk += dt; if (sk < 1.1) { ang += v / r * dt; off = spin = 0; } else if (sk < 1.9) { const q = (sk - 1.1) / 0.8; off = Math.min(46, v * K * 0.4) * (2 * q - q * q); spin = 1.7 * q; } else if (sk > 3.2) { sk = off = spin = 0; } }
        place();
      }
      raf = requestAnimationFrame(frame);
    };
    const at = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 780 - CX, y = (e.clientY - b.top) / b.height * 464 - CY, nr = Math.max(C.RADII[0], Math.min(C.RADII[1], Math.round(C.RADII[0] + (Math.hypot(x, y) - 120) / 85 * (C.RADII[1] - C.RADII[0])))); ang = Math.atan2(y, x); if (nr !== r) { r = nr; sfx.tick(r); shape(); } else place(); };
    svg.addEventListener('pointerdown', e => { e.preventDefault(); held = true; sk = off = spin = 0; try { svg.setPointerCapture(e.pointerId); } catch { /* a made-up pointer can't be held */ } at(e); });
    svg.addEventListener('pointermove', e => { if (held) at(e); });
    for (const ev of ['pointerup', 'pointercancel']) svg.addEventListener(ev, () => { held = false; });
    const slider = h('input', { type: 'range', min: String(C.RADII[0]), max: String(C.RADII[1]), step: '1', value: String(r), 'aria-label': 'The radius of the turn, in feet', oninput: () => { r = Number(slider.value); shape(); } });
    const speeds = h('div', { class: 'chips', role: 'group', 'aria-label': 'How fast' }, C.SPEEDS.map(x => chip(x.mph === mph, `${x.name}: ${x.mph}`, () => { mph = x.mph; for (const b of speeds.children) b.setAttribute('aria-pressed', String(Number(b.dataset.id) === mph)); shape(); }, x.mph)));
    clear(panel).append(h('p', { class: 'round-lead' }, 'This is your bike from above, riding round a cone. Drag the bike in or out. How far it is from the cone is the radius of your turn.'),
      h('div', { class: 'circle-two' },
        h('div', null, h('div', { class: 'round-box' }, svg), h('div', { class: 'big-slide circle-slide' }, h('span', null, 'tight'), slider, h('span', null, 'wide'), rOut), h('h3', null, 'How fast, in miles an hour'), speeds,
          h('div', { class: 'circle-leanbox' }, leanSvg, h('p', { class: 'fine' }, 'You, from behind. The dashed line is as far as tires can lean before they slide.')), h('p', { class: 'fine' }, 'The closer the picture moves in, the bigger the bike looks. Its wheels are always 3 feet apart.')),
        h('div', null, read)));
    shape(); if (!reduced()) raf = requestAnimationFrame(frame);
  }

  // ----- roll a wheel: round and across -----
  function wheel() {
    const K = 7.1, GY = 196; let d = wd, x0 = 0, dist = 0, done = false, guess = null, run = null, held = false, drawn = '';
    const ask = h('div', { class: 'circle-ask' }), read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), paint = s('line', { class: 'wheel-paint' }), marks = s('g'), tyre = s('circle', { class: 'wheel-tyre' }), spoke = s('line', { x1: 0, y1: 0, x2: 0, class: 'circle-radius' }), dab = s('circle', { cx: 0, r: 7, class: 'wheel-dab' });
    const wheelG = s('g', null, tyre, spoke, s('circle', { r: 5, class: 'wheel-dab' }), dab), ruler = s('g');
    const svg = s('svg', { viewBox: '0 0 780 250', class: 'circle-road', role: 'img', 'aria-label': 'A wheel with wet paint on one spot, on a road with a ruler. Drag it along to roll it.' }, s('rect', { x: 0, y: GY, width: 780, height: 54, class: 'circle-ground' }), ruler, marks, paint, wheelG);
    const full = () => C.rolled(d);
    function place() {
      const R = d * K / 2, cx = x0 + dist * K;
      wheelG.setAttribute('transform', `translate(${cx.toFixed(1)} ${(GY - R).toFixed(1)}) rotate(${(dist / (d / 2) * 180 / Math.PI).toFixed(1)})`); paint.setAttribute('x2', cx.toFixed(1));
      const n = Math.min(3, Math.floor(dist / d + 1e-9)), key = `${n}${done}`;
      if (key !== drawn) { drawn = key; clear(marks); for (let k = 0; k < n; k++) marks.append(s('rect', { x: (x0 + k * d * K + 2).toFixed(1), y: GY + 7, width: (d * K - 4).toFixed(1), height: 18, rx: 6, class: 'wheel-len' }), s('text', { x: (x0 + (k + 0.5) * d * K).toFixed(1), y: GY + 21, class: 'wheel-count' }, String(k + 1))); if (done) marks.append(s('rect', { x: (x0 + 3 * d * K + 2).toFixed(1), y: GY + 7, width: ((full() - 3 * d) * K - 2).toFixed(1), height: 18, rx: 6, class: 'wheel-len bit' })); }
    }
    function question() {
      if (rolledOnce && d === before) return clear(ask).append(h('p', { class: 'motion-big' }, 'The same wheel again. Roll it, or try another size.'));
      const opts = rolledOnce ? ['Fewer', 'The same', 'More'] : ['2', '3 and a bit', '4', '6'];
      clear(ask).append(h('p', { class: 'motion-big' }, rolledOnce ? `This wheel is ${d > before ? 'bigger' : 'smaller'}. Will its line of paint be more wheels long, fewer, or the same?` : 'One whole turn of the wheel. How many wheels long will the line of paint be?'),
        h('div', { class: 'choices many' }, opts.map(o => h('button', { type: 'button', class: 'choice', 'aria-pressed': String(guess === o), onclick: () => { sfx.tap(); guess = o; question(); } }, o))), guess ? h('p', null, 'Now roll it and see.') : null);
    }
    function finish() {
      done = true; dist = full(); place(); sfx.tap();
      const said = !rolledOnce ? (guess === '3 and a bit' ? 'Three wheels fit along the line, and a bit more. Just what you said.' : guess === '2' ? 'It went past 2 wheels and kept going: 3, and a bit more.' : guess ? 'It stopped before a 4th wheel could fit: 3, and a bit more.' : 'Three wheels fit along the line, and a bit more.')
        : guess === 'The same' ? 'The same again: 3 and a bit. Just what you said.' : 'The same again: 3 and a bit. A bigger wheel rolls further, but it is bigger by just as much.';
      clear(ask).append(h('p', { class: 'motion-big' }, said));
      clear(read).append(say(C.wheelLines(d)), h('p', null, 'Round is 3 and a bit times across for every circle there is, whatever its size. That number has a name: pi.'), h('p', { class: 'code-work circle-pi' }, C.PI_DIGITS.slice(0, 32), '...'), h('p', { class: 'fine' }, 'The digits of pi never end and never fall into a pattern that repeats. Nobody can write them all down.'),
        h('div', { class: 'row' }, tellBtn('How many times a wheel fits along one turn of itself', { answer: '3 and a bit, for every wheel and every circle. The number is called pi.' })));
      rolledOnce = true; before = d;
    }
    function setup() {
      cancelAnimationFrame(raf); run = null; x0 = d * K / 2 + 6; dist = 0; done = false; guess = null; drawn = '';
      const R = d * K / 2; tyre.setAttribute('r', (R - 4).toFixed(1)); spoke.setAttribute('y2', (R - 4).toFixed(1)); dab.setAttribute('cy', (R - 4).toFixed(1));
      for (const [k, v] of Object.entries({ x1: x0, y1: GY, x2: x0, y2: GY })) paint.setAttribute(k, v.toFixed(1));
      clear(ruler); for (let i = 0; x0 + i * 10 * K < 770; i++) ruler.append(s('line', { x1: (x0 + i * 10 * K).toFixed(1), y1: GY + 30, x2: (x0 + i * 10 * K).toFixed(1), y2: GY + 37, class: 'wheel-tick' }), s('text', { x: (x0 + i * 10 * K).toFixed(1), y: GY + 50, class: 'wheel-inch' }, String(i * 10)));
      clear(marks); clear(read); for (const b of sizes.children) b.setAttribute('aria-pressed', String(Number(b.dataset.id) === d)); btn.disabled = false;
      place(); question();
    }
    function go() {
      if (run || done) return; const from = dist, st = run = { t0: performance.now() }; btn.disabled = true;
      if (reduced()) { run = null; return finish(); }
      const frame = t => { if (!alive || run !== st || mode !== 'wheel') return; const k = Math.min(1, (t - st.t0) / 2400), e = k * k * (3 - 2 * k); dist = from + (full() - from) * e; place(); if (k >= 1) { run = null; return finish(); } raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    }
    const at = e => { if (done) return; const b = svg.getBoundingClientRect(); dist = Math.max(0, Math.min(full(), ((e.clientX - b.left) / b.width * 780 - x0) / K)); place(); if (dist >= full() - 0.3) { held = false; btn.disabled = true; finish(); } };
    svg.addEventListener('pointerdown', e => { if (done || run) return; e.preventDefault(); held = true; try { svg.setPointerCapture(e.pointerId); } catch { /* a made-up pointer can't be held */ } at(e); });
    svg.addEventListener('pointermove', e => { if (held) at(e); });
    for (const ev of ['pointerup', 'pointercancel']) svg.addEventListener(ev, () => { held = false; });
    const sizes = h('div', { class: 'chips', role: 'group', 'aria-label': 'How big the wheel is' }, C.WHEELS.map(x => chip(x === d, `${x} inches`, () => { if (x === d && !done) return; d = wd = x; setup(); }, x)));
    const btn = h('button', { type: 'button', class: 'primary', onclick: () => { sfx.tap(); go(); } }, 'Roll it once round');
    clear(panel).append(h('p', { class: 'round-lead' }, 'A bike wheel with one dab of wet paint on it. How big it is across is called its diameter, and the yellow line from its middle to its edge is its radius.'),
      sizes, ask, h('div', { class: 'round-box' }, svg), h('p', { class: 'fine' }, 'The ruler is in inches. Drag the wheel along, or press the button.'), h('div', { class: 'row' }, btn, h('button', { type: 'button', class: 'quiet', onclick: () => { sfx.tap(); setup(); } }, 'Back to the start')), read);
    setup();
  }

  // ----- how far can you see? the Earth from the side -----
  function far() {
    const place = ctx().place, targets = C.lookFor(place && Number.isFinite(place.lat) && Number.isFinite(place.lon) ? place : null), X0 = 50, Y0 = 40;
    const land = s('path', { class: 'round-land' }), seen = s('path', { class: 'far-seen' }), sight = s('line', { x1: X0, y1: Y0, class: 'far-sight' }), pole = s('line', { x1: X0, y1: Y0, x2: X0, class: 'far-pole' }), edge = s('circle', { r: 6, class: 'far-edge' }), edgeText = s('text', { class: 'far-label' }), spot = s('circle', { r: 7, class: 'far-spot' }), spotText = s('text', { class: 'far-label' });
    const svg = s('svg', { viewBox: '0 0 780 300', class: 'circle-far', role: 'img' }, land, seen, sight, pole, edge, edgeText, spot, spotText, s('circle', { cx: X0, cy: Y0, r: 9, class: 'bike-rider' }));
    const where = h('p', { class: 'shout-where', 'aria-live': 'polite' }), read = h('div', { class: 'motion-read', 'aria-live': 'polite' });
    const here = () => custom || C.heightAt(fv);
    function update() {
      const at = here(), hm = at.feet / C.FT, d = C.see(at.feet), f = C.frame(at.feet, target ? target.miles : null);
      const px = mi => { const [x, y] = C.ground(mi); return [X0 + x * f.kx, Y0 + (hm + y) * f.ky]; }, line = (a, b) => Array.from({ length: 49 }, (_, i) => px(a + (b - a) * i / 48).map(v => v.toFixed(1)).join(',')).join(' L');
      land.setAttribute('d', `M0,300 L${line(-X0 / f.kx, f.span)} L780,300 Z`); seen.setAttribute('d', `M${line(0, d)}`);
      const [ex, ey] = px(d), slope = (ey - Y0) / (ex - X0); pole.setAttribute('y2', (Y0 + hm * f.ky).toFixed(1));
      sight.setAttribute('x2', 780); sight.setAttribute('y2', (Y0 + slope * (780 - X0)).toFixed(1)); edge.setAttribute('cx', ex.toFixed(1)); edge.setAttribute('cy', ey.toFixed(1));
      edgeText.setAttribute('x', Math.max(90, Math.min(690, ex)).toFixed(1)); edgeText.setAttribute('y', (ey + 30).toFixed(1)); edgeText.textContent = `${C.milesSay(d)} miles`;
      const on = target && f.on; spot.style.display = on ? '' : 'none'; spotText.textContent = target ? (on ? target.name : `${target.name}: further than this picture goes`) : '';
      if (on) { const [tx, ty] = px(target.miles); spot.setAttribute('cx', tx.toFixed(1)); spot.setAttribute('cy', ty.toFixed(1)); spot.setAttribute('class', 'far-spot' + (target.miles <= d ? ' lit' : '')); spotText.setAttribute('x', Math.max(90, Math.min(690, tx)).toFixed(1)); spotText.setAttribute('y', (ty - 16).toFixed(1)); }
      else if (target) { spotText.setAttribute('x', 690); spotText.setAttribute('y', 286); }
      spotText.setAttribute('class', 'far-label' + (target && !on ? ' end' : ''));
      svg.setAttribute('aria-label', `You, ${at.far} up, seen from the side. The ground curves away, and the furthest you can see is about ${C.milesSay(d)} miles.`);
      clear(where).append(h('b', null, at.stop ? `${at.stop.name}: ` : ''), `${at.far} up`);
      for (const b of heights.children) b.setAttribute('aria-pressed', String(!!at.stop && b.dataset.id === at.stop.id)); for (const b of looks.children) b.setAttribute('aria-pressed', String(!!target && b.dataset.id === target.name));
      const hidden = target && target.miles > d;
      clear(read).append(say(C.farLines(at.feet, at.far, target)), f.stretch >= 2 ? h('p', { class: 'fine' }, rich(`The picture is stretched upwards about ${fmt(Number(f.stretch.toPrecision(2)))} times. Drawn as it really is, the curve would be too gentle to see.`)) : null,
        hidden ? h('div', { class: 'row' }, tellBtn('Why a city a long way off can\'t be seen from a hill', { answer: 'The Earth is a ball, so the ground curves down and away. The city is below the edge you can see.' })) : null);
    }
    const slider = h('input', { type: 'range', min: '0', max: String(C.LAST_STEP), step: '1', value: String(custom ? C.stepOf(custom.feet) : fv), 'aria-label': 'How high up you are', oninput: () => { fv = Number(slider.value); custom = null; update(); } });
    const heights = h('div', { class: 'chips', role: 'group', 'aria-label': 'Places to stand' }, C.HEIGHTS.map(x => chip(false, x.name, () => { fv = C.stepOf(x.feet); custom = null; slider.value = String(fv); update(); }, x.id)));
    const looks = h('div', { class: 'chips', role: 'group', 'aria-label': 'Places to look for' }, targets.map(x => chip(false, x.name, () => { target = target && target.name === x.name ? null : x; update(); }, x.name)));
    clear(panel).append(h('p', { class: 'round-lead' }, 'The Earth is a ball, so the ground does not go on flat for ever. It curves down and away. This is you, seen from the side. Slide yourself higher.'),
      h('div', { class: 'round-box' }, svg), where, h('div', { class: 'big-slide' }, h('span', null, 'low'), slider, h('span', null, 'high')), heights,
      h('h3', null, place ? 'Look for a place, from where you live' : 'Look for a place'), looks, read,
      h('p', { class: 'fine' }, 'It is why a ship sailing away seems to sink: its bottom goes out of sight first. And from the Moon you can see almost half of the Earth, but never more than half. A ball always hides its other side.'));
    update();
  }

  function build() {
    cancelAnimationFrame(raf); part(mode);
    clear(modes).append(MODES.map(([id, text]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); mode = id; build(); } }, text)));
    if (mode === 'turn') turn(); else if (mode === 'wheel') wheel(); else far();
  }
  build();
  return () => { alive = false; cancelAnimationFrame(raf); };
}
export { render };

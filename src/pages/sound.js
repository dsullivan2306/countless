// Sound and waves: three things to hear, each with its number.
//   The string: stop it part way and pluck. Shorter is higher, by exactly the part upside down, and the notes whose
//   wobbles fit in small whole numbers sound sweet with the whole string.
//   See a note: one note drawn as the wave it is; then a second note a few wobbles higher, and the two throb
//   together once a second for each wobble of difference. He can count the throbs.
//   The storm: lightning, then thunder, in real time. Sound takes about 5 seconds a mile.
//   The long shout (2026-12-30): a "what if". Sound can't cross space, but what if there were air all the way? He
//   slides a shout further and further off, from across a room to the nearest star, and sees how long the sound and
//   the light would take; and where a shout made the second he was born has got to by now.
// The rules are in core/sound.js; the sounds themselves are made on the spot (ui/sound.js).
import { h, s, rich, clear, reduced } from '../ui/dom.js';
import { sfx, soundOn, pluck, hum, boom } from '../ui/sound.js';
import { load, save, dayNo, ctx, now } from '../core/store.js';
import { bornAt, ageSeconds, age, todayOf, long as longDate, clock } from '../core/dates.js';
import { part } from '../ui/where.js';
import { fmt } from '../core/numbers.js';
import { SPEED, MILE, OPEN, PARTS, wobbles, fit, throbs, wait, long, TIMES, YEAR_S, STOPS, LAST_STEP, stepOf, reachAt, shout, sofar, howLong } from '../core/sound.js';
import { note, interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const SLOW = 60;   // the string's picture is slowed down this many times, or it would be a blur
const milesName = q => { const whole = Math.floor(q / 4), part = ['', 'a quarter', 'a half', 'three quarters'][q % 4]; return whole === 0 ? (q === 2 ? 'half a mile' : `${part} of a mile`) : part ? `${whole} and ${part} miles` : `${whole} ${whole === 1 ? 'mile' : 'miles'}`; };
function render(root) {
  const S = load(), m = S.brain; if (S.doors && S.doors.sound) S.doors.sound.seen = true; interest(m, 'sound', 1); save();
  let mode = 'string', alive = true, raf = 0, voices = [], pi = 0, tried = new Set([0]), plucked = [-1e9, -1e9], hz = 400, two = false, diff = 4, playing = false, started = 0, q = 4, storm = null, timers = [], sv = stepOf(MILE), mine = false, run = null, beat = 0;
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to try' }), panel = h('section', { class: 'panel sound' });
  root.append(h('header', { class: 'head' }, h('h1', null, 'Sound and waves'), h('p', { class: 'lede' }, 'A sound is something wobbling, and the air passing the wobble along. Count the wobbles and you have a number for every note.')), modes, panel);
  const hush = () => { for (const v of voices) v.stop(); voices = []; playing = false; }, quiet = () => (soundOn() ? null : h('p', { class: 'fine' }, 'Sounds are switched off, so you can only watch for now. Dad can switch them on on his page.'));
  const ink = name => getComputedStyle(panel).getPropertyValue(name).trim() || '#1a2220';
  const fitCanvas = cv => { const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return [W, H, dpr]; };
  const chip = (on, label, f) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => { sfx.tap(); f(); } }, label);

  // ----- the string -----
  function string() {
    const cv = h('canvas', { class: 'sound-canvas', 'aria-hidden': 'true' }), c = cv.getContext('2d'), read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), part = () => PARTS[pi];
    function draw() {
      if (!alive || mode !== 'string' || !cv.isConnected) return; const [W, H, dpr] = fitCanvas(cv), now = performance.now(), x0 = 34 * dpr, x1 = W - 34 * dpr, tint = ink('--tint'), sun = ink('--sun'), soft = ink('--ink-3'), dark = ink('--ink'); c.clearRect(0, 0, W, H); let live = false;
      [[part().top / part().bottom, wobbles(part()), H * 0.32], [1, OPEN, H * 0.72]].forEach(([len, f, y], k) => {
        const xf = x0 + (x1 - x0) * len, age = (now - plucked[k]) / 1000, amp = age < 4 ? H * 0.085 * Math.exp(-age / 0.9) : 0, swing = reduced() ? 1 : Math.cos(6.2832 * f / SLOW * age); if (amp > 0.4) live = true;
        c.lineCap = 'round'; c.strokeStyle = soft; c.lineWidth = 2 * dpr; c.beginPath(); c.moveTo(xf, y); c.lineTo(x1, y); c.stroke();
        if (amp > 0.4) { c.fillStyle = tint; c.globalAlpha = 0.13; c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; c.lineTo(x0 + (xf - x0) * u, y - amp * Math.sin(Math.PI * u)); } for (let i = 40; i >= 0; i--) { const u = i / 40; c.lineTo(x0 + (xf - x0) * u, y + amp * Math.sin(Math.PI * u)); } c.fill(); c.globalAlpha = 1; }
        c.strokeStyle = tint; c.lineWidth = 3.2 * dpr; c.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, px = x0 + (xf - x0) * u, py = y + amp * swing * Math.sin(Math.PI * u); if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
        c.fillStyle = dark; for (const px of [x0, x1]) { c.beginPath(); c.roundRect(px - 5 * dpr, y - 22 * dpr, 10 * dpr, 44 * dpr, 5 * dpr); c.fill(); }
        if (k === 0 && len < 1) { c.fillStyle = sun; c.beginPath(); c.arc(xf, y, 11 * dpr, 0, 6.2832); c.fill(); }
        c.fillStyle = dark; c.font = `700 ${15 * dpr}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'left'; c.fillText(`${f} wobbles a second`, x0 + 8 * dpr, y - 30 * dpr);
      });
      if (live) raf = requestAnimationFrame(draw);
    }
    const twang = which => { const now = performance.now(); for (const k of which) { plucked[k] = now; pluck(k ? OPEN : wobbles(part()), which.length > 1 ? 0.12 : 0.16); } cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); twang([e.clientY - r.top < r.height / 2 ? 0 : 1]); });
    function words() {
      const p = part(), f = wobbles(p), [a, b] = fit(f, OPEN);
      clear(read).append(h('p', { class: 'motion-big' }, rich(pi === 0 ? `The whole string: ${OPEN} wobbles a second.` : `${p.name[0].toUpperCase() + p.name.slice(1)} of the string: ${f} wobbles a second.`)),
        pi === 0 ? h('p', null, rich(`That is far too fast to see, so the picture is slowed down ${SLOW} times. Now make the top string shorter and pluck again. What do you think will happen to the sound?`)) : [h('div', { class: 'code-work' }, h('p', null, rich(`${OPEN} × ${p.bottom} ÷ ${p.top} = ${f}`))), h('p', null, rich(p.top === 1 ? `${p.name[0].toUpperCase() + p.name.slice(1)} as long, so it wobbles ${p.bottom} times as fast. Shorter is higher.` : `The string is ${p.top} parts out of ${p.bottom}, so it wobbles ${p.bottom} times for every ${p.top} it did before. Shorter is higher.`)),
          h('p', null, rich(`Pluck both together: ${f} and ${OPEN}. That is ${a} ${a === 1 ? 'wobble' : 'wobbles'} of the short one for every ${b} of the long one.${a === 2 && b === 1 ? ' Two for one sounds so alike that musicians give both notes the same name.' : a + b <= 7 ? ' Small numbers like these sound sweet together.' : ''}`))],
        tried.size >= 3 ? h('div', { class: 'solids-table' }, h('table', null, h('thead', null, h('tr', null, ['How much string', 'Wobbles a second', 'Against the whole string'].map(t => h('th', null, t)))), h('tbody', null, PARTS.filter((_, i) => tried.has(i)).map(x => h('tr', null, h('th', null, x.name), h('td', null, String(wobbles(x))), h('td', null, x.top === x.bottom ? 'the same note' : fit(wobbles(x), OPEN).join(' for every ')))))),
          h('p', { class: 'fine' }, 'The story goes that Pythagoras found this out about 2,500 years ago: notes go well together when their strings fit in small whole numbers.'), h('div', { class: 'row' }, tellBtn('What happens to the note when a string is half as long', { answer: 'It wobbles twice as fast, and sounds higher.' }))) : null);
    }
    clear(panel).append(quiet(), cv, h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: () => twang([0]) }, 'Pluck it'), h('button', { type: 'button', onclick: () => twang([0, 1]) }, 'Pluck both')),
      h('div', { class: 'chips sound-parts', role: 'group', 'aria-label': 'How much of the top string' }, PARTS.map((x, i) => chip(pi === i, x.name[0].toUpperCase() + x.name.slice(1), () => { pi = i; tried.add(i); string(); twang([0]); }))), read);
    words(); requestAnimationFrame(draw);
  }

  // ----- see a note -----
  function wave() {
    const top = h('canvas', { class: 'sound-canvas short', 'aria-hidden': 'true' }), low = h('canvas', { class: 'sound-canvas short', 'aria-hidden': 'true' }), read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), playBtn = h('button', { type: 'button', class: 'primary big' });
    function draw() {
      if (!alive || mode !== 'wave' || !top.isConnected) return; const tint = ink('--tint'), sun = ink('--sun'), soft = ink('--ink-3');
      { const [W, H, dpr] = fitCanvas(top), c = top.getContext('2d'), n = hz / 50; c.clearRect(0, 0, W, H); c.strokeStyle = soft; c.lineWidth = dpr; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); c.strokeStyle = tint; c.lineWidth = 3 * dpr; c.lineJoin = 'round'; c.beginPath(); for (let x = 0; x <= W; x += 2) { const y = H / 2 - Math.sin(x / W * n * 6.2832) * H * 0.36; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
      if (two) { const [W, H, dpr] = fitCanvas(low), c = low.getContext('2d'); c.clearRect(0, 0, W, H); c.fillStyle = tint; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(0, H / 2); for (let x = 0; x <= W; x += 2) c.lineTo(x, H / 2 - Math.abs(Math.cos(Math.PI * diff * x / W)) * H * 0.4); for (let x = W; x >= 0; x -= 2) c.lineTo(x, H / 2 + Math.abs(Math.cos(Math.PI * diff * x / W)) * H * 0.4); c.closePath(); c.fill(); c.globalAlpha = 1;
        if (playing && !reduced()) { const u = ((performance.now() - started) / 1000) % 1; c.fillStyle = sun; c.fillRect(u * W - 2 * dpr, 0, 4 * dpr, H); raf = requestAnimationFrame(draw); } }
    }
    const tune = () => { if (playing) { voices[0] && voices[0].set(hz); if (two && voices[1]) voices[1].set(hz + diff); } };
    const play = () => { hush(); const a = hum(hz, two ? 0.07 : 0.09); if (a) voices.push(a); if (two) { const b = hum(hz + diff, 0.07); if (b) voices.push(b); } playing = true; started = performance.now(); };
    function words() {
      playBtn.textContent = playing ? 'Stop' : two ? 'Play both notes' : 'Play the note';
      clear(read).append(h('p', { class: 'motion-big' }, rich(`This note wobbles ${fmt(hz)} times a second.`)), h('p', null, rich(`The top picture is one fiftieth of a second of it: ${hz / 50} wobbles. In the air, each wobble is about ${long(hz).toFixed(1)} feet long.`)),
        two ? [h('p', { class: 'motion-big' }, rich(`With a second note at ${fmt(hz + diff)}: ${throbs(hz, hz + diff)} throbs a second.`)), h('div', { class: 'code-work' }, h('p', null, rich(`${hz + diff} − ${hz} = ${diff}`))), h('p', null, rich('The two notes keep falling in step and out of step, so the sound swells and fades. The bottom picture is how loud it is across one whole second. Play it and count the throbs.')),
          h('p', null, 'People tune a guitar this way: they turn the peg until the throbbing slows down and stops.')] : h('p', null, 'More wobbles a second sounds higher. Slide it and listen.'),
        two ? h('div', { class: 'row' }, tellBtn('Why two nearly-the-same notes throb', { answer: 'One throb a second for every wobble of difference.' })) : null);
    }
    playBtn.onclick = () => { if (playing) hush(); else play(); words(); cancelAnimationFrame(raf); draw(); };
    const slider = h('input', { type: 'range', min: '100', max: '1000', step: '50', value: String(hz), 'aria-label': 'Wobbles a second', oninput: () => { hz = Number(slider.value); tune(); words(); cancelAnimationFrame(raf); draw(); } });
    const stepper = h('span', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': 'One wobble closer', onclick: () => { if (diff > 1) { diff--; sfx.tap(); tune(); words(); draw(); dn.textContent = String(diff); } } }, '−'), h('b', null, ''), h('button', { type: 'button', 'aria-label': 'One wobble further apart', onclick: () => { if (diff < 8) { diff++; sfx.tap(); tune(); words(); draw(); dn.textContent = String(diff); } } }, '+')), dn = stepper.querySelector('b'); dn.textContent = String(diff);
    clear(panel).append(quiet(), top, h('div', { class: 'big-slide' }, h('span', null, 'low'), slider, h('span', null, 'high')), two ? [h('p', { class: 'code-label' }, 'How loud the two notes are together, across one second'), low] : null,
      h('div', { class: 'row' }, playBtn, chip(two, 'Add a second note', () => { two = !two; hush(); wave(); }), two ? [h('span', { class: 'fine' }, 'wobbles apart'), stepper] : null), read);
    words(); requestAnimationFrame(draw);
  }

  // ----- the storm -----
  function stormy() {
    const feet = () => (storm && storm.secret ? storm.secret * MILE : q * MILE / 4), watch = h('p', { class: 'watch', 'aria-live': 'off' }, '0.0'), read = h('div', { class: 'motion-read', 'aria-live': 'polite' });
    const bolt = s('path', { d: 'M690 96l-22 44h20l-26 52 48-64h-22l20-32z', class: 'storm-bolt' }), front = s('circle', { cx: 680, cy: 120, r: 0, class: 'storm-front' });
    const farText = s('text', { x: 380, y: 228, class: 'storm-far' }, storm && storm.secret && !storm.said ? 'How far?' : milesName(storm && storm.secret ? storm.secret * 4 : q));
    const scene = s('svg', { viewBox: '0 0 800 250', class: 'storm', role: 'img', 'aria-label': 'You, and a storm cloud far away' }, s('rect', { x: 0, y: 214, width: 800, height: 36, class: 'street-road' }), front,
      s('g', { class: 'storm-you' }, s('rect', { x: 61, y: 176, width: 18, height: 38, rx: 8 }), s('circle', { cx: 70, cy: 162, r: 11 })), s('g', { class: 'storm-cloud' }, s('ellipse', { cx: 690, cy: 76, rx: 78, ry: 30 }), s('ellipse', { cx: 650, cy: 60, rx: 44, ry: 28 }), s('ellipse', { cx: 716, cy: 54, rx: 50, ry: 30 })), bolt,
      s('line', { x1: 70, y1: 232, x2: 690, y2: 232, class: 'storm-rule' }), farText);
    const go = secret => {
      if (storm && storm.running) return; for (const t of timers) clearTimeout(t); timers = []; storm = { running: true, secret: secret ? 1 + Math.floor(Math.random() * 3) : 0 }; stormy();
    };
    const slider = h('input', { type: 'range', min: '1', max: '12', step: '1', value: String(q), 'aria-label': 'How far away the storm is', disabled: !!(storm && storm.running), oninput: () => { q = Number(slider.value); storm = null; farText.textContent = milesName(q); watch.textContent = '0.0'; tell(); } });
    clear(panel).append(quiet(), h('div', { class: 'storm-box' }, scene), h('div', { class: 'watch-row' }, watch, h('span', null, 'seconds since the flash')), h('div', { class: 'big-slide' }, h('span', null, 'near'), slider, h('span', null, 'far')),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', disabled: !!(storm && storm.running), onclick: () => go(false) }, 'Lightning!'), h('button', { type: 'button', disabled: !!(storm && storm.running), onclick: () => go(true) }, 'A surprise storm')), read);
    const t = wait(feet());
    const tell = () => {
      const st = storm;
      clear(read).append(!st ? [h('p', null, rich(`The storm is ${milesName(q)} away. That's ${fmt(Math.round(feet()))} feet.`)), h('p', null, 'You will see the flash and hear the thunder. Which comes first, and how long between them? Say your guess, then tap Lightning.')]
        : st.running ? h('p', null, st.heard ? null : st.secret ? 'A flash! Count the seconds until you hear it.' : 'There\'s the flash. Now wait for it...')
          : st.secret && !st.said ? [h('p', { class: 'motion-big' }, rich(`The thunder took ${t.toFixed(1)} seconds. About how far away was the storm?`)), h('div', { class: 'choices' }, [1, 2, 3].map(mi => h('button', { type: 'button', class: 'choice', onclick: () => { st.said = mi; if (mi === st.secret) { sfx.yes(); note(m, 'sn.thunder', 'right', { day: dayNo() }); interest(m, 'sound', 1); save(); } else sfx.hmm(); stormy(); } }, `About ${mi} ${mi === 1 ? 'mile' : 'miles'}`)))]
            : [st.secret ? h('p', { class: 'motion-big' }, rich(st.said === st.secret ? `Yes: about ${st.secret} ${st.secret === 1 ? 'mile' : 'miles'}.` : `It was about ${st.secret} ${st.secret === 1 ? 'mile' : 'miles'}. ${t.toFixed(1)} seconds, at about 5 seconds a mile.`)) : h('p', { class: 'motion-big' }, rich(`The thunder took ${t.toFixed(1)} seconds to get here.`)),
              h('p', null, rich(`The storm was ${fmt(Math.round(feet()))} feet away, and sound goes about ${fmt(SPEED)} feet every second.`)), h('p', null, 'The light from the flash got here almost at once. Light is nearly a million times faster than sound.'),
              h('p', null, rich('So in a real storm, count the seconds from the flash to the thunder. Every 5 seconds is about 1 mile.')), h('div', { class: 'row' }, tellBtn('How to tell how far away lightning is', { answer: 'Count the seconds to the thunder. About 5 seconds for every mile.' }))]);
    };
    tell();
    if (storm && storm.running) {
      const st = storm, t0 = performance.now(); scene.classList.add('flash'); timers.push(setTimeout(() => scene.classList.remove('flash'), 420)); sfx.tick(3);
      const frame = () => { if (!alive || storm !== st || mode !== 'storm') return; const e = (performance.now() - t0) / 1000; watch.textContent = Math.min(e, t).toFixed(1); front.setAttribute('r', (Math.min(1, e / t) * 618).toFixed(1));
        if (e >= t) { st.running = false; st.heard = true; boom(); front.setAttribute('r', 0); const keep = watch.textContent; stormy(); panel.querySelector('.watch').textContent = keep; return; } requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
    }
  }
  // ----- the long shout: what if there were air all the way? -----
  function shouty() {
    const c = ctx(), born = c.birth ? bornAt(c.birth, c.birthTime) : null, lived = () => Math.max(0, ageSeconds(born, now()));
    const here = () => (mine ? { feet: sofar(lived()), far: `${fmt(Math.floor(sofar(lived()) / MILE))} miles`, stop: null } : reachAt(sv));
    const watch = h('p', { class: 'watch', 'aria-live': 'off' }, '0'), cap = h('span', null, ''), read = h('div', { class: 'motion-read', 'aria-live': 'polite' });
    const front = s('circle', { cx: 690, cy: 176, r: 0, class: 'storm-front' }), farText = h('span', null, ''), nameText = h('b', null, '');
    const scene = s('svg', { viewBox: '0 126 800 124', class: 'storm', role: 'img', 'aria-label': 'You, and someone shouting from far away' }, s('rect', { x: 0, y: 214, width: 800, height: 36, class: 'street-road' }), front,
      s('g', { class: 'storm-you' }, s('rect', { x: 61, y: 176, width: 18, height: 38, rx: 8 }), s('circle', { cx: 70, cy: 162, r: 11 })), s('g', { class: 'shout-them' }, s('rect', { x: 681, y: 176, width: 18, height: 38, rx: 8 }), s('circle', { cx: 690, cy: 162, r: 11 })),
      s('line', { x1: 70, y1: 232, x2: 690, y2: 232, class: 'storm-rule' }));
    // the counter shows the real time in whichever unit fits, and ends on the true number
    const units = t => (t < 1 ? [0.001, 'thousandths of a second', 0] : t < 120 ? [1, 'seconds', 1] : t < 7200 ? [60, 'minutes', 1] : t < 172800 ? [3600, 'hours', 1] : t < 730 * 86400 ? [86400, 'days', 1] : [YEAR_S, 'years', t < 100 * YEAR_S ? 1 : 0]);
    const shown = (secs, [size, , places]) => (places ? (secs / size).toFixed(places) : fmt(Math.round(secs / size)));
    const rest = () => { const t = shout(here().feet).sound, u = units(t); watch.textContent = shown(0, u); cap.textContent = u[1]; };
    const stopNow = () => { run = null; front.setAttribute('r', 0); btn.disabled = false; };
    function go() {
      if (run) return; const t = shout(here().feet).sound, u = units(t), real = t >= 0.5 && t <= 6, dur = real ? t : 4, st = run = { t0: performance.now() }; btn.disabled = true; sfx.tick(3);
      scene.classList.add('flash'); timers.push(setTimeout(() => scene.classList.remove('flash'), 420));
      cap.textContent = u[1] + (real ? ', as fast as it really goes' : t < 0.5 ? `. This picture is slowed down ${fmt(Math.round(dur / t))} times` : `. This picture is sped up ${fmt(Math.round(t / dur))} times`);
      const frame = () => { if (!alive || run !== st || mode !== 'shout' || !scene.isConnected) return; const k = reduced() ? 1 : Math.min(1, (performance.now() - st.t0) / 1000 / dur); watch.textContent = shown(k * t, u); front.setAttribute('r', (k * 620).toFixed(1));
        if (k >= 1) { stopNow(); sfx.bell(); return; } requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
    }
    const day = d => { const on = todayOf(d); return h('a', { href: `#/time/year/${on.y}/${on.m}/${on.d}` }, longDate(on)); };
    const STORY = {
      room: 'Too quick to notice. That is why talking across a room feels like no wait at all.',
      field: 'About a quarter of a second. Watch someone kick a ball from this far away: you see the kick, and then you hear it.',
      mile: 'About 5 seconds. The same as thunder from a storm a mile away.',
      volcano: 'This one really happened. In 1883 a volcano called Krakatoa blew up, and people on an island about 3,000 miles away heard it about four hours later. It is the furthest anyone is known to have heard a sound.',
      world: 'Light could go round the world seven and a half times in one second.',
      moon: 'There is no air between here and the Moon, so really it is silent. The moonlight you see left the Moon just over a second ago.',
      sun: 'The sunlight on you now left the Sun 8 minutes and 19 seconds ago. A sound would take nearly 14 years.',
      star: 'The star is called Proxima Centauri. Its light takes more than 4 years to get here. A sound would take far longer than there have been people.',
    }, GONE = { world: 'all the way round the world', moon: 'as far as the Moon', sun: 'as far as the Sun' };
    function tell() {
      const r = here(), t = shout(r.feet), L = born ? lived() : 0, at = new Date(Math.round((now().getTime() + t.sound * 1000) / 60000) * 60000), same = todayOf(at), today = todayOf(now());
      farText.textContent = `${r.far} away`; nameText.textContent = mine ? 'Since you were born: ' : r.stop ? `${r.stop.name}: ` : '';
      for (const b of stops.children) b.setAttribute('aria-pressed', String(mine ? b.dataset.id === 'mine' : !!r.stop && b.dataset.id === r.stop.id));
      if (mine) { slider.value = String(Math.max(0, Math.min(LAST_STEP, stepOf(r.feet)))); const done = STOPS.filter(x => GONE[x.id] && shout(x.feet).sound <= L).pop(), next = STOPS.find(x => GONE[x.id] && shout(x.feet).sound > L), due = next && new Date(born.getTime() + shout(next.feet).sound * 1000), sun = STOPS.find(x => x.id === 'sun').feet;
        clear(read).append(h('p', { class: 'motion-big' }, rich(`A shout from the second you were born has gone ${fmt(r.feet)} feet.`)), h('div', { class: 'code-work' }, h('p', null, rich(`${fmt(L)} seconds × ${fmt(SPEED)} feet = ${fmt(r.feet)} feet`))),
          h('p', null, rich(`That is ${fmt(Math.floor(r.feet / MILE))} miles, and ${fmt(SPEED)} feet more every second. ${r.feet < sun / 2 ? 'Not yet halfway to the Sun.' : r.feet < sun ? 'More than halfway to the Sun.' : 'Further away than the Sun.'}`)),
          done ? h('p', null, rich(`It had gone ${GONE[done.id]} when you were ${howLong(shout(done.feet).sound)} old.`)) : null,
          due && due.getFullYear() <= 9999 ? h('p', null, 'It will have gone ', GONE[next.id], ' on ', day(due), rich(`, when you are ${age(c.birth, todayOf(due)).years}.`)) : null,
          h('p', { class: 'fine' }, 'Only if there were air all the way. Space has none, so a real shout could never leave the Earth.'));
        return; }
      const secs = t.sound >= 10 ? Math.round(t.sound) : null, feet = Math.round(r.feet), exact = secs != null && feet % SPEED === 0, tale = r.stop ? STORY[r.stop.id] : null;
      clear(read).append(h('p', { class: 'motion-big' }, rich(`Sound would take ${howLong(t.sound)}.`)), h('p', null, rich(`Light takes ${howLong(t.light)}.`)),
        secs == null ? null : r.feet < 9e15 ? h('div', { class: 'code-work' }, h('p', null, rich(`${fmt(feet)} feet ÷ ${fmt(SPEED)} = ${exact ? '' : 'about '}${fmt(secs)} seconds`))) : h('p', null, rich(`That is about ${fmt(Number(t.sound.toPrecision(4)))} seconds.`)),
        tale ? h('p', null, rich(tale)) : null,
        t.sound >= 60 && at.getFullYear() <= 9999 ? h('p', null, 'If it shouted right now, you would hear it ', same.y === today.y && same.m === today.m && same.d === today.d ? `today at about ${clock(at.getHours(), at.getMinutes())}.` : ['on ', day(at), t.sound < 2 * 86400 ? ` at about ${clock(at.getHours(), at.getMinutes())}.` : '.']) : null,
        born && t.sound >= 1 && t.sound <= L ? h('p', null, rich(`If it had shouted the second you were born, you would have heard it when you were ${howLong(t.sound)} old.`)) : null,
        born && t.sound > L && age(c.birth, todayOf(new Date(born.getTime() + Math.min(t.sound, 200 * YEAR_S) * 1000))).years <= 110 ? h('p', null, 'If it had shouted the second you were born, you would still be waiting. It would get here on ', day(new Date(born.getTime() + t.sound * 1000)), rich(`, when you are ${age(c.birth, todayOf(new Date(born.getTime() + t.sound * 1000))).years}.`)) : null,
        h('p', { class: 'fine' }, rich(`Light is about ${fmt(Number(TIMES.toPrecision(3)))} times faster than sound, however far they go.`)),
        r.stop && r.stop.id === 'sun' ? h('div', { class: 'row' }, tellBtn('How long a shout from the Sun would take', { answer: 'Nearly 14 years, if there were air all the way. Its light takes 8 minutes and 19 seconds.' })) : null);
    }
    const leave = () => { mine = false; clearInterval(beat); stopNow(); };
    const slider = h('input', { type: 'range', min: '0', max: String(LAST_STEP), step: '1', value: String(sv), 'aria-label': 'How far away the shout starts', oninput: () => { leave(); sv = Number(slider.value); rest(); tell(); } });
    const stops = h('div', { class: 'chips sound-parts', role: 'group', 'aria-label': 'Real places to shout from' }, STOPS.map(x => h('button', { type: 'button', class: 'chip', 'data-id': x.id, 'aria-pressed': 'false', onclick: () => { sfx.tap(); leave(); sv = stepOf(x.feet); slider.value = String(sv); rest(); tell(); } }, x.name)),
      born ? h('button', { type: 'button', class: 'chip', 'data-id': 'mine', 'aria-pressed': 'false', onclick: () => { sfx.tap(); leave(); mine = true; beat = setInterval(() => { if (!alive || mode !== 'shout' || !read.isConnected) return clearInterval(beat); if (!run) rest(); tell(); }, 1000); timers.push(beat); rest(); tell(); } }, 'Since you were born') : null);
    const btn = h('button', { type: 'button', class: 'primary big', onclick: go }, 'Send the shout');
    clear(panel).append(h('p', { class: 'shout-lead' }, 'A sound needs something to wobble, like air. Space has no air, so no sound can cross it. But what if there were air all the way? Slide the shout further away.'),
      h('div', { class: 'storm-box' }, scene), h('p', { class: 'shout-where', 'aria-live': 'polite' }, nameText, farText), h('div', { class: 'big-slide' }, h('span', null, 'near'), slider, h('span', null, 'far')), stops, h('div', { class: 'watch-row' }, watch, cap), h('div', { class: 'row' }, btn), read);
    if (mine) { mine = false; stops.querySelector('[data-id="mine"]')?.click(); } else { rest(); tell(); }
  }
  function build() {
    hush(); cancelAnimationFrame(raf); for (const t of timers) clearTimeout(t); timers = []; run = null; part(mode);
    clear(modes).append([['string', 'The string'], ['wave', 'See a note'], ['storm', 'The storm'], ['shout', 'The long shout']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); mode = id; storm = null; build(); } }, label)));
    if (mode === 'string') string(); else if (mode === 'wave') wave(); else if (mode === 'storm') stormy(); else shouty();
  }
  build();
  return () => { alive = false; hush(); cancelAnimationFrame(raf); for (const t of timers) clearTimeout(t); };
}
export { render };

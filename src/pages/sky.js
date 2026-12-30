// The sky: the Earth, the Sun and the Moon, where they really are for any day and time, in 3D. It is the reason
// behind numbers he already counts: 24 hours is one spin, 365 days is one lap, and his town's daylight is the part
// of its daily circle that faces the Sun. Round his town's circle sit 24 beads, one for each hour; the bright ones
// are the hours of daylight. (Sizes and distances are squeezed so everything fits; the page says so.)
// A third view, "All the planets", steps right back: all eight planets on laps of their true shape and size, each
// where it really is on any day from 1800 to 2050 (core/planets.js). There the distances are true and only the
// balls are drawn too big. He can run time, and put a planet of his own anywhere to see how long its year would be.
import { h, num, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx, now } from '../core/store.js';
import { MONTHS, dayOfYear, daysInYear, addDays, clock, moon, serial, fromSerial, short, todayOf } from '../core/dates.js';
import { fmt } from '../core/numbers.js';
import { PLANETS, FIRST, LAST, YEAR, where, path, reach, speed, nearest, yearFor, cubeAndSquare, three, bode, ages } from '../core/planets.js';
import { sun, hms } from '../core/sun.js';
import { TILT, lap, earthAt, sunFrom, leanToSun, spin, facing, litPart, moonFrom, season } from '../core/sky.js';
import { stage } from '../three/stage.js';
import { interest } from '../brain/model.js';
import { part } from '../ui/where.js';
import { tellBtn } from '../notes/tell.js';

const LAP = 11, MOON = 2.5, BEADS = 24;
// The planets' view: 2 steps of the picture for each Earth-distance, turned so the Earth sits the same way round as in the other views.
const AU = 2, put = p => [-p[1] * AU, p[2] * AU, -p[0] * AU], TAU = Math.PI * 2, DAYMS = 86400000, YEARMS = 365.2425 * DAYMS;
const yearOf = ms => 1970 + ms / YEARMS, msOf = yr => (yr - 1970) * YEARMS;
const SPEEDS = [['week', 'A week each second', 7], ['year', 'A year each second', YEAR], ['ten', 'Ten years each second', YEAR * 10]];
// the slider for his own planet runs from 0.2 to 40 Earth-distances, in even steps of "times as far"
const ownAt = v => { const a = 0.2 * 200 ** (v / 100); return a >= 10 ? Math.round(a) : a >= 1 ? Math.round(a * 10) / 10 : Math.round(a * 100) / 100; };
const lapWords = days => (days < 700 ? `${fmt(Math.round(days))} days` : `${(days / YEAR).toFixed(1)} years`);
// The map: the real outlines of the land (three/land.js), painted onto a flat picture that wraps round the ball.
// Left edge is 180 degrees west, top is the North Pole. The ice at the bottom of the world is painted white.
function earthMap(T, LAND) {
  const W = 2048, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#3b79cc'; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
  for (const r of LAND) { let south = 0; g.beginPath(); for (let i = 0; i < r.length; i += 2) { const x = (r[i] / 10 + 180) / 360 * W, y = (90 - r[i + 1] / 10) / 180 * H; if (i) g.lineTo(x, y); else g.moveTo(x, y); south += r[i + 1]; } g.closePath();
    const ice = south / (r.length / 2) < -600; g.fillStyle = ice ? '#eef3f6' : '#9cc98f'; g.fill(); g.strokeStyle = ice ? '#eef3f6' : '#86b87b'; g.lineWidth = 1.5; g.stroke(); }
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; return tx;
}
function render(root) {
  const S = load(), c = ctx(), named = S.settings.place, place = named || { name: 'a town in the middle of America', lat: 39, lon: -94 };
  let year = c.today.y, doy = dayOfYear(c.today), hour = c.now.getHours() + c.now.getMinutes() / 60, view = 'earth', st = null, G = null, playing = null;
  const clampT = ms => Math.max(FIRST, Math.min(LAST, ms)), who = S.settings.name ? `Planet ${S.settings.name}` : 'Your planet';
  let when = clampT(c.now.getTime()), pace = SPEEDS[1], running = null, zoom = 'near', own = 2.8, lastRead = 0;
  part(view);
  const box = h('div', { class: 'stage sky-stage' }), read = h('div', { class: 'sky-read', 'aria-live': 'polite' }), earthCtl = h('div', { class: 'sky-ctl' }), planetCtl = h('div', { class: 'sky-ctl', hidden: true }), nums = h('section', { class: 'panel' });
  const dayIn = h('input', { type: 'range', min: '1', max: String(daysInYear(year)), value: String(doy), 'aria-label': 'Day of the year', oninput: () => { stop(); doy = Number(dayIn.value); update(); } });
  const hourIn = h('input', { type: 'range', min: '0', max: '24', step: '0.25', value: String(hour), 'aria-label': 'Time of day', oninput: () => { stop(); hour = Number(hourIn.value); update(); } });
  const views = h('div', { class: 'chips', role: 'group', 'aria-label': 'Where to watch from' }, [['earth', 'Close to the Earth'], ['far', 'From far away'], ['planets', 'All the planets']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === view), onclick: e => { stop(); halt(); view = id; part(id); for (const b of views.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); show(); look(900); update(); } }, label)));
  const playBtn = (label, run) => h('button', { type: 'button', onclick: () => { stop(); sfx.turn(); run(); } }, label);
  root.append(h('header', { class: 'head' }, h('h1', null, 'The sky'), h('p', { class: 'lede' }, 'The Earth, the Sun, the Moon and the planets, where they really are. Swing it round with a finger.')), views,
    h('section', { class: 'panel stagebox' }, box, earthCtl, planetCtl, read), nums);
  earthCtl.append(
      h('div', { class: 'sky-sliders' }, h('label', null, h('span', null, 'Day of the year'), dayIn), h('label', null, h('span', null, 'Time of day'), hourIn)),
      h('div', { class: 'row' }, playBtn('Spin one day', () => play(8000, k => { hour = k * 24; })), playBtn('Go round the year', () => { hour = 12; play(26000, k => { doy = 1 + Math.floor(k * (daysInYear(year) - 1)); }); }), h('button', { type: 'button', class: 'quiet', onclick: () => { stop(); const n = now(); doy = dayOfYear(c.today); hour = n.getHours() + n.getMinutes() / 60; update(); } }, 'Back to right now')));
  const earthNums = () => [h('h2', null, 'The numbers behind it'), h('ul', { class: 'lines' },
      h('li', null, rich('One spin of the Earth is one day: 24 hours. At the equator, the ground is carried round at about 1,000 miles an hour.')),
      h('li', null, rich('One lap round the Sun is one year: 365 days, and about 6 hours more. Those spare hours are why there are leap years.')),
      h('li', null, rich('On its lap the Earth travels at about 67,000 miles an hour. You are moving that fast right now.')),
      h('li', null, rich('The Earth leans over by 23 and a half degrees, and always leans the same way. That lean is the whole reason for summer and winter.')),
      h('li', null, rich('The Moon goes round the Earth about once every 27 days. From one full Moon to the next takes 29 and a half, because the Earth has moved on.'))),
      h('p', { class: 'fine' }, 'The map of the land is from Natural Earth, which is free for everyone to use.'), h('p', { class: 'fine' }, rich('This picture is squeezed to fit. If the Sun were the size of a bowling ball, the Earth would be a peppercorn, 26 big steps away.'))];
  // ----- the planets' controls -----
  const yearIn = h('input', { type: 'range', min: '1800', max: '2050', step: '0.01', value: yearOf(when).toFixed(2), 'aria-label': 'The year', oninput: () => { halt(); when = clampT(msOf(Number(yearIn.value))); update(); } });
  const runBtn = h('button', { type: 'button', class: 'primary', onclick: () => { sfx.turn(); if (running) halt(); else run(); } }, 'Let time run');
  const paces = h('div', { class: 'chips', role: 'group', 'aria-label': 'How fast time runs' }, SPEEDS.map(sp => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(sp === pace), onclick: e => { pace = sp; for (const b of paces.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, sp[1])));
  const zooms = h('div', { class: 'chips', role: 'group', 'aria-label': 'How much to see' }, [['near', 'The near four'], ['all', 'All eight']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === zoom), onclick: e => { zoom = id; for (const b of zooms.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); look(1100); } }, label)));
  const ownSay = h('p', { class: 'sky-own-say', 'aria-live': 'polite' }), ownIn = h('input', { type: 'range', min: '0', max: '100', step: '1', value: String(Math.round(100 * Math.log(own / 0.2) / Math.log(200))), 'aria-label': 'How far out your planet is', oninput: () => { own = ownAt(Number(ownIn.value)); sayOwn(); if (G) { ownLap(); placeP(); } } });
  function sayOwn() {
    const cube = own * own * own, t = yearFor(own);
    clear(ownSay).append(...(own === 1 ? rich(`${who} is exactly as far from the Sun as the Earth, so its year is the same as ours: 365 days.`)
      : [`${who} is ${own} times as far from the Sun as the Earth. ${own} × ${own} × ${own} is about ${three(cube)}. The number that times itself makes that is about ${three(t)}. So one lap takes about ${three(t)} of our years: `, num(Math.round(t * YEAR)), ' days.']));
  }
  planetCtl.append(h('div', { class: 'sky-sliders' }, h('label', null, h('span', null, 'The year, from 1800 to 2050'), yearIn)),
    h('div', { class: 'row' }, runBtn, paces, h('button', { type: 'button', class: 'quiet', onclick: () => { halt(); when = clampT(now().getTime()); update(); } }, 'Back to today')), zooms,
    h('div', { class: 'sky-own' }, h('h3', null, 'Put a planet of your own in the sky'), h('label', null, h('span', null, 'Slide it nearer the Sun, or further out'), ownIn), ownSay));
  sayOwn();
  const planetNums = () => {
    const mine = S.settings.birth ? ages(serial(S.settings.birth), serial(todayOf(now()))) : null, laps = Math.floor(YEAR / PLANETS[0].days), rows = bode();
    const table = (heads, body) => h('div', { class: 'solids-table' }, h('table', null, h('thead', null, h('tr', null, heads.map(x => h('th', null, x)))), h('tbody', null, body.map(r => h('tr', null, r.map((x, i) => h(i ? 'td' : 'th', null, x)))))));
    return [h('h2', null, 'The numbers behind it'),
      table(['', 'How far from the Sun (Earth is 1)', 'One lap takes', 'Miles an hour', ...(mine ? ['Birthdays you\'d have had', 'Your next one there'] : [])], PLANETS.map((p, i) => [p.name, three(reach(p.id).a), lapWords(p.days), fmt(Math.round(speed(p.id) / 1000) * 1000), ...(mine ? [fmt(mine[i].birthdays), mine[i].isToday ? 'Today' : short(fromSerial(mine[i].next))] : [])])),
      h('ul', { class: 'lines' }, h('li', null, rich(`The nearer the Sun, the faster a planet goes and the shorter its lap. Mercury gets round ${laps} times while we go round once.`)),
        mine ? h('li', null, rich(`A birthday is one more lap round the Sun. On Mercury you would have had ${mine[0].birthdays} of them by now. One lap of Neptune takes 165 of our years, so nobody has ever had a birthday there.`)) : null,
        h('li', null, 'The laps are not perfect circles. Look at Mercury and Mars: the Sun is off to one side of the middle.')),
      h('h2', null, 'A rule that has never broken'),
      h('p', null, 'Johannes Kepler found it in 1618, after years of sums done by hand. Take how far a planet is from the Sun, with the Earth as 1, and work out far × far × far. Then take how long its year is, in ours, and work out year × year.'),
      table(['', 'far × far × far', 'year × year'], PLANETS.map(p => { const k = cubeAndSquare(p.id); return [p.name, three(k.cube), three(k.square)]; })),
      h('p', null, 'They match, for every planet, to within about 1 part in 1,000. It works for moons and for spacecraft too. It is how this page knew how long your own planet\'s year would be.'),
      h('h2', null, 'A rule that worked, until it didn\'t'),
      h('p', null, rich('In 1766 Johann Titius noticed something odd. Write 0, then 3, then keep doubling: 0, 3, 6, 12, 24, 48, 96, 192, 384. Add 4 to each. Now say the Earth is 10 from the Sun, and measure the others the same way.')),
      table(['', 'Doubling', 'Add 4', 'Really is'], rows.map(r => [r.name, String(r.dbl), String(r.rule), String(r.real)])),
      h('p', null, rich('In 1781 a new planet was found, Uranus, right where the rule said the next one should be. The rule also said something should be at 28, where nobody had ever seen anything. People went looking, and in 1801 they found Ceres, the biggest of the many small worlds between Mars and Jupiter.')),
      h('p', null, rich(`Then in 1846 Neptune was found, and the rule missed by a long way: ${rows[8].rule} against ${Math.round(rows[8].real)}. One planet that doesn't fit is enough to break a rule. Nobody knows whether it worked so well by luck, or for a reason nobody has found yet.`)),
      h('p', { class: 'fine' }, 'Where the planets are comes from the orbit tables of NASA\'s Jet Propulsion Laboratory, which are good from 1800 to 2050. The distances and the shapes of the laps here are true to scale. The Sun and the planets are drawn far too big, or you could not see them at all.')];
  };
  // which controls and which numbers show, and which half of the model
  function show() {
    const p = view === 'planets'; earthCtl.hidden = p; planetCtl.hidden = !p; clear(nums).append(...(p ? planetNums() : earthNums()));
    if (!G) return; G.close.visible = !p; G.solar.visible = p; G.stars.scale.setScalar(p ? 6 : 1); G.stars.material.size = p ? 3.2 : 0.55; st.controls.minDistance = p ? 1.4 : 2.2; st.controls.maxDistance = p ? 420 : 70; st.kick();
  }
  show(); interest(S.brain, 'time', 1); save();

  const dateOf = () => addDays({ y: year, m: 1, d: 1 }, doy - 1);
  const utc = () => { const d = dateOf(), t = new Date(d.y, d.m - 1, d.d, Math.floor(hour), Math.round((hour % 1) * 60)); return t.getUTCHours() + t.getUTCMinutes() / 60; };
  function setup(LAND) {
    const T = st.THREE, mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o }), line = (pts, color, opacity, loop) => { const g = new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(...p))); return new (loop ? T.LineLoop : T.Line)(g, new T.LineBasicMaterial({ color, transparent: true, opacity })); };
    const ring = (r, y = 0, n = 96) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * Math.PI * 2), y, r * Math.sin(i / n * Math.PI * 2)]);
    G = { close: new T.Group() }; st.scene.add(G.close); st.scene.add(new T.AmbientLight(0xffffff, 0.16)); st.scene.add(new T.PointLight(0xfff4dd, 3.4, 0, 0));
    // the Sun, with a soft glow
    G.close.add(new T.Mesh(new T.SphereGeometry(1.7, 40, 20), new T.MeshBasicMaterial({ color: '#ffd34d' })));
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,90,.75)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
    const glowMap = new T.CanvasTexture(cv), glow = new T.Sprite(new T.SpriteMaterial({ map: glowMap, depthWrite: false })); glow.scale.setScalar(9); G.close.add(glow);
    G.close.add(line(ring(LAP), 0xffffff, 0.22, true));
    // faraway stars
    const sp = []; for (let i = 0; i < 700; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 160, q = Math.sqrt(1 - u * u); sp.push(r * q * Math.cos(a), r * u, r * q * Math.sin(a)); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); G.stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 0.55, transparent: true, opacity: 0.7 })); st.scene.add(G.stars);
    // the Earth: a group that goes round the Sun, holding a group that leans, holding the ball that spins
    G.earth = new T.Group(); G.lean = new T.Group(); G.lean.rotation.z = TILT; G.ball = new T.Mesh(new T.SphereGeometry(1, 64, 32), mat('#ffffff', { map: earthMap(T, LAND) })); G.earth.add(G.lean); G.lean.add(G.ball); G.close.add(G.earth);
    for (let la = -60; la <= 60; la += 30) { const f = la * Math.PI / 180; G.ball.add(line(ring(Math.cos(f) * 1.004, Math.sin(f) * 1.004), 0xffffff, la === 0 ? 0.5 : 0.13, true)); }
    for (let lo = 0; lo < 180; lo += 30) { const l = lo * Math.PI / 180, pts = Array.from({ length: 97 }, (_, i) => { const a = i / 96 * Math.PI * 2; return [1.004 * Math.cos(a) * Math.cos(l), 1.004 * Math.sin(a), -1.004 * Math.cos(a) * Math.sin(l)]; }); G.ball.add(line(pts, 0xffffff, 0.13, false)); }
    G.lean.add(line([[0, -1.55, 0], [0, 1.55, 0]], 0xffffff, 0.75, false));
    const f = place.lat * Math.PI / 180, l = place.lon * Math.PI / 180, at = [Math.cos(f) * Math.cos(l), Math.sin(f), -Math.cos(f) * Math.sin(l)];
    G.pin = new T.Mesh(new T.SphereGeometry(0.075, 16, 8), new T.MeshBasicMaterial({ color: '#ff5a3c' })); G.pin.position.set(...at.map(v => v * 1.03)); G.ball.add(G.pin);
    // 24 beads round the town's daily circle: they lean with the Earth but don't spin with it
    G.beads = Array.from({ length: BEADS }, (_, i) => { const a = i / BEADS * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(0.05, 12, 6), new T.MeshBasicMaterial({ color: '#ffffff' })); b.position.set(Math.cos(f) * Math.cos(a) * 1.07, Math.sin(f) * 1.07, -Math.cos(f) * Math.sin(a) * 1.07); b.userData.a = a; G.lean.add(b); return b; });
    G.moon = new T.Mesh(new T.SphereGeometry(0.27, 24, 12), mat('#c9c9c4')); G.close.add(G.moon); G.moonRing = line(ring(MOON), 0xffffff, 0.13, true); G.close.add(G.moonRing);
    st.camera.far = 4000; st.camera.updateProjectionMatrix();
    // ----- all the planets: true distances and true laps; the balls are sized to stay visible however far back he flies -----
    G.solar = new T.Group(); st.scene.add(G.solar);
    const tag = text => { const tc = document.createElement('canvas'); tc.width = 384; tc.height = 64; const g3 = tc.getContext('2d'); g3.font = '600 34px ui-rounded, "SF Pro Rounded", system-ui, sans-serif'; g3.textAlign = 'center'; g3.textBaseline = 'middle'; g3.fillStyle = '#ffffff'; g3.fillText(text, 192, 34); const tx = new T.CanvasTexture(tc); tx.colorSpace = T.SRGBColorSpace; const sp2 = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp2.center.set(0.5, 0); return sp2; };
    G.psun = new T.Mesh(new T.SphereGeometry(1, 32, 16), new T.MeshBasicMaterial({ color: '#ffd34d' })); G.pglow = new T.Sprite(new T.SpriteMaterial({ map: glowMap, depthWrite: false })); G.solar.add(G.psun, G.pglow);
    G.bodies = PLANETS.map(p => {
      const ball = new T.Mesh(new T.SphereGeometry(1, 28, 14), mat(p.color)), name = tag(p.name), lap = line(path(p.id, when).map(put), p.id === 'earth' ? 0x8db8ff : 0xffffff, p.id === 'earth' ? 0.6 : 0.3, true);
      if (p.id === 'saturn') { const rg = new T.Mesh(new T.RingGeometry(1.35, 2.25, 56), new T.MeshBasicMaterial({ color: '#cdbb8f', side: T.DoubleSide, transparent: true, opacity: 0.85 })); rg.rotation.x = Math.PI / 2 - 0.466; ball.add(rg); }
      G.solar.add(ball, name, lap); return { p, ball, name, big: p.wide ** 0.3 };
    });
    G.mine = { ball: new T.Mesh(new T.SphereGeometry(1, 28, 14), mat('#ffd34d')), name: tag(who), lap: null, big: 1.1 }; G.solar.add(G.mine.ball, G.mine.name); ownLap();
  }
  // his own planet's lap: a plain circle, as far out as the slider says
  function ownLap() {
    const T = st.THREE; if (G.mine.lap) { G.solar.remove(G.mine.lap); G.mine.lap.geometry.dispose(); G.mine.lap.material.dispose(); }
    const pts = Array.from({ length: 200 }, (_, i) => new T.Vector3(...put([own * Math.cos(i / 200 * TAU), own * Math.sin(i / 200 * TAU), 0])));
    G.mine.lap = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.55 })); G.solar.add(G.mine.lap);
  }
  // where every planet is at this moment. His own goes round at the pace Kepler's rule gives it.
  function placeP() {
    for (const b of G.bodies) b.ball.position.set(...put(where(b.p.id, when)));
    const turn = TAU * ((when - Date.UTC(2000, 0, 1)) / DAYMS / YEAR) / yearFor(own); G.mine.ball.position.set(...put([own * Math.cos(turn), own * Math.sin(turn), 0])); st.kick();
  }
  // just before each picture is drawn: keep the balls and the names a steady size on the screen, whatever the distance
  function fit() {
    if (!G || !G.solar || view !== 'planets') return; const cam = st.camera.position, out = cam.length();
    // from far out the balls are drawn smaller, or the near four would hide each other
    for (const b of [...G.bodies, G.mine]) { const d = cam.distanceTo(b.ball.position), r = d * (0.0085 - 0.0043 * Math.min(1, Math.max(0, (d - 25) / 135))) * b.big; b.ball.scale.setScalar(r); b.name.scale.set(d * 0.17, d * 0.17 / 6, 1); b.name.position.copy(b.ball.position); b.name.position.y += r * 1.5; b.name.visible = !(out > 60 && b.p && reach(b.p.id).a < 2); }
    const rs = out * (0.013 - 0.006 * Math.min(1, Math.max(0, (out - 25) / 135))); G.psun.scale.setScalar(rs); G.pglow.scale.setScalar(rs * 5.5);
  }
  // time running by itself, until he stops it or the star charts run out
  function run() {
    if (when >= LAST) when = FIRST;
    if (reduced()) { when = clampT(when + pace[2] * DAYMS); return update(); }
    let last = null; const mine = t => { if (running !== mine) return false; if (last === null) last = t; const dt = Math.min(0.1, (t - last) / 1000); last = t; when = clampT(when + pace[2] * DAYMS * dt); if (when >= LAST) halt(); update(); };
    running = mine; runBtn.textContent = 'Stop'; st.animate(mine);
  }
  function halt() { if (!running) return; running = null; runBtn.textContent = 'Let time run'; lastRead = 0; if (st && view === 'planets') update(); }
  function updateP() {
    yearIn.value = yearOf(when).toFixed(2); if (!st) return; placeP();
    const t = performance.now(); if (running && t - lastRead < 220) return; lastRead = t;
    const d = new Date(when), near = nearest(when), mine = S.settings.birth ? ages(serial(S.settings.birth), serial(todayOf(now()))) : null;
    clear(read).append(h('p', { class: 'sky-when' }, `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`),
      h('p', null, rich(`Nearest to us on this day: ${near.name}, about ${fmt(Math.round(near.miles / 1e6))} million miles away.`)),
      when >= LAST ? h('p', null, 'This is as far as the star charts here go. They are good from 1800 to 2050.') : null,
      h('p', { class: 'fine' }, 'Swing it round with a finger, and pinch to fly in or out. The yellow one is yours.'),
      h('div', { class: 'row' }, mine ? tellBtn('How many birthdays you would have had on Mercury', { answer: `${mine[0].birthdays}. A year there is only 88 days.` }) : tellBtn('The doubling rule for the planets, and the planet that broke it', { answer: 'Neptune. The rule says 388 and it is really 301.' })));
  }
  function place3() {
    const a = lap(doy), e = earthAt(a, LAP), s = sunFrom(a), mo = moon(new Date(year, 0, doy, Math.floor(hour))), m = moonFrom(a, mo.f, MOON);
    const moved = [e[0] - G.earth.position.x, e[2] - G.earth.position.z];
    G.earth.position.set(...e); G.ball.rotation.y = spin(a, utc()); G.moon.position.set(e[0] + m[0], 0, e[2] + m[2]); G.moonRing.position.set(...e);
    for (const b of G.beads) { const out = facing(place.lat, 0, b.userData.a); b.material.color.set(out[0] * s[0] + out[1] * s[1] + out[2] * s[2] > 0 ? '#ffd34d' : '#56607a'); }
    if (view === 'earth') { st.camera.position.x += moved[0]; st.camera.position.z += moved[1]; st.controls.target.set(...e); }   // ride along with the Earth
    st.kick(); return { a, s, mo };
  }
  // put the camera where this view watches from
  function look(ms) {
    if (!st) return; const T = st.THREE, a = lap(doy), e = new T.Vector3(...earthAt(a, LAP)), s = new T.Vector3(...sunFrom(a)), side = new T.Vector3().crossVectors(s, new T.Vector3(0, 1, 0));
    // close up, the camera sits out over his own town (pulled a little toward the Sun, so some daylight always shows)
    const town = new T.Vector3(...facing(place.lat, place.lon, spin(a, utc()))), out = town.multiplyScalar(0.8).addScaledVector(s, 0.42).addScaledVector(side, 0.12).add(new T.Vector3(0, 0.1, 0)).normalize();
    const wide = Math.max(1, 1.3 / (st.camera.aspect || 1));   // on a tall narrow screen, stand further back
    const [p1, t1] = view === 'earth' ? [e.clone().addScaledVector(out, 5.1), e] : view === 'far' ? [new T.Vector3(0, 20, 27), new T.Vector3(0, 0, 0)] : [(zoom === 'near' ? new T.Vector3(0, 8.5, 10.5) : new T.Vector3(0, 84, 108)).multiplyScalar(wide), new T.Vector3(0, 0, 0)];
    const p0 = st.camera.position.clone(), t0 = st.controls.target.clone();
    if (reduced() || !ms) { st.camera.position.copy(p1); st.controls.target.copy(t1); return st.kick(); }
    st.tween(ms, k => { st.camera.position.lerpVectors(p0, p1, k); st.controls.target.lerpVectors(t0, t1, k); });
  }
  function update() {
    if (view === 'planets') return updateP();
    dayIn.value = doy; hourIn.value = hour; if (!st) return;
    const { a, mo } = place3(), d = dateOf(), lean = leanToSun(a), lit = Math.round(litPart(place.lat, lean) * BEADS), real = sun(d, place), L = hms(real.light), hh = Math.floor(hour) % 24, mm = Math.round((hour % 1) * 60) % 60;
    const up = real.rise && (() => { const t = new Date(d.y, d.m - 1, d.d, hh, mm).getTime(); return t > real.rise.getTime() && t < real.set.getTime(); })();
    clear(read).append(h('p', { class: 'sky-when' }, `${MONTHS[d.m - 1]} ${d.d}, ${clock(hh, mm)}`, h('span', null, ' Day ', num(doy), ' of ', num(daysInYear(year)))),
      h('p', null, named ? `The red dot is ${place.name}. ` : 'The red dot is a town in the middle of America. ', up ? 'Right now it\'s on the bright side: daytime.' : 'Right now it\'s on the dark side: night.'),
      h('p', null, rich(`Count the yellow beads round its circle: ${lit} of 24. Each bead is an hour, so that's about how long the Sun is up. By the almanac: ${L.h} hours and ${L.m} minutes.`)),
      h('p', null, season(lean)), h('p', null, `The Moon: ${mo.name.toLowerCase()}.`),
      named ? null : h('p', { class: 'fine' }, 'Dad can set your own town on his page, and the red dot will move there.'),
      h('div', { class: 'row' }, tellBtn('Why the days are long in summer and short in winter', { answer: season(lean) })));
  }
  function play(ms, set) { const mine = {}; playing = mine; st.tween(reduced() ? 1 : ms, (e, u) => { if (playing !== mine) return; set(u); update(); }, () => { if (playing === mine) { playing = null; hour = hour % 24; update(); } }); }
  const stop = () => { playing = null; };

  Promise.all([stage(box, { fov: 34, onFrame: fit }), import('../three/land.js')]).then(([s3, land]) => { st = s3; if (!box.isConnected) return st.dispose(); setup(land.LAND); show(); place3(); look(0); update(); })
    .catch(() => { box.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now. Today still has the sunrise, the sunset and the Moon.')); });
  return () => { stop(); running = null; if (st) st.dispose(); };
}
export { render };

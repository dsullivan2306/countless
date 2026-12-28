// The sky: the Earth, the Sun and the Moon, where they really are for any day and time, in 3D. It is the reason
// behind numbers he already counts: 24 hours is one spin, 365 days is one lap, and his town's daylight is the part
// of its daily circle that faces the Sun. Round his town's circle sit 24 beads, one for each hour; the bright ones
// are the hours of daylight. (Sizes and distances are squeezed so everything fits; the page says so.)
import { h, num, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx, now } from '../core/store.js';
import { MONTHS, dayOfYear, daysInYear, addDays, clock, moon } from '../core/dates.js';
import { sun, hms } from '../core/sun.js';
import { TILT, lap, earthAt, sunFrom, leanToSun, spin, facing, litPart, moonFrom, season } from '../core/sky.js';
import { stage } from '../three/stage.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const LAP = 11, MOON = 2.5, BEADS = 24;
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
  const box = h('div', { class: 'stage sky-stage' }), read = h('div', { class: 'sky-read', 'aria-live': 'polite' });
  const dayIn = h('input', { type: 'range', min: '1', max: String(daysInYear(year)), value: String(doy), 'aria-label': 'Day of the year', oninput: () => { stop(); doy = Number(dayIn.value); update(); } });
  const hourIn = h('input', { type: 'range', min: '0', max: '24', step: '0.25', value: String(hour), 'aria-label': 'Time of day', oninput: () => { stop(); hour = Number(hourIn.value); update(); } });
  const views = h('div', { class: 'chips', role: 'group', 'aria-label': 'Where to watch from' }, [['earth', 'Close to the Earth'], ['far', 'From far away']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === view), onclick: e => { view = id; for (const b of views.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); look(900); } }, label)));
  const playBtn = (label, run) => h('button', { type: 'button', onclick: () => { stop(); sfx.turn(); run(); } }, label);
  root.append(h('header', { class: 'head' }, h('h1', null, 'The sky'), h('p', { class: 'lede' }, 'The Earth, the Sun and the Moon, where they really are. Swing it round with a finger.')), views,
    h('section', { class: 'panel stagebox' }, box,
      h('div', { class: 'sky-sliders' }, h('label', null, h('span', null, 'Day of the year'), dayIn), h('label', null, h('span', null, 'Time of day'), hourIn)),
      h('div', { class: 'row' }, playBtn('Spin one day', () => play(8000, k => { hour = k * 24; })), playBtn('Go round the year', () => { hour = 12; play(26000, k => { doy = 1 + Math.floor(k * (daysInYear(year) - 1)); }); }), h('button', { type: 'button', class: 'quiet', onclick: () => { stop(); const n = now(); doy = dayOfYear(c.today); hour = n.getHours() + n.getMinutes() / 60; update(); } }, 'Back to right now')), read),
    h('section', { class: 'panel' }, h('h2', null, 'The numbers behind it'), h('ul', { class: 'lines' },
      h('li', null, rich('One spin of the Earth is one day: 24 hours. At the equator, the ground is carried round at about 1,000 miles an hour.')),
      h('li', null, rich('One lap round the Sun is one year: 365 days, and about 6 hours more. Those spare hours are why there are leap years.')),
      h('li', null, rich('On its lap the Earth travels at about 67,000 miles an hour. You are moving that fast right now.')),
      h('li', null, rich('The Earth leans over by 23 and a half degrees, and always leans the same way. That lean is the whole reason for summer and winter.')),
      h('li', null, rich('The Moon goes round the Earth about once every 27 days. From one full Moon to the next takes 29 and a half, because the Earth has moved on.'))),
      h('p', { class: 'fine' }, 'The map of the land is from Natural Earth, which is free for everyone to use.'), h('p', { class: 'fine' }, rich('This picture is squeezed to fit. If the Sun were the size of a bowling ball, the Earth would be a peppercorn, 26 big steps away.'))));
  interest(S.brain, 'time', 1); save();

  const dateOf = () => addDays({ y: year, m: 1, d: 1 }, doy - 1);
  const utc = () => { const d = dateOf(), t = new Date(d.y, d.m - 1, d.d, Math.floor(hour), Math.round((hour % 1) * 60)); return t.getUTCHours() + t.getUTCMinutes() / 60; };
  function setup(LAND) {
    const T = st.THREE, mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o }), line = (pts, color, opacity, loop) => { const g = new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(...p))); return new (loop ? T.LineLoop : T.Line)(g, new T.LineBasicMaterial({ color, transparent: true, opacity })); };
    const ring = (r, y = 0, n = 96) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * Math.PI * 2), y, r * Math.sin(i / n * Math.PI * 2)]);
    G = {}; st.scene.add(new T.AmbientLight(0xffffff, 0.16)); st.scene.add(new T.PointLight(0xfff4dd, 3.4, 0, 0));
    // the Sun, with a soft glow
    st.scene.add(new T.Mesh(new T.SphereGeometry(1.7, 40, 20), new T.MeshBasicMaterial({ color: '#ffd34d' })));
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,90,.75)'); gr.addColorStop(1, 'rgba(255,214,90,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthWrite: false })); glow.scale.setScalar(9); st.scene.add(glow);
    st.scene.add(line(ring(LAP), 0xffffff, 0.22, true));
    // faraway stars
    const sp = []; for (let i = 0; i < 700; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 160, q = Math.sqrt(1 - u * u); sp.push(r * q * Math.cos(a), r * u, r * q * Math.sin(a)); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); st.scene.add(new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 0.55, transparent: true, opacity: 0.7 })));
    // the Earth: a group that goes round the Sun, holding a group that leans, holding the ball that spins
    G.earth = new T.Group(); G.lean = new T.Group(); G.lean.rotation.z = TILT; G.ball = new T.Mesh(new T.SphereGeometry(1, 64, 32), mat('#ffffff', { map: earthMap(T, LAND) })); G.earth.add(G.lean); G.lean.add(G.ball); st.scene.add(G.earth);
    for (let la = -60; la <= 60; la += 30) { const f = la * Math.PI / 180; G.ball.add(line(ring(Math.cos(f) * 1.004, Math.sin(f) * 1.004), 0xffffff, la === 0 ? 0.5 : 0.13, true)); }
    for (let lo = 0; lo < 180; lo += 30) { const l = lo * Math.PI / 180, pts = Array.from({ length: 97 }, (_, i) => { const a = i / 96 * Math.PI * 2; return [1.004 * Math.cos(a) * Math.cos(l), 1.004 * Math.sin(a), -1.004 * Math.cos(a) * Math.sin(l)]; }); G.ball.add(line(pts, 0xffffff, 0.13, false)); }
    G.lean.add(line([[0, -1.55, 0], [0, 1.55, 0]], 0xffffff, 0.75, false));
    const f = place.lat * Math.PI / 180, l = place.lon * Math.PI / 180, at = [Math.cos(f) * Math.cos(l), Math.sin(f), -Math.cos(f) * Math.sin(l)];
    G.pin = new T.Mesh(new T.SphereGeometry(0.075, 16, 8), new T.MeshBasicMaterial({ color: '#ff5a3c' })); G.pin.position.set(...at.map(v => v * 1.03)); G.ball.add(G.pin);
    // 24 beads round the town's daily circle: they lean with the Earth but don't spin with it
    G.beads = Array.from({ length: BEADS }, (_, i) => { const a = i / BEADS * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(0.05, 12, 6), new T.MeshBasicMaterial({ color: '#ffffff' })); b.position.set(Math.cos(f) * Math.cos(a) * 1.07, Math.sin(f) * 1.07, -Math.cos(f) * Math.sin(a) * 1.07); b.userData.a = a; G.lean.add(b); return b; });
    G.moon = new T.Mesh(new T.SphereGeometry(0.27, 24, 12), mat('#c9c9c4')); st.scene.add(G.moon); G.moonRing = line(ring(MOON), 0xffffff, 0.13, true); st.scene.add(G.moonRing);
    st.camera.far = 800; st.camera.updateProjectionMatrix(); st.controls.minDistance = 2.2; st.controls.maxDistance = 70;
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
    const [p1, t1] = view === 'earth' ? [e.clone().addScaledVector(out, 5.1), e] : [new T.Vector3(0, 20, 27), new T.Vector3(0, 0, 0)];
    const p0 = st.camera.position.clone(), t0 = st.controls.target.clone();
    if (reduced() || !ms) { st.camera.position.copy(p1); st.controls.target.copy(t1); return st.kick(); }
    st.tween(ms, k => { st.camera.position.lerpVectors(p0, p1, k); st.controls.target.lerpVectors(t0, t1, k); });
  }
  function update() {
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

  Promise.all([stage(box, { fov: 34 }), import('../three/land.js')]).then(([s3, land]) => { st = s3; if (!box.isConnected) return st.dispose(); setup(land.LAND); place3(); look(0); update(); })
    .catch(() => { box.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now. Today still has the sunrise, the sunset and the Moon.')); });
  return () => { stop(); if (st) st.dispose(); };
}
export { render };

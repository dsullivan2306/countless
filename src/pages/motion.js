// Motion: two real experiments in 3D, run in real time.
//   The drop tower: two towers 256 feet tall, one on Earth and one on the Moon. Let go, and a stopwatch runs. A mark
//   is left where the ball is at each second: 16, 64, 144, 256 feet. The distances are 16 times the square numbers,
//   and each second's own piece is 16 times an odd number. On the Moon the same drop takes two and a half times as long.
//   The pendulum: the time for a swing depends on how long the string is, and on nothing else.
import { h, num, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { fallen, timeToFall, swing, LENGTHS } from '../core/motion.js';
import { stage } from '../three/stage.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const TALL = 256, U = 16;   // the tower is 256 feet; one step in the picture is 16 feet
function render(root) {
  const S = load(); let mode = 'tower', pair = false, where = 'earth', len = 1, heavy = false, st = null, G = {}, run = null, tagsList = [];
  if (S.doors && S.doors.motion) S.doors.motion.seen = true;
  const view = h('div', { class: 'stage' }), labels = h('div', { class: 'stage-labels', 'aria-hidden': 'true' }), watch = h('p', { class: 'watch', 'aria-live': 'off' }, '0.0'), read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), ctl = h('div', { class: 'motion-ctl' });
  view.append(labels);
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'Which experiment' }, [['tower', 'The drop tower'], ['pendulum', 'The pendulum']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === mode), onclick: e => { mode = id; for (const b of modes.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); build(); } }, label)));
  root.append(h('header', { class: 'head' }, h('h1', null, 'Motion'), h('p', { class: 'lede' }, 'How things fall and how things swing. These run in real time: what you see is how fast it really goes.')), modes, h('section', { class: 'panel stagebox' }, view, h('div', { class: 'watch-row' }, watch, h('span', null, 'seconds')), ctl, read));
  interest(S.brain, 'motion', 1); save();

  const tag = (pos, text) => { tagsList.push({ pos, text }); st.kick(); };
  function tags() { const w = view.clientWidth, hh = view.clientHeight, v = G.v; if (!v) return; tagsList.forEach((t, i) => { const el = labels.children[i] || labels.appendChild(h('span', { class: 'stage-label' })); v.set(...t.pos).project(st.camera); if (el.textContent !== t.text) el.textContent = t.text; el.style.transform = `translate(${((v.x + 1) * w / 2).toFixed(1)}px, ${((1 - v.y) * hh / 2).toFixed(1)}px) translate(-50%, -50%)`; }); while (labels.childElementCount > tagsList.length) labels.lastChild.remove(); }
  function wipe() { run = null; G.used = false; tagsList = []; if (G.all) { st.scene.remove(G.all); G.all.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } G.all = new st.THREE.Group(); st.scene.add(G.all); watch.textContent = '0.0'; }
  const mesh = (geo, color, o = {}) => new st.THREE.Mesh(geo, new st.THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }));
  function lookAt(p, t) { st.camera.position.set(...p); st.controls.target.set(...t); st.kick(); }

  // ----- the drop tower -----
  function tower() {
    const T = st.THREE, H = TALL / U;
    for (const [w, x, ground, name] of [['earth', -5, '#9cc98f', 'Earth'], ['moon', 5, '#c9c9c4', 'The Moon']]) {
      const g = mesh(new T.CylinderGeometry(4, 4, 0.3, 40), ground); g.position.set(x, -0.15, 0); const t = mesh(new T.BoxGeometry(0.55, H, 0.55), '#dfe3e0'); t.position.set(x - 0.9, H / 2, 0); const top = mesh(new T.BoxGeometry(2.2, 0.18, 1.2), '#c9cfcb'); top.position.set(x - 0.2, H + 0.09, 0);
      G.all.add(g, t, top); tag([x, -1.1, 0], name);
      const ball = mesh(new T.SphereGeometry(pair ? 0.3 : 0.36, 24, 12), pair ? '#4a5560' : '#f7c544'); ball.position.set(x + 0.2, H, 0); G.all.add(ball); G[w] = ball;
      if (pair) { const f = mesh(new T.BoxGeometry(0.9, 0.1, 0.3), '#f7c544'); f.position.set(x - 2.1, H, 0); G.all.add(f); G[w + 'F'] = f; }
    }
    lookAt([0, 9.5, 43], [0, 7.6, 0]);
    clear(ctl).append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: drop }, 'Let go'),
      [[false, 'A ball'], [true, 'A hammer and a feather']].map(([v, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(pair === v), onclick: () => { pair = v; build(); } }, label))));
    clear(read).append(h('p', null, rich(`Both towers are ${TALL} feet tall. One is on Earth and one is on the Moon. Tap "Let go" and watch the stopwatch.`)));
  }
  function drop() {
    if (run) return build(); if (G.used) build(); G.used = true; const T = st.THREE, H = TALL / U, t0 = performance.now(), tE = timeToFall(TALL, 'earth'), tM = timeToFall(TALL, 'moon'), mine = {}, marked = { earth: 0, moon: 0 }, landed = {}; run = mine; sfx.turn();
    st.animate(() => {
      if (run !== mine) return false; const t = (performance.now() - t0) / 1000; watch.textContent = Math.min(t, tM).toFixed(1);
      for (const [w, x] of [['earth', -5], ['moon', 5]]) {
        const d = Math.min(TALL, fallen(t, w)); G[w].position.y = Math.max(0.36, H - d / U);
        while (marked[w] + 1 <= t && fallen(marked[w] + 1, w) < TALL - 1) { const k = ++marked[w]; if (w === 'moon' && k % 2) continue; const y = H - fallen(k, w) / U, m = mesh(new T.BoxGeometry(1.5, 0.07, 0.7), w === 'earth' ? '#2a63cf' : '#6f7a86'); m.position.set(x - 0.4, y, 0); G.all.add(m); tag([x + 2.3, y, 0], `${k} s: ${fmt(Math.round(fallen(k, w)))} ft`); sfx.tick(k); }
        if (d >= TALL && !landed[w]) { landed[w] = true; sfx.yes(); tag([x + 0.2, 1.4, 0], `Landed: ${(w === 'earth' ? tE : tM).toFixed(1)} s`); if (w === 'earth') results(); }
        if (pair) G[w + 'F'].position.y = w === 'moon' ? G[w].position.y : Math.max(0.2, H - 5 * t / U), G[w + 'F'].rotation.z = w === 'earth' ? Math.sin(t * 3) * 0.5 : 0;
      }
      if (t >= tM + 0.3) { run = null; return false; }
    });
  }
  function results() {
    clear(read).append(h('p', null, rich('On Earth the ball had fallen about 16 feet after 1 second, 64 after 2, 144 after 3 and 256 after 4.')), h('p', null, rich('16 × 1 = 16, 16 × 4 = 64, 16 × 9 = 144, 16 × 16 = 256. The distances are 16 times the square numbers: 1, 4, 9, 16.')),
      h('p', null, rich('And look how far it goes in each second by itself: 16, then 48, then 80, then 112. That\'s 16 times 1, 3, 5 and 7: the odd numbers. Add up the odd numbers and you get the squares. Falling does that sum for you.')),
      h('p', null, rich('The Moon pulls 6 times more gently. The same drop there takes 9.8 seconds: about two and a half times as long.')),
      h('p', { class: 'fine' }, 'The feet are rounded a little so the pattern is easy to see: the first second is really about 16.1 feet. And this is with no air in the way.'),
      pair ? h('p', null, rich('On Earth the air holds the feather up. On the Moon there is no air, so the feather falls as fast as the hammer. An astronaut tried exactly that on the Moon in 1971, and they landed together.')) : h('p', null, 'A heavy ball and a light ball fall side by side. It\'s only the air that slows some things down: try the hammer and the feather.'),
      h('div', { class: 'row' }, h('button', { type: 'button', onclick: build }, 'Wind it back'), h('a', { class: 'btn', href: '#/rules' }, 'Test the odd-numbers rule'), tellBtn('What falling has to do with square numbers', { answer: '16, 64, 144, 256 feet: 16 times 1, 4, 9 and 16' })));
  }

  // ----- the pendulum -----
  function pendulum() {
    const T = st.THREE, L = LENGTHS[len].feet, top = L + 1.2, half = swing(L, where), A = 0.32, r = (heavy ? 0.22 : 0.13) * Math.sqrt(L) + 0.05;
    const beam = mesh(new T.BoxGeometry(Math.max(2, L * 0.8), 0.12 * Math.sqrt(L), 0.4 * Math.sqrt(L)), '#c9cfcb'); beam.position.set(0, top, 0); const arm = new T.Group(); arm.position.set(0, top, 0);
    const string = mesh(new T.CylinderGeometry(0.012 * Math.sqrt(L), 0.012 * Math.sqrt(L), L, 6), '#1a2220'); string.position.y = -L / 2; const bob = mesh(new T.SphereGeometry(r, 28, 14), where === 'moon' ? '#9aa3ad' : '#f7c544'); bob.position.y = -L; arm.add(string, bob);
    const floor = mesh(new T.CylinderGeometry(L * 0.5 + 0.5, L * 0.5 + 0.5, 0.1, 40), where === 'moon' ? '#c9c9c4' : '#9cc98f'); floor.position.y = -0.05; G.all.add(beam, arm, floor);
    lookAt([0, top * 0.55, L * 3.1 + 3.4], [0, top * 0.52, 0]); arm.rotation.z = A;
    const t0 = performance.now(), mine = {}; let swings = 0; run = mine; const count = h('b', null, '0');
    st.animate(() => { if (run !== mine) return false; const t = (performance.now() - t0) / 1000; arm.rotation.z = reduced() ? A : A * Math.cos(Math.PI * t / half); watch.textContent = t.toFixed(1); const n = Math.floor(t / half); if (n !== swings) { swings = n; count.textContent = String(n); sfx.tick(n); } });
    const chip = (on, label, f) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => { f(); build(); } }, label);
    clear(ctl).append(h('div', { class: 'row' }, LENGTHS.map((l, i) => chip(len === i, l.name[0].toUpperCase() + l.name.slice(1), () => { len = i; }))), h('div', { class: 'row' }, chip(heavy, 'A heavier weight', () => { heavy = !heavy; }), chip(where === 'moon', 'On the Moon', () => { where = where === 'moon' ? 'earth' : 'moon'; })));
    clear(read).append(h('p', { class: 'motion-big' }, rich(`One swing across: ${half.toFixed(1)} seconds`)), h('p', null, 'Swings so far: ', count),
      h('p', null, rich(len === 1 && where === 'earth' ? 'A string about 39 inches long swings across once every second. That\'s how old clocks count: 60 swings is one minute.' : where === 'moon' ? 'The Moon pulls more gently, so the swing is slower: about two and a half times as slow as on Earth.' : len === 0 ? 'A quarter of the length swings in half the time.' : '4 times as long, and it takes twice as long to swing.')),
      h('p', null, heavy ? 'A heavier weight, and the swing takes exactly as long as before. Only the length matters (and which world you\'re on).' : 'Try a heavier weight. What do you think will happen to the time?'),
      h('div', { class: 'row' }, tellBtn('What changes how fast a pendulum swings', { answer: 'Only how long it is. Not how heavy.' })));
  }
  function build() { if (!st) return; wipe(); if (mode === 'tower') tower(); else pendulum(); }
  stage(view, { fov: 28, onFrame: tags }).then(s3 => { st = s3; if (!view.isConnected) return st.dispose(); const T = st.THREE; G.v = new T.Vector3(); st.scene.add(new T.HemisphereLight(0xffffff, 0xb9b3a4, 1.5)); const d = new T.DirectionalLight(0xffffff, 1.9); d.position.set(-6, 14, 10); st.scene.add(d); st.controls.maxPolarAngle = Math.PI / 2; st.controls.minDistance = 3; st.controls.maxDistance = 120; build(); })
    .catch(() => { view.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now.')); });
  return () => { run = null; if (st) st.dispose(); };
}
export { render };

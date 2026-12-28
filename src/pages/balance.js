// Balance: a seesaw he loads with his own hands. Tap a peg and a block lands on it; the beam tips the way the real
// rule says (core/balance.js): blocks times steps from the middle, added up for each side. Nothing tells him he's
// wrong: the beam goes down on the side that turns it harder, and comes level when the two sides match.
//   Play freely, or take a puzzle: the blue side is set, and the yellow side has to make it level with exactly so
//   many blocks, which is never the number on the blue side, so copying can't work.
import { h, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, dayNo } from '../core/store.js';
import { PEGS, HIGH, empty, turn, count, lean, sum, puzzle } from '../core/balance.js';
import { stage } from '../three/stage.js';
import { note, interest, strength } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const PIV = 1.5, TIP = 0.14, BW = 0.8, BT = 0.44, DARK = '#2a63cf', SUN = '#f7c544';
const blocksWord = n => `${n} ${n === 1 ? 'block' : 'blocks'}`, stepsWord = n => `${n} ${n === 1 ? 'step' : 'steps'}`;
function render(root) {
  const S = load(), m = S.brain; if (S.doors && S.doors.balance) S.doors.balance.seen = true; interest(m, 'motion', 1); save();
  let L = empty(), R = empty(), mode = 'play', tool = 'put', show = false, pz = null, solved = false, clued = false, told = '', st = null, G = {}, angle = 0, vel = 0, swinging = false, levels = 0;
  const view = h('div', { class: 'stage balance-stage' }), labels = h('div', { class: 'stage-labels', 'aria-hidden': 'true' }), read = h('div', { class: 'motion-read', 'aria-live': 'polite' }), ctl = h('div', { class: 'motion-ctl' }); view.append(labels);
  const chip = (on, label, f) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => { sfx.tap(); f(); controls(); words(); } }, label);
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'Play or puzzles' });
  root.append(h('header', { class: 'head' }, h('h1', null, 'Balance'), h('p', { class: 'lede' }, 'A seesaw and some blocks. Every block weighs the same. So why does one block sometimes hold up three?')), modes, h('section', { class: 'panel stagebox' }, view, ctl, read));

  function tags() {
    const w = view.clientWidth, hh = view.clientHeight, v = G.v; if (!v || !G.beam) return; const list = [];
    for (let i = 1; i <= PEGS; i++) for (const sgn of [-1, 1]) list.push([[sgn * i, -0.42, 0.8], String(i), 'dice-s']);
    list.forEach(([p, text, cls], i) => { const el = labels.children[i] || labels.appendChild(h('span', null)); if (el.className !== 'stage-label ' + cls) el.className = 'stage-label ' + cls; G.beam.localToWorld(v.set(...p)).project(st.camera); if (el.textContent !== text) el.textContent = text; el.style.transform = `translate(${((v.x + 1) * w / 2).toFixed(1)}px, ${((1 - v.y) * hh / 2).toFixed(1)}px) translate(-50%, -50%)`; });
    while (labels.childElementCount > list.length) labels.lastChild.remove();
  }
  function scene() {
    const T = st.THREE, mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
    const ground = new T.Mesh(new T.BoxGeometry(17, 0.2, 6), mat('#9cc98f')); ground.position.y = -0.1;
    const wedge = new T.Mesh(new T.CylinderGeometry(1, 1, 1.5, 3).rotateX(-Math.PI / 2), mat('#c9cfcb')); wedge.position.y = 0.5;
    G.beam = new T.Group(); G.beam.position.y = PIV; const plank = new T.Mesh(new T.BoxGeometry(13.5, 0.18, 1.35), mat('#e6e9e6')); plank.position.y = 0.09; G.beam.add(plank);
    for (let i = 1; i <= PEGS; i++) for (const sgn of [-1, 1]) { const peg = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.2, 12), mat('#8a9490')); peg.position.set(sgn * i, 0.2, 0.52); G.beam.add(peg); }
    G.hits = []; const ghost = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    for (let i = 1; i <= PEGS; i++) for (const sgn of [-1, 1]) { const col = new T.Mesh(new T.BoxGeometry(0.98, 3.6, 1.7), ghost); col.position.set(sgn * i, 1.7, 0); col.userData = { left: sgn < 0, i: i - 1 }; G.beam.add(col); G.hits.push(col); }
    for (const sgn of [-1, 1]) { const post = new T.Mesh(new T.BoxGeometry(0.5, PIV - 6.5 * Math.sin(TIP) - 0.02, 1.2), mat('#c9cfcb')); post.position.set(sgn * 6.5, post.geometry.parameters.height / 2, 0); st.scene.add(post); }
    G.stacks = new T.Group(); G.beam.add(G.stacks); G.geo = new T.BoxGeometry(BW, BT * 0.92, 0.95); G.mats = [mat(DARK, { roughness: 0.5 }), mat(SUN, { roughness: 0.4 })];
    st.scene.add(ground, wedge, G.beam);
    const fovT = Math.tan(st.camera.fov * Math.PI / 360), dist = Math.max(7.4 / 2 / fovT, 15.2 / 2 / fovT / (view.clientWidth / Math.max(1, view.clientHeight))) * 1.03;
    st.camera.position.set(dist * 0.08, 2.4 + dist * 0.2, dist); st.controls.target.set(0, 2.3, 0); st.kick();
  }
  // put the blocks where L and R say; the newest one drops in
  function stacks(fresh) {
    if (!G.stacks) return; const T = st.THREE; G.stacks.clear();
    for (const [side, sgn, mat] of [[L, -1, G.mats[0]], [R, 1, G.mats[1]]]) side.forEach((n, i) => { for (let k = 0; k < n; k++) { const b = new T.Mesh(G.geo, mat), y = 0.18 + BT / 2 + k * BT; b.position.set(sgn * (i + 1), y, 0); G.stacks.add(b);
      if (fresh && fresh.side === side && fresh.i === i && k === n - 1 && !reduced()) st.tween(170, e => { b.position.y = y + 1.3 * (1 - e); }); } });
    swing(); st.kick();
  }
  // the beam swings to where it belongs like a real one: a little overshoot, then it settles (or rests on its stop)
  function swing() {
    if (!st) return; const aim = () => -lean(L, R) * TIP;
    if (reduced()) { angle = aim(); G.beam.rotation.z = angle; return st.kick(); }
    if (swinging) return; swinging = true; let last = performance.now();
    st.animate(() => {
      if (!view.isConnected) return false; const now = performance.now(), dt = Math.min(0.033, (now - last) / 1000); last = now;
      vel += (58 * (aim() - angle) - 7.5 * vel) * dt; angle += vel * dt;
      if (Math.abs(angle) > TIP) { angle = Math.sign(angle) * TIP; if (Math.abs(vel) > 0.25) sfx.hmm(); vel = -vel * 0.18; }
      G.beam.rotation.z = angle;
      if (Math.abs(aim() - angle) < 0.0006 && Math.abs(vel) < 0.002) { angle = aim(); G.beam.rotation.z = angle; swinging = false; return false; }
    });
  }
  function tap(hit) {
    const side = hit.left ? L : R; told = '';
    if (mode === 'puzzle' && hit.left) { told = 'The blue side is the puzzle. The yellow side is yours.'; return words(); }
    if (mode === 'puzzle' && solved) return;
    if (tool === 'put') { if (side[hit.i] >= HIGH) { told = 'That stack is as high as it goes.'; return words(); } side[hit.i]++; sfx.tap(); stacks({ side, i: hit.i }); }
    else { if (!side[hit.i]) return; side[hit.i]--; sfx.tick(); stacks(); }
    judge(); words();
  }
  function judge() {
    const level = lean(L, R) === 0 && count(L) + count(R) > 0;
    if (mode === 'puzzle' && pz && !solved && level && count(R) === pz.k) { solved = true; sfx.yes(); note(m, count(L) > 0 && L.filter(Boolean).length > 1 ? 'ba.two' : 'ba.level', clued ? 'help' : 'right', { day: dayNo() }); interest(m, 'motion', 1); save(); }
    else if (mode === 'play' && level && count(L) && count(R)) { levels++; if (String(L) !== String(R)) sfx.yes(); }
  }
  function fresh() { pz = puzzle(Math.random, Math.max(strength(m, 'ba.level'), strength(m, 'ba.two'))); L = [...pz.left]; R = empty(); solved = false; clued = false; told = ''; tool = 'put'; stacks(); controls(); words(); }
  function controls() {
    clear(modes).append([['play', 'Play freely'], ['puzzle', 'Puzzles']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); mode = id; told = ''; if (id === 'puzzle') fresh(); else { L = empty(); R = empty(); pz = null; stacks(); controls(); words(); } } }, label)));
    clear(ctl).append(h('div', { class: 'row' }, chip(tool === 'put', 'Put on', () => { tool = 'put'; }), chip(tool === 'take', 'Take off', () => { tool = 'take'; }),
      mode === 'play' ? chip(show, 'Show the sums', () => { show = !show; }) : null,
      h('button', { type: 'button', class: 'quiet', onclick: () => { sfx.tap(); told = ''; if (mode === 'puzzle') { R = empty(); solved = false; } else { L = empty(); R = empty(); } stacks(); words(); } }, mode === 'puzzle' ? 'Take mine off' : 'Clear it')));
  }
  const describe = side => side.map((n, i) => (n ? `${blocksWord(n)} ${stepsWord(i + 1)} out` : null)).filter(Boolean).join(', and ');
  function words() {
    const way = lean(L, R), any = count(L) + count(R) > 0, level = way === 0 && any, tips = way < 0 ? 'It tips to the blue side.' : 'It tips to the yellow side.';
    const sums = () => [h('p', { class: 'balance-sum' }, h('span', { class: 'balance-dot dark' }), h('span', null, rich(`Blue side: ${sum(L)}`))), h('p', { class: 'balance-sum' }, h('span', { class: 'balance-dot' }), h('span', null, rich(`Yellow side: ${sum(R)}`)))];
    const said = told ? h('p', { class: 'wonder-said' }, told) : null;
    if (mode === 'puzzle' && pz) {
      const n = count(R), few = pz.k < count(L);
      return void clear(read).append(h('p', { class: 'motion-big' }, rich(`Make it level with exactly ${pz.k} yellow ${pz.k === 1 ? 'block' : 'blocks'}.`)), h('p', null, rich(`The blue blocks are the puzzle: ${describe(L)}.`)), said,
        solved ? [h('p', { class: 'motion-big' }, 'Level.'), sums(), h('p', null, rich(`Both sides come to ${pz.want}. ${few ? `${blocksWord(pz.k)[0].toUpperCase() + blocksWord(pz.k).slice(1)} holding up ${count(L)}, by sitting further out.` : `It took more blocks than the blue side has, because yours sit closer in.`}`)), h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: () => { sfx.tap(); fresh(); } }, 'Another one'), tellBtn('How one block can balance three on a seesaw', { answer: 'Blocks times steps from the middle has to match' }))]
          : [n === 0 ? null : level ? h('p', null, rich(`It's level, but that took ${blocksWord(n)}. Can you do it with exactly ${pz.k}?`)) : h('p', null, tips),
            clued ? [h('p', { class: 'balance-sum' }, h('span', { class: 'balance-dot dark' }), h('span', null, rich(`Blue side: ${sum(L)}`))), h('p', null, rich(`That's how hard the blue side turns the beam: blocks times steps. Your ${blocksWord(pz.k)} ${pz.k === 1 ? 'has' : 'have'} to come to ${pz.want} too.`))] : null,
            h('div', { class: 'row' }, clued ? null : h('button', { type: 'button', onclick: () => { clued = true; sfx.tap(); words(); } }, 'A clue'), h('button', { type: 'button', class: 'quiet', onclick: () => { sfx.tap(); fresh(); } }, 'A different one'))]);
    }
    const lopsided = level && count(L) && count(R) && String(L) !== String(R), few = Math.min(count(L), count(R)), many = Math.max(count(L), count(R));
    clear(read).append(said, !any ? h('p', null, 'Tap a peg to put a block on it. The numbers are steps from the middle. Blue blocks go on the left, yellow on the right.') : h('p', { class: 'motion-big' }, level ? 'Level.' : tips),
      any && (show || lopsided) ? sums() : null,
      lopsided ? h('p', null, 'Different blocks on different pegs, and still level. Blocks times steps comes to the same on both sides. That\'s how hard each side turns the beam, and people who build things call it torque.') : null,
      lopsided && many >= 3 * few ? h('p', null, rich(`${blocksWord(few)[0].toUpperCase() + blocksWord(few).slice(1)} holding up ${many}. That's a lever. Archimedes wrote this rule down more than 2,200 years ago, and he is said to have boasted that with a long enough lever, and a place to stand, he could move the Earth.`)) : null,
      any && !level && !show ? h('p', null, count(L) && count(R) ? 'Can you make it level by moving just one block? Guess first, then try it.' : 'Now put something on the other side.') : null,
      level && !lopsided && count(L) ? h('p', null, 'The same on both sides, so of course it\'s level. Can you make it level with different numbers of blocks on each side?') : null,
      levels >= 2 ? h('div', { class: 'row' }, tellBtn('How one block can balance three on a seesaw', { answer: 'Blocks times steps from the middle has to match' })) : null);
  }
  // a tap (not a drag) on a peg, or anywhere above it
  let down = null;
  view.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  view.addEventListener('pointerup', e => {
    if (!down || !st || !G.hits) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 600; down = null; if (moved > 8 || !quick) return;
    const r = view.getBoundingClientRect(); G.ray.setFromCamera(new st.THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), st.camera);
    const got = G.ray.intersectObjects(G.hits)[0]; if (got) tap(got.object.userData);
  });
  stage(view, { fov: 30, onFrame: tags }).then(s3 => { st = s3; if (!view.isConnected) return st.dispose(); const T = st.THREE; G.v = new T.Vector3(); G.ray = new T.Raycaster(); st.scene.add(new T.HemisphereLight(0xffffff, 0xb9b3a4, 1.6)); const d = new T.DirectionalLight(0xffffff, 1.7); d.position.set(-4, 10, 12); st.scene.add(d); st.controls.minDistance = 8; st.controls.maxDistance = 60; st.controls.maxPolarAngle = Math.PI / 2 - 0.05; st.controls.minAzimuthAngle = -1; st.controls.maxAzimuthAngle = 1; scene(); stacks(); })
    .catch(() => { view.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now.')); });
  controls(); words();
  return () => { if (st) st.dispose(); };
}
export { render };

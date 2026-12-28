// Blocks: any number, built in front of him out of little cubes, in 3D. Ten cubes fuse into a rod, ten rods into a
// flat, ten flats into a thousand-cube, and then the whole thing starts again with thousand-cubes as the "ones".
// He can count up and watch the cubes regroup when a ten fills, swing the whole thing round with a finger, and
// fly down to find the ones sitting beside a million. A second mode is the times box: across by deep by tall.
import { h, num, rich, clear, reduced } from '../ui/dom.js';
import { Pad } from '../ui/pad.js';
import { say } from '../ui/voice.js';
import { sfx } from '../ui/sound.js';
import { load, save, ctx } from '../core/store.js';
import { fmt, words } from '../core/numbers.js';
import { between } from '../core/dates.js';
import { MAX, layout, gathered, groupName, timesBox } from '../core/blocks.js';
import { stage } from '../three/stage.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const WARM = ['#f7c544', '#f3b43c', '#ee9f38', '#e88a35'];   // ones, thousands, millions, billions: the same cube, warmer as it grows
const keyOf = b => `${b.L}:${b.i}`;

function render(root, args) {
  const S = load(), c = ctx(), mine = S.settings.birth ? between(S.settings.birth, c.today) : 365;
  let n = Math.max(0, Math.min(MAX, Math.floor(Number((args || [])[0])) || 0)) || mine, mode = 'number', box = [4, 3, 2], turned = false, st = null, counting = null, busy = false, lay = layout(0), cur = new Map(), meshes = [], focus = null;
  const view = h('div', { class: 'stage' }), labels = h('div', { class: 'stage-labels', 'aria-hidden': 'true' }), read = h('div', { class: 'blocks-read', 'aria-live': 'polite' }), ctl = h('div', { class: 'blocks-ctl' }), padBox = h('div', { class: 'blocks-pad' });
  view.append(labels);
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to build' }, [['number', 'Build a number'], ['times', 'A times box']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === mode), onclick: e => { mode = id; stopCount(); for (const b of modes.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); clear(padBox); if (mode === 'number') show(n, true); else showBox(true); } }, label)));
  root.append(h('header', { class: 'head' }, h('h1', null, 'Blocks'), h('p', { class: 'lede' }, 'One little cube is 1. Everything else is built from it. Swing it round with a finger; pinch to fly closer.')), modes, h('section', { class: 'panel stagebox' }, view, read, ctl, padBox));
  interest(S.brain, 'numbers', 1); save();

  // ----- drawing -----
  function setup() {
    const T = st.THREE, grid = lines => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(60,40,0,.28)'; g.lineWidth = 2; for (let i = 0; i <= lines; i++) { const p = i * 256 / lines; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.moveTo(0, p); g.lineTo(256, p); g.stroke(); } const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return tx; };
    st.scene.add(new T.HemisphereLight(0xffffff, 0xb9b3a4, 1.35));
    st.sunlight = new T.DirectionalLight(0xffffff, 2.1); st.sunlight.castShadow = true; st.sunlight.shadow.mapSize.set(2048, 2048); st.scene.add(st.sunlight, st.sunlight.target);
    st.ground = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 0.17 })); st.ground.rotation.x = -Math.PI / 2; st.ground.receiveShadow = true; st.scene.add(st.ground);
    const geo = new T.BoxGeometry(1, 1, 1), tex = grid(10);
    meshes = WARM.map((color, L) => { const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, map: L ? tex : null }), 1000); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); st.scene.add(m); return m; });
    st.camera.position.set(-9, 8, 17); st.dummy = new T.Object3D(); st.v = new T.Vector3();
  }
  // put every cube where `map` says it is
  function draw(map) {
    const used = [0, 0, 0, 0], d = st.dummy;
    for (const [key, b] of map) { const L = +key[0], shrink = L ? 0.985 : 0.9; d.position.set(b.x, b.y, b.z); d.scale.setScalar(Math.max(0.0001, b.s * shrink)); d.updateMatrix(); meshes[L].setMatrixAt(used[L]++, d.matrix); }
    meshes.forEach((m, L) => { m.count = used[L]; m.instanceMatrix.needsUpdate = true; }); st.kick();
  }
  // glide from where the cubes are to where they should be: new ones drop in from above, old ones shrink away
  function glide(target, ms, done) {
    const from = new Map(), to = new Map();
    for (const b of target) { const k = keyOf(b), was = cur.get(k); to.set(k, b); from.set(k, was || { x: b.x, y: b.y + (5 + (b.i % 7)) * b.s, z: b.z, s: b.s }); }
    for (const [k, b] of cur) if (!to.has(k)) { from.set(k, b); to.set(k, { ...b, s: 0 }); }
    const now = new Map(), finish = () => { cur = new Map([...to].filter(([, b]) => b.s > 0)); draw(cur); if (done) done(); };
    if (reduced() || ms <= 0) return finish();
    st.tween(ms, e => { for (const [k, b] of to) { const a = from.get(k); now.set(k, { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: a.z + (b.z - a.z) * e, s: a.s + (b.s - a.s) * e }); } draw(now); }, finish);
  }
  // point the camera so a box (min, max) fills the view, keeping the angle he's chosen
  function frameOn(min, max, ms = 600, whole = true) {
    const T = st.THREE, cam = st.camera, ct = st.controls, center = new T.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2), r = Math.max(1.2, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2);
    // far enough back that it fits both ways: across the view and up it (with some of its depth showing, since we look down a little)
    const up = Math.tan(cam.fov * Math.PI / 360), across = up * cam.aspect, deep = (max[2] - min[2]) * 0.4;
    const dist = Math.max(((max[0] - min[0]) / 2 + deep) / across, ((max[1] - min[1]) / 2 + deep) / up, 2.5) * 1.3, dir = cam.position.clone().sub(ct.target).normalize(); if (dir.y < 0.25) { dir.y = 0.25; dir.normalize(); }
    const p0 = cam.position.clone(), t0 = ct.target.clone(), p1 = center.clone().addScaledVector(dir, dist);
    if (whole) { const R = Math.max(r, 4); st.sunlight.position.set(center.x - R * 1.1, R * 2.6, center.z + R * 1.7); st.sunlight.target.position.copy(center); const sc = st.sunlight.shadow.camera; sc.left = sc.bottom = -R * 1.5; sc.right = sc.top = R * 1.5; sc.near = R * 0.1; sc.far = R * 8; sc.updateProjectionMatrix(); st.sunlight.shadow.normalBias = R * 0.0016; st.ground.scale.setScalar(R * 40); ct.maxDistance = dist * 3.5; ct.minDistance = 3; cam.far = dist * 40; }
    cam.near = Math.max(0.05, Math.min(dist, cam.position.distanceTo(ct.target)) / 400); cam.updateProjectionMatrix(); ct.maxPolarAngle = Math.PI / 2 - 0.04;
    if (reduced() || ms <= 0) { cam.position.copy(p1); ct.target.copy(center); cam.near = Math.max(0.05, dist / 400); cam.updateProjectionMatrix(); return st.kick(); }
    st.tween(ms, e => { cam.position.lerpVectors(p0, p1, e); ct.target.lerpVectors(t0, center, e); }, () => { cam.near = Math.max(0.05, dist / 400); cam.updateProjectionMatrix(); st.kick(); });
  }
  const bounds = l => (l.groups.length ? [[l.groups[0].min[0], 0, Math.min(...l.groups.map(g => g.min[2]))], [l.groups[l.groups.length - 1].max[0], Math.max(...l.groups.map(g => g.max[1])), Math.max(...l.groups.map(g => g.max[2]))]] : [[-3, 0, -3], [3, 2, 3]]);
  // the little name tags above each group, kept in place as the camera moves; ones too small to see are left out
  function tags() {
    if (!st || mode !== 'number') { if (labels.childElementCount) clear(labels); return; }
    const w = view.clientWidth, hh = view.clientHeight, v = st.v; let i = 0;
    for (const g of lay.groups) {
      const el = labels.children[i] || labels.appendChild(h('span', { class: 'stage-label' })); i++;
      v.set(g.min[0], g.max[1], 0).project(st.camera); const x0 = v.x; v.set(g.max[0], g.max[1], 0).project(st.camera); const wide = Math.abs(v.x - x0) * w / 2;
      v.set((g.min[0] + g.max[0]) / 2, g.max[1] + (g.max[1] - g.min[1]) * 0.08, 0).project(st.camera);
      const show = wide > 26 && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; el.hidden = !show; if (!show) continue;
      if (el.textContent !== groupName(g)) el.textContent = groupName(g); el.style.transform = `translate(${((v.x + 1) * w / 2).toFixed(1)}px, ${((1 - v.y) * hh / 2 - 8).toFixed(1)}px) translate(-50%, -100%)`;
    }
    while (labels.childElementCount > i) labels.lastChild.remove();
  }

  // ----- a number -----
  function show(m, snap) {
    if (!st) { n = m; return; }
    const old = lay, grew = m > n; n = Math.max(0, Math.min(MAX, m)); lay = layout(n); focus = null;
    const after = () => { busy = false; };
    const main = () => { glide(lay.boxes, snap ? 0 : 430, after); const [mn, mx] = bounds(lay); frameOn(mn, mx, snap ? 0 : 650); readout(); };
    busy = true;
    // a level that has just filled up: its cubes gather into one solid block, which becomes a single bigger cube
    const full = grew && !snap ? old.levels.map((l, L) => (l && lay.levels[L] && lay.levels[L].count < l.count ? L : -1)).filter(L => L >= 0) : [];
    if (!full.length) return main();
    const gather = [...cur].map(([k, b]) => { const L = +k[0], i = +k.slice(2); return full.includes(L) ? { L, i, s: b.s, ...gathered(L, old.levels[L].origin, i) } : { L, i, ...b }; });
    sfx.turn();
    glide(gather, 520, () => {
      for (const L of full) { for (const k of [...cur.keys()]) if (+k[0] === L) cur.delete(k); const u = 10 ** L, idx = (old.levels[L + 1] ? old.levels[L + 1].count : 0); if (lay.levels[L + 1] && idx < lay.levels[L + 1].count) cur.set(`${L + 1}:${idx}`, { x: old.levels[L].origin + 5 * u, y: 5 * u, z: 0, s: 10 * u }); }
      draw(cur); sfx.yes(); setTimeout(main, 260);
    });
  }
  function readout() {
    const name = words(n), parts = lay.groups;
    clear(read).append(h('p', { class: 'blocks-n' }, num(n)), h('p', { class: 'blocks-words' }, name || ''),
      parts.length ? h('p', { class: 'blocks-parts' }, parts.flatMap((g, i) => [i ? ', ' : '', h('button', { type: 'button', class: 'linkish', onclick: () => { focus = g; frameOn(g.min, g.max, 900, false); sfx.tap(); } }, groupName(g))]), '. ', h('span', { class: 'fine' }, 'Tap one to fly to it.')) : h('p', { class: 'blocks-parts' }, 'Zero: no cubes at all.'),
      parts.length > 1 && focus === null && parts[0].k - parts[parts.length - 1].k >= 3 ? h('p', { class: 'fine' }, rich(`Look how small the ${parts[parts.length - 1].k < 3 ? 'ones' : 'little ones'} are beside the big ones. That's how much bigger ${fmt(10 ** parts[0].k)} is.`)) : null);
    clear(ctl).append(h('div', { class: 'row' }, [1, 10, 100, 1000].map(d => h('button', { type: 'button', disabled: n + d > MAX, onclick: () => { if (busy) return; stopCount(); sfx.tap(); show(n + d); } }, `+${fmt(d)}`)),
      h('button', { type: 'button', class: counting ? 'primary' : '', 'aria-pressed': String(!!counting), onclick: () => { if (counting) return stopCount(true); counting = setInterval(() => { if (!view.isConnected) return stopCount(); if (!busy && n < MAX) { show(n + 1); sfx.tick(n); } }, 620); readout(); } }, counting ? 'Stop counting' : 'Count up')),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'quiet', onclick: () => { stopCount(); const pad = Pad({ go: 'Build it', max: 10, onGo: v => { clear(padBox); show(Math.min(MAX, v), true); say(words(Math.min(MAX, v))); } }); clear(padBox).append(pad.el); padBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }, 'Build another number'),
        [[mine, S.settings.birth ? 'Your age in days' : 'Days in a year'], [1000, 'A thousand'], [1000000, 'A million'], [1000000000, 'A billion']].filter(([v]) => v !== n).map(([v, label]) => h('button', { type: 'button', class: 'quiet', onclick: () => { stopCount(); clear(padBox); show(v, true); } }, label)), tellBtn(`${fmt(n)}, built out of blocks`, { answer: parts.map(groupName).join(', ') })));
  }
  function stopCount(redraw) { if (counting) { clearInterval(counting); counting = null; if (redraw) readout(); } }

  // ----- a times box: across by deep by tall -----
  function showBox(snap) {
    if (!st) return; const [a, b, cc] = box, total = a * b * cc; lay = layout(0); busy = false;
    glide(timesBox(a, b, cc), snap ? 0 : 420); frameOn([-a / 2, 0, -b / 2], [a / 2, cc, b / 2], snap ? 0 : 600);
    const step = (i, label) => h('div', { class: 'parts-step' }, h('span', null, label), h('span', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': label + ': one less', onclick: () => { box[i] = Math.max(1, box[i] - 1); turned = false; sfx.tap(); showBox(); } }, '−'), h('b', null, String(box[i])), h('button', { type: 'button', 'aria-label': label + ': one more', onclick: () => { box[i] = Math.min(10, box[i] + 1); turned = false; sfx.tap(); showBox(); } }, '+')));
    const [x, z] = turned ? [b, a] : [a, b], why = a === b && b === cc && a > 1 ? `Every side is ${a}. That shape is a cube, which is why ${a} × ${a} × ${a} is called "${a} cubed".` : cc === 1 && a === b && a > 1 ? `Flat, and as wide as it is deep. That shape is a square, which is why ${a} × ${a} is called "${a} squared".` : cc === 1 ? 'One layer, flat on the ground: rows and columns.' : `${cc} layers, each one ${a} × ${b} = ${a * b}.`;
    clear(read).append(h('p', { class: 'blocks-n' }, rich(`${x} × ${z} × ${cc} = ${total}`)), h('p', { class: 'blocks-words' }, `${x} across, ${z} deep, ${cc} tall`), h('p', { class: 'blocks-parts' }, rich(why)), turned ? h('p', { class: 'blocks-parts' }, rich(`Turned round, across and deep swap places. Not one cube was added or taken away: still ${total}.`)) : null);
    clear(ctl).append(h('div', { class: 'blocks-steps' }, step(0, 'Across'), step(1, 'Deep'), step(2, 'Tall')), h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', onclick: () => { const T = st.THREE, cam = st.camera, t = st.controls.target, off = cam.position.clone().sub(t), up = new T.Vector3(0, 1, 0); sfx.turn(); st.tween(reduced() ? 1 : 900, e => { cam.position.copy(t).add(off.clone().applyAxisAngle(up, e * Math.PI / 2)); }, () => { turned = !turned; showBox(true); }); } }, 'Turn it round'), h('a', { class: 'btn', href: `#/n/${total}` }, `Visit ${fmt(total)}`), tellBtn(`A box ${a} across, ${b} deep and ${cc} tall`, { answer: `${total} cubes` })));
  }

  stage(view, { shadows: true, fov: 26, onFrame: tags }).then(s3 => { st = s3; if (!view.isConnected) return st.dispose(); setup(); if (mode === 'number') show(n, true); else showBox(true); })
    .catch(() => { view.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now. The number pages still show every number as dots.')); });
  return () => { stopCount(); if (st) st.dispose(); };
}
export { render };

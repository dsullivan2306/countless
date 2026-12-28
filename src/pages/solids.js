// Solids: shapes you can hold. He turns one round with a finger and taps its faces, then its edges, then its corners
// to count them (the ones at the back only show when he turns it). When all three are counted the page puts them
// side by side: corners + faces is always edges + 2. And any solid opens out flat into its net.
import { h, rich, clear } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save } from '../core/store.js';
import { SOLIDS, solid, net, laid } from '../core/solids.js';
import { stage } from '../three/stage.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const KINDS = [['faces', 'Faces', 'face'], ['edges', 'Edges', 'edge'], ['corners', 'Corners', 'corner']];
const BLUE = [0.5, 0.67, 0.93], SUN = [0.97, 0.77, 0.27];
function render(root, args) {
  const S = load(); S.book.solids = S.book.solids || {}; if (S.doors && S.doors.solids) S.doors.solids.seen = true; interest(S.brain, 'shape', 1); save();
  let id = SOLIDS.some(x => x.id === (args || [])[0]) ? args[0] : 'cube', g = solid(id), kind = 'faces', marks = { faces: [], edges: [], corners: [] }, open = 0, busy = false, st = null, G = {}, auto = null;
  const view = h('div', { class: 'stage solids-stage' }), labels = h('div', { class: 'stage-labels', 'aria-hidden': 'true' }), read = h('div', { class: 'solids-read', 'aria-live': 'polite' }), ctl = h('div', { class: 'row' }); view.append(labels);
  const total = k => g[k].length, done = k => marks[k].length === total(k), all = () => KINDS.every(([k]) => done(k));
  const picker = h('div', { class: 'chips', role: 'group', 'aria-label': 'Which shape' }, SOLIDS.map(x => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(x.id === id), onclick: e => { stopAuto(); id = x.id; g = solid(id); marks = { faces: [], edges: [], corners: [] }; kind = 'faces'; open = 0; for (const b of picker.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); sfx.tap(); build(); } }, x.name)));
  root.append(h('header', { class: 'head' }, h('h1', null, 'Solids'), h('p', { class: 'lede' }, 'Shapes you can hold. Turn one round with a finger. Tap it to count.')), picker, h('section', { class: 'panel stagebox' }, view, ctl, read));

  // which faces are turned toward the camera (the shapes have no dents, so that settles what can be seen)
  function facing() { const n = net(g), c = st.camera.position; return g.faces.map((f, i) => { const p = g.corners[f[0]], m = n.normals[i]; return (c.x - p[0]) * m[0] + (c.y - p[1]) * m[1] + (c.z - p[2]) * m[2] > 0; }); }
  const seen = { faces: (i, fr) => fr[i], edges: (i, fr) => G.edgeFaces[i].some(f => fr[f]), corners: (i, fr) => G.cornerFaces[i].some(f => fr[f]) };
  const spot = { faces: i => { const f = g.faces[i], m = [0, 0, 0]; for (const c of f) for (let a = 0; a < 3; a++) m[a] += g.corners[c][a] / f.length; return m; }, edges: i => { const [a, b] = g.edges[i]; return g.corners[a].map((x, k) => (x + g.corners[b][k]) / 2); }, corners: i => g.corners[i] };
  function tags() {
    const w = view.clientWidth, hh = view.clientHeight, v = G.v; if (!v || !G.mesh) return; const list = open > 0 ? [] : marks[kind], fr = list.length ? facing() : null, mid = net(g).mid;
    list.forEach((idx, n) => { const el = labels.children[n] || labels.appendChild(h('span', { class: 'stage-label solids-n' })), p = spot[kind](idx), push = kind === 'faces' ? 1.01 : 1.1; v.set(mid[0] + (p[0] - mid[0]) * push, mid[1] + (p[1] - mid[1]) * push, mid[2] + (p[2] - mid[2]) * push).project(st.camera); if (el.textContent !== String(n + 1)) el.textContent = String(n + 1); el.style.opacity = seen[kind](idx, fr) ? '1' : '0'; el.style.transform = `translate(${((v.x + 1) * w / 2).toFixed(1)}px, ${((1 - v.y) * hh / 2).toFixed(1)}px) translate(-50%, -50%)`; });
    while (labels.childElementCount > list.length) labels.lastChild.remove();
  }
  // put every face where it is when the solid is opened by t, and colour the counted ones
  function shape(t) {
    const faces = laid(g, t), pos = G.mesh.geometry.attributes.position, col = G.mesh.geometry.attributes.color, lp = G.lines.geometry.attributes.position; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const pts of faces) for (const p of pts) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
    const sh = lo.map((x, a) => (x + hi[a]) / 2 * t); let k = 0, l = 0;
    faces.forEach((pts, i) => { const c = (kind === 'faces' || t > 0) && marks.faces.includes(i) ? SUN : BLUE; for (let a = 1; a < pts.length - 1; a++) for (const p of [pts[0], pts[a], pts[a + 1]]) { pos.setXYZ(k, p[0] - sh[0], p[1] - sh[1], p[2] - sh[2]); col.setXYZ(k, c[0], c[1], c[2]); k++; }
      pts.forEach((p, a) => { const q = pts[(a + 1) % pts.length]; lp.setXYZ(l++, p[0] - sh[0], p[1] - sh[1], p[2] - sh[2]); lp.setXYZ(l++, q[0] - sh[0], q[1] - sh[1], q[2] - sh[2]); }); });
    pos.needsUpdate = col.needsUpdate = lp.needsUpdate = true; G.mesh.geometry.computeBoundingSphere(); G.lines.geometry.computeBoundingSphere();
    G.dots.visible = G.rods.visible = t === 0; let far = 0; for (const pts of faces) for (const p of pts) far = Math.max(far, Math.hypot(p[0] - sh[0], p[1] - sh[1], p[2] - sh[2])); G.reach = far;
    st.kick();
  }
  function paint() {
    shape(open); const T = st.THREE;
    G.dots.children.forEach((d, i) => { const on = kind === 'corners' && marks.corners.includes(i); d.material.color.set(on ? '#f7c544' : G.ink); d.scale.setScalar(on ? 1.9 : 1); });
    while (G.rods.children.length) { const r = G.rods.children.pop(); r.geometry.dispose(); r.material.dispose(); }
    if (kind === 'edges') for (const i of marks.edges) { const [a, b] = g.edges[i].map(c => new T.Vector3(...g.corners[c])), r = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, a.distanceTo(b), 10), new T.MeshStandardMaterial({ color: '#f7c544', roughness: 0.5 })); r.position.copy(a).add(b).multiplyScalar(0.5); r.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); G.rods.add(r); }
    st.kick(); words();
  }
  function build() {
    if (!st) return; const T = st.THREE; for (const k of ['mesh', 'lines', 'dots', 'rods']) if (G[k]) { st.scene.remove(G[k]); G[k].traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }
    const tris = g.faces.reduce((t, f) => t + f.length - 2, 0), segs = g.faces.reduce((t, f) => t + f.length, 0), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(tris * 9), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(tris * 9), 3));
    G.triFace = []; g.faces.forEach((f, i) => { for (let a = 0; a < f.length - 2; a++) G.triFace.push(i); });
    G.mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, roughness: 0.72, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(segs * 6), 3)); G.ink = st.css('--ink') || '#1a2220'; G.lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: G.ink }));
    G.dots = new T.Group(); for (const p of g.corners) { const d = new T.Mesh(new T.SphereGeometry(0.055, 14, 8), new T.MeshStandardMaterial({ color: G.ink, roughness: 0.6 })); d.position.set(...p); G.dots.add(d); } G.rods = new T.Group();
    G.edgeFaces = g.edges.map(([a, b]) => g.faces.map((f, i) => (f.includes(a) && f.includes(b) ? i : -1)).filter(i => i >= 0)); G.cornerFaces = g.corners.map((_, c) => g.faces.map((f, i) => (f.includes(c) ? i : -1)).filter(i => i >= 0));
    st.scene.add(G.mesh, G.lines, G.dots, G.rods); paint(); look(0);
  }
  function look(ms) { const T = st.THREE, dist = G.reach / Math.sin(st.camera.fov * Math.PI / 360) * 1.12, dir = open > 0.5 ? new T.Vector3(0, 0.93, 0.36) : new T.Vector3(0.42, 0.4, 0.82), to = dir.normalize().multiplyScalar(dist), from = st.camera.position.clone(); st.controls.target.set(0, 0, 0); if (!ms) { st.camera.position.copy(to); return st.kick(); } st.tween(ms, e => { st.camera.position.lerpVectors(from, to, e); }); }
  function unfold() { if (busy) return; stopAuto(); busy = true; const from = open, to = open > 0.5 ? 0 : 1; sfx.turn(); const cam0 = st.camera.position.clone(); open = to; G.reach0 = G.reach; shape(to); const T = st.THREE, dist = G.reach / Math.sin(st.camera.fov * Math.PI / 360) * 1.12, cam1 = (to ? new T.Vector3(0, 0.93, 0.36) : new T.Vector3(0.42, 0.4, 0.82)).normalize().multiplyScalar(dist); open = from; shape(from);
    st.tween(1900, e => { open = from + (to - from) * e; shape(open); st.camera.position.lerpVectors(cam0, cam1, e); st.controls.target.set(0, 0, 0); }, () => { open = to; busy = false; paint(); }); words(); }
  function mark(i) { const list = marks[kind], at = list.indexOf(i); if (at >= 0) { list.splice(at, 1); sfx.tap(); } else { list.push(i); sfx.tick(list.length); if (done(kind)) { all() ? sfx.land() : sfx.yes(); if (all()) { S.book.solids[id] = true; save(); } } } paint(); }
  function stopAuto() { if (auto) { clearInterval(auto); auto = null; } if (st) st.controls.autoRotate = false; }
  function countForMe() { if (auto || open > 0 || busy) return; st.controls.autoRotate = true; st.controls.autoRotateSpeed = 7; auto = setInterval(() => { if (!view.isConnected || done(kind)) return stopAuto(), words(); const next = g[kind].findIndex((_, i) => !marks[kind].includes(i)); mark(next); }, 520); words(); }
  // a tap (not a drag) on the shape counts the thing under the finger
  let down = null;
  view.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (auto) stopAuto(); });
  view.addEventListener('pointerup', e => {
    if (!down || !st || !G.mesh || open > 0 || busy) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 600; down = null; if (moved > 8 || !quick) return;
    const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = r.width, hh = r.height, v = G.v, fr = facing(), scr = p => { v.set(...p).project(st.camera); return [(v.x + 1) * w / 2, (1 - v.y) * hh / 2]; }; let hit = -1;
    if (kind === 'faces') { G.ray.setFromCamera(new st.THREE.Vector2(x / w * 2 - 1, 1 - y / hh * 2), st.camera); const got = G.ray.intersectObject(G.mesh)[0]; if (got) hit = G.triFace[got.faceIndex]; }
    else if (kind === 'corners') { let best = 40; g.corners.forEach((p, i) => { if (!seen.corners(i, fr)) return; const q = scr(p), d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; hit = i; } }); }
    else { let best = 30; g.edges.forEach(([a, b], i) => { if (!seen.edges(i, fr)) return; const A = scr(g.corners[a]), B = scr(g.corners[b]), dx = B[0] - A[0], dy = B[1] - A[1], u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(A[0] + u * dx - x, A[1] + u * dy - y); if (d < best) { best = d; hit = i; } }); }
    if (hit >= 0) mark(hit);
  });
  function words() {
    const info = SOLIDS.find(x => x.id === id), [, , one] = KINDS.find(k => k[0] === kind), n = marks[kind].length, V = total('corners'), E = total('edges'), F = total('faces'), counted = SOLIDS.filter(x => S.book.solids[x.id]);
    clear(ctl).append(h('div', { class: 'chips solids-kinds', role: 'group', 'aria-label': 'What to count' }, KINDS.map(([k, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(k === kind), onclick: () => { stopAuto(); kind = k; sfx.tap(); paint(); } }, label, done(k) ? ` ${total(k)}` : ''))),
      h('button', { type: 'button', class: 'quiet', disabled: open > 0 || done(kind) || !!auto, onclick: countForMe }, 'Count them for me'), h('button', { type: 'button', disabled: busy, onclick: unfold }, open > 0.5 ? 'Fold it up' : 'Unfold it'));
    clear(read).append(h('h2', { class: 'solids-name' }, info.name), h('p', null, rich(info.say)),
      open > 0.5 ? h('p', null, rich(`This flat shape is called a net. Cut one out of paper, fold along the lines, and you get ${/^[aeiou]/i.test(info.name) ? 'an' : 'a'} ${info.name.toLowerCase()}. Count the faces now: it's easy when they're flat.`))
        : h('p', { class: 'solids-count' }, done(kind) ? rich(`${n} ${kind}. That's every one.`) : n ? rich(`${n} ${n === 1 ? one : kind} so far. Turn it round: are any hiding at the back?`) : `Tap each ${one} to count it. Turn the shape to find the ones at the back.`),
      all() ? h('div', { class: 'solids-rule' }, h('p', null, rich(`Corners and faces together: ${V} + ${F} = ${V + F}.`)), h('p', null, rich(`Edges and 2 more: ${E} + 2 = ${E + 2}.`)), h('p', null, counted.length > 1 ? 'The same again.' : 'The same number. Is that just this shape? Count another one and see.')) : null,
      counted.length > 1 ? h('div', { class: 'solids-table' }, h('table', null, h('thead', null, h('tr', null, ['Shape', 'Corners', 'Faces', 'Corners + faces', 'Edges', 'Edges + 2'].map(x => h('th', null, x)))), h('tbody', null, counted.map(x => { const q = solid(x.id), v = q.corners.length, f = q.faces.length, e = q.edges.length; return h('tr', null, h('th', null, x.name), [v, f, v + f, e, e + 2].map(c => h('td', null, String(c)))); }))),
        counted.length > 2 ? h('p', null, rich('It happens every time. A mathematician called Leonhard Euler wrote this rule down in 1750. It works for every solid shape with flat faces and no hole through it.')) : null,
        h('div', { class: 'row' }, tellBtn('The rule every solid shape follows', { answer: 'corners + faces = edges + 2' }), h('a', { class: 'btn', href: '#/rules' }, 'Hunt for rules about numbers'))) : null);
  }
  stage(view, { fov: 30, onFrame: tags }).then(s3 => { st = s3; if (!view.isConnected) return st.dispose(); const T = st.THREE; G.v = new T.Vector3(); G.ray = new T.Raycaster(); st.scene.add(new T.HemisphereLight(0xffffff, 0xb9b3a4, 1.7)); const d = new T.DirectionalLight(0xffffff, 1.6); d.position.set(4, 9, 6); st.scene.add(d); st.controls.minDistance = 3; st.controls.maxDistance = 40; build(); })
    .catch(() => { view.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now.')); });
  words();
  return () => { stopAuto(); if (st) st.dispose(); };
}
export { render };

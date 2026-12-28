// Chance: the bean machine. A ball drops onto a peg and goes left or right, a fair coin flip, at every row. Each ball
// is a real run of coin flips (core/chance.js); nothing is steered. Where they pile up shows what chance does when
// it happens a lot: one way to reach the edge, many ways to reach the middle. The number of ways to each peg is the
// number triangle, where each number is the two above it added together.
import { h, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { triangle, trip, binOf } from '../core/chance.js';
import { stage } from '../three/stage.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';
import { render as dice, machines } from './dice.js';

const DX = 1, DY = 0.9, R = 0.15, GAP = 0.31, PER = 9, LAYERS = 14, DEEP = LAYERS * GAP + 0.3;
function render(root, args) {
  if (args && args[0] === 'dice') return dice(root);
  const S = load(); if (S.doors && S.doors.chance) S.doors.chance.seen = true; interest(S.brain, 'chance', 1); save();
  let rows = 8, bins = [], held = [], sent = 0, landed = 0, queue = 0, nextAt = 0, gap = 60, flying = [], ways = false, fullUp = false, st = null, G = {}, looping = false, tri = triangle(rows);
  const view = h('div', { class: 'stage chance-stage' }), labels = h('div', { class: 'stage-labels', 'aria-hidden': 'true' }), read = h('div', { class: 'chance-read', 'aria-live': 'polite' }), ctl = h('div', { class: 'chance-ctl' }); view.append(labels);
  root.append(h('header', { class: 'head' }, h('h1', null, 'Chance'), h('p', { class: 'lede' }, 'At every peg a ball goes left or right, like flipping a coin. Nobody can say where one ball will land. So what happens with a hundred?')), machines(''), h('section', { class: 'panel stagebox' }, view, ctl, read));
  const floorY = () => -rows * DY - DEEP, binX = b => (b - rows / 2) * DX, pegAt = (r, k) => [(k - r / 2) * DX, -r * DY, 0];
  const slot = (b, n) => { const layer = Math.floor(n / PER), w = n % PER; return [binX(b) + (w % 3 - 1) * GAP, floorY() + R + layer * GAP, (Math.floor(w / 3) - 1) * GAP]; };
  function tags() {
    const w = view.clientWidth, hh = view.clientHeight, v = G.v; if (!v) return; const list = [];
    bins.forEach((n, b) => list.push([[binX(b), floorY() - 0.5, 0.5], String(n), 'chance-n']));
    if (ways) { for (let r = 0; r < rows; r++) for (let k = 0; k <= r; k++) list.push([[...pegAt(r, k).slice(0, 2), 0.3], String(tri[r][k]), 'chance-w']); for (let b = 0; b <= rows; b++) list.push([[binX(b), -rows * DY + 0.05, 0.3], String(tri[rows][b]), 'chance-w']); }
    list.forEach(([p, text, cls], i) => { const el = labels.children[i] || labels.appendChild(h('span', null)); if (el.className !== 'stage-label ' + cls) el.className = 'stage-label ' + cls; v.set(...p).project(st.camera); if (el.textContent !== text) el.textContent = text; el.style.transform = `translate(${((v.x + 1) * w / 2).toFixed(1)}px, ${((1 - v.y) * hh / 2).toFixed(1)}px) translate(-50%, -50%)`; });
    while (labels.childElementCount > list.length) labels.lastChild.remove();
  }
  function build() {
    if (!st) return; const T = st.THREE; if (G.all) { st.scene.remove(G.all); G.all.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }
    G.all = new T.Group(); st.scene.add(G.all); bins = Array(rows + 1).fill(0); held = Array(rows + 1).fill(0); sent = landed = queue = 0; flying = []; fullUp = false; tri = triangle(rows);
    const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, ...o }), wide = (rows + 1) * DX + 0.3, top = DY * 1.9, tall = top - floorY() + 0.3;
    const back = new T.Mesh(new T.BoxGeometry(wide, tall, 0.12), mat(st.css('--surface') || '#ffffff', { roughness: 0.95 })); back.position.set(0, top - tall / 2, -0.62); G.all.add(back);
    const floor = new T.Mesh(new T.BoxGeometry(wide, 0.14, 1.3), mat('#c9cfcb')); floor.position.set(0, floorY() - 0.07, 0); G.all.add(floor);
    for (let r = 0; r < rows; r++) for (let k = 0; k <= r; k++) { const p = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.5, 14), mat(st.css('--ink') || '#1a2220', { roughness: 0.5 })); p.rotation.x = Math.PI / 2; p.position.set(...pegAt(r, k)); G.all.add(p); }
    for (let b = 0; b <= rows + 1; b++) { const wall = new T.Mesh(new T.BoxGeometry(0.05, DEEP + 0.45, 1.2), mat('#dfe3e0', { transparent: true, opacity: 0.55 })); wall.position.set(binX(b) - DX / 2, floorY() + (DEEP + 0.45) / 2, 0); G.all.add(wall); }
    G.cap = (rows + 1) * PER * LAYERS; G.balls = new T.InstancedMesh(new T.SphereGeometry(R, 16, 10), mat('#f7c544', { roughness: 0.35 }), G.cap); G.balls.count = 0; G.balls.frustumCulled = false; G.all.add(G.balls); G.m = new T.Matrix4();
    const midY = (top + floorY() - 1) / 2, dist = Math.max((tall + 1.1) / 2 / Math.tan(st.camera.fov * Math.PI / 360), (wide / 2) / Math.tan(st.camera.fov * Math.PI / 360) / (view.clientWidth / Math.max(1, view.clientHeight))) * 1.02;
    st.camera.position.set(dist * 0.14, midY + dist * 0.06, dist); st.controls.target.set(0, midY, 0); st.kick(); words();
  }
  const put = (i, p) => { G.m.makeTranslation(p[0], p[1], p[2]); G.balls.setMatrixAt(i, G.m); };
  function send(now, slow) {
    const path = trip(rows), b = binOf(path); if (held[b] >= PER * LAYERS) { fullUp = true; queue = 0; return words(); }
    const way = [[0, DY * 1.7, 0]]; let k = 0; for (let r = 0; r < rows; r++) { const p = pegAt(r, k); way.push([p[0], p[1] + 0.26, 0]); k += path[r]; } way.push([binX(b), -rows * DY + 0.26, 0]);
    const ball = { i: sent++, b, way, end: slot(b, held[b]++), t0: now, seg: slow ? 300 : 150 }; G.balls.count = sent;
    if (reduced()) { put(ball.i, ball.end); land(ball); } else { put(ball.i, way[0]); flying.push(ball); }
  }
  function land(ball) { bins[ball.b]++; landed++; if (landed % (queue > 20 ? 7 : 1) === 0) sfx.tick(ball.b); }
  function loop() {
    if (looping) return; looping = true;
    st.animate(t => {
      if (!view.isConnected) return false; let changed = false;
      while (queue > 0 && t >= nextAt && !fullUp) { send(t, queue === 1 && !flying.length); queue--; nextAt = t + gap; changed = true; }
      flying = flying.filter(ball => {
        const steps = ball.way.length - 1, at = (t - ball.t0) / ball.seg, fall = Math.max(1, Math.sqrt(Math.max(0.2, ball.way[steps][1] - ball.end[1])) * 0.9);
        if (at >= steps + fall) { put(ball.i, ball.end); land(ball); changed = true; return false; }
        if (at >= steps) { const u = (at - steps) / fall, a = ball.way[steps]; put(ball.i, [a[0] + (ball.end[0] - a[0]) * Math.min(1, u * 2), a[1] + (ball.end[1] - a[1]) * u * u, ball.end[2] * Math.min(1, u * 2)]); return true; }
        const s = Math.max(0, Math.floor(at)), u = Math.max(0, at) - s, a = ball.way[s], b = ball.way[s + 1], e = u * u * (3 - 2 * u); put(ball.i, [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * u * u + 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u), 0]); return true;
      });
      G.balls.instanceMatrix.needsUpdate = true; if (changed) words();
      if (!queue && !flying.length) { looping = false; words(); return false; }
    });
  }
  function drop(n) { if (!st || fullUp) return; queue += n; gap = n >= 100 ? 28 : n >= 10 ? 90 : 0; nextAt = 0; sfx.tap(); loop(); }
  function words() {
    const w = tri[rows], all = 2 ** rows, mid = Math.max(...w), most = Math.max(...bins), busy = queue > 0 || flying.length > 0;
    const chip = (on, label, f) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: f }, label);
    if (ctl.dataset.for !== `${rows}|${ways}|${fullUp}`) { ctl.dataset.for = `${rows}|${ways}|${fullUp}`; clear(ctl).append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', disabled: fullUp, onclick: () => drop(1) }, 'Drop 1'), h('button', { type: 'button', disabled: fullUp, onclick: () => drop(10) }, 'Drop 10'), h('button', { type: 'button', disabled: fullUp, onclick: () => drop(100) }, 'Drop 100'), h('button', { type: 'button', class: 'quiet', onclick: () => { sfx.tap(); build(); } }, 'Empty it')),
      h('div', { class: 'row' }, [4, 6, 8].map(r => chip(rows === r, `${r} rows`, () => { rows = r; sfx.tap(); build(); })), chip(ways, 'Show the ways', () => { ways = !ways; sfx.tap(); st && st.kick(); words(); }))); }
    clear(read).append(h('p', { class: 'chance-total' }, rich(`${fmt(landed)} ${landed === 1 ? 'ball' : 'balls'} dropped`)),
      fullUp ? h('p', null, 'One of the spots is full to the top. Empty it to go again.') : null,
      landed === 0 ? h('p', null, 'Where do you think most of them will end up? Say your guess out loud, then drop some.') : landed < 30 ? h('p', null, 'One ball can land anywhere. Keep going and watch the shape they make.')
        : h('p', null, rich(`${bins.indexOf(most) === 0 || bins.indexOf(most) === rows ? 'Chance can surprise you. Keep dropping and watch the middle catch up.' : 'The middle fills up fastest.'} There is only 1 way to land at the very edge: go the same way at every single peg, ${rows} times in a row. But there are ${mid} different ways to land in the middle.`)),
      ways ? h('p', null, rich('The number on each peg is how many different ways a ball can get there. Each number is the two just above it added together. It\'s called Pascal\'s triangle, and people in China, India and Persia knew it hundreds of years before Pascal.')) : null,
      landed >= 50 && !busy ? h('div', { class: 'solids-table' }, h('p', null, rich(`${rows} pegs, 2 ways at each: ${Array(rows).fill(2).join(' × ')} = ${all} different trips a ball can take.`)), h('table', null, h('tbody', null,
        h('tr', null, h('th', null, 'Ways to land here'), w.map(x => h('td', null, String(x)))), h('tr', null, h('th', null, `So out of ${fmt(landed)}, about`), w.map(x => h('td', null, String(Math.round(landed * x / all))))), h('tr', null, h('th', null, 'What you got'), bins.map(x => h('td', null, h('b', null, String(x))))))),
        h('p', { class: 'fine' }, 'Chance never matches exactly. The more you drop, the closer it gets.')) : null,
      landed >= 30 ? h('div', { class: 'row' }, tellBtn('Why the balls pile up in the middle', { answer: `1 way to the edge, ${mid} ways to the middle` })) : null);
  }
  stage(view, { fov: 30, onFrame: tags }).then(s3 => { st = s3; if (!view.isConnected) return st.dispose(); const T = st.THREE; G.v = new T.Vector3(); st.scene.add(new T.HemisphereLight(0xffffff, 0xb9b3a4, 1.6)); const d = new T.DirectionalLight(0xffffff, 1.7); d.position.set(-4, 8, 12); st.scene.add(d); st.controls.minDistance = 6; st.controls.maxDistance = 90; st.controls.minAzimuthAngle = -1.2; st.controls.maxAzimuthAngle = 1.2; build(); })
    .catch(() => { view.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now.')); });
  words();
  return () => { queue = 0; if (st) st.dispose(); };
}
export { render };

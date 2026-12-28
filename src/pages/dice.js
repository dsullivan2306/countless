// Chance: two dice. Roll a dark die and a white die and add them up. Every roll drops a block on its total, and the
// blocks pile into a hill with 7 at the top. Each roll is two real rolls (core/chance.js); nothing is steered. The
// grid shows why: 6 × 6 = 36 ways for two dice to land, only one of them makes 2, and six of them make 7.
import { h, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { roll, pairsFor, diceWays } from '../core/chance.js';
import { stage } from '../three/stage.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

// the two machines in Chance, as a row of chips
const machines = which => h('div', { class: 'chips', role: 'group', 'aria-label': 'Which machine' }, [['', 'The bean machine'], ['/dice', 'Two dice']].map(([to, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(to === which), onclick: () => { location.hash = '#/chance' + to; } }, label)));

const BH = 0.24, CAP = 38, W = diceWays(), DZ = 5.2, BIG = 1.4, REST = BIG / 2, TOTALS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const NORMAL = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [1, 0, 0], 5: [-1, 0, 0], 3: [0, 0, 1], 4: [0, 0, -1] };   // opposite faces add up to 7, as on a real die
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [-1, 1], [1, -1], [1, 1]], 5: [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
function render(root) {
  const S = load(); if (S.doors && S.doors.chance) S.doors.chance.seen = true; interest(S.brain, 'chance', 1); save();
  let counts = Array(13).fill(0), held = Array(13).fill(0), total = 0, sent = 0, queue = 0, gap = 0, nextAt = 0, last = null, pick = null, ways = false, fullUp = false, flying = [], looping = false, st = null, G = {};
  const view = h('div', { class: 'stage chance-stage' }), labels = h('div', { class: 'stage-labels', 'aria-hidden': 'true' }), read = h('div', { class: 'chance-read', 'aria-live': 'polite' }), ctl = h('div', { class: 'chance-ctl' }); view.append(labels);
  root.append(h('header', { class: 'head' }, h('h1', null, 'Chance'), h('p', { class: 'lede' }, 'Roll two dice and add them up. Nobody can say what the next roll will be. So what happens with a hundred?')), machines('/dice'), h('section', { class: 'panel stagebox' }, view, ctl, read));
  const colX = t => t - 7, slot = (t, n) => [colX(t), BH / 2 + n * BH, 0];
  function tags() {
    const w = view.clientWidth, hh = view.clientHeight, v = G.v; if (!v) return; const list = [];
    for (const t of TOTALS) { list.push([[colX(t), -0.1, 1.25], String(t), 'dice-s' + (pick === t ? ' on' : '')]); if (counts[t]) list.push([[colX(t), counts[t] * BH + 0.5, 0], String(counts[t]), 'chance-n']); }
    if (last && !queue && !flying.length) list.push([[4.4, 0.7, DZ], `${last[0]} + ${last[1]} = ${last[0] + last[1]}`, 'dice-sum']);
    list.forEach(([p, text, cls], i) => { const el = labels.children[i] || labels.appendChild(h('span', null)); if (el.className !== 'stage-label ' + cls) el.className = 'stage-label ' + cls; v.set(...p).project(st.camera); if (el.textContent !== text) el.textContent = text; el.style.transform = `translate(${((v.x + 1) * w / 2).toFixed(1)}px, ${((1 - v.y) * hh / 2).toFixed(1)}px) translate(-50%, -50%)`; });
    while (labels.childElementCount > list.length) labels.lastChild.remove();
  }
  function die(dark) {
    const T = st.THREE, g = new T.Group(), body = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: dark ? '#27302e' : '#ffffff', roughness: 0.45 })), pipMat = new T.MeshStandardMaterial({ color: dark ? '#ffffff' : '#27302e', roughness: 0.6 }), pipGeo = new T.CircleGeometry(0.095, 18), Z = new T.Vector3(0, 0, 1);
    g.add(body);
    for (const [v, n] of Object.entries(NORMAL)) { const q = new T.Quaternion().setFromUnitVectors(Z, new T.Vector3(...n)); for (const [px, py] of PIPS[v]) { const pip = new T.Mesh(pipGeo, pipMat); pip.position.set(px * 0.27, py * 0.27, 0.503).applyQuaternion(q); pip.quaternion.copy(q); g.add(pip); } }
    return g;
  }
  // which way round a die sits to show v on top, turned a little so it looks thrown and not placed
  const showing = v => { const T = st.THREE; return new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (Math.random() - 0.5) * 1.1).multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(...NORMAL[v]), new T.Vector3(0, 1, 0))); };
  function build() {
    if (!st) return; const T = st.THREE; if (G.all) { st.scene.remove(G.all); G.all.traverse(x => { if (x.geometry) x.geometry.dispose(); for (const m of [].concat(x.material || [])) m.dispose(); }); }
    G.all = new T.Group(); st.scene.add(G.all); counts = Array(13).fill(0); held = Array(13).fill(0); total = sent = queue = 0; flying = []; fullUp = false; last = null;
    const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
    const floor = new T.Mesh(new T.BoxGeometry(12.4, 0.14, 3.2), mat('#c9cfcb')); floor.position.set(0, -0.07, 0.6); const table = new T.Mesh(new T.CylinderGeometry(3.1, 3.1, 0.14, 48), mat('#9cc98f')); table.position.set(0, -0.07, DZ);
    const back = new T.Mesh(new T.BoxGeometry(12.4, CAP * BH + 0.6, 0.12), mat(st.css('--surface') || '#ffffff', { roughness: 0.95 })); back.position.set(0, (CAP * BH + 0.6) / 2 - 0.14, -0.6); G.all.add(floor, table, back);
    G.dice = [die(true), die(false)]; G.dice.forEach((d, i) => { d.scale.setScalar(BIG); d.position.set(i ? 1.15 : -1.15, REST, DZ); d.quaternion.copy(showing(i ? 4 : 3)); G.all.add(d); });
    G.cap = 11 * CAP; G.blocks = new T.InstancedMesh(new T.BoxGeometry(0.84, BH * 0.86, 0.84), mat('#f7c544', { roughness: 0.4 }), G.cap); G.blocks.count = 0; G.blocks.frustumCulled = false; G.all.add(G.blocks); G.m = new T.Matrix4();
    const fovT = Math.tan(st.camera.fov * Math.PI / 360), tall = CAP * BH + 5.2, dist = Math.max(tall / 2 / fovT, 13.6 / 2 / fovT / (view.clientWidth / Math.max(1, view.clientHeight))) * 1.02, midY = CAP * BH / 2 - 1.5;
    st.camera.position.set(dist * 0.06, midY + dist * 0.5, dist * 0.87); st.controls.target.set(0, midY, 1.6); st.kick(); words();
  }
  const put = (i, p) => { G.m.makeTranslation(p[0], p[1], p[2]); G.blocks.setMatrixAt(i, G.m); };
  function send(now, slow) {
    const a = roll(), b = roll(), t = a + b; if (held[t] >= CAP) { fullUp = true; queue = 0; return words(); }
    const ends = [showing(a), showing(b)], wait = slow && !reduced() ? 640 : 0; last = [a, b];
    if (wait) { const T = st.THREE, axes = [0, 1].map(() => new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()), q = new T.Quaternion(); sfx.turn();
      st.tween(wait, (e, u) => G.dice.forEach((d, i) => { d.quaternion.copy(ends[i]).multiply(q.setFromAxisAngle(axes[i], (1 - e) * Math.PI * 5)); d.position.y = REST + 1.7 * Math.sin(Math.PI * u); })); }
    else G.dice.forEach((d, i) => { d.quaternion.copy(ends[i]); d.position.y = REST; });
    const blk = { i: sent++, t, from: [0, 1.4, DZ], end: slot(t, held[t]++), t0: now + wait, ms: slow ? 460 : 170 }; G.blocks.count = sent;
    if (reduced()) { put(blk.i, blk.end); land(blk); } else { put(blk.i, [0, -50, 0]); flying.push(blk); }
  }
  function land(blk) { counts[blk.t]++; total++; if (total % (queue > 20 ? 6 : 1) === 0) sfx.tick(blk.t); }
  function loop() {
    if (looping) return; looping = true;
    st.animate(t => {
      if (!view.isConnected) return false; let changed = false;
      while (queue > 0 && t >= nextAt && !fullUp) { const slow = queue === 1 && !flying.length; send(t, slow); queue--; nextAt = t + (slow ? 0 : gap); changed = true; }
      flying = flying.filter(k => {
        const u = (t - k.t0) / k.ms; if (u < 0) return true;
        if (u >= 1) { put(k.i, k.end); land(k); changed = true; return false; }
        const e = u * u * (3 - 2 * u); put(k.i, [k.from[0] + (k.end[0] - k.from[0]) * e, k.from[1] + (k.end[1] - k.from[1]) * e + 1.6 * Math.sin(Math.PI * u), k.from[2] + (k.end[2] - k.from[2]) * e]); return true;
      });
      G.blocks.instanceMatrix.needsUpdate = true; if (changed) words();
      if (!queue && !flying.length) { looping = false; words(); st.kick(); return false; }
    });
  }
  function go(n) { if (!st || fullUp) return; queue += n; gap = n >= 100 ? 30 : 95; nextAt = 0; sfx.tap(); loop(); }
  const face = (n, dark) => h('span', { class: 'die-face' + (dark ? ' dark' : '') }, String(n));
  function grid() {
    return h('table', { class: 'dice-grid' }, h('tbody', null, h('tr', null, h('th', null), [1, 2, 3, 4, 5, 6].map(b => h('th', null, face(b, false)))),
      [1, 2, 3, 4, 5, 6].map(a => h('tr', null, h('th', null, face(a, true)), [1, 2, 3, 4, 5, 6].map(b => h('td', null, h('button', { type: 'button', class: 'dice-cell' + (pick === a + b ? ' on' : ''), 'aria-pressed': String(pick === a + b), 'aria-label': `Dark ${a} and white ${b} make ${a + b}`, onclick: () => { pick = pick === a + b ? null : a + b; sfx.tap(); st && st.kick(); words(); } }, String(a + b))))))));
  }
  function words() {
    const most = Math.max(...counts), top = counts.indexOf(most), busy = queue > 0 || flying.length > 0;
    const chip = (on, label, f) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: f }, label);
    if (ctl.dataset.for !== `${ways}|${fullUp}`) { ctl.dataset.for = `${ways}|${fullUp}`; clear(ctl).append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', disabled: fullUp, onclick: () => go(1) }, 'Roll'), h('button', { type: 'button', disabled: fullUp, onclick: () => go(10) }, 'Roll 10 times'), h('button', { type: 'button', disabled: fullUp, onclick: () => go(100) }, 'Roll 100 times'), h('button', { type: 'button', class: 'quiet', onclick: () => { sfx.tap(); build(); } }, 'Clear it'), chip(ways, 'Show the ways', () => { ways = !ways; if (!ways) pick = null; sfx.tap(); st && st.kick(); words(); }))); }
    const ps = pick ? pairsFor(pick) : [];
    clear(read).append(h('p', { class: 'chance-total' }, rich(`${fmt(total)} ${total === 1 ? 'roll' : 'rolls'}`)),
      fullUp ? h('p', null, 'One stack has reached the top. Clear it to go again.') : null,
      total === 0 ? h('p', null, 'Which total do you think will come up most? Say your guess out loud, then roll.') : total < 30 ? h('p', null, rich('One roll can be anything from 2 to 12. Keep going and watch the shape the blocks make.'))
        : h('p', null, rich(`${top === 7 ? '7 comes up most.' : 'Chance can surprise you. Keep rolling and watch 7 catch up.'} There is only 1 way to roll a 2: a 1 and a 1. But there are 6 different ways to roll a 7.`)),
      ways ? [h('p', null, rich('Down the side is what the dark die shows, and along the top is the white one. Each square is one way the two can land, with its total. 6 × 6 = 36 ways altogether. Tap any total.')), grid(),
        pick ? h('p', { class: 'motion-big' }, rich(`${pick} can be made ${ps.length} ${ps.length === 1 ? 'way' : 'ways'}: ${ps.map(([a, b]) => `${a} + ${b}`).join(', ')}.`)) : null,
        pick === 7 ? h('p', null, 'That\'s more ways than any other total. So 7 turns up most often, even though every square in the grid is just as likely as any other.') : pick ? h('p', null, rich('A dark 1 with a white 6 is a different way from a dark 6 with a white 1. That\'s why the two dice have different colors.')) : null] : null,
      total >= 50 && !busy ? h('div', { class: 'solids-table' }, h('table', null, h('tbody', null, h('tr', null, h('th', null, 'Total'), TOTALS.map(t => h('td', null, String(t)))),
        h('tr', null, h('th', null, 'Ways to make it'), TOTALS.map(t => h('td', null, String(W[t])))), h('tr', null, h('th', null, `So out of ${fmt(total)}, about`), TOTALS.map(t => h('td', null, String(Math.round(total * W[t] / 36))))), h('tr', null, h('th', null, 'What you got'), TOTALS.map(t => h('td', null, h('b', null, String(counts[t]))))))),
        h('p', { class: 'fine' }, 'Chance never matches exactly. The more you roll, the closer it gets.')) : null,
      total >= 30 ? h('div', { class: 'row' }, tellBtn('Why 7 comes up most with two dice', { answer: '6 ways out of 36: more than any other total' })) : null);
  }
  stage(view, { fov: 30, onFrame: tags }).then(s3 => { st = s3; if (!view.isConnected) return st.dispose(); const T = st.THREE; G.v = new T.Vector3(); st.scene.add(new T.HemisphereLight(0xffffff, 0xb9b3a4, 1.6)); const d = new T.DirectionalLight(0xffffff, 1.7); d.position.set(-4, 10, 12); st.scene.add(d); st.controls.minDistance = 6; st.controls.maxDistance = 90; st.controls.maxPolarAngle = Math.PI / 2; st.controls.minAzimuthAngle = -1.2; st.controls.maxAzimuthAngle = 1.2; build(); })
    .catch(() => { view.append(h('p', { class: 'stage-sorry' }, 'This screen can\'t draw in 3D just now.')); });
  words();
  return () => { queue = 0; if (st) st.dispose(); };
}
export { render, machines };

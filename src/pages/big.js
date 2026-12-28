// Big and Small: one picture he can make ten times bigger or ten times smaller, as often as he likes: 42 jumps from
// the inside of an atom to everything we can see. It is always looking at the same spot, the tip of his own finger.
// Everything is drawn at its real size for the picture (core/scale.js has the sizes); the only cheat is that a
// far-off thing too small to see is given a dot, so there's something to point at. The numbers are the lesson:
// every jump out adds a zero, and every jump in cuts into ten more pieces.
import { h, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save } from '../core/store.js';
import { fmt } from '../core/numbers.js';
import { KMIN, KMAX, UNIT, tens, THINGS, PLANETS, seen, line, LY, EARTH, EARTH_AT, SUN_AT, MOON_AWAY, GROUND, KID } from '../core/scale.js';
import { interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const YOU = '#2a63cf', NAIL = '#9dbcf2', CELL = '#5f90e8', CELL2 = '#4f80da', CORE = '#3b68c4';
const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// Going in, the fingertip is dead centre. Looking out at the world the middle of the picture rides a little above it
// (so the ground isn't half the picture), and comes back to centre by the time the whole solar system is in view.
const lift = z => 0.28 * clamp(z + 0.5, 0, 1) * clamp((12 - z) / 3, 0, 1);
// where the label for a ring goes: the top of it
const BY = Object.fromEntries(THINGS.map(t => [t.id, t]));
const TAG = { lightyear: [SUN_AT[0], SUN_AT[1] + LY], universe: [0, 4.1e26], planets: [SUN_AT[0], SUN_AT[1] + PLANETS[7][1]], you: [-0.42 * KID, GROUND + KID * 1.08], hand: [-0.09, 0.05], nail: [-0.008, 0.008], field: [-30, GROUND + 6], bus: [8.5, GROUND + 3.3], galaxy: [BY.galaxy.at[0], BY.galaxy.at[1] + BY.galaxy.size * 0.2], hair: [0, 1.75e-4], bacterium: [3.2e-6, -2.0e-6], dna: [0, 1.7e-9] };
// a sketch of a spiral galaxy: dots along two arms and a bright middle (the same every time)
const ARMS = (() => { let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, out = []; for (let i = 0; i < 1100; i++) { const core = i % 4 === 0, t = r(), rad = core ? 0.09 * Math.sqrt(r()) : 0.06 + 0.44 * t, a = core ? r() * 6.283 : (i % 2) * Math.PI + t * 7.4 + (r() - 0.5) * 0.55; out.push([rad * Math.cos(a), rad * Math.sin(a) * 0.55]); } return out; })();

function render(root) {
  const S = load(); if (S.doors && S.doors.big) S.doors.big.seen = true; interest(S.brain, 'numbers', 1); save();
  let z = 1, shown = null, flying = 0, raf = 0, been = new Set([1]), alive = true;
  const canvas = h('canvas', { 'aria-hidden': 'true' }), view = h('div', { class: 'stage big-stage' }, canvas), read = h('div', { class: 'motion-read big-read', 'aria-live': 'polite' }), ctx = canvas.getContext('2d');
  const slider = h('input', { type: 'range', min: String(KMIN), max: String(KMAX), step: '0.01', value: String(z), 'aria-label': 'How big the picture is', oninput: () => { stop(); z = Number(slider.value); change(); } });
  const flyOut = h('button', { type: 'button', onclick: () => fly(1) }, 'Fly all the way out'), flyIn = h('button', { type: 'button', onclick: () => fly(-1) }, 'Fly all the way in');
  root.append(h('header', { class: 'head' }, h('h1', null, 'Big and Small'), h('p', { class: 'lede' }, 'One picture, looking at the tip of your finger. Make it 10 times bigger or 10 times smaller, as many times as you like.')),
    h('section', { class: 'panel stagebox' }, view, h('div', { class: 'row big-row' }, h('button', { type: 'button', class: 'primary big', onclick: () => jump(-1) }, '10 times smaller'), h('button', { type: 'button', class: 'primary big', onclick: () => jump(1) }, '10 times bigger'), h('button', { type: 'button', class: 'quiet', onclick: () => { stop(); glide(1, 900); } }, 'Back to me')),
      h('div', { class: 'big-slide' }, h('span', null, 'small'), slider, h('span', null, 'big')), h('div', { class: 'row' }, flyIn, flyOut), read));

  // ----- moving -----
  function stop() { flying = 0; cancelAnimationFrame(raf); flyOut.textContent = 'Fly all the way out'; flyIn.textContent = 'Fly all the way in'; }
  function glide(to, ms) {
    to = clamp(to, KMIN, KMAX); const from = z, t0 = performance.now(); cancelAnimationFrame(raf);
    if (reduced()) { z = to; return change(); }
    const step = t => { const u = Math.min(1, (t - t0) / ms), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; z = from + (to - from) * e; change(); if (u < 1 && alive) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function jump(d) { stop(); sfx.tap(); glide(Math.round(z) + d, 1000); }
  function fly(d) {
    if (flying === d) return stop(); stop(); flying = d; (d > 0 ? flyOut : flyIn).textContent = 'Stop here'; sfx.tap(); let last = performance.now();
    const step = t => { if (!alive || flying !== d) return; z = clamp(z + d * (t - last) / 1000 * (reduced() ? 3 : 0.85), KMIN, KMAX); last = t; change(); if (z <= KMIN || z >= KMAX) return stop(); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function change() { slider.value = String(z); const k = Math.round(z); if (k !== shown) { if (shown !== null) sfx.tick(k); shown = k; been.add(k); words(k); } draw(); }

  // ----- the picture -----
  function draw() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(view.clientWidth * dpr), H = Math.round(view.clientHeight * dpr); if (!W || !H) return;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const tall = 10 ** z, s = H / tall, cx = W / 2, cy = H / 2, oy = lift(z) * tall, X = x => cx + x * s, Y = y => cy - (y - oy) * s, far = Math.hypot(W, H), BIG = 24000 * dpr, c = ctx, wide = tall * Math.max(1, W / H);
    const out = clamp((z - 4.3) / 1.7, 0, 1);
    c.setTransform(1, 0, 0, 1, 0, 0); c.setLineDash([]); c.globalAlpha = 1; c.fillStyle = mix('#cfe4f7', '#0a0f1c', out); c.fillRect(0, 0, W, H);
    // a filled circle of any size: once it's too big to draw as a circle, its edge is a straight line
    const disc = (p, r, fill) => {
      const rp = r * s; if (rp < 0.35) return; c.fillStyle = fill;
      if (rp <= BIG) { if (Math.hypot(X(p[0]) - cx, Y(p[1]) - cy) - rp > far) return; c.beginPath(); c.arc(X(p[0]), Y(p[1]), rp, 0, 6.2832); return c.fill(); }
      const qy = p[1] - oy, d = Math.hypot(p[0], qy); if (d < r && (r - d) * s > far) return c.fillRect(0, 0, W, H); if (d > r && (d - r) * s > far) return;
      const nx = -p[0] / d, ny = -qy / d, bx = X(p[0] + nx * r), by = Y(p[1] + ny * r), tx = -ny, ty = -nx, L = far * 2;   // the edge nearest the fingertip, and the way along it (screen y runs down)
      c.beginPath(); c.moveTo(bx + tx * L, by + ty * L); c.lineTo(bx - tx * L, by - ty * L); c.lineTo(bx - tx * L - nx * L, by - ty * L + ny * L); c.lineTo(bx + tx * L - nx * L, by + ty * L + ny * L); c.closePath(); c.fill();
    };
    const ring = (p, r, stroke, lw = 1.2, dash) => { const rp = r * s; if (rp < 3 || rp > BIG || Math.abs(Math.hypot(X(p[0]) - cx, Y(p[1]) - cy) - rp) > far) return; c.strokeStyle = stroke; c.lineWidth = lw * dpr; c.setLineDash(dash ? dash.map(v => v * dpr) : []); c.beginPath(); c.arc(X(p[0]), Y(p[1]), rp, 0, 6.2832); c.stroke(); c.setLineDash([]); };
    const dot = (p, r, fill, min = 2) => { const x = X(p[0]), y = Y(p[1]), rp = Math.max(min * dpr, r * s); if (x < -rp || y < -rp || x > W + rp || y > H + rp || rp > BIG) return; c.fillStyle = fill; c.beginPath(); c.arc(x, y, rp, 0, 6.2832); c.fill(); };
    const box = (x, y, w, hh, r, fill) => { const px = X(x), py = Y(y + hh), pw = w * s, ph = hh * s; if (pw < 0.5 || ph < 0.5) return; c.fillStyle = fill; c.beginPath(); c.roundRect(px, py, pw, ph, Math.min(r * s, pw / 2, ph / 2)); c.fill(); };
    const poly = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.closePath(); c.fill(); };
    const glow = (p, r, rgb, a) => { const x = X(p[0]), y = Y(p[1]), rp = Math.max(2.5 * dpr, r * s); if (rp > 4e5) { c.fillStyle = `rgba(${rgb},${a * 0.5})`; return c.fillRect(0, 0, W, H); } if (Math.hypot(x - cx, y - cy) - rp > far) return; const g = c.createRadialGradient(x, y, 0, x, y, rp); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - rp, y - rp, rp * 2, rp * 2); };
    const vis = (span, lo = 0.002, hi = 400) => span >= tall * lo && span <= tall * hi;

    // ----- out in space -----
    if (z > 24) ring([0, 0], 4.4e26, 'rgba(255,255,255,.55)', 1.4, [6, 6]);
    if (z > 20.5) glow(BY.andromeda.at, 1.1e21, '214,222,255', 0.9);
    if (z > 17.5) { const g = BY.galaxy, d = g.size * s; glow(g.at, g.size * 0.16, '255,236,190', 0.85); if (d > 26 * dpr) { c.fillStyle = `rgba(255,255,255,${clamp(d / (260 * dpr), 0.25, 0.75)})`; const r = Math.max(1, 0.9 * dpr); for (const [ax, ay] of ARMS) { const x = X(g.at[0] + ax * g.size), y = Y(g.at[1] + ay * g.size); if (x > 0 && y > 0 && x < W && y < H) c.fillRect(x, y, r, r); } } }
    if (z > 14.5) ring(SUN_AT, LY, 'rgba(255,255,255,.4)', 1.2, [5, 6]);
    for (const id of ['orion', 'vega', 'sirius', 'proxima', 'voyager']) if (vis(BY[id].span, 0.05, 30)) dot(BY[id].at, 0, id === 'orion' ? '#f2a7c3' : id === 'voyager' ? '#9fe0b5' : '#ffffff', id === 'voyager' ? 2 : 2.4);
    if (z > 8.5) { PLANETS.forEach(([name, away, size], i) => { ring(SUN_AT, away, 'rgba(255,255,255,.28)', 1); if (name !== 'Earth' && vis(away, 0.03, 40)) dot([SUN_AT[0] + away * Math.cos(i * 2.4 + 1), SUN_AT[1] + away * Math.sin(i * 2.4 + 1)], size / 2, ['#b9b3a4', '#e8cf9a', '', '#d9765a', '#e2c08f', '#e9d7a5', '#a8dde0', '#6f8fe8'][i], 1.8); }); }
    if (z > 7) { glow(SUN_AT, 1.3927e9 * 1.6, '255,214,90', 0.55); dot(SUN_AT, 1.3927e9 / 2, '#ffd65a', vis(BY.sun.span, 0.02, 60) ? 2.6 : 0); }
    if (z > 5.5) { ring(EARTH_AT, MOON_AWAY, 'rgba(255,255,255,.22)', 1); dot(BY.moon.at, BY.moon.size / 2, '#c9c9c4', vis(MOON_AWAY, 0.03, 40) ? 1.8 : 0); }
    // ----- the Earth, and what stands on it -----
    if (z > 3.2) disc(EARTH_AT, EARTH / 2 + 1e5, `rgba(150,196,255,${0.32 * clamp((z - 3.2) / 1.2, 0, 1)})`);
    disc(EARTH_AT, EARTH / 2, z < 3.4 ? '#8fc48a' : z > 5.8 ? '#3b79cc' : mix('#8fc48a', '#3b79cc', (z - 3.4) / 2.4));
    if (z > 5.2 && z < 11.5) dot(EARTH_AT, 0, '#3b79cc', 1.8);
    if (vis(4e5, 0.05, 30)) dot(BY.station.at, 0, '#ffffff', 2);
    if (vis(11000, 0.05, 30)) dot(BY.plane.at, 0, '#ffffff', 2);
    const G = GROUND;
    if (vis(8849, 0.004, 60)) { poly([[1500, G], [5200, G + 4200], [6500, G + 3900], [9000, G + 8849], [11500, G + 5200], [13000, G + 5800], [18000, G]], '#7d8b99'); poly([[8250, G + 7500], [9000, G + 8849], [9800, G + 7400], [9200, G + 7800], [8800, G + 7300]], '#ffffff'); }
    if (vis(828, 0.004, 60)) poly([[490, G], [550, G], [532, G + 500], [524, G + 700], [520, G + 828], [516, G + 700], [508, G + 500]], '#8a97a6');
    if (vis(110, 0.004, 60)) { box(-54.86, G - 0.5, 109.72, 0.5, 0.1, '#5fa35b'); for (const gx of [-54.86, 54.3]) box(gx, G, 0.5, 9.1, 0.1, '#f2f4f2'); }
    if (vis(12, 0.004, 60)) { box(2.5, G + 0.45, 12, 2.75, 0.45, '#f2b233'); box(3.3, G + 2.0, 9.6, 0.8, 0.15, '#eaf3fb'); box(13.3, G + 1.7, 0.9, 1.1, 0.15, '#eaf3fb'); for (const wx of [4.6, 12.3]) dot([wx, G + 0.5], 0.5, '#27302e', 0); }
    // ----- him, his hand, and inside it -----
    const K = KID, bx = -0.42 * K;
    if (wide < 0.0042) { c.fillStyle = YOU; c.fillRect(0, 0, W, H); }
    else if (vis(K, 0.0012, 400)) {
      box(bx - 0.115 * K, G, 0.1 * K, 0.44 * K, 0.04 * K, YOU); box(bx + 0.015 * K, G, 0.1 * K, 0.44 * K, 0.04 * K, YOU); box(bx - 0.14 * K, G + 0.40 * K, 0.28 * K, 0.42 * K, 0.07 * K, YOU); dot([bx, G + 0.915 * K], 0.085 * K, YOU, 0);
      c.strokeStyle = YOU; c.lineWidth = Math.max(0.6, 0.045 * K * s); c.beginPath(); c.moveTo(X(bx + 0.08 * K), Y(G + 0.755 * K)); c.lineTo(X(-0.11), Y(-0.004)); c.stroke();
      box(-0.132, -0.04, 0.07, 0.07, 0.022, YOU); box(-0.104, 0.02, 0.03, 0.03, 0.012, YOU); box(-0.07, -0.008, 0.073, 0.016, 0.008, YOU); box(-0.0125, -0.0045, 0.009, 0.009, 0.002, NAIL);
    }
    if (wide < 0.0042 && vis(0.009, 0.002, 60)) box(-0.0125, -0.0045, 0.009, 0.009, 0.002, NAIL);
    if (vis(5e-4, 0.004, 40)) { const [sx, sy] = BY.sand.at; poly([[-1, 0.2], [-0.55, 0.9], [0.3, 1], [0.95, 0.45], [0.8, -0.5], [0.1, -1], [-0.7, -0.7]].map(([x, y]) => [sx + x * 2.5e-4, sy + y * 2.5e-4]), '#ead9ae'); }
    if (vis(8e-5, 0.004, 60)) { const a = 0.2, L = Math.min(0.03, wide * 3), [hx, hy] = BY.hair.at; c.strokeStyle = '#16233f'; c.lineWidth = 8e-5 * s; c.beginPath(); c.moveTo(X(hx - L * Math.cos(a)), Y(hy - L * Math.sin(a))); c.lineTo(X(hx + L * Math.cos(a)), Y(hy + L * Math.sin(a))); c.stroke(); }
    const cs = 3e-5 * s, [c0x, c0y] = BY.cell.at;
    if (cs > far * 3) { c.fillStyle = CELL; c.fillRect(0, 0, W, H); }
    else if (cs >= 9 * dpr) { c.globalAlpha = clamp((cs / dpr - 9) / 26, 0, 1); const R = 3e-5 / Math.sqrt(3), dx = 3e-5, dy = 1.5 * R;   // a patch of cells round the spot, packed like a honeycomb
      for (let q = -9; q <= 9; q++) for (let r2 = -9; r2 <= 9; r2++) { if (Math.abs(q + r2 / 2) > 9) continue; const mx = c0x + (q + r2 / 2) * dx, my = c0y + r2 * dy, px = X(mx), py = Y(my); if (px < -cs || py < -cs || px > W + cs || py > H + cs) continue; c.fillStyle = (q - r2) % 3 === 0 ? CELL : CELL2; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, x = px + R * 0.965 * s * Math.cos(a), y = py + R * 0.965 * s * Math.sin(a); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.fill(); }
      c.globalAlpha = 1; }
    if (cs >= 30 * dpr) disc(BY.cell.at, 4e-6, CORE);
    if (vis(2e-6, 0.004, 40)) { const [px, py] = BY.bacterium.at, a = -0.45, L = 0.6e-6; c.strokeStyle = '#86cf8a'; c.lineCap = 'round'; c.lineWidth = Math.max(1, 0.8e-6 * s); c.beginPath(); c.moveTo(X(px - L * Math.cos(a)), Y(py - L * Math.sin(a))); c.lineTo(X(px + L * Math.cos(a)), Y(py + L * Math.sin(a))); c.stroke(); c.lineCap = 'butt'; }
    if (vis(1e-7, 0.006, 40)) { const [vx, vy] = BY.virus.at, r = 4e-8; c.strokeStyle = '#f08a97'; c.lineWidth = Math.max(1, 6e-9 * s); for (let i = 0; i < 14; i++) { const a = i * 6.2832 / 14; c.beginPath(); c.moveTo(X(vx + r * Math.cos(a)), Y(vy + r * Math.sin(a))); c.lineTo(X(vx + r * 1.28 * Math.cos(a)), Y(vy + r * 1.28 * Math.sin(a))); c.stroke(); } dot([vx, vy], r, '#e2596b', 0); }
    if (vis(2e-9, 0.006, 30)) { const a = 0.14, ca = Math.cos(a), sa = Math.sin(a), [d0x, d0y] = BY.dna.at, pitch = 3.4e-9, half = Math.min(wide * 1.5, pitch * 260), n = Math.min(900, Math.ceil(half * 2 / pitch * 22)), at = (u, v) => [X(d0x + u * ca - v * sa), Y(d0y + u * sa + v * ca)], lw = Math.max(1, 2.6e-10 * s);
      if (pitch / 10 * s > 3 * dpr) { c.strokeStyle = '#bcd0f5'; c.lineWidth = lw * 0.7; for (let u = -Math.ceil(half / 3.4e-10) * 3.4e-10; u <= half; u += 3.4e-10) { const v = 0.92e-9 * Math.sin(u / pitch * 6.2832); c.beginPath(); c.moveTo(...at(u, v)); c.lineTo(...at(u, -v)); c.stroke(); } }
      for (const [sgn, col] of [[1, '#ffffff'], [-1, '#f7c544']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= n; i++) { const u = -half + i * half * 2 / n, p = at(u, sgn * 1e-9 * Math.sin(u / pitch * 6.2832)); if (i) c.lineTo(...p); else c.moveTo(...p); } c.stroke(); } }
    if (z < -10.2) { c.fillStyle = `rgba(16,22,44,${clamp((-10.2 - z) / 0.6, 0, 1)})`; c.fillRect(0, 0, W, H); }   // inside the atom: empty space
    else if (vis(1.5e-10, 0.004, 3e5)) { for (let i = 0; i < 6; i++) glow([1.54e-10 * Math.cos(i * 1.047 + 0.3), 1.54e-10 * Math.sin(i * 1.047 + 0.3)], 0.75e-10, '255,255,255', 0.28); glow([0, 0], 0.75e-10, '247,197,68', 0.6); }
    if (vis(5.5e-15, 0.004, 60)) { const r = 0.85e-15; for (let i = 0; i < 5; i++) dot([2.2e-15 * Math.cos(i * 1.257 + 0.5), 2.2e-15 * Math.sin(i * 1.257 + 0.5)], r, i % 2 ? '#7d8791' : '#b84a5a', 0); for (let i = 0; i < 6; i++) dot([1.7e-15 * Math.cos(i * 1.047), 1.7e-15 * Math.sin(i * 1.047)], r, i % 2 ? '#e2596b' : '#aab3bd', 0); dot([0, 0], r, '#f06b7d', 0); }

    // ----- the little square: what the picture will show after "10 times smaller" -----
    const q = H / 10, qy = Y(lift(z - 1) * tall / 10) - q / 2; c.lineWidth = 3 * dpr; c.strokeStyle = 'rgba(0,0,0,.28)'; c.strokeRect(cx - q / 2, qy, q, q); c.lineWidth = 1.4 * dpr; c.strokeStyle = 'rgba(255,255,255,.95)'; c.strokeRect(cx - q / 2, qy, q, q);

    // ----- names -----
    c.font = `600 ${13 * dpr}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; c.textBaseline = 'middle'; const placed = [];
    for (const t of seen(tall).reverse()) {
      const p = TAG[t.id] || [t.at[0], t.at[1] + (t.dot || t.ring ? 0 : t.size / 2)]; let x = X(p[0]), y = Y(p[1]) - 18 * dpr; if (x < -30 || x > W + 30 || y > H + 30 || (y < -40 && (t.dot || t.ring || Y(t.at[1] - t.size / 2) < 30))) continue;   // a tall thing whose top is out of the picture keeps its name at the top edge
      const tw = c.measureText(t.name).width + 22 * dpr, th = 24 * dpr; x = clamp(x - tw / 2, 6 * dpr, W - tw - 6 * dpr); y = clamp(y - th / 2, 6 * dpr, H - th - 6 * dpr);
      let tries = 0; while (tries < 5 && placed.some(r => x < r[0] + r[2] + 4 && x + tw + 4 > r[0] && y < r[1] + r[3] + 3 && y + th + 3 > r[1])) { y += th + 4 * dpr; tries++; } if (tries >= 5 || y > H - th) continue; placed.push([x, y, tw, th]);
      c.globalAlpha = clamp(Math.min(Math.log10(t.span / tall / 0.045) * 4, Math.log10(tall * 2.5 / t.span) * 6), 0, 1); c.fillStyle = 'rgba(255,255,255,.94)'; c.beginPath(); c.roundRect(x, y, tw, th, th / 2); c.fill(); c.fillStyle = '#1a2220'; c.fillText(t.name, x + 11 * dpr, y + th / 2 + dpr); c.globalAlpha = 1;
    }
  }

  // ----- the words -----
  function words(k) {
    const tall = 10 ** k, here = seen(tall), n = Math.abs(k), size = k === 0 ? '1 meter' : k > 0 ? `${fmt(10n ** BigInt(k))} meters` : `${tens(k)} of a meter`;
    clear(read).append(h('p', { class: 'big-size' }, 'Top to bottom, this picture is ', h('b', null, size), '.'),
      h('p', null, k === 0 ? 'One meter is about one big step.' : k === 1 ? 'That\'s one jump of 10 times bigger than 1 meter.' : k > 0 ? rich(`That's ${tens(k)} meters: a 1 with ${k} zeros. It is ${k} jumps of 10 times bigger than 1 meter.`) : rich(`Cut 1 meter into ${fmt(10n ** BigInt(n))} equal pieces, and this is one piece. It is ${n} ${n === 1 ? 'jump' : 'jumps'} of 10 times smaller than 1 meter.${UNIT[k] ? ` People call it ${UNIT[k]}.` : ''}`)),
      k > 0 && UNIT[k] ? h('p', null, `People call it ${UNIT[k]}.`) : null,
      here.length ? here.map(t => h('p', { class: 'big-thing' }, rich(line(t)))) : h('p', null, k < -10 ? 'Nothing new at this size. You are inside the atom now, between its edge and its middle, and there is only empty space here. Keep going.' : k < 0 ? 'Nothing new at this size. Keep going.' : 'Nothing new at this size. Space is mostly empty. Keep going.'),
      k === KMIN ? h('p', null, 'This is as small as the picture goes. A proton has even smaller things inside it, called quarks, and nobody has ever been able to measure how big a quark is.') : k === KMAX ? h('p', null, rich('This is as big as the picture goes: 42 jumps of ten from the inside of a proton.')) : null,
      h('p', { class: 'fine' }, k >= 6 ? 'The planets and stars are drawn the right distance away, but not in the right direction, and the ones too small to see are given a dot.' : 'The little square in the middle is what you\'ll see after "10 times smaller".'),
      been.size >= 8 ? h('div', { class: 'row' }, tellBtn('How many jumps of ten from 1 meter to the whole Earth', { answer: '7 jumps: 10 million meters. The Earth is about 13 million meters across.' })) : null);
  }
  // pinch, or roll a mouse wheel, to go in and out smoothly
  const fingers = new Map(); let pinch = null;
  view.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { stop(); const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z }; } });
  view.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (pinch && fingers.size === 2) { const [a, b] = [...fingers.values()]; z = clamp(pinch.z - Math.log10((Math.hypot(a[0] - b[0], a[1] - b[1]) || 1) / pinch.d), KMIN, KMAX); change(); } });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) view.addEventListener(ev, e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; });
  view.addEventListener('wheel', e => { e.preventDefault(); stop(); z = clamp(z + e.deltaY * 0.0022, KMIN, KMAX); change(); }, { passive: false });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => requestAnimationFrame(() => alive && draw())) : null; if (ro) ro.observe(view);
  change();
  return () => { alive = false; stop(); if (ro) ro.disconnect(); };
}
export { render };

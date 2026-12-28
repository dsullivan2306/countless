// Living dots: a number as that many dots you can play with. They flow from one arrangement to the next instead
// of jumping, scatter when a finger comes near, and can be dropped to fall and pile up: on Earth, on the Moon
// (which pulls about 6 times more gently), or floating where nothing pulls at all.
// It only works while something is moving; once the dots settle it stops and costs nothing.
import { h, reduced } from './dom.js';

const PULL = { earth: 2400, moon: 400, float: 0 };
function livingDots(n) {
  const cv = document.createElement('canvas'), wrap = h('div', { class: 'dots-live' }, cv), c = cv.getContext('2d');
  const P = Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, left: false, wait: 0 }));
  let W = 600, H = 280, R = 8, rows = 1, mode = 'line', pull = PULL.earth, raf = 0, last = 0, finger = null, calm = 0, ink = '#000', tint = '#00f', sized = false;
  cv.setAttribute('role', 'img');

  function targets(snap) {
    const cols = Math.floor(n / rows), left = n - rows * cols, across = cols + (left ? 1 : 0), cell = Math.min((W - 28) / across, (H - 28) / rows, 34);
    const ox = (W - across * cell) / 2, oy = (H - rows * cell) / 2; R = Math.max(1.2, cell * 0.36);
    P.forEach((p, i) => {
      const main = i < rows * cols, x = main ? i % cols : cols, y = main ? Math.floor(i / cols) : i - rows * cols;
      p.tx = ox + (x + 0.5) * cell; p.ty = oy + (y + 0.5) * cell; p.left = !main; p.wait = snap ? 0 : Math.min(0.3, (x + y) * 0.01);
      if (snap) { p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; }
    });
    cv.setAttribute('aria-label', `${n} dots in ${rows} ${rows === 1 ? 'row' : 'rows'}${left ? `, with ${left} left over` : ''}`);
  }
  function size() {
    const w = wrap.clientWidth; if (!w || (sized && w === W)) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), first = !sized; W = w; H = Math.round(Math.min(320, Math.max(190, w * 0.4))); sized = true;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mode === 'line') targets(first); else for (const p of P) { p.x = Math.min(W - R, Math.max(R, p.x)); p.y = Math.min(H - R, p.y); }
    wake();
  }
  function step(dt) {
    let moving = 0;
    for (const p of P) {
      if (finger) { const dx = p.x - finger.x, dy = p.y - finger.y, d = Math.hypot(dx, dy) || 1; if (d < 74) { const f = (74 - d) * (mode === 'line' ? 60 : 90); p.vx += dx / d * f * dt; p.vy += dy / d * f * dt; } }
      if (mode === 'line') {
        if (p.wait > 0) { p.wait -= dt; moving++; continue; }
        p.vx += ((p.tx - p.x) * 130 - p.vx * 19) * dt; p.vy += ((p.ty - p.y) * 130 - p.vy * 19) * dt;
        moving += Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.4 || Math.abs(p.vx) + Math.abs(p.vy) > 4 ? 1 : 0;
      } else { p.vy += pull * dt; if (!pull) { p.vx *= 0.999; p.vy *= 0.999; } }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    if (mode !== 'line') {
      const bounce = pull ? 0.45 : 0.9, D = R * 2;
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y; if (dx > D || dx < -D || dy > D || dy < -D) continue;
          const d2 = dx * dx + dy * dy; if (d2 >= D * D || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (D - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
          const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rel < 0) { const imp = rel * (1 + bounce * 0.5) / 2; a.vx += nx * imp; a.vy += ny * imp; b.vx -= nx * imp; b.vy -= ny * imp; }
        }
        for (const p of P) {
          if (p.y > H - R) { p.y = H - R; if (p.vy > 0) p.vy *= -bounce; p.vx *= pull ? 0.93 : 1; } if (p.y < R) { p.y = R; if (p.vy < 0) p.vy *= -bounce; }
          if (p.x < R) { p.x = R; if (p.vx < 0) p.vx *= -bounce; } if (p.x > W - R) { p.x = W - R; if (p.vx > 0) p.vx *= -bounce; }
        }
      }
      for (const p of P) if (Math.abs(p.vx) + Math.abs(p.vy) > (pull ? 14 : 2)) moving++;
    }
    return moving;
  }
  function draw() {
    c.clearRect(0, 0, W, H);
    for (const left of [false, true]) { c.fillStyle = left ? tint : ink; c.beginPath(); for (const p of P) if (p.left === left) { c.moveTo(p.x + R, p.y); c.arc(p.x, p.y, R, 0, 6.2832); } c.fill(); }
  }
  function frame(t) {
    raf = 0; if (!cv.isConnected) return;
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t;
    const moving = step(dt); draw();
    calm = moving || finger ? 0 : calm + 1;
    if (calm < (pull || mode === 'line' ? 20 : 100000)) raf = requestAnimationFrame(frame);
  }
  function wake() { const s = getComputedStyle(wrap); ink = s.getPropertyValue('--ink').trim() || ink; tint = s.getPropertyValue('--tint').trim() || tint; calm = 0; if (reduced() && mode === 'line') { targets(true); return draw(); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const at = e => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  cv.addEventListener('pointerdown', e => { finger = at(e); wake(); });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || finger) { finger = at(e); wake(); } });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(ev, () => { finger = null; });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => requestAnimationFrame(size)).observe(wrap); else setTimeout(size, 0);

  return {
    el: wrap,
    setRows(r) { rows = Math.max(1, r); mode = 'line'; if (sized) { targets(false); wake(); } },
    // let go: they fall (or float) from wherever they are
    drop(where) { mode = 'fall'; pull = PULL[where] ?? PULL.earth; for (const p of P) { p.vx += (Math.random() - 0.5) * (pull ? 60 : 160); p.vy += (Math.random() - 0.5) * (pull ? 20 : 160); } wake(); },
    lineUp() { mode = 'line'; targets(false); wake(); },
    falling: () => mode === 'fall',
  };
}
export { livingDots };

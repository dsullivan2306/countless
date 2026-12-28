// A 3D stage: the drawing surface, a camera he can swing round with a finger and pinch to zoom, and a loop that
// only draws when something has changed (so a still scene costs nothing). The 3D library (three.js) is fetched
// only when a 3D page is opened, so the rest of the app stays light.
let lib = null;
async function three() {
  if (!lib) { const [THREE, oc] = await Promise.all([import('three'), import('three/addons/controls/OrbitControls.js')]); lib = { THREE, OrbitControls: oc.OrbitControls }; }
  return lib;
}
// el: the box to draw in. o: { fov, shadows, onFrame() called just before each draw }
async function stage(el, o = {}) {
  const { THREE, OrbitControls } = await three();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  if (o.shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  el.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov || 36, 1, 0.1, 5000), controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.09; controls.enablePan = false; controls.rotateSpeed = 0.7;
  const anims = new Set(); let dirty = true, alive = true, raf = 0;
  const size = () => { const w = el.clientWidth, hh = el.clientHeight; if (!w || !hh || !alive) return; renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix(); dirty = true; };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => requestAnimationFrame(size)) : null; if (ro) ro.observe(el); size();
  controls.addEventListener('change', () => { dirty = true; });
  function dispose() {
    if (!alive) return; alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); controls.dispose();
    scene.traverse(x => { if (x.geometry) x.geometry.dispose(); for (const m of [].concat(x.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } });
    renderer.dispose(); renderer.domElement.remove();
  }
  const frame = t => {
    if (!alive) return; if (!el.isConnected) return dispose();
    for (const a of [...anims]) if (a(t) === false) anims.delete(a);
    controls.update();
    if (dirty || anims.size) { dirty = false; if (o.onFrame) o.onFrame(t); renderer.render(scene, camera); }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  // run fn(k) with k easing from 0 to 1 over ms, then done()
  const tween = (ms, fn, done) => { let t0 = null; anims.add(t => { if (t0 === null) t0 = t; const u = Math.min(1, (t - t0) / Math.max(1, ms)), e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; fn(e, u); if (u >= 1) { if (done) done(); return false; } }); };
  const css = name => getComputedStyle(el).getPropertyValue(name).trim();
  return { THREE, renderer, scene, camera, controls, tween, css, dispose, kick: () => { dirty = true; }, animate: f => anims.add(f), stop: f => anims.delete(f), alive: () => alive };
}
export { stage };

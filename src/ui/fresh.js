// Knowing when a newer copy of Countless is out, so an app that's left open doesn't stay old for days.
// The built script has a different name for every version, and the page names it. So the page as it is on the
// web right now says whether this copy is behind.
// When it is, the app swaps over only as he changes page: nothing half-done on the screen is lost.
// It swaps once for any one version, so a poor connection can't send it round in circles.
const NAME = /assets\/index-[\w-]+\.js/;
const named = text => (String(text || '').match(NAME) || [])[0] || null;
const running = () => { const el = document.querySelector('script[src*="assets/index-"]'); return el ? named(el.getAttribute('src')) : null; };
let newer = null, looked = 0;
// Asks the web which version is out. At most every five minutes, unless o.now. Resolves to the newer script's name, or null.
async function look(o = {}) {
  const mine = running(); if (!mine) return null;   // not a built copy (Dad's Mac while building): nothing to compare
  if (!o.now && Date.now() - looked < 5 * 60000) return newer;
  looked = Date.now();
  try { const res = await fetch(location.href.split('#')[0], { cache: 'no-store' }); if (res.ok) { const theirs = named(await res.text()); newer = theirs && theirs !== mine ? theirs : null; } } catch { /* no internet: ask again later */ }
  return newer;
}
// Loads the newer copy if there is one we haven't already tried. True if the page is about to reload.
function swap() {
  if (!newer) return false;
  try { if (sessionStorage.getItem('countless-swapped') === newer) return false; sessionStorage.setItem('countless-swapped', newer); } catch { return false; }
  location.reload(); return true;
}
export { named, look, swap };

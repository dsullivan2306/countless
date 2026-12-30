// Everything Countless remembers, kept on this iPad only (localStorage). Nothing here is ever sent anywhere:
// the only way out is Dad tapping Share on his page.
import { fresh } from '../brain/model.js';
import { todayOf, serial } from './dates.js';

const KEY = 'countless';
// For checking how a day looks: add ?at=2026-12-27T15:00 to the address and the app believes it's then.
const at = new URLSearchParams(location.search).get('at'), shift = at && !isNaN(new Date(at)) ? new Date(at).getTime() - Date.now() : 0;
const now = () => new Date(Date.now() + shift);
const dayNo = () => serial(todayOf(now()));

const blank = () => ({ v: 1, settings: { name: '', birth: null, birthTime: '', extras: [], place: null, send: false, allDoors: false, talk: true, sound: true, voice: '' }, brain: fresh(dayNo()), book: { kept: [], visited: {}, forDad: [], asked: [], rules: [], tell: [], real: [], finds: [] }, time: {}, doors: {} });
let S = null;
function load() {
  if (S) return S;
  try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); const b = blank(); S = x && x.v === 1 ? { ...b, ...x, settings: { ...b.settings, ...x.settings }, book: { ...b.book, ...x.book }, brain: { ...b.brain, ...x.brain } } : b; } catch { S = blank(); }
  return S;
}
let timer = null;
function save() { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private browsing: not remembered */ } }, 150); }
// write now, not in a moment: for when the app is being put down
function flush() { clearTimeout(timer); if (!S) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* not remembered */ } }
function forget() { const keep = load().settings; S = blank(); S.settings = keep; save(); }
// what the question machine and the ideas need to know about today and about him
const ctx = () => { const s = load().settings, n = now(); return { now: n, today: todayOf(n), birth: s.birth, birthTime: s.birthTime || null, extras: s.extras, place: s.place }; };

export { load, save, flush, forget, ctx, now, dayNo };

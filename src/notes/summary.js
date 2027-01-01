// The notes for Dad: a short plain-text summary of what the learner model says and what he's been up to.
// No birthday, no place, nothing that says where he lives. This is what Share sends, and what goes (locked)
// to Dad's Mac when sending is switched on.
import { load, dayNo } from '../core/store.js';
import { sorted, rec, level } from '../brain/model.js';
import { IDEAS } from '../brain/ideas.js';
import { fromSerial } from '../core/dates.js';
import { daysPlayed, insideLine, lastLine } from './clock.js';

const PLACES = { blocks: 'Blocks', sky: 'The sky', motion: 'Motion', solids: 'Solids', chance: 'Chance', balance: 'Balance', lock: 'Picking locks', big: 'Big and Small', codes: 'Codes', market: 'The market', sound: 'Sound and waves', round: 'Rounding', circle: 'Circles', little: 'The littlest number', shape: 'Shapes', real: 'For real', today: 'Today', ask: 'Ask', numbers: 'Numbers', n: 'Numbers', time: 'Time', wonders: 'Wonders', book: 'My book', play: 'Gear game', parts: 'Parts', money: 'Money', rules: 'Rules', words: 'Number words', explore: 'Explore' };
const iso = d => (d ? `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}` : '');
// which copy of the app wrote these notes: its made-up name, how it was opened, and when it was built
const home = () => typeof navigator !== 'undefined' && (navigator.standalone === true || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches));
const built = () => (typeof __BUILT__ === 'string' ? __BUILT__.slice(0, 16).replace('T', ' ') + ' UTC' : 'on this Mac');
const copy = S => `This copy: ${S.device || 'no name yet'}, ${home() ? 'opened from the Home Screen' : 'in a browser tab'}, made ${built()}, set up: ${S.settings.birth && S.settings.place ? 'yes' : 'not all'}`;
const minutes = S => { const out = {}; for (const [k, v] of Object.entries(S.time)) if (PLACES[k]) out[PLACES[k]] = (out[PLACES[k]] || 0) + v; return out; };
// what the newer counting adds, and from which day it has been counting (before then, a long stay that ended with the iPad asleep was lost)
const since = S => (S.from == null ? [] : [insideLine(S), `Last in each: ${lastLine(S, dayNo(), PLACES) || 'nowhere yet'}`, `Counted as he plays since ${iso(fromSerial(S.from))}. Before then a long stay could go missing, and the views inside a place were not told apart.`].filter(Boolean));
function summary() {
  const S = load(), m = S.brain, s = sorted(m), pc = id => Math.round(rec(m, id).s * 100);
  const line = ids => ids.filter(id => rec(m, id) && rec(m, id).n).map(id => `${id} ${pc(id)} (${rec(m, id).n}${rec(m, id).quick ? ', quick ' + rec(m, id).quick : ''})`).join('; ') || 'none yet';
  const top = Object.entries(S.book.visited).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([n, k]) => `${n}${k > 1 ? '×' + k : ''}`).join(' ');
  const at = n => Object.keys(IDEAS).filter(id => level(m, id) === n).join(', ') || 'none', sum = k => Object.values(m.ideas).reduce((t, r) => t + (r[k] || 0), 0), tell = S.book.tell || [], real = (S.book.real || []).filter(x => x.id !== 'born');
  const extra = [`Level 5, could teach it: ${at(5)}`, `Level 4, does it alone and it has lasted: ${at(4)}`, `Taught Dad: ${Object.keys(m.ideas).filter(id => m.ideas[id].taught).join(', ') || 'nothing yet'}`,
    `Challenged with "are you sure?": stood by a right answer ${sum('sure')} times, backed down ${sum('wobble')}`, `Chose to dig deeper: ${(m.digs || {}).n || 0} times, furthest ${(m.digs || {}).best || 0} down`,
    `Waiting to tell Dad: ${tell.filter(x => !x.told).map(x => x.what).slice(0, 8).join(' | ') || 'nothing'}. Told Dad so far: ${tell.filter(x => x.told).length}`, `Doors open: ${Object.keys(S.doors || {}).map(k => k + (S.doors[k].picked ? ' (picked the lock)' : '')).join(', ') || 'none yet'}. Number hunts: ${(S.book.finds || []).slice(0, 12).map(x => x.n).join(' ') || 'none yet'}`, `For real: ${real.slice(0, 10).map(x => `${x.id} ${x.n}${x.guess != null ? ' (guessed ' + x.guess + ')' : ''}`).join('; ') || 'nothing yet'}`];
  return [`Countless notes, ${iso(fromSerial(dayNo()))}`, `Days played in the last 14: ${daysPlayed(S, dayNo())} (answered questions on ${m.days.filter(d => d > dayNo() - 14).length}). Questions answered: ${m.turn}.`,
    `Comes easily: ${line(s.solid)}`, `Growing: ${line(s.growing)}`, `Set aside for now: ${line(s.resting)}`, `Ready next: ${s.next.join(', ') || 'none'}`,
    `Slips: ${Object.entries(m.slips).map(([k, v]) => `${k} ${v}`).join('; ') || 'none'}`, `Leaning toward: ${Object.entries(m.interest).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ') || 'nothing yet'}`,
    `Asked the machine: ${S.book.asked.slice(-20).map(a => a.q + (a.ok ? '' : ' [no answer]')).join(' | ') || 'nothing yet'}`, `Kept for Dad: ${S.book.forDad.map(x => x.q).join(' | ') || 'nothing'}`,
    `Rules he kept: ${(S.book.rules || []).slice(0, 12).map(r => r.text + (r.holds ? ' [stands]' : ' [broken]')).join(' | ') || 'none'}`,
    ...extra, `Numbers visited most: ${top || 'none yet'}`, `Minutes by place: ${Object.entries(minutes(S)).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / 60000)}`).join(', ') || 'none yet'}`, ...since(S), copy(S)].join('\n');
}
export { summary, minutes, copy, PLACES, iso };

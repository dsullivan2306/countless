// The notes for Dad: a short plain-text summary of what the learner model says and what he's been up to.
// No birthday, no place, nothing that says where he lives. This is what Share sends, and what goes (locked)
// to Dad's Mac when sending is switched on.
import { load, dayNo } from '../core/store.js';
import { sorted, rec } from '../brain/model.js';
import { fromSerial } from '../core/dates.js';

const PLACES = { today: 'Today', ask: 'Ask', numbers: 'Numbers', n: 'Numbers', time: 'Time', wonders: 'Wonders', book: 'My book', play: 'Gear game', parts: 'Parts', money: 'Money', rules: 'Rules', words: 'Number words', explore: 'Explore' };
const iso = d => (d ? `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}` : '');
const minutes = S => { const out = {}; for (const [k, v] of Object.entries(S.time)) if (PLACES[k]) out[PLACES[k]] = (out[PLACES[k]] || 0) + v; return out; };
function summary() {
  const S = load(), m = S.brain, s = sorted(m), pc = id => Math.round(rec(m, id).s * 100);
  const line = ids => ids.filter(id => rec(m, id) && rec(m, id).n).map(id => `${id} ${pc(id)} (${rec(m, id).n}${rec(m, id).quick ? ', quick ' + rec(m, id).quick : ''})`).join('; ') || 'none yet';
  const top = Object.entries(S.book.visited).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([n, k]) => `${n}${k > 1 ? '×' + k : ''}`).join(' ');
  return [`Countless notes, ${iso(fromSerial(dayNo()))}`, `Days used in the last 14: ${m.days.filter(d => d > dayNo() - 14).length}. Questions answered: ${m.turn}.`,
    `Comes easily: ${line(s.solid)}`, `Growing: ${line(s.growing)}`, `Set aside for now: ${line(s.resting)}`, `Ready next: ${s.next.join(', ') || 'none'}`,
    `Slips: ${Object.entries(m.slips).map(([k, v]) => `${k} ${v}`).join('; ') || 'none'}`, `Leaning toward: ${Object.entries(m.interest).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ') || 'nothing yet'}`,
    `Asked the machine: ${S.book.asked.slice(-20).map(a => a.q + (a.ok ? '' : ' [no answer]')).join(' | ') || 'nothing yet'}`, `Kept for Dad: ${S.book.forDad.map(x => x.q).join(' | ') || 'nothing'}`,
    `Rules he kept: ${(S.book.rules || []).slice(0, 12).map(r => r.text + (r.holds ? ' [stands]' : ' [broken]')).join(' | ') || 'none'}`,
    `Numbers visited most: ${top || 'none yet'}`, `Minutes by place: ${Object.entries(minutes(S)).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / 60000)}`).join(', ') || 'none yet'}`].join('\n');
}
export { summary, minutes, PLACES, iso };

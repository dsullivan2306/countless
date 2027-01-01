// Keeping count of where he's been, for the notes: minutes in each place, minutes in the views inside a place,
// the days he played, and the day he was last in each place. Pure: main.js does the watching and hands the time in.
//
// Why it counts as he plays (2026-12-30): minutes used to be written only as he left a page, so a long stay that
// ended with the iPad going to sleep was lost whole, and any stay counted for five minutes at most. Now a slice is
// handed in every few seconds while the app is in front and has been touched lately.

const IDLE = 3 * 60000;    // this long with no touch and he has probably walked away
const SLICE = 30000;       // no one slice counts for more than this, however long the clock says it was
const PARTS = { 'sky/earth': 'Close to the Earth', 'sky/far': 'From far away', 'sky/planets': 'All the planets', 'time/year': 'The year wheel', 'time/line': 'How long ago', 'sound/string': 'The string', 'sound/wave': 'See a note', 'sound/storm': 'The storm', 'sound/shout': 'The long shout', 'round/roll': 'Roll it', 'round/much': 'How round', 'round/world': 'Up or down', 'circle/turn': 'Turn the bike', 'circle/wheel': 'Roll a wheel', 'circle/far': 'How far can you see', 'parts/pieces': 'Pieces', 'parts/half': 'Halfway, for ever', 'parts/zoom': 'Zoom in', 'little/half': 'Halfway, for ever', 'little/zoom': 'Zoom in' };
const INSIDE = { sky: 'The sky', time: 'Time', sound: 'Sound and waves', round: 'Rounding', circle: 'Circles', parts: 'Parts', little: 'The littlest number' };
// Dad's own pages: time there is kept, but it is not a day the child played
const his = place => !!place && place !== 'dad' && place !== 'setup';

// how much of a stretch counts: nothing if he had already gone quiet before it began
const worth = (ms, quiet) => (ms > 0 && quiet < IDLE ? Math.min(ms, SLICE) : 0);

function played(S, day) {
  if (!S.days) S.days = [];
  if (!S.days.includes(day)) { S.days.push(day); S.days.sort((a, b) => a - b); if (S.days.length > 90) S.days.shift(); }
}
// add a slice of time to a place, and to the view inside it if it has one
function count(S, place, bit, ms, day) {
  if (!place || !(ms > 0)) return S;
  if (S.from == null) S.from = day;
  S.time[place] = (S.time[place] || 0) + ms;
  if (bit) { if (!S.parts) S.parts = {}; const k = place + '/' + bit; S.parts[k] = (S.parts[k] || 0) + ms; }
  if (his(place)) { if (!S.last) S.last = {}; S.last[place] = day; played(S, day); }
  return S;
}
// the days he played in the last two weeks: any day the app was used, and any day a question was answered
const daysPlayed = (S, day) => [...new Set([...(S.days || []), ...((S.brain && S.brain.days) || [])])].filter(d => d > day - 14 && d <= day).length;
const mins = ms => Math.round(ms / 60000);
// "Inside The sky: All the planets 3, Close to the Earth 1. Inside Time: The year wheel 2."
function insideLine(S) {
  const out = [];
  for (const [place, label] of Object.entries(INSIDE)) {
    const bits = Object.entries(S.parts || {}).filter(([k]) => k.startsWith(place + '/') && PARTS[k]).sort((a, b) => b[1] - a[1]);
    if (bits.length) out.push(`Inside ${label}: ${bits.map(([k, v]) => `${PARTS[k]} ${mins(v)}`).join(', ')}.`);
  }
  return out.join(' ');
}
const ago = n => (n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`);
// "Last in each: The sky today, Chance yesterday, Money 3 days ago"
function lastLine(S, day, names) {
  const seen = {};
  for (const [k, d] of Object.entries(S.last || {})) if (names[k]) seen[names[k]] = Math.max(seen[names[k]] ?? -Infinity, d);
  return Object.entries(seen).sort((a, b) => b[1] - a[1]).map(([k, d]) => `${k} ${ago(day - d)}`).join(', ');
}

export { IDLE, SLICE, PARTS, his, worth, played, count, daysPlayed, insideLine, lastLine };

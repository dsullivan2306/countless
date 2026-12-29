// Reading a setup: the settings Dad sends to an iPad, either inside a setup link he pastes once or through the
// locked mailbox from his Mac (notes/mail.js). Pure: it turns what arrived into checked settings and says in plain
// words what they are. Anything odd in it is dropped, never guessed at. Checked by tests/more.mjs.
import { validDate, short } from './dates.js';

// A day Dad adds. With a birth year it's somebody's birthday: "Grandma" or "Grandma's birthday" both become
// { name: "Grandma's birthday", who: 'Grandma', m, d, y }, and the year wheel and Today can say what she turns.
function familyDay(name, m, d, y) {
  if (!(y >= 1900 && y <= 2100)) return { name, m, d };
  const who = name.replace(/['’]s\s+birthday$/i, '').replace(/\s+birthday$/i, '').trim() || name;
  return { name: `${who}'s birthday`, who, m, d, y };
}
const day = text => { const [y, m, d] = String(text || '').split('-').map(Number); return validDate({ y, m, d }) ? { y, m, d } : null; };
// cfg: { name, birth: 'YYYY-MM-DD', time: 'HH:MM', place: { name, lat, lon }, send: true, doors: true,
//        family: [['Grandma', '1950-02-03'], ...], drop: ["Grandma's birthday", ...] }. Any part may be missing.
function readSetup(cfg) {
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return null;
  const r = { name: typeof cfg.name === 'string' && cfg.name.trim() ? cfg.name.trim().slice(0, 20) : null, birth: typeof cfg.birth === 'string' ? day(cfg.birth) : null, time: typeof cfg.time === 'string' && /^\d\d:\d\d$/.test(cfg.time) ? cfg.time : null,
    place: cfg.place && Number.isFinite(cfg.place.lat) && Number.isFinite(cfg.place.lon) && Math.abs(cfg.place.lat) <= 90 && Math.abs(cfg.place.lon) <= 180 ? { name: String(cfg.place.name || 'home').slice(0, 30), lat: cfg.place.lat, lon: cfg.place.lon } : null,
    send: cfg.send === true, doors: cfg.doors === true,
    family: (Array.isArray(cfg.family) ? cfg.family : []).map(f => { const who = Array.isArray(f) ? String(f[0] || '').trim().slice(0, 20) : '', b = Array.isArray(f) ? day(f[1]) : null; const fd = who && b ? familyDay(who, b.m, b.d, b.y) : null; return fd && fd.who ? fd : null; }).filter(Boolean).slice(0, 40),
    drop: (Array.isArray(cfg.drop) ? cfg.drop : []).filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().toLowerCase()).slice(0, 40) };
  r.lines = [r.name ? `Name: ${r.name}` : null, r.birth ? `Birthday: ${short(r.birth)}${r.time ? ' at ' + r.time : ''}` : null, r.place ? `Place for sunrise and sunset: ${r.place.name}` : null,
    r.family.length ? 'Birthdays for the year wheel: ' + r.family.map(f => `${f.who} (${short({ y: f.y, m: f.m, d: f.d })})`).join(', ') : null, r.drop.length ? `Days to take off the list: ${r.drop.join(', ')}` : null,
    r.doors ? 'Every door open' : null, r.send ? 'Notes go to Dad\'s Mac by themselves, locked so only that Mac can read them' : null].filter(Boolean);
  return r;
}
// Puts a read setup into the settings. o.fromMac: it came through the mailbox, which may never switch on the sending of notes
// (that only happens with Dad at the iPad). Returns the lines that were really applied.
function applySetup(r, st, o = {}) {
  if (!r) return [];
  if (r.name) st.name = r.name; if (r.birth) st.birth = r.birth; if (r.time && r.birth) st.birthTime = r.time; if (r.place) st.place = r.place; if (r.doors) st.allDoors = true; if (r.send && !o.fromMac) st.send = true;
  const gone = new Set([...r.drop, ...r.family.map(f => f.name.toLowerCase())]); st.extras = (st.extras || []).filter(e => !gone.has(String(e.name).toLowerCase())); st.extras.push(...r.family);
  return r.lines.filter(l => !(o.fromMac && l.startsWith('Notes go to')));
}
export { familyDay, readSetup, applySetup };

// Dad's page: setup, what the learner model says in plain words, things to try at dinner, and the notes to share.
// It opens by holding the Dad button, so it isn't something he bumps into. Nothing here is ever sent by itself:
// Share (the iPad's own share sheet) only happens when Dad taps it, and it goes only where he sends it.
import { h, clear } from '../ui/dom.js';
import { load, save, forget } from '../core/store.js';
import { IDEAS, STRANDS } from '../brain/ideas.js';
import { sorted, level, teach } from '../brain/model.js';
import { dayNo } from '../core/store.js';
import { SLIP_NAMES } from '../brain/slips.js';
import { MONTHS, validDate, daysInMonth, short } from '../core/dates.js';
import { voices, say } from '../ui/voice.js';
import { fmt } from '../core/numbers.js';
import { summary, minutes } from '../notes/summary.js';
import { sendNotes } from '../notes/send.js';
import { look, swap } from '../ui/fresh.js';

// A day Dad adds. With a birth year it's somebody's birthday: "Grandma" or "Grandma's birthday" both become
// { name: "Grandma's birthday", who: 'Grandma', m, d, y }, and the year wheel and Today can say what she turns.
function familyDay(name, m, d, y) {
  if (!(y >= 1900 && y <= 2100)) return { name, m, d };
  const who = name.replace(/['’]s\s+birthday$/i, '').replace(/\s+birthday$/i, '').trim() || name;
  return { name: `${who}'s birthday`, who, m, d, y };
}
const iso = d => (d ? `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}` : '');

function render(root) {
  const S = load(), set = S.settings, m = S.brain, s = sorted(m);
  const part = (title, ...kids) => h('section', { class: 'panel' }, h('h2', null, title), ...kids), names = ids => ids.map(id => IDEAS[id].dad).join('. ') + (ids.length ? '.' : '');
  root.append(h('header', { class: 'head' }, h('h1', null, 'Dad\'s page'), h('p', { class: 'lede' }, 'What he\'s learning, what he wants to tell you, and how to ask about it.')));

  // ----- what he wants to tell you -----
  const tells = (S.book.tell || []).filter(x => !x.told);
  if (tells.length) root.append(part('He has things to tell you', h('p', { class: 'fine' }, 'Pick one and ask him about it. Let him do the talking.'),
    h('ul', { class: 'tells' }, tells.map(x => { const done = taught => { x.told = dayNo(); if (taught) { x.taught = true; if (x.idea) teach(m, x.idea, dayNo()); } save(); li.remove(); }; const li = h('li', null, h('p', { class: 'tell-what' }, x.what), x.answer ? h('p', { class: 'fine' }, 'What he found: ' + x.answer) : null, h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => done(false) }, 'He told me'), h('button', { type: 'button', class: 'primary', onclick: () => done(true) }, 'He explained it well enough to teach it'))); return li; })),
    h('p', { class: 'fine' }, 'Nothing on an iPad can judge an explanation, so the top level an idea can reach here is yours to give. Either button moves it to "I told Dad" in his book.')));
  root.append(part('How to ask', h('ul', { class: 'lines' },
    h('li', null, 'Ask, don\'t tell. One question, then wait. Longer than feels comfortable.'), h('li', null, 'When he\'s wrong, don\'t correct him. Ask a smaller question that lets him see it himself.'),
    h('li', null, 'When he\'s right, now and then ask "Are you sure? What about...?" He should be able to stand by a right answer.'), h('li', null, 'Ask him to guess before you find out, and to say why afterwards.'),
    h('li', null, 'Skip "great job". Say what you saw: "You checked it a second way." "You went deeper than you had to."')),
    h('p', { class: 'fine' }, 'These come from the Socratic tutor that Jane Street published in November 2026, which Countless now follows too: clues are smaller questions, levels are earned and not given, and what he got with help comes back soon to try alone.')));

  // ----- setup -----
  const saved = h('span', { class: 'fine', 'aria-live': 'polite' }), flash = t => { saved.textContent = t; setTimeout(() => { if (saved.textContent === t) saved.textContent = ''; }, 2500); };
  const name = h('input', { type: 'text', value: set.name, maxlength: '20', autocomplete: 'off', onchange: () => { set.name = name.value.trim(); save(); flash('Saved.'); } });
  const birth = h('input', { type: 'date', value: iso(set.birth), min: '1900-01-01', onchange: () => { const [y, mo, d] = birth.value.split('-').map(Number); set.birth = birth.value && validDate({ y, m: mo, d }) ? { y, m: mo, d } : null; save(); flash(set.birth ? 'Birthday saved.' : 'Birthday cleared.'); } });
  const time = h('input', { type: 'time', value: set.birthTime, onchange: () => { set.birthTime = time.value; save(); flash('Saved.'); } });
  const toggle = (key, label) => { const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(!!set[key]), onclick: () => { set[key] = !set[key]; b.setAttribute('aria-pressed', String(set[key])); save(); } }, label); return b; };
  const vs = voices(), voice = h('select', { onchange: () => { set.voice = voice.value; save(); say('Seven years is two hundred twenty million seconds.', { force: true }); } }, h('option', { value: '' }, 'Pick for me'), vs.map(v => h('option', { value: v.name, selected: v.name === set.voice }, `${v.name} (${v.lang})`)));
  const extras = h('ul', { class: 'lines' }), drawExtras = () => clear(extras).append(...set.extras.map((e, i) => h('li', null, `${e.name}: ${MONTHS[e.m - 1]} ${e.d}${e.y ? ', ' + e.y : ''} `, h('button', { type: 'button', class: 'linkish', onclick: () => { set.extras.splice(i, 1); save(); drawExtras(); } }, 'Remove'))));
  const en = h('input', { type: 'text', placeholder: 'Grandma\'s birthday', maxlength: '30' }), em = h('select', null, MONTHS.map((x, i) => h('option', { value: i + 1 }, x))), ed = h('input', { type: 'number', min: '1', max: '31', value: '1', inputmode: 'numeric', 'aria-label': 'Day of the month' }), ey = h('input', { type: 'number', min: '1900', max: '2100', placeholder: 'Year born', class: 'year-in', inputmode: 'numeric', 'aria-label': 'Year born, if it is a birthday' });
  const addExtra = h('form', { class: 'row', onsubmit: e => { e.preventDefault(); const mo = Number(em.value), d = Number(ed.value); if (!en.value.trim() || !(d >= 1 && d <= daysInMonth(2024, mo))) return flash('That day needs a name and a real date.'); set.extras.push(familyDay(en.value.trim(), mo, d, Number(ey.value))); en.value = ''; ey.value = ''; save(); drawExtras(); } }, en, em, ed, ey, h('button', { type: 'submit' }, 'Add'));
  drawExtras();
  const pl = set.place || {}, pName = h('input', { type: 'text', value: pl.name || '', placeholder: 'Our town', maxlength: '30' }), pLat = h('input', { type: 'number', step: 'any', min: '-90', max: '90', value: pl.lat ?? '', inputmode: 'decimal' }), pLon = h('input', { type: 'number', step: 'any', min: '-180', max: '180', value: pl.lon ?? '', inputmode: 'decimal' });
  const savePlace = () => { const la = parseFloat(pLat.value), lo = parseFloat(pLon.value); set.place = Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { name: pName.value.trim() || 'home', lat: la, lon: lo } : null; save(); flash(set.place ? 'Place saved.' : 'Place cleared.'); };
  for (const el of [pName, pLat, pLon]) el.addEventListener('change', savePlace);
  // On an iPad the Home Screen copy keeps its own memory, apart from Safari's, so a setup link opened in Safari never reaches it. Pasting the link here does.
  const link = h('input', { type: 'text', placeholder: 'Paste the link here', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: () => { const m = /#\/setup\/([\w\-+/=%]+)/.exec(link.value); if (m) location.hash = '#/setup/' + m[1]; else if (link.value.trim()) flash('That isn\'t a setup link.'); } });
  root.append(part('Setup', h('div', { class: 'fields' }, h('label', null, set.birth && set.place ? 'Have a link with more to add, like the family\'s birthdays? Paste it here' : 'Have a setup link? Paste it and the rest fills itself in', link)), h('div', { class: 'fields' }, h('label', null, 'His name', name), h('label', null, 'Birthday', birth), h('label', null, 'Time of birth, if you know it', time)), h('p', { class: 'fine' }, 'The birthday drives the seconds counter on Today, his age questions and his milestones. It\'s stored only on this iPad and never appears in the shared notes.'),
    h('div', { class: 'row' }, toggle('talk', 'Read things aloud'), toggle('sound', 'Sounds'), toggle('allDoors', 'Open every door now'), vs.length ? h('label', { class: 'inline' }, 'Voice', voice) : null), saved,
    h('h3', null, 'Where you are, for sunrise and sunset'), h('div', { class: 'fields' }, h('label', null, 'Name of the place', pName), h('label', null, 'Latitude (north is positive)', pLat), h('label', null, 'Longitude (America is negative)', pLon)), h('p', { class: 'fine' }, 'This gives Today its sunrise, sunset and daylight length. Stored only on this iPad; never in the notes.'),
    h('h3', null, 'Days worth counting down to'), h('p', { class: 'fine' }, 'Holidays are already in. Add family days here and he can ask "How many days until Grandma\'s birthday?" Give a birthday its year and the year wheel shows the name and what they turn. These stay on this iPad and are never in the notes.'), extras, addExtra));

  // ----- what the map says: levels 0 to 5, earned and not given -----
  const met = Object.values(m.ideas).some(r => r.n > 0), at = n => Object.keys(IDEAS).filter(id => level(m, id) === n), sum = k => Object.values(m.ideas).reduce((t, r) => t + (r[k] || 0), 0), digs = m.digs || { n: 0, best: 0 };
  root.append(part('What he knows',
    met ? null : h('p', null, 'Nothing yet. This fills in as he answers Wonders, plays the gear game, turns gears himself in the machine, and guesses how big an answer will be.'),
    met ? h('dl', { class: 'map' }, [['5. Could teach it', names(at(5))], ['4. Does it alone, and it has lasted', names(at(4))], ['3. Has done it alone', names(at(3))], ['2. Gets there with help', names(at(2))], ['1. Has met it', names(at(1))], ['Taken as known, because he does harder things that need it', names(at(-1))], ['Set aside for now', names(s.resting)], ['Ready to meet next', names(s.next.filter(id => level(m, id) === 0).slice(0, 8))], ['Further on', s.later.length ? `${s.later.length} ideas that build on these.` : '']].filter(x => x[1]).map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))) : null,
    met ? h('p', { class: 'fine' }, `${m.turn} questions so far, on ${m.days.length} ${m.days.length === 1 ? 'day' : 'days'}. Level 4 needs two right answers with no help, at least one of them not on a day he'd just been shown. Level 5 needs him to stand by a right answer when challenged, or to explain it to you.`) : null,
    met ? h('p', null, `He has chosen to dig deeper ${digs.n} ${digs.n === 1 ? 'time' : 'times'}${digs.best ? ` (furthest: ${digs.best} down)` : ''}. Challenged with "Are you sure?", he stood by a right answer ${sum('sure')} ${sum('sure') === 1 ? 'time' : 'times'} and backed down ${sum('wobble')}.`) : null));
  const slips = Object.entries(m.slips).sort((a, b) => b[1] - a[1]);
  if (slips.length) root.append(part('Slips worth knowing about', h('ul', { class: 'lines' }, slips.map(([k, v]) => h('li', null, `${SLIP_NAMES[k] || k}: ${v} ${v === 1 ? 'time' : 'times'}`))), h('p', { class: 'fine' }, 'These are specific, fixable habits, not gaps. He never sees this list.')));

  // ----- at dinner -----
  const pool = [...s.growing.slice(0, 2), ...s.next.slice(0, 1), ...s.solid.slice(-1)].filter(Boolean), asks = (met && pool.length ? pool : ['t.big', 'n.prime', 't.since']).map(id => IDEAS[id].ask);
  root.append(part('Try at dinner', h('ul', { class: 'lines' }, [...new Set(asks)].slice(0, 3).map(a => h('li', null, a))), h('p', { class: 'fine' }, 'However he answers, the best next question is "How did you figure that out?"')));

  // ----- what he's been up to -----
  const asked = S.book.asked.slice(-12).reverse(), mins = minutes(S);
  const lean = Object.entries(m.interest).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]).map(([k]) => STRANDS[k]);
  root.append(part('What he\'s been up to',
    asked.length ? [h('h3', null, 'Asked the machine'), h('ul', { class: 'lines' }, asked.map(a => h('li', null, a.q, a.ok ? '' : h('span', { class: 'fine' }, ' (no answer yet)'))))] : h('p', null, 'No questions asked yet.'),
    S.book.forDad.length ? [h('h3', null, 'Kept for you'), h('ul', { class: 'lines' }, S.book.forDad.map(x => h('li', null, x.q))), h('p', { class: 'fine' }, 'Questions the machine couldn\'t read. Paste the notes to Claude and it can teach the machine the ones worth teaching.')] : null,
    lean.length ? h('p', null, 'Leaning toward: ' + lean.join(', ') + '.') : null,
    Object.keys(mins).length ? h('p', null, 'Time by place: ' + Object.entries(mins).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${fmt(Math.max(1, Math.round(v / 60000)))} min`).join(', ') + '.') : null));

  // ----- growing it -----
  const noteEl = h('p', { class: 'fine', 'aria-live': 'polite' }); let sure = false;
  const clock = t => new Date(t).toLocaleString([], { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const waits = () => (S.sendFailed && Date.now() - S.sendFailed < (S.sendWait || 30) * 60000 ? ` The relay said no at ${clock(S.sendFailed)}, so it waits until ${clock(S.sendFailed + (S.sendWait || 30) * 60000)} before trying by itself. "Send now" tries straight away.` : '');
  const sentLine = () => (S.sent && S.sent.at ? `Last sent ${clock(S.sent.at)}.` : 'Nothing sent yet.') + waits();
  const newEl = h('span', { 'aria-live': 'polite' });
  const sendBtn = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(!!set.send), onclick: () => { set.send = !set.send; sendBtn.setAttribute('aria-pressed', String(set.send)); save(); noteEl.textContent = set.send ? 'On. Notes will go by themselves, locked, a few times a day at most.' : 'Off. Nothing leaves this iPad unless you tap Share.'; } }, 'Send notes to Dad\'s Mac by themselves');
  root.append(part('Grow the game', h('p', null, 'The notes say what comes easily, what\'s growing, what he asked and what the machine couldn\'t answer. Claude reads them and adds to the ideas, the questions the machine can read, and the wings.'),
    h('div', { class: 'row' }, sendBtn, h('button', { type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; const ok = await sendNotes({ force: true }); b.disabled = false; noteEl.textContent = ok ? 'Sent. ' + sentLine() : 'It didn\'t go. Is there internet? "Share notes by hand" always works.'; } }, 'Send now')),
    h('p', { class: 'fine' }, 'When this is on, the notes are locked on this iPad so that only the key on Dad\'s Mac can open them, then passed along through a message relay. They never include his birthday or where you live. ' + sentLine()),
    h('div', { class: 'row' },
      h('button', { type: 'button', onclick: async () => { const text = summary(); try { if (navigator.share) await navigator.share({ title: 'Countless notes', text }); else { await navigator.clipboard.writeText(text); noteEl.textContent = 'Copied. Paste it anywhere.'; } } catch (e) { if (e && e.name === 'AbortError') return; noteEl.textContent = text; noteEl.style.whiteSpace = 'pre-wrap'; } } }, 'Share notes by hand'),
      h('button', { type: 'button', onclick: e => { if (!sure) { sure = true; e.currentTarget.textContent = 'Really forget everything he\'s done?'; return; } forget(); location.hash = '#/dad'; location.reload(); } }, 'Start fresh')), noteEl,
    h('p', { class: 'fine made' }, `This copy of Countless was made on ${new Date(__BUILT__).toLocaleString([], { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}. Its name in the notes is ${S.device || 'not chosen yet'}. It looks for a newer one when it opens and each time it's picked up, and swaps over as he changes page. `,
      h('button', { type: 'button', class: 'quiet', onclick: async e => { const b = e.currentTarget; b.disabled = true; newEl.textContent = ' Looking...'; const found = await look({ now: true }); b.disabled = false; if (!found || !swap()) newEl.textContent = found ? ' A newer one is out but it didn\'t load. Close the app and open it again.' : ' This is the newest, or there\'s no internet to ask.'; } }, 'Look for a newer copy now'), newEl)));
}

// A setup link: Dad opens it once on the iPad and the name, birthday, place and sending are all set, with no typing.
// Everything is inside the link itself (after the #, so it's never sent to a server), not in this project.
function setup(root, args) {
  let cfg = null;
  try { cfg = JSON.parse(decodeURIComponent(escape(atob((args[0] || '').replace(/-/g, '+').replace(/_/g, '/'))))); } catch { cfg = null; }
  const [y, mo, d] = cfg && typeof cfg.birth === 'string' ? cfg.birth.split('-').map(Number) : [], birth = cfg && validDate({ y, m: mo, d }) ? { y, m: mo, d } : null;
  const place = cfg && cfg.place && Number.isFinite(cfg.place.lat) && Number.isFinite(cfg.place.lon) ? { name: String(cfg.place.name || 'home').slice(0, 30), lat: cfg.place.lat, lon: cfg.place.lon } : null;
  // family: [["Grandma", "1950-02-03"], ...]
  const family = (cfg && Array.isArray(cfg.family) ? cfg.family : []).map(f => { const who = String((f || [])[0] || '').trim().slice(0, 20), [fy, fm, fd] = String((f || [])[1] || '').split('-').map(Number); return who && validDate({ y: fy, m: fm, d: fd }) ? familyDay(who, fm, fd, fy) : null; }).filter(Boolean);
  root.append(h('header', { class: 'head' }, h('h1', null, 'Set up Countless'), h('p', { class: 'lede' }, cfg ? 'This link carries the setup. Nothing is saved until you tap the button.' : 'This setup link isn\'t complete. Dad\'s page has the same settings to fill in by hand.')));
  if (!cfg) return root.append(h('p', null, h('a', { class: 'btn', href: '#/dad' }, 'Open Dad\'s page')));
  root.append(h('section', { class: 'panel' }, h('h2', null, 'It will set'), h('ul', { class: 'lines' },
    cfg.name ? h('li', null, `Name: ${String(cfg.name).slice(0, 20)}`) : null, birth ? h('li', null, `Birthday: ${short(birth)}${cfg.time ? ' at ' + cfg.time : ''}`) : null, place ? h('li', null, `Place for sunrise and sunset: ${place.name}`) : null,
    family.length ? h('li', null, 'Birthdays for the year wheel: ' + family.map(f => `${f.who} (${short({ y: f.y, m: f.m, d: f.d })})`).join(', ')) : null,
    cfg.send ? h('li', null, 'Notes go to Dad\'s Mac by themselves, locked so only that Mac can read them') : null),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: () => { const st = load().settings; if (cfg.name) st.name = String(cfg.name).slice(0, 20); if (birth) st.birth = birth; if (typeof cfg.time === 'string' && /^\d\d:\d\d$/.test(cfg.time)) st.birthTime = cfg.time; if (place) st.place = place; if (cfg.send === true) st.send = true; for (const f of family) { st.extras = st.extras.filter(e => String(e.name).toLowerCase() !== f.name.toLowerCase()); st.extras.push(f); } save(); history.replaceState(null, '', '#/today'); location.hash = '#/today'; location.reload(); } }, 'Yes, set it up'), h('a', { class: 'btn', href: '#/today' }, 'No, leave it'))));
  // In Safari on an iPad or iPhone (a touch screen, and not opened from the Home Screen), say that the Home Screen copy is a separate place.
  if ('standalone' in navigator && navigator.standalone !== true && navigator.maxTouchPoints > 0) {
    const said = h('span', { class: 'fine', 'aria-live': 'polite' });
    root.append(h('section', { class: 'panel' }, h('h2', null, 'Using it from the Home Screen?'),
      h('p', null, 'Countless opened from the Home Screen keeps its own memory, apart from Safari\'s, so the button above only sets up Safari. To set up the Home Screen one: copy this link, open Countless from the Home Screen, hold "Dad: hold" until his page opens, and paste the link under Setup.'),
      h('div', { class: 'row' }, h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(location.href); said.textContent = 'Copied.'; } catch { said.textContent = 'Couldn\'t copy from here. Copy it from the message it came in.'; } } }, 'Copy this link'), said)));
  }
}
export { render, setup };

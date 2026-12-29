// Sends settings from Dad's Mac to one iPad's copy of Countless, with nothing for anyone to paste.
// It reads the newest notes (which carry each copy's mailbox key, and only this Mac can read them), locks the
// settings so that only that copy can open them, and writes the locked file into public/mail/. Commit and push,
// and the iPad picks it up the next time Countless is opened or picked up. See src/notes/mail.js.
//   usage: node tools/send-to-ipad.mjs <settings.json> [copy name]
//   settings.json must be OUTSIDE this project (it holds private things; the project is public). It looks like:
//     { "family": [["Grandma", "1950-02-03"]], "drop": ["Old day"], "doors": true, "name": "...", "birth": "YYYY-MM-DD", "place": { "name": "...", "lat": 0, "lon": 0 } }
//   copy name: the name a copy gives itself in its notes ("This copy: ..."). Left out, it picks the Home Screen copy
//   that wrote most recently.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { seal, boxOf } from '../src/notes/mailcrypt.js';
import { readSetup } from '../src/core/setup.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), [file, want] = process.argv.slice(2);
if (!file) { console.error('usage: node tools/send-to-ipad.mjs <settings.json outside the project> [copy name]'); process.exit(1); }
const full = fs.realpathSync(path.resolve(file));
if (full.startsWith(fs.realpathSync(root) + path.sep)) { console.error('That settings file is inside the project. Keep private things outside it: the project is public.'); process.exit(1); }
const set = JSON.parse(fs.readFileSync(full, 'utf8')), read = readSetup(set);
if (!read || !read.lines.length) { console.error('Nothing in that file that Countless can set.'); process.exit(1); }
// every note this Mac can read, newest last
const notes = JSON.parse(execFileSync('node', [path.join(here, 'read-notes.mjs'), '--json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }));
const copies = new Map();
for (const n of notes) { const key = (n.text.match(/^Mailbox: (\S+)$/m) || [])[1], who = (n.text.match(/^This copy: (\w+), ([^,]+),/m) || []); if (key && who[1]) copies.set(who[1], { name: who[1], how: who[2], key, when: n.when, got: (n.text.match(/^Arrived from Dad's Mac: (.*)$/m) || [])[1] || '' }); }
if (!copies.size) { console.error('No copy of Countless has sent its mailbox key yet. A copy sends it with its next notes, once it is running a build from December 29, 2026 or later.'); process.exit(2); }
const all = [...copies.values()].sort((a, b) => String(a.when).localeCompare(String(b.when)));
const to = want ? copies.get(want) : (all.filter(c => /Home Screen/.test(c.how)).pop() || all[all.length - 1]);
if (!to) { console.error(`No copy called ${want}. Copies with a mailbox: ${all.map(c => c.name).join(', ')}`); process.exit(2); }
const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), box = await boxOf(to.key), out = path.join(root, 'public', 'mail', box + '.json');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(await seal(to.key, { id, set })) + '\n');
console.log(`Locked for the copy called ${to.name} (${to.how}; its notes were last written ${String(to.when).slice(0, 16).replace('T', ' ')} UTC).`);
console.log('It will set:'); for (const l of read.lines.filter(l => !l.startsWith('Notes go to'))) console.log('  ' + l);
if (read.send) console.log('  (Sending notes can only be switched on at the iPad, so that part is left out.)');
console.log(`Letter ${id} written to public/mail/${box}.json. Commit and push; its notes will list ${id} under "Arrived from Dad's Mac" once it's in.`);

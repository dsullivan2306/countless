// Unlocks the Countless notes on Dad's Mac. Reads locked notes from the relay (the last 12 hours) and from the
// notes-inbox branch (everything the GitHub job collected), unlocks them with ~/.countless/notes-key.json,
// puts the pieces back together, and prints the newest. Nothing here is ever written into the project.
// usage: node tools/read-notes.mjs          (--all for every note, oldest first; --json for machine-readable)
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
const { subtle } = crypto.webcrypto;
const keyFile = process.env.COUNTLESS_KEY || os.homedir() + '/.countless/notes-key.json';
if (!fs.existsSync(keyFile)) { console.error('No key at ' + keyFile + '. Only Dad\'s Mac can unlock the notes.'); process.exit(1); }
const { topic, privateKey } = JSON.parse(fs.readFileSync(keyFile, 'utf8'));
const priv = await subtle.importKey('jwk', privateKey, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
const unb64 = s => Uint8Array.from(Buffer.from(s, 'base64'));
async function unlock(b) {
  const raw = await subtle.decrypt({ name: 'RSA-OAEP' }, priv, unb64(b.k));
  const aes = await subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv: unb64(b.iv) }, aes, unb64(b.c))));
}
const locked = [];
// 1. the relay: anything from the last 12 hours
try {
  const res = await fetch('https://ntfy.sh/' + topic + '/json?poll=1&since=all');
  for (const line of (await res.text()).split('\n')) { try { const m = JSON.parse(line); if (m.event === 'message') locked.push(JSON.parse(m.message)); } catch {} }
} catch { console.error('(relay not reachable; using the inbox only)'); }
// 2. the inbox branch: everything collected so far
try {
  execFileSync('git', ['fetch', '-q', 'origin', 'notes-inbox'], { stdio: 'ignore' });
  const files = execFileSync('git', ['ls-tree', '--name-only', 'FETCH_HEAD', 'inbox/'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const f of files) { try { locked.push(JSON.parse(execFileSync('git', ['show', 'FETCH_HEAD:' + f], { encoding: 'utf8' })).locked); } catch {} }
} catch { console.error('(no notes-inbox branch yet)'); }
const sets = new Map(); let unreadable = 0;
for (const b of locked) { try { const p = await unlock(b); if (!p || !p.id || !p.text) continue; const set = sets.get(p.id) || { id: p.id, when: p.when, of: p.of, parts: {} }; set.parts[p.part] = p.text; sets.set(p.id, set); } catch { unreadable++; } }
const notes = [...sets.values()].filter(s => Object.keys(s.parts).length === s.of).map(s => ({ id: s.id, when: s.when, text: Array.from({ length: s.of }, (_, i) => s.parts[i + 1]).join('') }))
  .filter(n => !n.text.startsWith('TEST from Claude') || process.argv.includes('--tests')).sort((a, b) => String(a.when).localeCompare(String(b.when)));   // Claude's own end-to-end checks are skipped
if (process.argv.includes('--json')) console.log(JSON.stringify(notes, null, 2));
else if (!notes.length) console.log('No notes from Countless yet.');
else for (const n of process.argv.includes('--all') ? notes : notes.slice(-1)) console.log(`--- sent ${String(n.when).slice(0, 16).replace('T', ' ')} ---\n${n.text}\n`);
if (!process.argv.includes('--all') && !process.argv.includes('--json') && notes.length > 1) console.log(`(${notes.length - 1} earlier ${notes.length === 2 ? 'note' : 'notes'}; add --all to see them)`);
const half = [...sets.values()].filter(s => Object.keys(s.parts).length !== s.of).length;
if (half) console.error(half + ' note(s) are missing pieces (still on their way, or lost).');
if (unreadable) console.error(unreadable + ' message(s) could not be unlocked (not from Countless; ignored).');

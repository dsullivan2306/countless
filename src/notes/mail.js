// Settings from Dad's Mac to this iPad, with nothing to find or paste (Daniel, 2026-12-29: "I don't understand why I
// have to copy and paste."). Private things, like the family's birthdays, can't be written in this project because
// the project is public. So each copy of the app has a locked mailbox instead:
//   1. The first time it runs, this copy makes its own pair of keys (mailcrypt.js). The private one stays here.
//   2. The public one goes to Dad's Mac inside the notes, which are already locked so only that Mac can read them.
//   3. Dad's Mac locks the settings with it and puts the locked file on the website (mail/<box>.json).
//   4. When the app is opened or picked up, it looks in its mailbox, opens what's there, and sets it.
// What leaves the iPad: one random key, inside the locked notes. What sits in public: a file only this iPad can open.
// The mailbox can set a name, birthday, place, family days and open doors. It can never switch on the sending of notes.
import { load, save } from '../core/store.js';
import { readSetup, applySetup } from '../core/setup.js';
import { makeKeys, boxOf, unseal } from './mailcrypt.js';

const KEY = 'countless-mailkey';
let mine = null;
async function keys() {
  if (mine) return mine;
  if (!(globalThis.crypto && crypto.subtle)) return null;
  try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.pub && saved.priv) return (mine = saved); } catch { /* make new ones */ }
  try { const made = await makeKeys(); localStorage.setItem(KEY, JSON.stringify(made)); return (mine = made); } catch { return null; }
}
// the lines added to the end of the notes that go to Dad's Mac: this copy's public key, and what has arrived so far
async function mailTail() { const k = await keys(), got = (load().mail || []).map(m => m.id); return k ? `\nMailbox: ${k.pub}\nArrived from Dad's Mac: ${got.join(', ') || 'nothing yet'}` : ''; }
let busy = false;
// Look in the mailbox. Resolves to the lines that were set (empty if there was nothing new).
async function collect() {
  if (busy) return []; busy = true;
  try {
    const k = await keys(); if (!k) return [];
    const res = await fetch(`mail/${await boxOf(k.pub)}.json`, { cache: 'no-store' }); if (!res.ok) return [];
    const letter = await unseal(k.priv, await res.json()), S = load(), seen = S.mail || [];
    if (!letter || typeof letter.id !== 'string' || seen.some(m => m.id === letter.id)) return [];
    const lines = applySetup(readSetup(letter.set), S.settings, { fromMac: true });
    S.mail = [...seen, { id: letter.id.slice(0, 24), at: Date.now(), lines }].slice(-12); save(); return lines;
  } catch { return []; } finally { busy = false; }   // no internet, no letter, or not one this iPad can open
}
export { keys, mailTail, collect };

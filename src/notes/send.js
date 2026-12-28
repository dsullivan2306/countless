// Sending the notes to Dad's Mac by themselves, with no account and no sign-in. Only when Dad has switched it on.
// The notes are locked (encrypted) here with the public lock in key.js, so only the key on Dad's Mac can read them,
// then posted to our own small relay (relay/, on Vercel), which passes them, unopened, to a free message service
// (ntfy.sh). A GitHub job copies the locked notes into the project's
// notes-inbox branch so none are lost; tools/read-notes.mjs unlocks them on Dad's Mac.
// How the lock works: a fresh random key (AES-GCM) locks the words; the public lock (RSA-OAEP) locks that key.
// The relay takes small messages only, so long notes travel in numbered pieces and are put back together.
import { NOTES_LOCK, NOTES_TOPIC, NOTES_RELAY } from './key.js';
import { load, save } from '../core/store.js';
import { summary } from './summary.js';

const b64 = buf => { let s = ''; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s); };
async function lock(text) {
  const subtle = crypto.subtle;
  const pub = await subtle.importKey('jwk', NOTES_LOCK, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const aes = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(text));
  const k = await subtle.encrypt({ name: 'RSA-OAEP' }, pub, await subtle.exportKey('raw', aes));
  return JSON.stringify({ v: 1, k: b64(k), iv: b64(iv), c: b64(c) });
}
const PIECE = 1500;
// cut the notes into pieces small enough for the relay, each one locked by itself
async function pieces(id, when, text) {
  const parts = []; for (let i = 0; i < text.length; i += PIECE) parts.push(text.slice(i, i + PIECE));
  return Promise.all(parts.map((t, i) => lock(JSON.stringify({ id, when, part: i + 1, of: parts.length, text: t }))));
}
const sig = text => { let h = 5381; for (const ch of text.split('\n').slice(1).join('\n')) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h; };
let busy = false;
// Sends if sending is on, something has changed, and enough time has passed. o.force: Dad tapped "Send now".
// o.soon: he just kept a question for Dad, so don't wait as long. Resolves true if notes went.
async function sendNotes(o = {}) {
  const S = load(); if (busy || (!S.settings.send && !o.force) || !(globalThis.crypto && crypto.subtle)) return false;
  const text = summary(), mark = sig(text), last = S.sent || {};
  if (!o.force && (last.sig === mark || Date.now() - (last.at || 0) < (o.soon ? 10 : 180) * 60000 || (S.sendFailedVia === NOTES_RELAY && Date.now() - (S.sendFailed || 0) < 6 * 3600000))) return false;   // after a refusal, wait 6 hours (unless the address has changed since)
  busy = true;
  try {
    S.device = S.device || Math.random().toString(36).slice(2, 10);
    const id = `${S.device}-${Date.now().toString(36)}`, bodies = await pieces(id, new Date().toISOString(), text);
    for (const body of bodies) { const res = await fetch(NOTES_RELAY || 'https://ntfy.sh/' + NOTES_TOPIC + '?title=' + encodeURIComponent('Countless notes'), { method: 'POST', body, keepalive: true }); if (!res.ok) throw new Error('refused'); }
    S.sent = { at: Date.now(), sig: mark }; delete S.sendFailed; delete S.sendFailedVia; save(); return true;
  } catch { S.sendFailed = Date.now(); S.sendFailedVia = NOTES_RELAY; save(); return false; } finally { busy = false; }
}
export { lock, pieces, sendNotes };

// The lock on the mailbox from Dad's Mac to one iPad. Each copy of the app makes its own pair of keys the first time
// it runs. The private half never leaves that iPad. The public half rides to Dad's Mac inside the locked notes, so
// only Dad's Mac ever learns it. Whatever the Mac sends is locked with it (a fresh AES-GCM key locks the words, the
// iPad's RSA-OAEP key locks that key), so the file that sits on the public website can be opened by that one iPad
// and by nobody else. Pure, and used on both sides: the app (notes/mail.js) and tools/send-to-ipad.mjs.
const subtle = () => globalThis.crypto.subtle;
const b64 = buf => { let s = ''; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' };
// a new pair of keys, as plain objects that can be saved: { pub: the long number others lock with, priv: the whole private key }
async function makeKeys() {
  const pair = await subtle().generateKey({ ...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['encrypt', 'decrypt']);
  const priv = await subtle().exportKey('jwk', pair.privateKey); return { pub: priv.n, priv };
}
// the name of an iPad's mailbox file: worked out from its public key, so it says nothing about who it belongs to
async function boxOf(pub) { const h = new Uint8Array(await subtle().digest('SHA-256', new TextEncoder().encode(pub))); return [...h.slice(0, 12)].map(x => x.toString(16).padStart(2, '0')).join(''); }
// lock something for the iPad whose public key this is
async function seal(pub, what) {
  const key = await subtle().importKey('jwk', { kty: 'RSA', n: pub, e: 'AQAB', alg: 'RSA-OAEP-256', ext: true }, RSA, false, ['encrypt']);
  const aes = await subtle().generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const c = await subtle().encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(what))), k = await subtle().encrypt(RSA, key, await subtle().exportKey('raw', aes));
  return { v: 1, k: b64(k), iv: b64(iv), c: b64(c) };
}
// open it with the private key; throws if it was locked for someone else or has been touched
async function unseal(priv, packet) {
  const key = await subtle().importKey('jwk', priv, RSA, false, ['decrypt']);
  const aes = await subtle().importKey('raw', await subtle().decrypt(RSA, key, unb64(packet.k)), { name: 'AES-GCM' }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await subtle().decrypt({ name: 'AES-GCM', iv: unb64(packet.iv) }, aes, unb64(packet.c))));
}
export { makeKeys, boxOf, seal, unseal };

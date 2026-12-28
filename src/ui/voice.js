// Countless's own voice: the iPad's built-in speech, so it works with no internet and nothing is sent anywhere.
import { load } from '../core/store.js';
import { MINUS } from '../core/numbers.js';

const synth = () => (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null);
const GOOD = ['Ava', 'Samantha', 'Allison', 'Evan', 'Zoe', 'Nathan', 'Karen', 'Daniel'];
function voices() { const sy = synth(); return sy ? sy.getVoices().filter(v => v.lang && v.lang.startsWith('en')) : []; }
function pick() {
  const all = voices(), want = load().settings.voice;
  return all.find(v => v.name === want) || GOOD.map(n => all.find(v => v.name.includes(n) && v.lang === 'en-US')).find(Boolean) || all.find(v => v.lang === 'en-US') || all[0] || null;
}
// make sums sound like sums
const speakable = t => String(t).replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(new RegExp(`(\\d)\\s*${MINUS}\\s*(\\d)`, 'g'), '$1 minus $2').replace(new RegExp(MINUS, 'g'), 'minus ').replace(/=/g, ' equals ').replace(/\+/g, ' plus ').replace(/\bBC\b/g, 'B C');
function say(text, o = {}) {
  const sy = synth(); if (!sy || !text || (!load().settings.talk && !o.force)) return;
  try { sy.cancel(); const u = new SpeechSynthesisUtterance(speakable(text)), v = pick(); if (v) u.voice = v; u.rate = 0.92; u.pitch = 1.05; sy.speak(u); } catch { /* no voice on this device */ }
}
const hush = () => { const sy = synth(); if (sy) try { sy.cancel(); } catch { /* nothing to stop */ } };
export { say, hush, voices, speakable };

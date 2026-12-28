// Small sounds, made on the spot with Web Audio. No audio files.
import { load } from '../core/store.js';
let ac = null;
const ctx = () => { if (!load().settings.sound) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
function tone(freq, dur, o = {}) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + (o.at || 0), osc = a.createOscillator(), g = a.createGain();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(freq, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || 0.12, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination); osc.start(t); osc.stop(t + dur + 0.02);
}
const sfx = {
  tap: () => tone(520, 0.05, { type: 'triangle', vol: 0.06 }),
  tick: (i = 0) => tone(900 + (i % 3) * 60, 0.03, { type: 'square', vol: 0.03 }),
  // a gear turning: a run of ticks
  turn: () => { for (let i = 0; i < 9; i++) tone(700 + i * 35, 0.03, { type: 'square', vol: 0.03, at: i * 0.055 }); },
  // it worked: two soft notes going up
  yes: () => { tone(523, 0.16, { vol: 0.1 }); tone(784, 0.28, { vol: 0.1, at: 0.11 }); },
  // not yet: one low wooden knock, nothing harsh
  hmm: () => tone(196, 0.14, { type: 'triangle', vol: 0.09, to: 170 }),
  // a small bell
  bell: () => { tone(1568, 0.55, { vol: 0.11 }); tone(3136, 0.3, { vol: 0.035 }); tone(4699, 0.18, { vol: 0.02 }); },
  land: () => { tone(392, 0.12, { vol: 0.1 }); tone(523, 0.12, { vol: 0.1, at: 0.09 }); tone(659, 0.12, { vol: 0.1, at: 0.18 }); tone(1047, 0.4, { vol: 0.1, at: 0.27 }); },
};
// ----- longer sounds, for the Sound wing. Each gives back false (or null) when sounds are switched off. -----
const soundOn = () => !!load().settings.sound;
// a plucked string: the note and a few fainter ones above it, dying away
function pluck(freq, vol = 0.16) {
  const a = ctx(); if (!a) return false; const t = a.currentTime, g = a.createGain(), lp = a.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, freq * 7), t); lp.frequency.exponentialRampToValueAtTime(freq * 1.6, t + 1.3);
  for (const [k, v] of [[1, 1], [2, 0.42], [3, 0.22], [4, 0.1]]) { const osc = a.createOscillator(), og = a.createGain(); osc.frequency.value = freq * k; og.gain.value = v; osc.connect(og).connect(lp); osc.start(t); osc.stop(t + 2.2); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1); lp.connect(g).connect(a.destination); return true;
}
// a steady note that can be changed while it plays: { set(freq, vol), stop() }
function hum(freq, vol = 0.09) {
  const a = ctx(); if (!a) return null; const osc = a.createOscillator(), g = a.createGain(); osc.frequency.value = freq; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(vol, a.currentTime + 0.06); osc.connect(g).connect(a.destination); osc.start();
  return { set: (f, v) => { osc.frequency.setTargetAtTime(f, a.currentTime, 0.02); if (v != null) g.gain.setTargetAtTime(Math.max(0.0001, v), a.currentTime, 0.03); }, stop: () => { try { g.gain.setTargetAtTime(0.0001, a.currentTime, 0.03); osc.stop(a.currentTime + 0.25); } catch { /* already stopped */ } } };
}
// thunder: a low rumble that rolls away
function boom(vol = 0.55) {
  const a = ctx(); if (!a) return false; const len = Math.floor(a.sampleRate * 2.8), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = last * (1 - i / len) ** 1.6 * (i < 600 ? i / 600 : 1); }
  const src = a.createBufferSource(), g = a.createGain(), lp = a.createBiquadFilter(); src.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 220; g.gain.value = vol * 4; src.connect(lp).connect(g).connect(a.destination); src.start(); return true;
}
export { sfx, soundOn, pluck, hum, boom };

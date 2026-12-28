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
export { sfx };

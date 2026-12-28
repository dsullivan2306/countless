// The number pad: big keys for typing an answer without the iPad's own keyboard getting in the way.
import { h } from './dom.js';
import { fmt, MINUS } from '../core/numbers.js';
import { sfx } from './sound.js';

// o: { onGo(value), neg: allow below zero, go: label for the button, max: most digits }
function Pad(o = {}) {
  let digits = '', minus = false;
  const screen = h('output', { class: 'pad-screen', 'aria-live': 'polite' });
  const show = () => { screen.textContent = digits ? (minus ? MINUS : '') + fmt(BigInt(digits)) : minus ? MINUS : ''; screen.classList.toggle('empty', !digits); goBtn.disabled = !digits; };
  const press = k => {
    sfx.tap();
    if (k === 'back') digits = digits.slice(0, -1);
    else if (k === 'neg') minus = !minus;
    else if (digits.length < (o.max || 12)) digits = digits === '0' ? k : digits + k;
    show();
  };
  const submit = () => { if (!digits) return; const v = (minus ? -1 : 1) * Number(digits); o.onGo && o.onGo(v, BigInt(digits) * (minus ? -1n : 1n)); };
  const key = (label, k, cls = '') => h('button', { type: 'button', class: 'pad-key ' + cls, 'aria-label': k === 'back' ? 'Rub out' : k === 'neg' ? 'Below zero' : label, onclick: () => press(k) }, label);
  const goBtn = h('button', { type: 'button', class: 'pad-go primary', onclick: submit }, o.go || 'That\'s my answer');
  const keys = h('div', { class: 'pad-keys' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => key(d, d)), o.neg ? key(MINUS, 'neg', 'soft') : h('span'), key('0', '0'), key('⌫', 'back', 'soft'));
  const el = h('div', { class: 'pad' }, screen, keys, goBtn);
  const onKey = e => { if (!el.isConnected) return removeEventListener('keydown', onKey); if (e.target.matches && e.target.matches('input, textarea, select')) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); else if (e.key === 'Enter') submit(); else if (e.key === '-' && o.neg) press('neg'); else return; e.preventDefault(); };
  addEventListener('keydown', onKey);
  show();
  return { el, clear: () => { digits = ''; minus = false; show(); }, value: () => digits };
}
export { Pad };

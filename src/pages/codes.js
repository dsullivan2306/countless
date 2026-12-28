// Codes: a wheel for writing and cracking shift codes, and five lights that count the way a computer does.
//   The wheel: the outside ring is the real alphabet and the blue ring turns. The number of places it has turned is
//   the key. He can write a message and keep the coded one for Dad, or crack a coded word by turning until it reads.
//   Lights: 16, 8, 4, 2 and 1. Tap them on and off, make a number, or watch them count from 0 to 31.
// The rules, and the true sums behind every letter, are in core/codes.js.
import { h, s, rich, clear, reduced } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { load, save, dayNo } from '../core/store.js';
import { ABC, N, number, letter, shift, unshift, working, secret, LIGHTS, lights, lit, litSum } from '../core/codes.js';
import { note, interest } from '../brain/model.js';
import { tellBtn } from '../notes/tell.js';

const STEP = 360 / N, clean = t => String(t).toUpperCase().replace(/[^A-Z ]/g, '').replace(/ +/g, ' ').slice(0, 18);
function render(root) {
  const S = load(), m = S.brain; if (S.doors && S.doors.codes) S.doors.codes.seen = true; interest(m, 'machines', 1); save();
  let mode = 'write', key = 3, rot = -3 * STEP, text = clean(S.settings.name ? `HI ${S.settings.name}` : 'HELLO') || 'HELLO', picked = 0, sec = null, cracked = false, clued = false, said = '', on = [0, 0, 0, 0, 0], target = null, made = false, counting = 0;
  const modes = h('div', { class: 'chips', role: 'group', 'aria-label': 'What to do' }), panel = h('section', { class: 'panel codes' });
  root.append(h('header', { class: 'head' }, h('h1', null, 'Codes'), h('p', { class: 'lede' }, 'A secret message is just letters turned into numbers, and numbers moved about.')), modes, panel);

  // ----- the wheel -----
  const at = (i, r) => { const a = (i * STEP - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
  const ringOut = s('g', null), ringIn = s('g', { class: 'code-turn' }), keyNo = s('text', { y: 12, class: 'code-key' }), wheel = s('svg', { viewBox: '-160 -160 320 320', class: 'code-wheel', role: 'img' }, s('circle', { r: 154, class: 'code-outer' }), ringOut, s('circle', { r: 111, class: 'code-inner' }), ringIn, s('circle', { r: 68, class: 'code-hub' }), s('text', { y: -22, class: 'code-keyword' }, 'key'), keyNo);
  const outs = [...ABC].map((ch, i) => { const [x, y] = at(i, 132), dot = s('circle', { cx: x, cy: y, r: 14, class: 'code-dot' }), t = s('text', { x, y: y + 6.5, class: 'code-l' }, ch); ringOut.append(dot, t); return { dot, t }; });
  const ins = [...ABC].map((ch, i) => { const [x, y] = at(i, 90), g = s('g', null), dot = s('circle', { cx: x, cy: y, r: 13.5, class: 'code-dot' }), t = s('text', { x, y: y + 6, class: 'code-l in' }, ch); g.append(dot, t); ringIn.append(g); return { dot, t, g, x, y }; });
  function paintWheel() {
    ringIn.setAttribute('transform', `rotate(${rot.toFixed(2)})`); keyNo.textContent = String(key);
    const plain = new Set([...(mode === 'crack' && sec ? unshift(sec.code, key) : text)].filter(number));
    outs.forEach((o, i) => o.dot.setAttribute('class', 'code-dot' + (plain.has(ABC[i]) ? ' on' : '')));
    // the blue ring's letters stay upright as it turns
    ins.forEach((o, i) => { const lit2 = plain.has(letter(i + 1 - key)); o.g.setAttribute('transform', `rotate(${(-rot).toFixed(2)} ${o.x.toFixed(2)} ${o.y.toFixed(2)})`); o.dot.setAttribute('class', 'code-dot' + (lit2 ? ' sun' : '')); o.t.setAttribute('class', 'code-l in' + (lit2 ? ' sun' : '')); });
    wheel.setAttribute('aria-label', `The code wheel. The key is ${key}: A turns into ${letter(1 + key)}.`);
  }
  function setKey(k, smooth) {
    const next = ((k % N) + N) % N, from = rot; let to = -next * STEP; while (to - from > 180) to -= 360; while (to - from < -180) to += 360;
    if (next !== key) { key = next; sfx.tick(key); said = ''; side(); }
    if (!smooth || reduced()) { rot = to; return paintWheel(); }
    const t0 = performance.now(), go = t => { const u = Math.min(1, (t - t0) / 180); rot = from + (to - from) * (1 - (1 - u) ** 3); paintWheel(); if (u < 1 && wheel.isConnected) requestAnimationFrame(go); }; requestAnimationFrame(go);
  }
  // turning the blue ring with a finger
  let drag = null; const angleOf = e => { const r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  wheel.addEventListener('pointerdown', e => { drag = { a: angleOf(e), rot }; try { wheel.setPointerCapture(e.pointerId); } catch { /* fine */ } });
  wheel.addEventListener('pointermove', e => { if (!drag) return; let d = angleOf(e) - drag.a; while (d > 180) d -= 360; while (d < -180) d += 360; rot = drag.rot + d; const k = ((Math.round(-rot / STEP) % N) + N) % N; if (k !== key) { key = k; sfx.tick(key); said = ''; side(); } paintWheel(); });
  for (const ev of ['pointerup', 'pointercancel']) wheel.addEventListener(ev, () => { if (!drag) return; drag = null; setKey(key, true); });
  const turner = h('div', { class: 'code-wheelbox' }, wheel, h('div', { class: 'row code-turns' }, h('button', { type: 'button', 'aria-label': 'Turn back one letter', onclick: () => setKey(key - 1, true) }, 'Back one'), h('button', { type: 'button', 'aria-label': 'Turn on one letter', onclick: () => setKey(key + 1, true) }, 'On one')), h('p', { class: 'fine' }, 'Turn the blue ring with your finger. The outside ring is the real letter, the blue ring is what it turns into.'));

  // ----- the words beside the wheel -----
  const sideEl = h('div', { class: 'code-side', 'aria-live': 'polite' });
  const tiles = (str, cls, tap) => h('div', { class: 'code-tiles' }, [...str].map((ch, i) => (ch === ' ' ? h('span', { class: 'code-gap' }) : tap ? h('button', { type: 'button', class: 'code-tile ' + cls + (i === picked ? ' picked' : ''), 'aria-label': `Letter ${ch}`, onclick: () => { picked = i; sfx.tap(); side(); } }, ch) : h('span', { class: 'code-tile ' + cls }, ch))));
  function side() {
    if (mode === 'write') {
      const code = shift(text, key); if (!number(text[picked] || '')) picked = [...text].findIndex(number);
      const input = h('input', { type: 'text', value: text, maxlength: '18', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Your message', oninput: () => { const p = input.selectionStart; text = clean(input.value); input.value = text; try { input.setSelectionRange(p, p); } catch { /* fine */ } paintWheel(); drawWrite(); } });
      const out = h('div', null); clear(sideEl).append(h('label', { class: 'code-label' }, 'Your message', input), out);
      const drawWrite = () => { const c2 = shift(text, key), ch = text[picked];
        clear(out).append(h('p', { class: 'code-label' }, 'In code'), tiles(c2, 'sun', false), !text.trim() ? h('p', null, 'Type something to hide.') : key === 0 ? h('p', null, 'The key is 0, so nothing has moved. Turn the blue ring.') : [h('p', { class: 'code-label' }, 'Tap a letter to see how it moved'), h('div', { class: 'code-tiles' }, [...text].map((c3, i) => (c3 === ' ' ? h('span', { class: 'code-gap' }) : h('button', { type: 'button', class: 'code-tile' + (i === picked ? ' picked' : ''), onclick: () => { picked = i; sfx.tap(); drawWrite(); } }, c3)))),
          number(ch || '') ? h('div', { class: 'code-work' }, working(ch, key).map(l => h('p', null, rich(l)))) : null,
          h('div', { class: 'row' }, tellBtn(`A secret message for Dad: ${c2}`, { answer: `It says ${text}. The key is ${key}.` })), h('p', { class: 'fine' }, 'Put it on your list, then give Dad the key. To read it he turns the wheel to the key and looks from the blue ring out.')]); };
      return drawWrite(), void code;
    }
    if (mode === 'crack' && sec) {
      const now = unshift(sec.code, key);
      return void clear(sideEl).append(h('p', { class: 'code-label' }, 'Someone sent this'), tiles(sec.code, 'sun'), h('p', { class: 'code-label' }, key === 0 ? 'Turn the blue ring and watch here' : `With a key of ${key}, it says`), tiles(now, cracked ? 'done' : ''), said ? h('p', { class: 'wonder-said' }, said) : null,
        cracked ? [h('p', { class: 'motion-big' }, rich(`Cracked. The key was ${sec.key}.`)), h('p', null, rich(`Every letter had been moved ${sec.key} ${sec.key === 1 ? 'place' : 'places'} along. There are only 25 keys to try, so someone patient can always crack a code like this one.`)), h('p', null, rich('Julius Caesar sent his secret letters this way more than 2,000 years ago, with a key of 3.')),
          h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', onclick: () => { sfx.tap(); fresh(); } }, 'Another one'), tellBtn('How to crack a shift code', { answer: 'Try every key. There are only 25.' }))]
          : [clued ? h('p', null, `The real word starts with ${sec.word[0]}.`) : null, h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', disabled: key === 0, onclick: () => { if (now === sec.word) { cracked = true; said = ''; sfx.yes(); note(m, 'co.shift', clued ? 'help' : 'right', { day: dayNo() }); interest(m, 'machines', 1); save(); } else { sfx.hmm(); said = `${now} isn't the word it started as. Keep turning.`; } side(); paintWheel(); } }, 'That\'s a word!'), clued ? null : h('button', { type: 'button', onclick: () => { clued = true; sfx.tap(); side(); } }, 'A clue'), h('button', { type: 'button', class: 'quiet', onclick: () => { sfx.tap(); fresh(); } }, 'A different one')),
            h('p', { class: 'fine' }, 'It is a real word with every letter moved the same number of places. Turn the ring until it reads.')]);
    }
  }
  function fresh() { sec = secret(Math.random, sec ? sec.word : ''); cracked = false; clued = false; said = ''; setKey(0, true); side(); paintWheel(); }

  // ----- the lights -----
  function lamps() {
    const total = lit(on), bulbs = h('div', { class: 'lamps' }, LIGHTS.map((v, i) => h('button', { type: 'button', class: 'lamp' + (on[i] ? ' on' : ''), 'aria-pressed': String(!!on[i]), 'aria-label': `The light worth ${v}`, onclick: () => { if (counting) return; on[i] = on[i] ? 0 : 1; (on[i] ? sfx.tap : sfx.tick)(); check(); lamps(); } }, h('span', { class: 'lamp-bulb' }), h('span', { class: 'lamp-worth' }, String(v)))));
    const name = clean(S.settings.name || '').replace(/ /g, '');
    clear(panel).append(h('div', { class: 'lights' }, target != null ? h('p', { class: 'motion-big' }, rich(made ? `You made ${target}.` : `Make ${target}.`)) : h('p', { class: 'code-label' }, 'Tap the lights on and off'), bulbs,
      h('p', { class: 'lamp-total' }, rich(total ? litSum(on) : '0')), h('p', { class: 'lamp-bits' }, on.join(' ')),
      total >= 1 && total <= N ? h('p', null, rich(`Letter ${total} is ${letter(total)}.`)) : null,
      made ? h('p', null, rich(`${litSum(on)}. That is the only way these five lights can make ${target}.`)) : null,
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary big', disabled: !!counting, onclick: () => { sfx.tap(); let t = target; while (t === target || t === total) t = 1 + Math.floor(Math.random() * 31); target = t; made = false; lamps(); } }, target == null ? 'Give me a number to make' : 'Another number'), h('button', { type: 'button', disabled: !!counting, onclick: count }, 'Watch it count'), h('button', { type: 'button', class: 'quiet', disabled: !!counting, onclick: () => { on = [0, 0, 0, 0, 0]; made = false; sfx.tap(); lamps(); } }, 'All off')),
      h('p', null, rich('Each light is worth double the one on its right: 1, 2, 4, 8, 16. With five of them you can make every number from 0 to 31.')),
      h('p', null, rich('This is how a computer keeps every number, letter and picture: with tiny switches that are on or off. A real computer uses 8 lights for a letter, and for a capital letter the last 5 are exactly these.')),
      name ? [h('p', { class: 'code-label' }, 'Your name in lights'), h('div', { class: 'name-lights' }, [...name].map(ch => h('div', { class: 'name-row' }, h('b', null, ch), lights(number(ch)).map(b => h('span', { class: 'mini' + (b ? ' on' : '') })), h('span', { class: 'name-no' }, String(number(ch))))))] : null,
      tellBtn('How to count to 31 with five lights', { answer: 'They are worth 16, 8, 4, 2 and 1. 13 is 8 + 4 + 1.' })));
  }
  function check() { if (target != null && !made && lit(on) === target) { made = true; sfx.yes(); note(m, 'co.bits', 'right', { day: dayNo() }); interest(m, 'machines', 1); save(); } }
  function count() { if (counting) return; target = null; made = false; let n = 0; const tick = () => { if (!panel.isConnected || mode !== 'lights') return (counting = 0); on = lights(n); sfx.tick(n); lamps(); if (n >= 31) return (counting = 0), lamps(); n++; counting = setTimeout(tick, reduced() ? 250 : 420); }; counting = 1; tick(); }

  function build() {
    clear(modes).append([['write', 'Write a secret'], ['crack', 'Crack a code'], ['lights', 'On and off']].map(([id, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(mode === id), onclick: () => { if (mode === id) return; sfx.tap(); clearTimeout(counting); counting = 0; mode = id; said = ''; build(); } }, label)));
    if (mode === 'lights') return lamps();
    clear(panel).append(h('div', { class: 'code-grid' }, turner, sideEl));
    if (mode === 'crack') { if (!sec) return fresh(); setKey(cracked ? sec.key : 0, false); } else if (key === 0) setKey(3, false);
    side(); paintWheel();
  }
  build();
  return () => { clearTimeout(counting); };
}
export { render };

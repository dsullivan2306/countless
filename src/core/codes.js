// Codes: two ways of hiding things in numbers.
//   The shift code: give every letter its number (A is 1, Z is 26), add the key, and after 26 go round to 1 again,
//   the way a clock goes round after 12. Julius Caesar wrote to his generals this way, with a key of 3.
//   Lights: five lights worth 16, 8, 4, 2 and 1. Each is on or off, and together they make every number from 0 to
//   31, each in exactly one way. It is how every computer keeps every number: a real computer uses 8 lights for a
//   letter, and for a capital letter the last five are exactly these.
import { MINUS } from './numbers.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', N = ABC.length;
const number = ch => ABC.indexOf(String(ch).toUpperCase()) + 1;          // A is 1 ... Z is 26; 0 for anything that isn't a letter
const letter = n => ABC[((n - 1) % N + N) % N];
const shift = (text, key) => [...String(text).toUpperCase()].map(ch => (number(ch) ? letter(number(ch) + key) : ch)).join('');
const unshift = (text, key) => shift(text, -key);
// how one letter gets shifted, a step at a time; every line with "=" is a true sum
function working(ch, key) {
  const n = number(ch), sum = n + key; if (!n) return [];
  return [`${ch.toUpperCase()} is letter ${n}.`, `${n} + ${key} = ${sum}`, ...(sum > N ? [`There are only ${N} letters, so go round again: ${sum} ${MINUS} ${N} = ${sum - N}`] : []), `Letter ${sum > N ? sum - N : sum} is ${letter(sum)}.`];
}
// words to crack
const WORDS = ['PLANET', 'SEVEN', 'MOON', 'ROCKET', 'DRAGON', 'PIZZA', 'TIGER', 'CASTLE', 'ROBOT', 'JUNGLE', 'COMET', 'WIZARD', 'PUZZLE', 'ZEBRA', 'OCEAN', 'THUNDER', 'GALAXY', 'NINETY', 'BANANA', 'PIRATE', 'MILLION', 'SQUARE', 'ISLAND', 'VOLCANO'];
function secret(r = Math.random, not = '') { let word = not; while (word === not) word = WORDS[Math.floor(r() * WORDS.length)]; const key = 1 + Math.floor(r() * (N - 1)); return { word, key, code: shift(word, key) }; }

const LIGHTS = [16, 8, 4, 2, 1];
const lights = n => LIGHTS.map(v => (n & v ? 1 : 0));                     // 13 -> [0, 1, 1, 0, 1]
const lit = on => LIGHTS.reduce((t, v, i) => t + (on[i] ? v : 0), 0);
// the sum the lit lights make: "8 + 4 + 1 = 13"
const litSum = on => { const parts = LIGHTS.filter((_, i) => on[i]); return parts.length ? `${parts.join(' + ')} = ${lit(on)}` : '0'; };
export { ABC, N, number, letter, shift, unshift, working, WORDS, secret, LIGHTS, lights, lit, litSum };

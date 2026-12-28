// Surprises that are true. Most days there's nothing special to say, and then one day there is: he's a square
// number of days old, or the date reads the same backwards, or the clock says 12:34. Nothing here is a reward for
// doing anything; it's the world being interesting on its own. Pure functions, checked by tests/more.mjs.
import { fmt, isPrime, rootOf, cubeOf, pow2Of, isPalindrome } from './numbers.js';
import { dayOfYear, between, birthdayIn, age, addDays, sameDay } from './dates.js';
import { sun } from './sun.js';

// something worth saying about being n days old, or null. The rarest thing wins.
function ageSpecial(n) {
  if (n < 1) return null;
  const f = fmt(n), r = rootOf(n), c = cubeOf(n), p = pow2Of(n);
  if (n % 1000 === 0) return `Today you are exactly ${f} days old. A day like this comes only once every 1,000 days.`;
  if (c > 1) return `You are ${f} days old today, and ${f} is ${c} × ${c} × ${c}. A cube day. They are very rare.`;
  if (p > 3) return `You are ${f} days old today. Start at 1 and double it ${p} times: that's ${f}.`;
  if (r > 1) return `You are ${f} days old today, and ${f} is ${fmt(r)} × ${fmt(r)}. A square day.`;
  if (n % 100 === 0) return `Today you are ${f} days old. A round hundred.`;
  if (new Set(String(n)).size === 1 && n > 10) return `You are ${f} days old today. Every digit the same.`;
  if (isPalindrome(n)) return `You are ${f} days old today. Read it backwards: still ${f}.`;
  if (isPrime(n)) return `You are ${f} days old today, and ${f} is prime. Nothing fits into it but 1 and itself.`;
  return null;
}
// everything special about one day. o: { today, birth, place }
function daySpecials(o) {
  const { today: t, birth, place } = o, out = [], yy = t.y % 100, digits = `${t.m}${t.d}${String(yy).padStart(2, '0')}`, n = dayOfYear(t);
  if (birth && sameDay(birthdayIn(birth, t.y), t) && t.y > birth.y) out.push(`Happy birthday. You are ${t.y - birth.y} today, and ${fmt(between(birth, t))} days old.`);
  if (t.m === 3 && t.d === 14) out.push('Today is Pi Day: March 14, or 3.14, which is how pi starts.');
  if (t.m === 2 && t.d === 29) out.push('Today is a leap day. It only comes round once every 4 years.');
  if (t.m === t.d && t.m * t.d === yy) out.push(`Today is ${t.m}/${t.d}/${yy}, and ${t.m} × ${t.d} = ${yy}. People call that Square Root Day.`);
  else if (digits.length >= 4 && digits === [...digits].reverse().join('')) out.push(`Today's date is ${t.m}/${t.d}/${String(yy).padStart(2, '0')}. Take out the slashes and it reads the same backwards: ${digits}.`);
  if (n === 100 || n === 200 || n === 300) out.push(`Today is day ${n} of the year.`);
  if (birth) {
    const a = age(birth, t), s = ageSpecial(a.totalDays); if (s && !(sameDay(birthdayIn(birth, t.y), t))) out.push(s);
    if (a.days === 0 && a.months > 0) out.push(a.months === 6 ? `Half-birthday: today you are exactly ${a.years} and a half.` : `Today you are exactly ${a.years} years and ${a.months} ${a.months === 1 ? 'month' : 'months'} old.`);
  }
  if (place) {
    // the first day, in the week around today, to reach the least (or the most) daylight
    const ls = [-3, -2, -1, 0, 1, 2, 3].map(d => sun(addDays(t, d), place).light), lo = Math.min(...ls), hi = Math.max(...ls);
    if (hi > lo && ls.indexOf(lo) === 3) out.push('Today is the shortest day of the year. From tomorrow, the daylight starts to grow again.');
    if (hi > lo && ls.indexOf(hi) === 3) out.push('Today is the longest day of the year. Nobody gets more daylight than this.');
  }
  return out;
}
// a clock time worth pointing out, or null. h is 0 to 23.
function clockSpecial(h, m) {
  const h12 = (h + 11) % 12 + 1, s = `${h12}:${String(m).padStart(2, '0')}`;
  if (s === '12:34') return 'It\'s 12:34. The clock is counting: 1, 2, 3, 4.';
  if (s === '1:23') return 'It\'s 1:23. The clock is counting: 1, 2, 3.';
  if (s === '3:14') return 'It\'s 3:14. Pi o\'clock: pi starts 3.14.';
  if (s === '11:11') return 'It\'s 11:11. Four ones in a row.';
  if (h12 <= 5 && m === h12 * 11) return `It's ${s}. Every digit the same.`;
  if (s === '10:10' || s === '12:12') return `It's ${s}. The same number twice.`;
  if (s === '12:21' || s === '10:01') return `It's ${s}. It reads the same backwards.`;
  return null;
}
export { ageSpecial, daySpecials, clockSpecial };

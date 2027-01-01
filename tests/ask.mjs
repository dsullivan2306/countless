// Checks the question machine: what it understands, and that every answer and every step is true.
// "Now" is fixed at Sunday, December 27, 2026, 3 in the afternoon, with a made-up birthday (not Jasper's) of March 14, 2020.
import { ok, eq, done, checkSums } from './t.mjs';
import { answer, clean, numify } from '../src/ask/parse.js';
import { fmt, MINUS } from '../src/core/numbers.js';
import * as D from '../src/core/dates.js';

const ctx = { now: new Date(2026, 11, 27, 15, 0, 0), birth: { y: 2020, m: 3, d: 14 }, birthTime: '12:00', extras: [{ name: 'Grandma\'s birthday', m: 2, d: 3 }] };
for (const [a, b] of [['three hundred and sixty five', '365'], ['two million', '2000000'], ['a hundred', '100'], ['twenty-five', '25'], ['one thousand two hundred', '1200'], ['a million times a million', '1000000 times 1000000'], ['7 years', '7 years'], ['ninety nine thousand nine hundred ninety nine', '99999'], ['a second', 'a second'], ['3 billion', '3000000000'], ['five hundred', '500'], ['one hundred five', '105']]) eq(numify(a), b, `numify("${a}")`);
eq(clean('How many seconds in 7 years?'), 'how many seconds in 7 years', 'clean'); eq(clean('What is 1,000,000 + 1?'), 'what is 1000000 + 1', 'clean commas');

// [question, the big answer, unit (or null), extra bit (or null)]
const T = [
  ['How many seconds in 7 years?', '220,752,000', 'seconds'], ['how many seconds are in a day', '86,400', 'seconds'], ['how many minutes in a year', '525,600', 'minutes'], ['How many minutes are there in an hour?', '60', 'minutes'],
  ['how many hours is 10000 seconds', '2', 'hours', 'and 46 minutes and 40 seconds left over'], ['how long is a million seconds', '11', 'days', 'and 13 hours, 46 minutes and 40 seconds left over'], ['how many weeks in a year', '52', 'weeks', 'and 1 day left over'],
  ['how many days in 3 weeks', '21', 'days'], ['how many inches in a mile', '63,360', 'inches'], ['how many pennies in 20 dollars', '2,000', 'pennies'], ['how many months in 10 years', '120', 'months'], ['7 years in seconds', '220,752,000', 'seconds'], ['how many seconds in a billion years', '31,536,000,000,000,000', 'seconds'],
  ['how many seconds in one hundred years', '3,153,600,000', 'seconds'], ['how many days in a century', '36,500', 'days'], ['how many years is 1000 days', '2', 'years', 'and 270 days left over'], ['how many feet in 3 miles', '15,840', 'feet'], ['how many quarters make a dollar', '4', 'quarters'],
  ['how many years since 1969', '57', 'years'], ['how long ago was 1776', '250', 'years'], ['how many years until 2050', '24', 'years'], ['how many years from 1903 to 1969', '66', 'years'], ['what year was it 100 years ago', '1926', null], ['what year will it be in 50 years', '2076', null], ['how many years since 2560 bc', '4,585', 'years'], ['what year was it 3000 years ago', '975 BC', null],
  ['how many days until christmas', '363', 'days'], ['how many days until new year', '5', 'days'], ['how many sleeps until my birthday', '77', 'days'], ['how many days until june 9', '164', 'days'], ['how long until my birthday', '77', 'days'], ['how many hours until halloween', '7,392', 'hours'], ['how many days since my birthday', '288', 'days'], ['how many days since july 4', '176', 'days'],
  ['how many days until grandma\'s birthday', '38', 'days'], ['how many weeks until my birthday', '11', 'weeks'], ['how many days until tomorrow', '1', 'day'], ['how many days until saturday', '6', 'days'], ['how many days until june 9 2030', '1,260', 'days'], ['how many days until january 10', '14', 'days'],
  ['how old am i', '6', 'years old', 'and 9 months, 13 days'], ['how old am i in days', '2,479', 'days old'], ['how many days old am i', '2,479', 'days old'], ['how many seconds old am i', '214,185,600', 'seconds old'], ['how many seconds have i been alive', '214,185,600', 'seconds old'], ['how old am i in months', '81', 'months old'], ['how old am i in weeks', '354', 'weeks old', 'and 1 day left over'],
  ['how old will i be in 2040', '20', 'years'], ['when will i be 10', 'March 14, 2030', null, 'Thursday'], ['when will i be 3000 days old', 'May 31, 2028', null, 'Wednesday'], ['when do i turn 7', 'March 14, 2027', null, 'Sunday'], ['how old is someone born in 1985', '41', 'years'],
  ['what day was july 20 1969', 'Sunday', null], ['what day is christmas', 'Saturday', null], ['what day will it be in 100 days', 'Tuesday', null, 'April 6, 2027'], ['what is the date in 30 days', 'Tuesday', null, 'January 26, 2027'], ['what day is it', 'Sunday', null, 'December 27, 2026'], ['what day was it 1000 days ago', 'Monday', null, 'April 1, 2024'],
  ['what day is my birthday in 2030', 'Thursday', null], ['when is thanksgiving', 'November 25', null], ['what day of the week was march 14 2020', 'Saturday', null],
  ['is 2028 a leap year', 'Yes', null], ['is 1900 a leap year', 'No', null], ['is 2100 a leap year', 'No', null], ['was 2000 a leap year', 'Yes', null], ['is 2026 a leap year', 'No', null], ['when is the next leap year', '2028', null], ['how many days in february', '28', 'days'], ['how many days in february 2028', '29', 'days'], ['how many days in april', '30', 'days'], ['how many days are in december', '31', 'days'], ['how many days in 2028', '366', 'days'], ['what day of the year is it', '361', null],
  ['is 91 prime', 'No', null], ['is 97 a prime number', 'Yes', null], ['is 144 a square number', 'Yes', null], ['is 145 square', 'No', null], ['is 36 a triangle number', 'Yes', null], ['is 7 even', 'No', null], ['factors of 36', '1, 2, 3, 4, 6, 9, 12, 18, 36', null], ['what is 10 in binary', '1010', null], ['2026 in roman numerals', 'MMXXVI', null], ['what comes after 999', '1,000', null],
  ['23 + 48', '71', null], ['what is 7 times 8', '56', null], ['100 minus 37', '63', null], ['12 x 12', '144', null], ['what is 144 divided by 12', '12', null], ['17 divided by 5', '3', null, 'with 2 left over'], ['2 + 3 x 4', '14', null], ['(2 + 3) x 4', '20', null], ['half of 90', '45', null], ['double 64', '128', null], ['5 squared', '25', null], ['2 to the power of 10', '1,024', null], ['5 - 8', MINUS + '3', null],
  ['a million times a million', '1,000,000,000,000', null], ['three hundred sixty five times twenty four', '8,760', null], ['1/2 + 1/3', '5/6', null], ['7 + 5 + 3', '15', null], ['what is 1,000,000 + 1?', '1,000,001', null], ['99 plus 1', '100', null], ['10 take away 4', '6', null], ['7 / 2', '3', null, 'with 1 left over'], ['2 to the power of 100', '1,267,650,600,228,229,401,496,703,205,376', null],
  ['round 4567 to the nearest hundred', '4,600', null], ['what is 238,855 rounded to the nearest thousand', '239,000', null], ['round 45 to the nearest ten', '50', null], ['round 92,955,807 to the nearest million', '93,000,000', null], ['round 123 to the nearest thousand', '0', null], ['44 to the nearest 10', '40', null], ['round 1234567 to the nearest ten thousand', '1,230,000', null], ['what is 9999 rounded to the nearest 100', '10,000', null], ['round 500 to the nearest hundred', '500', null],
  ['how far can you see from 100 feet', 'About 12', 'miles'], ['how far can i see from 4 feet up', 'About 2.4', 'miles'], ['How far could we see from 250 miles up?', 'About 1,371', 'miles'], ['how far can you see from 29,032 feet high', 'About 209', 'miles'],
  ['what is the biggest number', 'There isn\'t one', null], ['what is the littlest number', 'There isn\'t one', null], ['What is the smallest number?', 'There isn\'t one', null], ['what is zeno\'s paradox', 'A puzzle about halves', null], ['what is a googol', '1 with 100 zeros', null], ['what is infinity', 'Not a number', null], ['what is pi', 'A little more than 3', null],
];
for (const [q, big, unit, extra] of T) {
  const w = answer(q, ctx);
  ok(w.ok && w.answer, `"${q}" is understood (${w.why || ''})`); if (!w.ok || !w.answer) continue;
  eq(w.answer.big, big, `"${q}"`); if (unit !== undefined) eq(w.answer.unit ?? null, unit, `"${q}" unit`); if (extra) eq(w.answer.extra, extra, `"${q}" extra`);
  ok(w.title && w.steps.length && w.answer.line !== undefined, `"${q}" has a title, steps and a line to say`);
  // every gear is true: its sum, its "here's how", and each gear picks up where the last one stopped
  for (const s of w.steps) {
    if (s.eq && /^[\d, +−×÷]+$/.test(s.eq) && typeof s.out === 'bigint' && s.rem == null) checkSums([`${s.eq} = ${fmt(s.out)}`], `"${q}" gear ${s.eq}`);
    if (s.rem != null) { const [x, y] = s.eq.split(' ÷ ').map(t => BigInt(t.replace(/,/g, ''))); ok(x === s.out * y + s.rem && s.rem < y, `"${q}" gear ${s.eq} = ${s.out} left over ${s.rem}`); }
    if (s.how) checkSums(s.how, `"${q}" how`); if (s.say) checkSums([s.say], `"${q}" say`);
    if (s.op && s.op.t === '×') ok(BigInt(s.op.a) * BigInt(s.op.b) === s.out, `"${q}" gear ${s.eq} matches its op`);
  }
  checkSums(w.notes, `"${q}" notes`);
}
// things it should say no to, and why
for (const [q, why] of [['how many seconds in a mile', 'mix'], ['how many days in 6 months', 'months'], ['10 divided by 0', 'zero'], ['why is the sky blue', 'unknown'], ['', 'unknown'], ['how many dinosaurs were there', 'unknown'], ['9 to the power of 999', 'big']]) { const w = answer(q, ctx); ok(!w.ok && w.why === why, `"${q}" should be "${why}", got ${w.ok ? 'an answer' : w.why}`); }
for (const q of ['how old am i', 'how many days until my birthday', 'when will i be 10', 'how old will i be in 2040', 'what day is my birthday']) eq(answer(q, { ...ctx, birth: null }).why, 'birthday', `"${q}" with no birthday set`);
eq(answer('36', ctx).href, '#/n/36', 'a bare number goes to its page'); eq(answer('what is 1000000', ctx).href, '#/n/1000000', 'so does "what is"');
// a billion seconds old: check against the clock itself
{ const w = answer('when will i be 1 billion seconds old', ctx), at = new Date(new Date(2020, 2, 14, 12).getTime() + 1e12); eq(w.answer.big, D.short(D.todayOf(at)), 'a billion seconds old'); ok(w.answer.line.includes(D.clock(at.getHours(), at.getMinutes())), 'and the time of day'); eq(at.getFullYear(), 2051, 'which is in 2051'); }
// days until every day of the next two years, against the calendar, with the month-by-month steps adding up
for (let n = 1; n <= 730; n += 3) { const d = D.addDays(D.todayOf(ctx.now), n), w = answer(`how many days until ${D.MONTHS[d.m - 1]} ${d.d} ${d.y}`, ctx); eq(w.answer.big, fmt(n), `days until ${D.short(d)}`); for (const s of w.steps) if (s.eq) checkSums([`${s.eq} = ${fmt(s.out)}`], `days until ${D.short(d)}: ${s.eq}`); const w2 = answer(`what day is ${D.MONTHS[d.m - 1]} ${d.d} ${d.y}`, ctx); eq(w2.answer.big, D.weekday(d), `weekday of ${D.short(d)}`); }
// seconds in n years, for lots of n
for (let n = 1; n <= 3000; n += 37) eq(answer(`how many seconds in ${n} years`, ctx).answer.big, fmt(BigInt(n) * 31536000n), `seconds in ${n} years`);
// plain sums against the computer's own arithmetic
for (let a = 0; a < 400; a += 13) for (let b = 1; b < 400; b += 17) { eq(answer(`${a} + ${b}`, ctx).answer.big, fmt(a + b), `${a}+${b}`); eq(answer(`${a} times ${b}`, ctx).answer.big, fmt(a * b), `${a}×${b}`); eq(answer(`${a + b} - ${b}`, ctx).answer.big, fmt(a), `${a + b}−${b}`); const w = answer(`${a} divided by ${b}`, ctx); eq(w.answer.big, fmt(Math.floor(a / b)), `${a}÷${b}`); }
// the two answers about the littlest number lead to its door
eq(answer('what is the littlest number', ctx).links.map(l => l.href).join(), '#/little/zoom', 'the littlest number leads to zooming in'); eq(answer('what is zeno\'s paradox', ctx).links.map(l => l.href).join(), '#/little/half', 'Zeno leads to the frog'); eq(answer('what is the biggest number', ctx).links.length, 0, 'an answer with nowhere to go has no link');
done('ask');

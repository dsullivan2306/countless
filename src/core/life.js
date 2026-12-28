// Number words hiding in real life: for the Number words page, the number pages, and the "words and real life" ideas.
// Every line is true. Where a word only roughly fits (a centipede never has exactly 100 legs), it says so.
const WORDS = [
  { w: 'half', n: 2, group: 'Parts', say: 'One of 2 equal parts.', where: ['Half an hour is 30 minutes.', 'A soccer game is played in 2 halves of 45 minutes.', 'Half a dollar is 50 cents.'] },
  { w: 'quarter', n: 4, group: 'Parts', say: 'One of 4 equal parts.', where: ['A football game has 4 quarters of 15 minutes each.', 'The coin is a quarter of a dollar: 25 cents.', 'A quarter of an hour is 15 minutes.', 'A year has 4 quarters of 3 months each.'] },
  { w: 'pair', n: 2, group: 'Groups', say: 'Two that go together.', where: ['A pair of socks. A pair of wings.'] },
  { w: 'trio', n: 3, group: 'Groups', say: 'A group of 3.', where: ['Three people singing together are a trio.'] },
  { w: 'quartet', n: 4, group: 'Groups', say: 'A group of 4.', where: ['A string quartet is 2 violins, a viola and a cello.'] },
  { w: 'dozen', n: 12, group: 'Groups', say: 'A group of 12.', where: ['Eggs and doughnuts come by the dozen.', '12 splits evenly into halves, thirds, quarters and sixths, which is why people liked it.'] },
  { w: 'baker\'s dozen', n: 13, group: 'Groups', say: 'A dozen and one more.', where: ['Long ago bakers threw in an extra loaf, to be sure nobody was short-changed.'] },
  { w: 'score', n: 20, group: 'Groups', say: 'An old word for 20.', where: ['Lincoln said "Four score and seven years ago". That\'s 4 × 20 + 7 = 87 years.'] },
  { w: 'gross', n: 144, group: 'Groups', say: 'A dozen dozens.', where: ['12 × 12 = 144. Pencils are still boxed this way.'] },
  { w: 'fortnight', n: 14, group: 'Time', say: 'Short for "fourteen nights".', where: ['Two weeks: 2 × 7 = 14.'] },
  { w: 'decade', n: 10, group: 'Time', say: '10 years.', where: ['The 2020s are a decade.'] },
  { w: 'century', n: 100, group: 'Time', say: '100 years.', where: ['The years 1901 to 2000 were the 20th century.'] },
  { w: 'millennium', n: 1000, group: 'Time', say: '1,000 years.', where: ['10 centuries make a millennium.'] },
  { w: 'uni-', n: 1, group: 'Beginnings', say: 'A word that starts this way has 1 of something.', where: ['A unicycle has 1 wheel. A unicorn has 1 horn.'] },
  { w: 'bi-', n: 2, group: 'Beginnings', say: 'Has 2 of something.', where: ['A bicycle has 2 wheels. Binoculars are for 2 eyes.'] },
  { w: 'tri-', n: 3, group: 'Beginnings', say: 'Has 3 of something.', where: ['A triangle has 3 corners. A tricycle has 3 wheels. Triceratops means "three-horned face".'] },
  { w: 'quad-', n: 4, group: 'Beginnings', say: 'Has 4 of something.', where: ['A quadrilateral has 4 sides. Quadruplets are 4 babies born together.'] },
  { w: 'pent-', n: 5, group: 'Beginnings', say: 'Has 5 of something.', where: ['A pentagon has 5 sides.'] },
  { w: 'hex-', n: 6, group: 'Beginnings', say: 'Has 6 of something.', where: ['A hexagon has 6 sides, like each cell in a honeycomb.'] },
  { w: 'oct-', n: 8, group: 'Beginnings', say: 'Has 8 of something.', where: ['An octopus has 8 arms. An octagon has 8 sides, like a stop sign.'] },
  { w: 'dec-', n: 10, group: 'Beginnings', say: 'Has to do with 10.', where: ['A decade is 10 years. Decimals count in tens.'] },
  { w: 'cent-', n: 100, group: 'Beginnings', say: 'Has to do with 100.', where: ['100 cents in a dollar. 100 centimeters in a meter.', 'Centipede means "hundred feet", but no centipede has exactly 100.'] },
  { w: 'milli-', n: 1000, group: 'Beginnings', say: 'Has to do with 1,000.', where: ['1,000 millimeters in a meter.', 'Million first meant "a big thousand": 1,000 × 1,000 = 1,000,000.'] },
  { w: 'kilo-', n: 1000, group: 'Beginnings', say: '1,000 of something.', where: ['A kilometer is 1,000 meters. A kilogram is 1,000 grams.'] },
  { w: 'September', n: 7, group: 'Months', say: 'Named for 7, though it\'s month 9.', where: ['The Roman year once began in March, so September really was the 7th month.'] },
  { w: 'October', n: 8, group: 'Months', say: 'Named for 8, though it\'s month 10.', where: ['Same beginning as octopus.'] },
  { w: 'November', n: 9, group: 'Months', say: 'Named for 9, though it\'s month 11.', where: ['When the start of the year moved to January, the old names stayed.'] },
  { w: 'December', n: 10, group: 'Months', say: 'Named for 10, though it\'s month 12.', where: ['Same beginning as decade and decimal.'] },
];
// how long games are: [sport, how many parts, what a part is called, minutes in each]
const GAMES = [['football', 4, 'quarters', 15], ['basketball in the NBA', 4, 'quarters', 12], ['soccer', 2, 'halves', 45], ['hockey', 3, 'periods', 20]];
// things about how a number is spelled
const letters = name => name.replace(/[^a-z]/gi, '').length;
function wordPlay(n, name) {
  const out = [`${name[0].toUpperCase() + name.slice(1)} is spelled with ${letters(name)} letters.`];
  if (n === 4) out.push('Four is the only number that has as many letters as it counts.');
  if (n === 40) out.push('Forty is the only number whose letters come in alphabetical order: f, o, r, t, y.');
  if (n === 1) out.push('Its letters run backwards through the alphabet: o, n, e.');
  if (n === 8) out.push('Put every number name in alphabetical order and eight comes first.');
  if (n === 0) out.push('Put every number name in alphabetical order and zero comes last.');
  if (n === 1000) out.push('Counting up from one, this is the first number with the letter a in its name (as long as you don\'t say "and").');
  return out;
}
export { WORDS, GAMES, letters, wordPlay };

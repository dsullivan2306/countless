// Secrets and real life. Some numbers have something odd about them that you'd never guess (a secret, kept folded
// until he opens it). And lots of numbers turn up in real life (where you meet them). Every line is true; the
// sums in them are checked by tests/more.mjs. Hunts are small things to go and find: a number from real life,
// brought back to the page it belongs to.
const SECRETS = {
  0: ['Nobody can divide by zero. Sharing 6 cookies among 0 people isn\'t a small number or a big number. It just doesn\'t mean anything.'],
  1: ['Multiply anything by 1 and nothing happens. It\'s the only number like that.'],
  2: ['2 is the only even prime. Every other even number has 2 fitting into it, so it can\'t be prime.'],
  3: ['A trick: a number splits evenly into 3 exactly when its digits add up to something that does.', 'Try 372: 3 + 7 + 2 = 12, and 12 splits into 3. So 372 does too: 3 × 124 = 372.'],
  6: ['6 is the same whether you add its smaller pieces or multiply them: 1 + 2 + 3 = 6, and 1 × 2 × 3 = 6.'],
  7: ['Share 1 among 7 and the answer never ends. The same six digits, 142857, come round and round forever.', 'Go and visit 142,857. It has a secret of its own.'],
  9: ['Multiply 9 by any number from 1 to 10 and add up the digits of the answer. You always get 9.', '9 × 7 = 63, and 6 + 3 = 9. 9 × 4 = 36, and 3 + 6 = 9.'],
  11: ['11 × 11 = 121', '111 × 111 = 12,321', '1,111 × 1,111 = 1,234,321', 'The digits climb up and back down. It keeps working all the way to nine ones.'],
  16: ['16 is 2 × 2 × 2 × 2, and it\'s also 4 × 4.', 'So four 2s multiplied together make the same as two 4s multiplied together. No other two different numbers can swap places like that.'],
  24: ['Line up 4 toys in a row. How many different orders are there? 4 × 3 × 2 × 1 = 24.'],
  36: ['36 is a square number and a triangle number at the same time. That almost never happens.', 'The next number that is both is 1,225.'],
  37: ['37 × 3 = 111', '37 × 6 = 222', '37 × 9 = 333', 'Keep going up in threes and you get all the way to 37 × 27 = 999.'],
  60: ['60 has more ways to be shared out than any smaller number: into 2, 3, 4, 5, 6, 10, 12, 15, 20 or 30.', 'That\'s one reason people long ago chose it for time: 60 seconds, 60 minutes.'],
  64: ['64 is a square and a cube at once: 8 × 8 = 64, and 4 × 4 × 4 = 64.'],
  100: ['Add up every number from 1 to 100 and you get 5,050.', 'The trick: pair 1 with 100, 2 with 99, 3 with 98. Every pair makes 101, and there are 50 pairs: 50 × 101 = 5,050.', 'The story goes that a boy called Gauss spotted that in school, in seconds.'],
  144: ['144 is a dozen dozens: 12 × 12 = 144.', 'It\'s also a Fibonacci number. It is the only square number in the whole Fibonacci list, apart from 1.'],
  153: ['Take each digit and multiply it by itself three times, then add them up.', '1 × 1 × 1 + 5 × 5 × 5 + 3 × 3 × 3 = 153', 'You get the number you started with.'],
  365: ['The days in a year hide a pattern.', '10 × 10 + 11 × 11 + 12 × 12 = 365', '13 × 13 + 14 × 14 = 365', 'Five squares in a row, and both sides come out the same.'],
  1001: ['1,001 = 7 × 11 × 13', 'Multiply any 3-digit number by 1,001 and it writes itself twice: 425 × 1,001 = 425,425.'],
  1089: ['Pick any 3-digit number whose first and last digits are at least 2 apart. Say 742.', 'Turn it round and take the smaller from the bigger: 742 − 247 = 495', 'Turn that round and add: 495 + 594 = 1,089', 'Whatever number you start with, you end on 1,089. Try it on Dad.'],
  1729: ['1,729 is the smallest number that is two cubes added together in two different ways.', '1 × 1 × 1 + 12 × 12 × 12 = 1,729', '9 × 9 × 9 + 10 × 10 × 10 = 1,729'],
  2520: ['2,520 is the smallest number that 1, 2, 3, 4, 5, 6, 7, 8, 9 and 10 all fit into, with nothing left over.'],
  5040: ['7 × 6 × 5 × 4 × 3 × 2 × 1 = 5,040', 'That\'s how many different orders 7 people can stand in a line.'],
  6174: ['Pick any 4-digit number that isn\'t all one digit. Put its digits in order, biggest first, then smallest first, and subtract.', 'Do the same with the answer. And again. Within 7 goes you always land on 6,174, and then you\'re stuck there:', '7,641 − 1,467 = 6,174'],
  142857: ['Multiply it by 2, 3, 4, 5 or 6 and the very same six digits come back, just starting in a different place.', '142,857 × 2 = 285,714', '142,857 × 3 = 428,571', '142,857 × 5 = 714,285', 'And then: 142,857 × 7 = 999,999'],
  1000000: ['A million seconds is about 11 and a half days.', 'A million minutes is nearly 2 years.', 'A million hours is about 114 years: longer than almost anyone has ever lived.'],
  12345679: ['The 8 is missing, and that\'s the secret.', '12,345,679 × 9 = 111,111,111', '12,345,679 × 18 = 222,222,222', '12,345,679 × 27 = 333,333,333'],
  111111111: ['Nine ones, times nine ones:', '111,111,111 × 111,111,111 = 12,345,678,987,654,321', 'Up to 9 and back down again.'],
  1000000000: ['A billion seconds is nearly 32 years. Ask the machine when you\'ll be a billion seconds old.'],
};
const REAL = {
  1: ['The Earth has 1 Moon.'], 2: ['2 eyes, 2 ears, 2 hands: lots of you comes in twos.'], 3: ['A triangle has 3 sides. A tricycle has 3 wheels.'], 4: ['4 seasons in a year. 4 legs on a dog. 4 strings on a violin.'],
  5: ['5 fingers on a hand. 5 arms on most starfish. 5 rings on the Olympic flag.'], 6: ['Every insect has 6 legs. Each cell of a honeycomb has 6 sides. A cube has 6 faces.'], 7: ['7 days in a week. 7 continents.'],
  8: ['An octopus has 8 arms and a spider has 8 legs. There are 8 planets going round the Sun.'], 9: ['9 innings in a baseball game. 9 squares in tic-tac-toe.'], 10: ['10 fingers, 10 toes. That\'s why we count in tens.'],
  11: ['11 players on a soccer team, and 11 on a football team on the field.'], 12: ['12 months in a year, 12 numbers on a clock, 12 eggs in a dozen, 12 inches in a foot.'], 13: ['13 stripes on the American flag.'],
  16: ['16 ounces in a pound.'], 18: ['18 holes on a golf course.'], 20: ['Children have 20 baby teeth.'], 24: ['24 hours in a day.'], 26: ['26 letters in the alphabet.'], 27: ['A baseball team gets 27 outs in a full game.'],
  28: ['28 days in most Februaries. 28 dominoes in a set.'], 32: ['A grown-up has 32 teeth. Water freezes at 32 degrees Fahrenheit.'], 36: ['36 inches in a yard.'], 50: ['50 states, so 50 stars on the flag.'],
  52: ['52 weeks in a year, and 52 cards in a deck.'], 60: ['60 seconds in a minute, 60 minutes in an hour.'], 64: ['64 squares on a chessboard.'], 88: ['88 keys on a piano.'], 90: ['A square corner is 90 degrees. A soccer game is 90 minutes.'],
  100: ['100 cents in a dollar. 100 years in a century. Water boils at 100 degrees Celsius.'], 180: ['A half turn is 180 degrees.'], 206: ['A grown-up has 206 bones.'], 212: ['Water boils at 212 degrees Fahrenheit.'],
  360: ['A full turn is 360 degrees.'], 365: ['365 days in most years.'], 366: ['366 days in a leap year.'], 1000: ['1,000 meters in a kilometer.'], 1440: ['1,440 minutes in a day.'], 5280: ['5,280 feet in a mile.'], 86400: ['86,400 seconds in a day.'],
};
// Number hunt: one a day. Each asks for a number from real life. (Nothing that would say where he lives.)
const HUNTS = ['Find a number printed on something in the kitchen. What is it?', 'How many windows can you count in your house?', 'How many books are on the shelf nearest to you?', 'What is the biggest number you can find on a cereal box?',
  'How many spoons are in the drawer?', 'How many red things can you see from where you are sitting?', 'What page is your bookmark on?', 'Watch the road for one minute. How many cars go past?', 'How many pillows are there in your house?',
  'How many shoes are by the door?', 'How many wheels are there in your garage?', 'How many trees can you see from the window?', 'How many doors are there in your house?', 'How many lights are switched on right now?',
  'How many buttons are on the remote control?', 'Count the stairs to your room. How many?', 'How many things are on the kitchen table?', 'How many chairs are there in your house?', 'Find a clock. How many minutes past the hour is it?',
  'How many pictures are hanging on the walls?', 'How many crayons or pencils can you find?', 'How many stuffed animals do you have?', 'How many pages are in the book you are reading?', 'How many steps is it from your bed to the kitchen?',
  'How many toothbrushes are in the bathroom?', 'How many magnets are on the fridge?', 'How many birds can you see or hear in one minute?', 'How many socks are in your drawer?', 'Find a ruler. How many inches long is your shoe?', 'How many cups are in the cupboard?'];
export { SECRETS, REAL, HUNTS };

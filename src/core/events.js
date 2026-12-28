// Things that happened, for the timeline and for "how many years ago" questions.
// "year" is the calendar year (negative for BC). "ago" is for things too old for a calendar: about how many years back.
// Every date here is the commonly accepted one; "about" marks the ones nobody can know exactly.
const EVENTS = [
  { id: 'bigbang', name: 'The universe begins', ago: 13_800_000_000, about: true, say: 'Everything we can see started out packed smaller than a grain of sand.' },
  { id: 'earth', name: 'The Sun and Earth form', ago: 4_600_000_000, about: true, say: 'A cloud of dust and gas pulled itself together.' },
  { id: 'life', name: 'First living things', ago: 3_700_000_000, about: true, say: 'Tiny, too small to see, and all in the sea.' },
  { id: 'animals', name: 'First animals', ago: 600_000_000, about: true, say: 'Soft sea creatures, long before bones or shells.' },
  { id: 'dinos', name: 'First dinosaurs', ago: 230_000_000, about: true, say: 'Some of the early ones were about the size of a dog.' },
  { id: 'stego', name: 'Stegosaurus lives', ago: 150_000_000, about: true, say: 'Stegosaurus was already a fossil when T. rex came along.' },
  { id: 'trex', name: 'Tyrannosaurus rex lives', ago: 67_000_000, about: true, say: 'T. rex lived closer in time to you than to Stegosaurus.' },
  { id: 'asteroid', name: 'An asteroid ends the age of dinosaurs', ago: 66_000_000, about: true, say: 'Birds are the dinosaurs that made it through.' },
  { id: 'people', name: 'First people like us', ago: 300_000, about: true, say: 'For almost all of that time, nobody could read or write.' },
  { id: 'ice', name: 'The last ice age ends', ago: 11_700, about: true, say: 'Ice more than a mile thick melted back toward the poles.' },
  { id: 'wheel', name: 'The wheel', year: -3500, about: true, say: 'First used for making pots, then for carts.' },
  { id: 'pyramid', name: 'The Great Pyramid is built', year: -2560, about: true, say: 'It was the tallest thing people had built for almost 4,000 years.' },
  { id: 'rome', name: 'Rome is founded', year: -753, about: true, say: 'The story says twin brothers, Romulus and Remus, started it.' },
  { id: 'press', name: 'The printing press', year: 1440, about: true, say: 'Before it, every book was copied out by hand.' },
  { id: 'columbus', name: 'Columbus crosses the Atlantic', year: 1492, say: 'He sailed with three ships.' },
  { id: 'independence', name: 'The Declaration of Independence', year: 1776, say: 'Signed in Philadelphia on the Fourth of July.' },
  { id: 'train', name: 'The first steam locomotive runs', year: 1804, say: 'It pulled 10 tons of iron at walking speed.' },
  { id: 'phone', name: 'The telephone', year: 1876, say: 'The first words spoken on it were "Mr. Watson, come here."' },
  { id: 'bulb', name: 'The light bulb that lasts', year: 1879, say: 'Edison\'s team tested thousands of materials to find one that worked.' },
  { id: 'flight', name: 'The Wright brothers fly', year: 1903, say: 'The first flight lasted 12 seconds.' },
  { id: 'moon', name: 'People walk on the Moon', year: 1969, say: 'From launch to landing took a little over 4 days.' },
  { id: 'web', name: 'The World Wide Web', year: 1989, say: 'It started as a way for scientists to share their notes.' },
  { id: 'iphone', name: 'The first iPhone', year: 2007, say: 'A phone, a music player and the internet in one pocket.' },
  { id: 'ipad', name: 'The first iPad', year: 2010, say: 'The kind of thing you might be holding right now.' },
];
// how many years back from the given year; there was no year 0, so BC years lose one
const yearsAgo = (e, thisYear) => (e.ago != null ? e.ago : e.year < 0 ? thisYear - e.year - 1 : thisYear - e.year);
const yearLabel = y => (y < 0 ? `${-y} BC` : String(y));

export { EVENTS, yearsAgo, yearLabel };

// Walks every screen in a real browser, in each state the app can be in (nothing set up; everything set up; set up
// with no place), does the main things on each, and fails if any stray word shows: "null", "undefined", "NaN",
// "[object". Run it against `npm run dev` before publishing anything that touches a page.
//   node tools/sweep.mjs            (needs Playwright: its own, or Skyrender's, or PLAYWRIGHT=/path/to/playwright/index.mjs)
const where = [process.env.PLAYWRIGHT, 'playwright', '/Users/dts/Desktop/Skyrender/node_modules/playwright/index.mjs'].filter(Boolean);
let pw = null; for (const w of where) { try { pw = await import(w); break; } catch { /* try the next */ } }
if (!pw) { console.error('Playwright not found.'); process.exit(1); }
const base = process.env.BASE || 'http://localhost:5199/', full = { name: 'Sam', birth: { y: 2020, m: 3, d: 14 }, birthTime: '', extras: [{ name: 'Grandma\'s birthday', m: 2, d: 3 }], place: { name: 'Nashville', lat: 36.1627, lon: -86.7816 }, send: false, allDoors: true, talk: false, sound: false, voice: '' };
const STATES = { 'nothing set up': null, 'everything set up': full, 'no place': { ...full, place: null }, 'no birthday': { ...full, birth: null, allDoors: false } };
const press = async (p, scope, digits) => { for (const d of String(digits)) await p.click(`${scope} .pad-key:text-is("${d}")`); await p.click(`${scope} .pad-go`); };
const DO = {
  'today': async p => { if (await p.$('.hunt .primary')) { await p.click('.hunt .primary'); await press(p, '.hunt', 7919); await p.waitForTimeout(300); } },
  'ask/How%20many%20seconds%20in%207%20years%3F': async p => { await p.click('.choice.soft'); await p.click('.all-btn'); await p.waitForTimeout(4600); },
  'ask/when%20will%20i%20be%2010': null, 'ask/17%20divided%20by%205': async p => { await p.click('.gear-btn'); await p.waitForTimeout(1200); }, 'ask/why%20is%20the%20sky%20blue': null, 'ask/what%20day%20is%20christmas': async p => { for (let i = 0; i < 3; i++) { const g = await p.$('.step:not(.done) .gear-btn'); if (!g) break; await g.click(); await p.waitForTimeout(1100); } },
  'numbers': async p => { await p.click('.chip:text-is("Counting by")'); await p.waitForTimeout(400); }, 'n/0': null, 'n/1': null, 'n/2': null,
  'n/36': async p => { await p.evaluate(() => { const r = document.querySelector('.dots input[type=range]'); r.value = 5; r.dispatchEvent(new Event('input')); }); await p.click('.dots-fall .quiet'); await p.waitForTimeout(500); },
  'n/1089': async p => { await p.click('.secretbox .primary'); await p.waitForTimeout(2400); }, 'n/1000003': null, 'n/999999999999': null,
  'time/year': async p => { await p.click('[aria-label="The year after"]'); await p.click('.leap button'); await p.waitForTimeout(300); }, 'time/year/2028/2/29': null,
  'time/line': async p => { await p.click('.ev[data-id=moon]'); await p.click('.ev[data-id=pyramid]'); await p.click('.ev[data-id=trex]'); },
  'play': async p => { for (const c of await p.$$('.gg-chip')) await c.click().catch(() => {}); const go = await p.$('.gg-ctl .primary:not([disabled])'); if (go) { await go.click(); await p.waitForTimeout(3600); } await p.click('.gg-ctl .quiet').catch(() => {}); },
  'parts': async p => { await p.click('[aria-label="Pieces: one more"]'); await p.click('.chip:text-is("Cut every piece in 3")'); await p.click('.chip:text-is("a day")'); await p.click('button:text-is("Hold this one to compare")'); await p.click('[aria-label="Taken: one less"]'); },
  'money': async p => { await p.click('.chip:text-is("Give change")'); for (const c of ['quarter', 'dime', 'penny']) await p.click(`[aria-label="Add a ${c}"]`); },
  'rules': async p => { await p.click('.rule-build + .row button'); await p.waitForTimeout(1600); for (const b of (await p.$$('.famous > li button')).slice(0, 3)) await b.click(); await p.waitForTimeout(1600); },
  'words': null, 'explore': null, 'shape': async p => { await p.click('[aria-label="Corners: one more"]'); await p.click('[aria-label="Join every: one more"]'); await p.waitForTimeout(200); },
  'real': async p => { const cards = await p.$$('.real'); await cards[9].$eval('.primary', b => b.click()); await press(p, '.real.open', 5); await p.waitForTimeout(200); await cards[0].$eval('.primary', b => b.click()); await p.click('.real.open .quiet'); await press(p, '.real.open', 30); await p.waitForTimeout(200); },
  'wonders': async p => { for (let i = 0; i < 6; i++) { const b = await p.$('.wonder-help button'); if (!b) break; await b.click(); await p.waitForTimeout(150); const s2 = await p.$('.wonder-help button'); if (s2) await s2.click(); await p.waitForTimeout(150); const n = await p.$('.wonder-next .primary'); if (n) await n.click(); await p.waitForTimeout(150); } },
  'blocks/999': async p => { await p.waitForTimeout(900); await p.click('button:text-is("+1")'); await p.waitForTimeout(1600); await p.click('.blocks-parts .linkish'); await p.waitForTimeout(400); },
  'motion': async p => { await p.waitForTimeout(900); await p.click('button:text-is("Let go")'); await p.waitForTimeout(4700); await p.click('.chip:text-is("A hammer and a feather")'); await p.click('button:text-is("Let go")'); await p.waitForTimeout(4700); await p.click('.chip:text-is("The ramp")'); await p.click('button:text-is("Let it roll")'); await p.waitForTimeout(4400); await p.click('.chip:text-is("Bells at 1, 4, 9, 16")'); await p.click('.chip:text-is("A steeper ramp")'); await p.click('button:text-is("Let it roll")'); await p.waitForTimeout(2400); await p.click('.chip:text-is("The pendulum")'); await p.click('.chip:text-is("A heavier weight")'); await p.click('.chip:text-is("On the Moon")'); await p.waitForTimeout(700); },
  'solids': async p => { await p.waitForTimeout(900); for (const k of ['Faces', 'Edges', 'Corners']) { await p.click(`.solids-kinds .chip:text("${k}")`); await p.click('button:text-is("Count them for me")'); await p.waitForTimeout(k === 'Edges' ? 7200 : 5200); } await p.click('button:text-is("Unfold it")'); await p.waitForTimeout(2300); },
  'solids/icosa': async p => { await p.waitForTimeout(900); const b = await (await p.$('.solids-stage')).boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.click('button:text-is("Unfold it")'); await p.waitForTimeout(2300); await p.click('button:text-is("Fold it up")'); await p.waitForTimeout(2300); },
  'chance': async p => { await p.waitForTimeout(900); await p.click('button:text-is("Drop 100")'); await p.click('.chip:text-is("Show the ways")'); await p.waitForTimeout(6500); await p.click('.chip:text-is("4 rows")'); await p.click('button:text-is("Drop 1")'); await p.waitForTimeout(2500); },
  'big': async p => { await p.waitForTimeout(500); for (const k of [-15, -9, -3, 0, 4, 7, 13, 21, 27]) { await p.evaluate(v => { const s = document.querySelector('.big-slide input'); s.value = v; s.dispatchEvent(new Event('input')); }, k); await p.waitForTimeout(120); } await p.click('button:text-is("10 times smaller")'); await p.waitForTimeout(1200); await p.click('button:text-is("Back to me")'); await p.waitForTimeout(1000); },
  'codes': async p => { await p.waitForTimeout(400); await p.fill('input[aria-label="Your message"]', 'xyz'); for (let i = 0; i < 3; i++) await p.click('button:text-is("On one")'); await p.click('.chip:text-is("Crack a code")'); await p.waitForTimeout(300); await p.click('button:text-is("On one")'); await p.click('button:text-is("That\'s a word!")'); await p.click('button:text-is("A clue")'); await p.click('.chip:text-is("On and off")'); await p.click('button:text-is("Give me a number to make")'); await p.click('.lamp >> nth=0'); await p.click('.lamp >> nth=4'); await p.waitForTimeout(200); },
  'balance': async p => { await p.waitForTimeout(900); const b = await (await p.$('.balance-stage')).boundingBox(); for (const fx of [0.3, 0.3, 0.75]) { await p.mouse.click(b.x + b.width * fx, b.y + b.height * 0.5); await p.waitForTimeout(250); } await p.click('.chip:text-is("Show the sums")'); await p.waitForTimeout(900); await p.click('.chip:text-is("Puzzles")'); await p.waitForTimeout(500); await p.mouse.click(b.x + b.width * 0.8, b.y + b.height * 0.5); await p.click('button:text-is("A clue")'); await p.waitForTimeout(700); },
  'chance/dice': async p => { await p.waitForTimeout(900); await p.click('button:text-is("Roll")'); await p.waitForTimeout(1500); await p.click('button:text-is("Roll 100 times")'); await p.click('.chip:text-is("Show the ways")'); await p.waitForTimeout(4200); await p.click('.dice-cell:text-is("7") >> nth=0'); await p.waitForTimeout(300); },
  'blocks/0': async p => { await p.waitForTimeout(700); }, 'blocks/9999999999': async p => { await p.waitForTimeout(900); },
  'blocks': async p => { await p.waitForTimeout(700); await p.click('.chip:text-is("A times box")'); await p.click('[aria-label="Tall: one more"]'); await p.click('button:text-is("Turn it round")'); await p.waitForTimeout(1300); },
  'sky': async p => { await p.waitForTimeout(900); await p.click('.chip:text-is("From far away")'); await p.evaluate(() => { const d = document.querySelector('[aria-label="Day of the year"]'); d.value = 172; d.dispatchEvent(new Event('input')); }); await p.waitForTimeout(500); },
  'book': null, 'dad': null, 'setup/nonsense': null, 'lock/motion': null, 'lock/big': null, 'lock/codes': null, 'lock/chance': null, 'lock/nonsense': null,
};
const BAD = /\bnull\b|\bundefined\b|\bNaN\b|\[object/;
const b = await pw.webkit.launch(); let fails = 0, seen = 0;
for (const [state, settings] of Object.entries(STATES)) {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } }), p = await ctx.newPage(), errors = [];
  if (settings) await p.addInitScript(s => { if (!localStorage.getItem('countless')) localStorage.setItem('countless', s); }, JSON.stringify({ v: 1, settings }));
  p.on('pageerror', e => errors.push(String(e)));
  for (const [route, act] of Object.entries(DO)) {
    await p.goto(base + '#/' + route); await p.reload(); await p.waitForTimeout(250);
    let note = ''; if (act) try { await act(p); } catch (e) { note = ` (couldn't finish its steps: ${String(e).split('\n')[0].slice(0, 90)})`; }
    const text = await p.evaluate(() => document.body.innerText), m = text.match(BAD); seen++;
    if (m || errors.length || note) { fails++; const i = m ? text.indexOf(m[0]) : 0; console.log(`FAIL [${state}] #/${route}${note}${m ? `: shows "${text.slice(Math.max(0, i - 50), i + 30).replace(/\s+/g, ' ')}"` : ''}${errors.length ? ' errors: ' + errors.join(' | ') : ''}`); errors.length = 0; }
  }
  await ctx.close();
}
await b.close();
console.log(`sweep: ${seen} screens looked at${fails ? ', ' + fails + ' FAILED' : ', nothing stray on any of them'}`); if (fails) process.exit(1);

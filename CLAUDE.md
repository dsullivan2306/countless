# Countless

A place for numbers, dates and time, built for Jasper (Daniel's son, six and a half when it began), who adds up everything and wants to know how many seconds are in everything. Sibling to Skyrender (`~/Desktop/Skyrender`) and Wonder Hollow (`~/Projects/wonder-hollow`). Plain ES modules and Vite, no framework, no AI and no network at runtime. Math first; later wings (shape, motion, chance, market, parts, codes, and beyond math) plug into the same spine.

## Why it exists

Daniel: "I want him to learn to love learning more than I'm worried about him being the best. If he loves it, the rest will take care of itself." So the test for every change is whether it makes him more curious, not whether it covers a standard. And, later the same day: "We definitely do want to encourage him to apply these things to real life, to talk to me about it, to have the courage to dig deeper and be proud of what he's learning." Those four are built in: For real (missions that bring a number back from the real world), the list of things to tell Dad, Dig deeper (by choice, where a miss costs nothing), and lines about how he did that are specific and true.

## Rules that never bend

- **Every number is true.** Nothing reaches the screen that the tests haven't checked. `npm test` must pass before anything ships.
- **Never speak down.** Real words (prime, composite, leap year), real facts, real open questions ("nobody on Earth has proved it"). Say when something is a guess or an approximation.
- **The world answers, not a judge.** No scores, levels, streaks, timers, stars or nagging anywhere he can see. A miss gets a reply about what his number would have made, a named slip, or the working; never "wrong".
- **Ask, don't tell.** Taken from Jane Street's Socratic tutor (`socratic-tutor/SKILL.md` in github.com/janestreet/agent_skills, MIT). One question at a time. A clue is a smaller question, not an explanation: the working comes a step at a time and he does each step. Levels are earned, not given: nothing counts as solid until he's done it alone twice, once of them cold. What he got with help comes back soon to try alone. Now and then his answer is challenged ("Are you sure? Someone else says..."), whether he was right or not. No flattery: when the app says something about how he did, it is specific and true ("This kind got away from you before. Not this time."). The one thing the tutor does that the iPad can't is judge an explanation, so that job is Dad's: "He explained it well enough to teach it" on Dad's page is the top level an idea can reach.
- **His say counts.** He can always skip, ask for a clue, ask for harder or gentler, or type a gear's answer himself.
- **Privacy.** Everything lives in this iPad's localStorage. His birthday and where he lives are entered on the device (Dad's page, or the one-tap setup link) and never written in code, tests, commits or notes; the tests use a made-up birthday and a big city. On 2026-12-27 Daniel asked for the notes to reach his Mac by themselves, so when "Send notes" is on (it is off unless Dad turns it on) the summary on Dad's page is locked on the iPad and relayed; only the key in `~/.countless/notes-key.json` opens it. Nothing else ever leaves the iPad. The project is public: what the notes say about him never goes in code, comments or commits.
- **Kid voice.** Short, warm, concrete sentences he can read himself. No italics anywhere, including replies to Daniel.
- **Look.** Squared-paper green by day, chalkboard by night; pine ink, one yellow highlighter, one blue pencil. Besley for every digit, Atkinson Hyperlegible for words. Restraint over flash. Light, dark, iPad both ways and phone width must all work.
- **Original IP only.**

## Setup

`npm install`, then `npm run dev` (http://localhost:5199). `npm test` runs the four test files and a build. Add `?at=2026-12-27T15:00` to the address to make the app believe it's another moment.

If `npm install` fails with a permissions error under `~/.npm`, pass `--cache <some empty folder>`.

## Map of the code

- `src/core/`: pure, page-free, fully tested.
  - `numbers.js`: writing and saying numbers, factors, primes, kinds of number, and the "here's how" explanations (`explainAdd`, `explainSub`, `explainMul`, `explainDiv`).
  - `dates.js`: the calendar, ages, milestones, special days, the Moon.
  - `units.js`: units and the chains between them (BigInt).
  - `events.js`: the timeline facts.
  - `store.js`: what's remembered (the one bit of `core` that touches the page).
- `src/brain/`: the adaptive part.
  - `ideas.js`: the map of ideas (what leans on what) and a question-maker for each. Adding an idea means adding one entry here.
  - `model.js`: the learner model. Read the comment at the top first.
  - `slips.js`: naming what probably went wrong.
  - `rules.js`: rule-finding: the kinds of rule he can build, the hunt for a break, the reasons, and the famous statements.
- `src/core/sun.js` (sunrise and daylight), `money.js`, `life.js` (number words in real life), `missions.js` (the For real missions: whatever number he brings back, every line about it is true).
- `src/play/gears.js`: the gear game's puzzles (pure; the page is `pages/play.js`).
- `src/notes/`: the notes for Dad. `summary.js` writes them, `send.js` locks and relays them, `key.js` is the public half of the lock, `tell.js` is his list of things to tell Dad.
- `src/ask/parse.js`: the question machine's reader. A list of question shapes; anything else is kept for Dad.
- `src/pages/`: Today, Ask, Numbers (`atlas.js`), Explore (the doors to For real, Time, Parts, Money, Rules and Number words), Play (the gear game), Wonders, My book, Dad's page (which also holds the setup link's page).
- `src/ui/`: page helpers, the number pad, voice (the device's own speech), sound (Web Audio, no files).
- `tests/`: `math.mjs`, `ask.mjs`, `brain.mjs`, `more.mjs` (the Sun, money, number words, every rule that can be built, every gear puzzle). They find every "a + b = c" in every explanation and check it, re-derive answers from the words of each question, and play pretend children through the model.

## How it grows

- **The relay is refusing the iPad (found 2026-12-27).** ntfy.sh answers 403 "blocked" to any post that carries a web page's Origin, though it still accepts posts from a server. Until `NOTES_RELAY` in `src/notes/key.js` points at a small relay of our own that passes the locked pieces on, nothing arrives by itself and Daniel uses "Share notes by hand". Skyrender's "Send to Dad" goes through the same relay the same way, so check it too. Don't work around the block from the browser.
- **From Dad's notes, which arrive by themselves.** The iPad locks and relays the notes (`src/notes/send.js`, the ntfy.sh topic in `key.js`, kept 12 hours); twice an hour `.github/workflows/notes-inbox.yml` copies the locked pieces into the `notes-inbox` branch. At the start of any session on Countless, or when Daniel says to grow it, run `node tools/read-notes.mjs` (`--all` for every note). GitHub pauses scheduled jobs after 60 days with no commits; if notes stop arriving, run the workflow by hand (`gh workflow run notes-inbox.yml`). Read the newest and make at most three small changes: teach `parse.js` the questions under "Kept for Dad" that are worth teaching (add each to the table in `tests/ask.mjs`), add or deepen ideas he's leaning toward, and add timeline events or special facts he's asked about. Build up what's nearly solid before adding what's next. In the commit, say what was added, not what the notes said about him.
- **Watching him play beats any request.** When Daniel shares what Jasper did, treat it as the best input there is.
- **A new wing** gets its own page module, a door in `pages/explore.js` and its own ideas in `ideas.js`, and reuses the model, the pad, the voice and Dad's page.
- **Putting it on a new iPad:** open the site, Add to Home Screen, then open the setup link once (`#/setup/<code>`, where the code is the settings as base64 JSON: name, birth, place with lat and lon, send). The link is private: give it to Daniel in chat, never commit it.
- **Upload:** after `npm test` passes and the commit is made, push to `main`; the site (https://dsullivan2306.github.io/countless/) updates a couple of minutes later. Anything beyond a normal push needs Daniel's OK first.
- **Reporting back:** tell Daniel what Jasper will see in kid terms, then a short note for Dad on limits or trade-offs.

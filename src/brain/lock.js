// The lock on a shut door. A door opens by itself when the ideas under it are fairly solid. But he doesn't have to
// wait: any shut door can be picked, if he chooses to try. (Daniel, 2026-12-28: "a super fun idea to test him, if he
// so chooses... if he desires to open new doors".)
//   Three bolts. The first two ask about the ideas the door leans on (the weakest first), and the last one comes
//   from behind the door: the wing's own first idea. One go at each question and no clues, so a bolt that slides is
//   something he did alone. A miss costs nothing: the working is shown, and the bolt asks a fresh question.
// So a picked lock is the same evidence the door was waiting for, gathered on purpose instead of by and by.
import { IDEAS } from './ideas.js';
import { strength } from './model.js';

const BOLTS = 3;
// which idea each bolt asks about
function bolts(m, idea) {
  const under = IDEAS[idea].needs.filter(k => IDEAS[k].make).sort((a, b) => strength(m, a) - strength(m, b)), out = [];
  for (let i = 0; i < BOLTS - 1; i++) out.push(under.length ? under[i % under.length] : idea);
  out.push(idea);
  return out;
}
export { BOLTS, bolts };

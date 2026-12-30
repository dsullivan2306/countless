// A page with more than one view inside it (the sky's three, Time's two) says which one he's looking at,
// so the notes can tell them apart. main.js listens; a page only ever calls part('planets').
let hear = () => {};
const part = name => hear(name);
const onPart = f => { hear = f; };
export { part, onPart };

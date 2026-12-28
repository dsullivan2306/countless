# The relay

A tiny server on Vercel that passes locked notes along (see `api/notes.js` for why and what it accepts).

- Deploy: `npx vercel --prod` from this folder.
- Its channels are set on Vercel, not here: the `NTFY_TOPICS` setting is a comma-separated list of the ntfy.sh channel names it will pass messages to.
- The pages point at it through `NOTES_RELAY` in `src/notes/key.js`.

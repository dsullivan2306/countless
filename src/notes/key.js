// The public half of the lock for Countless notes. It can only lock (encrypt); the key that unlocks them
// stays on Dad's Mac (~/.countless/notes-key.json) and is never in this project.
export const NOTES_TOPIC = "countless-notes-4ff75050e6743fb3d4fa0197";              // the relay channel (ntfy.sh) the locked notes travel through
export const NOTES_LOCK = {"kty":"RSA","n":"lJvuD0ofCneJcHwtloNHImNyjyL7na8ysK41l5RPfjgAarP7VHcYAzRGN7FNrK508BTJqmxl_Pk5rJgr6wHGB9QOa7_L9CEGiQiFKj52hWXn0xgAmIYHy6O1HnEgm2sHjNVdIUMmXw5hiyqDBOUJQVPZb4cVtdZwZuPrr_CAcBbK96BUD21HDAw9onEe8tsRBYhL0WMv3P3KTXrCJIVBdz1iWdK06CWAVd6mkVLwYdnrK31aw_s7jBddtDS64wC0teUC_znqgXtf89Hp3HXSyX2GT9JLR9TNT9yzUIH1FJdQguy9K9W0ciChM4Teqhp9uCJPPmZ0YWdHS2AqDbkouw","e":"AQAB","alg":"RSA-OAEP-256","ext":true};
// Where the iPad posts the locked notes. Empty means straight to the relay above. As of 2026-12-27 ntfy.sh refuses
// posts that come from a web page (it answers 403 "blocked"), so until this points at a small relay of our own
// (a server that passes the locked pieces on), automatic notes don't arrive and Share on Dad's page is the way.
export const NOTES_RELAY = '';

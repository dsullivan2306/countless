// The relay: a tiny server that passes locked notes along.
// ntfy.sh, the message relay the iPad used to post to, now refuses anything posted from a web page, but still takes
// posts from a server. So the iPad posts here, and this passes the message on, unopened. It can't read anything:
// what arrives is already locked, and the only key is on Dad's Mac.
// It only accepts: a POST, from our own pages, to one of our own channels, carrying something shaped like a locked
// message and small enough to be one. Everything else is turned away.
const PAGES = ['https://dsullivan2306.github.io', 'http://localhost:5199', 'http://localhost:5173'];
const channels = () => (process.env.NTFY_TOPICS || '').split(',').map(s => s.trim()).filter(Boolean);

module.exports = async (req, res) => {
  const origin = req.headers.origin || '', ours = PAGES.includes(origin);
  res.setHeader('Vary', 'Origin');
  if (ours) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Max-Age', '86400'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'post only' });
  if (!ours) return res.status(403).json({ error: 'not one of our pages' });
  const to = String(req.query.to || ''), title = String(req.query.title || 'Note').replace(/[^\w ]/g, '').slice(0, 40) || 'Note';
  if (!channels().includes(to)) return res.status(404).json({ error: 'no such channel' });
  const raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body ? JSON.stringify(req.body) : '';
  if (!raw || raw.length > 4000) return res.status(413).json({ error: 'too big or empty' });
  let msg; try { msg = JSON.parse(raw); } catch { return res.status(400).json({ error: 'not a locked message' }); }
  if (!msg || msg.v !== 1 || ![msg.k, msg.iv, msg.c].every(x => typeof x === 'string' && /^[A-Za-z0-9+/=]+$/.test(x))) return res.status(400).json({ error: 'not a locked message' });
  try {
    const r = await fetch(`https://ntfy.sh/${to}?title=${encodeURIComponent(title)}`, { method: 'POST', body: raw });
    const body = await r.text();
    res.status(r.ok ? 200 : 502).setHeader('Content-Type', 'application/json');
    return res.send(r.ok ? body : JSON.stringify({ error: 'the relay behind this one said no', status: r.status }));
  } catch { return res.status(502).json({ error: 'could not reach the relay behind this one' }); }
};

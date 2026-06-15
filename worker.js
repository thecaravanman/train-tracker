// Cloudflare Worker — Train Tracker backend
//
// Stores the total number of trains caught (plus a timestamp log) in KV so the
// count persists and is shared across every device that loads the site.
//
// Bindings required (set in the dashboard or wrangler.toml):
//   - KV namespace bound as  TRAINS
//   - (optional) secret      API_KEY   to protect /catch and /undo
//
// Endpoints:
//   GET  /count   -> { count, log }      (public read)
//   POST /catch   -> { count, log }      (increment; auth if API_KEY set)
//   POST /undo    -> { count, log }      (decrement; auth if API_KEY set)

const KEY = 'state'; // single KV key holding the JSON blob
const MAX_LOG = 500;  // cap stored timestamps so KV value stays small

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors });
    }

    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), {
        status,
        headers: { 'Content-Type': 'application/json', ...cors },
      });

    async function getState() {
      const raw = await env.TRAINS.get(KEY);
      if (!raw) return { count: 0, log: [] };
      try { return JSON.parse(raw); } catch { return { count: 0, log: [] }; }
    }
    async function putState(s) {
      await env.TRAINS.put(KEY, JSON.stringify(s));
    }
    function authorized() {
      if (!env.API_KEY) return true; // no key configured -> open
      const header = request.headers.get('Authorization') || '';
      return header === 'Bearer ' + env.API_KEY;
    }

    // --- read ---
    if (url.pathname === '/count' && request.method === 'GET') {
      const s = await getState();
      return json(s);
    }

    // --- increment ---
    if (url.pathname === '/catch' && request.method === 'POST') {
      if (!authorized()) return json({ error: 'unauthorized' }, 401);
      const s = await getState();
      s.count = (s.count || 0) + 1;
      s.log = [...(s.log || []), new Date().toISOString()].slice(-MAX_LOG);
      await putState(s);
      return json(s);
    }

    // --- decrement / undo ---
    if (url.pathname === '/undo' && request.method === 'POST') {
      if (!authorized()) return json({ error: 'unauthorized' }, 401);
      const s = await getState();
      s.count = Math.max(0, (s.count || 0) - 1);
      s.log = (s.log || []).slice(0, -1);
      await putState(s);
      return json(s);
    }

    return json({ error: 'not found' }, 404);
  },
};

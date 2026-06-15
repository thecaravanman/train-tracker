# 🚆 Train Tracker

A tiny static site that tracks the **total number of trains I've caught**. The
count lives in **Cloudflare KV** (via a Worker), so it persists and stays in
sync across every device.

- `index.html` — the front end (static, host on **Cloudflare Pages** like the other sites)
- `worker.js` — the Cloudflare Worker that stores the count in KV
- `wrangler.toml` — Worker + KV config

## How it works

The page calls the Worker:

| Method | Path     | What it does                     |
|--------|----------|----------------------------------|
| GET    | `/count` | read `{ count, log }`            |
| POST   | `/catch` | +1 and append a timestamp        |
| POST   | `/undo`  | -1 and drop the last timestamp   |

## Deploy the Worker (one time)

```bash
cd train-tracker

# 1. Create a KV namespace and copy the printed id into wrangler.toml
npx wrangler kv namespace create TRAINS

# 2. (optional) lock down writes with a key
npx wrangler secret put API_KEY

# 3. Ship it
npx wrangler deploy
```

Wrangler prints a URL like `https://train-tracker.your-name.workers.dev`.

## Connect the site

1. Open `index.html` (locally or once deployed on Cloudflare Pages).
2. Click the ⚙️ button.
3. Paste the Worker URL (and the API key if you set one) and hit **Save**.

That's it — every "🎫 I caught a train!" tap increments the shared total.

## Host the front end

Same as your other sites — point Cloudflare Pages at this folder, or just open
`index.html` directly. It works with no build step.

# Good Blocks

A calm timer and log for intentional 30–60 minute blocks. Blocks are options, not quotas.

## Run locally

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local development uses a simulated viewer and stores data in `.pglite/`.

## What it keeps

- The 18 default activities, plus any custom ones
- Logged blocks, the active timer, and pinned Home tiles
- Optional sample data from Menu, which can be cleared without touching real logs

Published apps use the Postgres database declared in `cursor-app.json`.

# Autonomys Balance Monitor

Monitors Autonomys Network (mainnet) account balances against configured thresholds. Exposes a `/api/status` endpoint for [Uptime Kuma](https://github.com/louislam/uptime-kuma) and a live dashboard UI.

## Dev setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure accounts**

   Edit [`monitor.config.json`](monitor.config.json) at the repo root:

   ```json
   {
     "accounts": [
       { "address": "su1abc...", "name": "Farmer Wallet", "threshold": 100 },
       { "address": "su2def...", "name": "Operator Wallet", "threshold": 50 }
     ]
   }
   ```

   `threshold` is in whole AI3 tokens. An alert fires when the free balance drops below it.

3. **Start the dev server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) for the dashboard, or hit [http://localhost:3000/api/status](http://localhost:3000/api/status) directly for the raw JSON.

## Uptime Kuma integration

Add an **HTTP(s) - Keyword** monitor:

- **URL:** `https://your-app.vercel.app/api/status`
- **Keyword:** `"status":"ok"`

Alternatively use a plain **HTTP(s)** monitor — the endpoint returns `200` when all balances are healthy and `503` when any account is in alert or error state.

## Deploying to Vercel

1. Push to your connected GitHub repo, or run `vercel deploy`.
2. No environment variables required — configuration lives in `monitor.config.json`.

# Free Tier Deployment Guide

This guide explains how to deploy the **HushChain Explorer** for free ($0/month) using a hybrid cloud approach.

## 1. Database (PostgreSQL) — [Neon.tech](https://neon.tech)
Neon offers a generous free tier of serverless Postgres.
1. Sign up for a free account at [Neon.tech](https://neon.tech).
2. Create a new project named `hushchain`.
3. Copy the **Connection String** (e.g. `postgres://user:pass@ep-cool-darkness-123.us-east-2.aws.neon.tech/neondb?sslmode=require`).
4. Run the initial migration by pasting `db/migrations/0001_initial.sql` into the Neon SQL console.

## 2. Cache & Queues (Redis) — [Upstash](https://upstash.com)
Upstash provides a serverless Redis free tier.
1. Sign up at [Upstash](https://upstash.com).
2. Create a new Redis database.
3. Copy the **Redis URL** (e.g. `redis://default:password@clean-shrew-123.upstash.io:6379`).

## 3. API & Indexer — [Render](https://render.com)
Render runs the backend services as native Node processes.

### Option A — Blueprint (recommended)
1. Go to [render.com](https://render.com) → **New → Blueprint**.
2. Connect your GitHub repo — Render auto-detects `render.yaml` and creates both services.

### Option B — Manual
1. **New Web Service** → Environment: **Node** → Build: `npm install && npm run build --workspace=@hushchain/api` → Start: `node packages/api/dist/index.js`
2. **New Worker** → Environment: **Node** → Build: `npm install && npm run build --workspace=@hushchain/indexer` → Start: `node packages/indexer/dist/index.js`

### Environment Variables (add to both services)
| Key | Value |
|---|---|
| `DATABASE_URL` | Your Neon connection string |
| `REDIS_URL` | Your Upstash Redis URL |
| `RPC_URL` | `https://rpc.hushnetworks.in` |
| `RPC_WS_URL` | `wss://rpc.hushnetworks.in` |

After deploy, copy your API URL (e.g. `https://hushchain-api.onrender.com`).

## 4. Frontend — [Vercel](https://vercel.com)
Vercel is the easiest place to host Next.js for free.
1. Sign up at [Vercel](https://vercel.com).
2. Import your GitHub repository.
3. Set the **Root Directory** to `packages/frontend`.
4. Add these **Environment Variables**:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://hushchain-api.onrender.com` |
| `NEXT_PUBLIC_WS_URL` | `wss://hushchain-api.onrender.com` |

5. Click **Deploy** ✅

## Tips for Free Tiers
- **Sleeping Services**: Render's free tier web services spin down after 15 minutes of inactivity. Use [cron-job.org](https://cron-job.org) to ping your API URL every 10 minutes to keep it alive.
- **SSL**: All services provide automatic SSL (HTTPS/WSS) by default.
- **Storage**: Neon's free tier has a 500MB storage limit — periodically prune old data if you index a high-volume chain.

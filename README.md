# HushChain Explorer

A production-grade, NTL-level block explorer for the **Hush Chain** blockchain. Built for scalability, speed, and visual excellence.

## Architecture

```text
       +-------------------+
       |   Hush Chain RPC  |
       +---------+---------+
                 | (WS / HTTP)
       +---------v---------+
       |      Indexer      | <--- (Node.js + ethers.js)
       +---------+---------+
                 | (BullMQ)
       +---------v---------+      +-------------------+
       |      Redis        <------>|       PostgreSQL  |
       +---------+---------+      +---------+---------+
                 | (Pub/Sub)                | (Drizzle ORM)
       +---------v---------+                |
       |       API         |<---------------+ (Fastify + WS)
       +---------+---------+
                 | (REST / WS)
       +---------v---------+
       |     Frontend      | <--- (Next.js 14 + Tailwind)
       +-------------------+
```

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Monorepo** | npm Workspaces, TypeScript |
| **Indexer** | Node.js, ethers.js, BullMQ, pino |
| **API** | Fastify, WebSocket, Redis (ioredis), Zod |
| **Database** | PostgreSQL, Drizzle ORM |
| **Cache** | Redis |
| **Frontend** | Next.js 14 (App Router), Tailwind CSS, SWR, Lucide |
| **Infra** | Docker Compose |

## Prerequisites

- Node.js 18+
- Docker & Docker Compose
- 4GB+ RAM (recommended for monorepo build)

## Quick Start

1. **Clone the repository**
2. **Setup environment**
   ```bash
   cp .env.example .env
   ```
3. **Start with Docker**
   ```bash
   docker compose up --build
   ```
4. **Access the services**
   - Frontend: [http://localhost:3000](http://localhost:3000)
   - API: [http://localhost:4000](http://localhost:4000)
   - Postgres: `localhost:5432`
   - Redis: `localhost:6379`

## Environment Variables

| Variable | Description | Default (Hush Chain) |
| :--- | :--- | :--- |
| `CHAIN_ID` | EVM Chain ID | 47755852468 |
| `RPC_URL` | Public RPC URL | `https://rpc.hushnetworks.in` |
| `RPC_WS_URL` | WebSocket RPC URL | `wss://rpc.hushnetworks.in` |
| `DATABASE_URL` | Postgres URI | `postgres://postgres:postgres@localhost:5432/hushchain` |

## API Endpoints

- `GET /api/blocks` - Latest 25 blocks (cursor paginated)
- `GET /api/txs` - Latest 25 transactions
- `GET /api/stats` - Network stats (gas, block time, tx count)
- `GET /api/tokens` - Tracked tokens with 24h volume
- `WS /ws` - Real-time block and transaction stream

## Key Features

### Reorg Handling
The indexer monitors block hashes. If a hash mismatch is detected (indicating a reorg), it marks all blocks and transactions from that height as `is_orphaned=true` and re-indexes the correct chain.

### Real-time Feed
On the homepage, new blocks and transactions slide in instantly via WebSocket without page refreshes.

### Token Analytics
Each token page shows 24h transfer volume calculated via a high-performance PostgreSQL `GROUP BY` query on the `token_transfers` table.

### Address Labels
Common addresses (faucets, governors) are labeled via `packages/frontend/src/config/labels.json`. To add a label, simply append the address and name to the JSON file.

## License
MIT - HushChain Explorer Team

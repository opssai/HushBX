import Fastify, { type FastifyRequest, type FastifyReply } from "fastify";
import websocketPlugin from "@fastify/websocket";
import corsPlugin from "@fastify/cors";
import { config } from "./config.js";
import { db } from "./db/index.js";
import {
  blocks,
  transactions,
  logs,
  addresses,
  tokens,
  tokenTransfers,
  indexerState,
} from "./db/schema.js";
import { eq, desc, lt, sql, count, sum, gte } from "drizzle-orm";
import { redis, pubsub, getCached } from "./redis.js";
import { ethers } from "ethers";

const app = Fastify({ logger: { level: "info" } });
const provider = new ethers.JsonRpcProvider(config.RPC_URL);

const METHOD_LABELS: Record<string, string> = {
  "0xa9059cbb": "Transfer",
  "0x23b872dd": "TransferFrom",
  "0x095ea7b3": "Approve",
  "0x70a08231": "BalanceOf",
  "0x60806040": "Deployment",
  "0x18160ddd": "TotalSupply",
  "0x40c10f19": "Mint",
  "0x42966c68": "Burn",
};

function methodName(methodId: string | null | undefined): string {
  if (!methodId) return "Transfer";
  return METHOD_LABELS[methodId] ?? methodId;
}

// ─── Plugins ──────────────────────────────────────────────────────────────────
await app.register(corsPlugin, { origin: "*" });
await app.register(websocketPlugin);

// ─── Error handler ────────────────────────────────────────────────────────────
app.setErrorHandler(
  (error: Error & { statusCode?: number }, _req: FastifyRequest, reply: FastifyReply) => {
    const code = (error as any).statusCode || 500;
    app.log.error(error);
    reply.status(code).send({ error: error.message, statusCode: code });
  }
);

// ─── Health ───────────────────────────────────────────────────────────────────
app.get("/health", async () => {
  try {
    await db.execute(sql`SELECT 1`);
    await redis.ping();
    const bn = await provider.getBlockNumber();
    return { status: "ok", postgres: "connected", redis: "connected", rpc: "connected", rpcBlock: bn };
  } catch (err: any) {
    return { status: "error", message: err.message };
  }
});

// ─── Blocks ───────────────────────────────────────────────────────────────────
app.get("/api/blocks", async (req: FastifyRequest<{ Querystring: { limit?: string; cursor?: string } }>) => {
  const limit = Math.min(parseInt(req.query.limit ?? "25"), 100);
  const cursor = req.query.cursor ? parseInt(req.query.cursor) : null;
  return getCached(`blocks:list:${limit}:${cursor}`, () =>
    db.query.blocks.findMany({
      where: cursor ? lt(blocks.number, cursor) : undefined,
      orderBy: [desc(blocks.number)],
      limit,
    }), 6);
});

app.get("/api/blocks/:id", async (req: FastifyRequest<{ Params: { id: string } }>) => {
  const { id } = req.params;
  const isHash = id.startsWith("0x");
  return getCached(`block:${id}`, async () => {
    const block = await db.query.blocks.findFirst({
      where: isHash ? eq(blocks.hash, id) : eq(blocks.number, parseInt(id)),
    });
    if (!block) throw Object.assign(new Error("Block not found"), { statusCode: 404 });
    return block;
  }, 300);
});

app.get("/api/blocks/:number/txs", async (req: FastifyRequest<{ Params: { number: string }; Querystring: { limit?: string } }>) => {
  const limit = Math.min(parseInt(req.query.limit ?? "100"), 500);
  return db.query.transactions.findMany({
    where: eq(transactions.blockNumber, parseInt(req.params.number)),
    orderBy: [desc(transactions.txIndex)],
    limit,
  });
});

// ─── Transactions ─────────────────────────────────────────────────────────────
app.get("/api/txs", async (req: FastifyRequest<{ Querystring: { limit?: string; cursor?: string } }>) => {
  const limit = Math.min(parseInt(req.query.limit ?? "25"), 100);
  const cursor = req.query.cursor ? parseInt(req.query.cursor) : null;
  return getCached(`txs:list:${limit}:${cursor}`, () =>
    db.query.transactions.findMany({
      orderBy: [desc(transactions.blockNumber), desc(transactions.txIndex)],
      limit,
    }), 6);
});

app.get("/api/txs/:hash", async (req: FastifyRequest<{ Params: { hash: string } }>) => {
  const { hash } = req.params;
  return getCached(`tx:${hash}`, async () => {
    const tx = await db.query.transactions.findFirst({ where: eq(transactions.hash, hash) });
    if (!tx) throw Object.assign(new Error("Transaction not found"), { statusCode: 404 });
    const txLogs = await db.query.logs.findMany({
      where: eq(logs.txHash, hash),
      orderBy: [desc(logs.logIndex)],
    });
    return { ...tx, logs: txLogs, methodName: methodName(tx.methodId) };
  }, 300);
});

// ─── Address ──────────────────────────────────────────────────────────────────
app.get("/api/address/:address", async (req: FastifyRequest<{ Params: { address: string } }>) => {
  const addr = req.params.address.toLowerCase();
  return getCached(`address:${addr}`, async () => {
    const details = await db.query.addresses.findFirst({ where: eq(addresses.address, addr) });
    const [{ value: txCount }] = await db
      .select({ value: count() })
      .from(transactions)
      .where(sql`${transactions.fromAddress} = ${addr} OR ${transactions.toAddress} = ${addr}`);
    return { address: addr, ...details, txCount };
  }, 30);
});

app.get("/api/address/:address/txs", async (req: FastifyRequest<{ Params: { address: string }; Querystring: { limit?: string } }>) => {
  const addr = req.params.address.toLowerCase();
  const limit = Math.min(parseInt(req.query.limit ?? "25"), 100);
  const txList = await db.query.transactions.findMany({
    where: sql`${transactions.fromAddress} = ${addr} OR ${transactions.toAddress} = ${addr}`,
    orderBy: [desc(transactions.blockNumber)],
    limit,
  });
  return txList.map((tx) => ({ ...tx, methodName: methodName(tx.methodId) }));
});

app.get("/api/address/:address/tokens", async (req: FastifyRequest<{ Params: { address: string } }>) => {
  const { address } = req.params;
  const trackedTokens = await db.query.tokens.findMany({ limit: 50 });
  const balances = [];
  for (const token of trackedTokens) {
    try {
      const contract = new ethers.Contract(
        token.address,
        ["function balanceOf(address) view returns (uint256)"],
        provider
      );
      const balance: bigint = await contract.balanceOf(address);
      if (balance > 0n) balances.push({ ...token, balance: balance.toString() });
    } catch { /* skip */ }
  }
  return balances;
});

// ─── Tokens ───────────────────────────────────────────────────────────────────
app.get("/api/tokens", async () => {
  return getCached("tokens:list", async () => {
    const oneDayAgo = Math.floor(Date.now() / 1000) - 86400;
    const tokenList = await db.query.tokens.findMany({ orderBy: [desc(tokens.updatedAt)] });
    const volumes = await db
      .select({ tokenAddress: tokenTransfers.tokenAddress, volume: sum(tokenTransfers.amount) })
      .from(tokenTransfers)
      .where(gte(tokenTransfers.timestamp, oneDayAgo))
      .groupBy(tokenTransfers.tokenAddress);
    return tokenList.map((t) => ({
      ...t,
      volume24h: volumes.find((v) => v.tokenAddress === t.address)?.volume ?? "0",
    }));
  }, 60);
});

app.get("/api/tokens/:address", async (req: FastifyRequest<{ Params: { address: string } }>) => {
  const addr = req.params.address.toLowerCase();
  return getCached(`token:${addr}`, async () => {
    const token = await db.query.tokens.findFirst({ where: eq(tokens.address, addr) });
    if (!token) throw Object.assign(new Error("Token not found"), { statusCode: 404 });
    return token;
  }, 60);
});

app.get("/api/tokens/:address/transfers", async (req: FastifyRequest<{ Params: { address: string }; Querystring: { limit?: string } }>) => {
  const addr = req.params.address.toLowerCase();
  const limit = Math.min(parseInt(req.query.limit ?? "25"), 100);
  return getCached(`token:transfers:${addr}`, () =>
    db.query.tokenTransfers.findMany({
      where: eq(tokenTransfers.tokenAddress, addr),
      orderBy: [desc(tokenTransfers.timestamp)],
      limit,
    }), 30);
});

// ─── Stats ────────────────────────────────────────────────────────────────────
app.get("/api/stats", async () => {
  return getCached("stats", async () => {
    const lastBlock = await db.query.indexerState.findFirst({
      where: eq(indexerState.key, "last_indexed_block"),
    });
    const [{ value: totalTxs }] = await db.select({ value: count() }).from(transactions);
    const feeData = await provider.getFeeData();
    return {
      latestBlock: lastBlock?.value,
      totalTransactions: totalTxs,
      gasPrice: feeData.gasPrice?.toString(),
    };
  }, 10);
});

// ─── Search ───────────────────────────────────────────────────────────────────
app.get("/api/search", async (req: FastifyRequest<{ Querystring: { q?: string } }>) => {
  const q = (req.query.q ?? "").trim();
  if (!q) return { type: "none" };
  if (q.startsWith("0x")) {
    if (q.length === 66) return { type: "tx", hash: q };
    if (q.length === 42) return { type: "address", address: q.toLowerCase() };
  }
  if (!isNaN(parseInt(q))) return { type: "block", number: parseInt(q) };
  return { type: "none" };
});

// ─── WebSocket ────────────────────────────────────────────────────────────────
await app.register(async (sub) => {
  sub.get("/ws", { websocket: true }, (connection) => {
    const subscriber = pubsub.duplicate();
    subscriber.subscribe("new:block", "new:tx");
    subscriber.on("message", (channel: string, message: string) => {
      try {
        connection.socket.send(JSON.stringify({ type: channel.split(":")[1], data: JSON.parse(message) }));
      } catch { /* ignore */ }
    });
    connection.socket.on("close", () => { subscriber.quit(); });
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
try {
  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  console.log(`✅ HushChain API running on port ${config.PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

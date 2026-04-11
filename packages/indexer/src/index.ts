import { ethers } from "ethers";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { db } from "./db/index.js";
import { indexerState } from "./db/schema.js";
import { eq } from "drizzle-orm";
import { addBlockJob } from "./queue.js";
import "./workers.js"; // Initialize workers

let lastProcessedBlock = config.START_BLOCK;
let wsProvider: ethers.WebSocketProvider | null = null;
let isPolling = false;

async function sync() {
  try {
    const state = await db.query.indexerState.findFirst({
      where: eq(indexerState.key, "last_indexed_block"),
    });

    if (state) {
      lastProcessedBlock = parseInt(state.value);
    }

    const currentBlock = await new ethers.JsonRpcProvider(config.RPC_URL).getBlockNumber();
    logger.info({ lastProcessedBlock, currentBlock }, "Syncing blocks...");

    for (let i = lastProcessedBlock + 1; i <= currentBlock; i++) {
      await addBlockJob(i);
      lastProcessedBlock = i;
    }
  } catch (err: any) {
    logger.error({ err: err.message }, "Sync failed");
  }
}

async function connectWebSocket() {
  if (wsProvider) wsProvider.destroy();

  try {
    wsProvider = new ethers.WebSocketProvider(config.RPC_WS_URL);
    logger.info("Connected to WebSocket");

    wsProvider.on("block", async (blockNumber) => {
      logger.debug({ blockNumber }, "New block from WS");
      await addBlockJob(blockNumber);
    });

    wsProvider.on("error", (err) => {
      logger.error({ err }, "WebSocket error. Falling back to polling.");
      startPolling();
    });
  } catch (err: any) {
    logger.error({ err: err.message }, "WebSocket connection failed. Falling back to polling.");
    startPolling();
  }
}

async function startPolling() {
  if (isPolling) return;
  isPolling = true;
  logger.info("Fallback polling started");

  const pollProvider = new ethers.JsonRpcProvider(config.RPC_URL);
  
  setInterval(async () => {
    try {
      const currentBlock = await pollProvider.getBlockNumber();
      if (currentBlock > lastProcessedBlock) {
        for (let i = lastProcessedBlock + 1; i <= currentBlock; i++) {
          await addBlockJob(i);
          lastProcessedBlock = i;
        }
      }
    } catch (err: any) {
      logger.error({ err: err.message }, "Polling error");
    }
  }, 5000);
}

async function main() {
  await sync();
  await connectWebSocket();
}

main().catch((err) => {
  logger.fatal({ err: err.message }, "Indexer crashed");
  process.exit(1);
});

import { Worker, Job } from "bullmq";
import { ethers } from "ethers";
import { Redis } from "ioredis";
import { db } from "./db/index.js";
import {
  blocks,
  transactions,
  logs,
  indexerState,
  addresses,
  tokenTransfers,
  tokens,
} from "./db/schema.js";
import { eq, sql } from "drizzle-orm";
import { logger } from "./logger.js";
import { config } from "./config.js";
import { parseEvent, parseMethodId } from "./parser.js";
import { receiptQueue, logQueue } from "./queue.js";

const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
const provider = new ethers.JsonRpcProvider(config.RPC_URL);

// ─── Block Worker ─────────────────────────────────────────────────────────────
export const blockWorker = new Worker(
  "blockQueue",
  async (job: Job) => {
    const { blockNumber } = job.data as { blockNumber: number };
    logger.info({ blockNumber }, "Processing block");

    const block = await provider.getBlock(blockNumber, true);
    if (!block) throw new Error(`Block ${blockNumber} not found on chain`);

    // Reorg detection
    const existing = await db.query.blocks.findFirst({
      where: eq(blocks.number, blockNumber),
    });
    if (existing && existing.hash !== block.hash) {
      logger.warn({ blockNumber, oldHash: existing.hash, newHash: block.hash }, "Reorg detected");
      await db
        .update(blocks)
        .set({ isOrphaned: true })
        .where(sql`${blocks.number} >= ${blockNumber}`);
      await db
        .update(transactions)
        .set({ isOrphaned: true })
        .where(sql`${transactions.blockNumber} >= ${blockNumber}`);
    }

    // Upsert block
    const txs = block.prefetchedTransactions ?? [];
    await db
      .insert(blocks)
      .values({
        number: block.number,
        hash: block.hash!,
        parentHash: block.parentHash,
        timestamp: block.timestamp,
        miner: block.miner.toLowerCase(),
        gasUsed: block.gasUsed.toString(),
        gasLimit: block.gasLimit.toString(),
        baseFee: block.baseFeePerGas?.toString() ?? null,
        extraData: block.extraData,
        txCount: txs.length,
        isOrphaned: false,
      })
      .onConflictDoUpdate({
        target: blocks.number,
        set: { hash: block.hash!, isOrphaned: false, txCount: txs.length },
      });

    // Publish new block event
    await redis.publish(
      "new:block",
      JSON.stringify({
        number: block.number,
        hash: block.hash,
        timestamp: block.timestamp,
        miner: block.miner.toLowerCase(),
        txCount: txs.length,
      })
    );

    // Upsert transactions
    for (const tx of txs) {
      await db
        .insert(transactions)
        .values({
          hash: tx.hash,
          blockNumber: block.number,
          blockHash: block.hash!,
          txIndex: tx.index,
          fromAddress: tx.from.toLowerCase(),
          toAddress: tx.to?.toLowerCase() ?? null,
          value: tx.value.toString(),
          gasPrice: tx.gasPrice?.toString() ?? "0",
          gasUsed: "0",
          input: tx.data,
          methodId: parseMethodId(tx.data),
          timestamp: block.timestamp,
        })
        .onConflictDoUpdate({
          target: transactions.hash,
          set: { blockNumber: block.number, blockHash: block.hash!, isOrphaned: false },
        });

      // Publish tx event
      await redis.publish(
        "new:tx",
        JSON.stringify({
          hash: tx.hash,
          fromAddress: tx.from.toLowerCase(),
          toAddress: tx.to?.toLowerCase() ?? null,
          value: tx.value.toString(),
          timestamp: block.timestamp,
          methodId: parseMethodId(tx.data),
        })
      );

      // Upsert address for from
      await db
        .insert(addresses)
        .values({ address: tx.from.toLowerCase(), isContract: false })
        .onConflictDoNothing();

      // Contract deployment placeholder
      if (!tx.to) {
        await db
          .insert(addresses)
          .values({
            address: tx.from.toLowerCase(), // placeholder; receipt worker will fix with contractAddress
            isContract: true,
            creator: tx.from.toLowerCase(),
            creationTx: tx.hash,
            creationBlock: block.number,
          })
          .onConflictDoNothing();
      }
    }

    // Queue receipts
    if (txs.length > 0) {
      await receiptQueue.add("processReceipts", {
        blockNumber,
        txHashes: txs.map((t) => t.hash),
      });
    }
  },
  { connection: redis, concurrency: 3 }
);

// ─── Receipt Worker ───────────────────────────────────────────────────────────
export const receiptWorker = new Worker(
  "receiptQueue",
  async (job: Job) => {
    const { blockNumber, txHashes } = job.data as {
      blockNumber: number;
      txHashes: string[];
    };

    for (const hash of txHashes) {
      try {
        const receipt = await provider.getTransactionReceipt(hash);
        if (!receipt) continue;

        await db
          .update(transactions)
          .set({
            gasUsed: receipt.gasUsed.toString(),
            status: receipt.status ?? 0,
          })
          .where(eq(transactions.hash, hash));

        // Contract deployment — update addresses with real contract address
        if (receipt.contractAddress) {
          const contractAddr = receipt.contractAddress.toLowerCase();
          await db
            .insert(addresses)
            .values({
              address: contractAddr,
              isContract: true,
              creator: receipt.from.toLowerCase(),
              creationTx: hash,
              creationBlock: blockNumber,
            })
            .onConflictDoUpdate({
              target: addresses.address,
              set: { isContract: true },
            });
        }

        // Queue log processing
        if (receipt.logs.length > 0) {
          await logQueue.add("processLogs", {
            hash,
            logs: receipt.logs.map((l) => ({
              blockNumber: l.blockNumber,
              address: l.address,
              data: l.data,
              topics: l.topics,
              index: l.index,
            })),
          });
        }
      } catch (err: any) {
        logger.error({ hash, err: err.message }, "Error processing receipt");
      }
    }

    // Advance indexed state
    await db
      .insert(indexerState)
      .values({ key: "last_indexed_block", value: blockNumber.toString() })
      .onConflictDoUpdate({
        target: indexerState.key,
        set: { value: blockNumber.toString() },
      });
  },
  { connection: redis, concurrency: 10 }
);

// ─── Log Worker ───────────────────────────────────────────────────────────────
export const logWorker = new Worker(
  "logQueue",
  async (job: Job) => {
    const { hash, logs: txLogs } = job.data as {
      hash: string;
      logs: Array<{
        blockNumber: number;
        address: string;
        data: string;
        topics: string[];
        index: number;
      }>;
    };

    for (const log of txLogs) {
      const decoded = parseEvent(log);

      // Fetch block timestamp once
      const blockTs =
        (await provider.getBlock(log.blockNumber))?.timestamp ?? 0;

      await db
        .insert(logs)
        .values({
          id: `${hash}-${log.index}`,
          txHash: hash,
          blockNumber: log.blockNumber,
          address: log.address.toLowerCase(),
          data: log.data,
          topics: log.topics,
          topic0: log.topics[0] ?? null,
          logIndex: log.index,
          decodedEvent: decoded ?? null,
          timestamp: blockTs,
        })
        .onConflictDoNothing();

      if (
        decoded &&
        (decoded.type === "ERC20" ||
          decoded.type === "ERC721" ||
          decoded.type === "ERC1155")
      ) {
        // Ensure token address record exists
        const tokenAddr = log.address.toLowerCase();
        await db
          .insert(addresses)
          .values({ address: tokenAddr, isContract: true })
          .onConflictDoNothing();

        await db
          .insert(tokens)
          .values({ address: tokenAddr, type: decoded.type })
          .onConflictDoNothing();

        await db
          .insert(tokenTransfers)
          .values({
            transactionHash: hash,
            logIndex: log.index,
            tokenAddress: tokenAddr,
            fromAddress:
              decoded.args.from?.toLowerCase() ??
              decoded.args.operator?.toLowerCase() ??
              null,
            toAddress: decoded.args.to?.toLowerCase() ?? null,
            amount:
              decoded.type === "ERC20"
                ? (decoded.args.value?.toString() ?? null)
                : null,
            tokenId:
              decoded.type === "ERC721" || decoded.type === "ERC1155"
                ? (decoded.args.tokenId?.toString() ??
                  decoded.args.id?.toString() ??
                  null)
                : null,
            timestamp: blockTs,
          })
          .onConflictDoNothing();
      }
    }
  },
  { connection: redis, concurrency: 5 }
);

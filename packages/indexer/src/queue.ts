import { Queue, Worker, Job, QueueEvents } from "bullmq";
import { Redis } from "ioredis";
import { config } from "./config.js";
import { logger } from "./logger.js";

const redisConnection = new Redis(config.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const blockQueue = new Queue("blockQueue", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
  },
});

export const receiptQueue = new Queue("receiptQueue", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
  },
});

export const logQueue = new Queue("logQueue", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
  },
});

export async function addBlockJob(blockNumber: number) {
  await blockQueue.add(
    "processBlock",
    { blockNumber },
    { jobId: `block-${blockNumber}` }
  );
}

// Queue Events for monitoring
const blockEvents = new QueueEvents("blockQueue", {
  connection: redisConnection,
});
blockEvents.on("failed", ({ jobId, failedReason }) => {
  logger.error({ jobId, failedReason }, "Block job failed");
});

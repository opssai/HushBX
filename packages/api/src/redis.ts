import { Redis } from "ioredis";
import { config } from "./config.js";

export const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
export const pubsub = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });

// Cache helper
export async function getCached<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number
): Promise<T> {
  try {
    const cached = await redis.get(key);
    if (cached) return JSON.parse(cached) as T;
  } catch {
    // If Redis fails, fall through to fetcher
  }

  const fresh = await fetcher();
  try {
    await redis.set(key, JSON.stringify(fresh), "EX", ttl);
  } catch {
    // non-fatal
  }
  return fresh;
}

import { z } from "zod";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

const envSchema = z.object({
  CHAIN_DISPLAY_NAME: z.string().default("Hush Chain"),
  CHAIN_ID: z.coerce.number().default(47755852468),
  RPC_URL: z.string().url().default("https://rpc.hushnetworks.in"),
  RPC_WS_URL: z.string().url().default("wss://rpc.hushnetworks.in"),
  NATIVE_TOKEN_SYMBOL: z.string().default("HUSH"),
  DATABASE_URL: z.string().url().default("postgres://postgres:postgres@localhost:5432/hushchain"),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),
  START_BLOCK: z.coerce.number().default(0),
  LOG_LEVEL: z.string().default("info"),
});

export const config = envSchema.parse(process.env);

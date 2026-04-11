import { z } from "zod";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.string().default("development"),
  DATABASE_URL: z
    .string()
    .url()
    .default("postgres://postgres:postgres@localhost:5432/hushchain"),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),
  RPC_URL: z
    .string()
    .url()
    .default("https://rpc.hushnetworks.in"),
});

export const config = envSchema.parse(process.env);

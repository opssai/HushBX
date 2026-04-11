import {
  pgTable,
  text,
  bigint,
  numeric,
  integer,
  char,
  boolean,
  jsonb,
  timestamp,
  serial,
} from "drizzle-orm/pg-core";

export const indexerState = pgTable("indexer_state", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const blocks = pgTable("blocks", {
  number: bigint("number", { mode: "number" }).primaryKey(),
  hash: char("hash", { length: 66 }).notNull().unique(),
  parentHash: char("parent_hash", { length: 66 }).notNull(),
  timestamp: bigint("timestamp", { mode: "number" }).notNull(),
  miner: char("miner", { length: 42 }).notNull(),
  gasUsed: numeric("gas_used").notNull(),
  gasLimit: numeric("gas_limit").notNull(),
  baseFee: numeric("base_fee"),
  extraData: text("extra_data"),
  txCount: integer("tx_count").default(0),
  isOrphaned: boolean("is_orphaned").default(false),
});

export const transactions = pgTable("transactions", {
  hash: char("hash", { length: 66 }).primaryKey(),
  blockNumber: bigint("block_number", { mode: "number" })
    .notNull()
    .references(() => blocks.number),
  blockHash: char("block_hash", { length: 66 }).notNull(),
  txIndex: integer("tx_index").notNull(),
  fromAddress: char("from_address", { length: 42 }).notNull(),
  toAddress: char("to_address", { length: 42 }),
  value: numeric("value").notNull(),
  gasPrice: numeric("gas_price").notNull(),
  gasUsed: numeric("gas_used").notNull(),
  input: text("input"),
  methodId: char("method_id", { length: 10 }),
  status: integer("status"),
  timestamp: bigint("timestamp", { mode: "number" }).notNull(),
  isOrphaned: boolean("is_orphaned").default(false),
});

export const logs = pgTable("logs", {
  id: text("id").primaryKey(), // tx_hash-log_index
  txHash: char("tx_hash", { length: 66 })
    .notNull()
    .references(() => transactions.hash),
  blockNumber: bigint("block_number", { mode: "number" }).notNull(),
  address: char("address", { length: 42 }).notNull(),
  data: text("data"),
  topics: text("topics").array(),
  topic0: char("topic0", { length: 66 }),
  logIndex: integer("log_index").notNull(),
  decodedEvent: jsonb("decoded_event"),
  timestamp: bigint("timestamp", { mode: "number" }).notNull(),
});

export const addresses = pgTable("addresses", {
  address: char("address", { length: 42 }).primaryKey(),
  isContract: boolean("is_contract").default(false),
  name: text("name"),
  creator: char("creator", { length: 42 }),
  creationTx: char("creation_tx", { length: 66 }),
  creationBlock: bigint("creation_block", { mode: "number" }),
  lastSeenTimestamp: bigint("last_seen_timestamp", { mode: "number" }),
});

export const tokens = pgTable("tokens", {
  address: char("address", { length: 42 })
    .primaryKey()
    .references(() => addresses.address),
  name: text("name"),
  symbol: text("symbol"),
  decimals: integer("decimals"),
  totalSupply: numeric("total_supply"),
  type: text("type"), // ERC20, ERC721, ERC1155
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tokenTransfers = pgTable("token_transfers", {
  id: serial("id").primaryKey(), // auto-increment — fixes missing id on insert
  transactionHash: char("transaction_hash", { length: 66 })
    .notNull()
    .references(() => transactions.hash),
  logIndex: integer("log_index").notNull(),
  tokenAddress: char("token_address", { length: 42 })
    .notNull()
    .references(() => tokens.address),
  fromAddress: char("from_address", { length: 42 }),
  toAddress: char("to_address", { length: 42 }),
  amount: numeric("amount"),
  tokenId: numeric("token_id"),
  timestamp: bigint("timestamp", { mode: "number" }).notNull(),
});

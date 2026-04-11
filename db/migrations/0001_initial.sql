-- Initial Schema for HushChain Explorer
-- Run with: psql -U postgres -d hushchain -f this_file.sql

-- ─── indexer_state ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS indexer_state (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

INSERT INTO indexer_state (key, value)
VALUES ('last_indexed_block', '0')
ON CONFLICT (key) DO NOTHING;

-- ─── blocks ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blocks (
    number     BIGINT PRIMARY KEY,
    hash       CHAR(66)       NOT NULL UNIQUE,
    parent_hash CHAR(66)      NOT NULL,
    timestamp  BIGINT         NOT NULL,
    miner      CHAR(42)       NOT NULL,
    gas_used   NUMERIC(78,0)  NOT NULL,
    gas_limit  NUMERIC(78,0)  NOT NULL,
    base_fee   NUMERIC(78,0),
    extra_data TEXT,
    tx_count   INTEGER        DEFAULT 0,
    is_orphaned BOOLEAN       DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_blocks_timestamp ON blocks (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_blocks_miner     ON blocks (miner);

-- ─── transactions ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
    hash         CHAR(66) PRIMARY KEY,
    block_number BIGINT        NOT NULL REFERENCES blocks(number),
    block_hash   CHAR(66)      NOT NULL,
    tx_index     INTEGER       NOT NULL,
    from_address CHAR(42)      NOT NULL,
    to_address   CHAR(42),
    value        NUMERIC(78,0) NOT NULL,
    gas_price    NUMERIC(78,0) NOT NULL,
    gas_used     NUMERIC(78,0) NOT NULL,
    input        TEXT,
    method_id    CHAR(10),
    status       INTEGER,
    timestamp    BIGINT        NOT NULL,
    is_orphaned  BOOLEAN       DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_tx_block_number  ON transactions (block_number DESC);
CREATE INDEX IF NOT EXISTS idx_tx_from_address  ON transactions (from_address);
CREATE INDEX IF NOT EXISTS idx_tx_to_address    ON transactions (to_address);
CREATE INDEX IF NOT EXISTS idx_tx_timestamp     ON transactions (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_tx_method_id     ON transactions (method_id);

-- ─── logs ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS logs (
    id           TEXT PRIMARY KEY, -- {tx_hash}-{log_index}
    tx_hash      CHAR(66) NOT NULL REFERENCES transactions(hash),
    block_number BIGINT   NOT NULL,
    address      CHAR(42) NOT NULL,
    data         TEXT,
    topics       TEXT[],
    topic0       CHAR(66),
    log_index    INTEGER  NOT NULL,
    decoded_event JSONB,
    timestamp    BIGINT   NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_logs_topic0       ON logs (topic0);
CREATE INDEX IF NOT EXISTS idx_logs_address      ON logs (address);
CREATE INDEX IF NOT EXISTS idx_logs_block_number ON logs (block_number DESC);
CREATE INDEX IF NOT EXISTS idx_logs_tx_hash      ON logs (tx_hash);

-- ─── addresses ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS addresses (
    address             CHAR(42) PRIMARY KEY,
    is_contract         BOOLEAN DEFAULT FALSE,
    name                TEXT,
    creator             CHAR(42),
    creation_tx         CHAR(66),
    creation_block      BIGINT,
    last_seen_timestamp BIGINT
);

-- ─── tokens ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tokens (
    address      CHAR(42) PRIMARY KEY REFERENCES addresses(address),
    name         TEXT,
    symbol       TEXT,
    decimals     INTEGER,
    total_supply NUMERIC(78,0),
    type         TEXT,
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tokens_type ON tokens (type);

-- ─── token_transfers ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS token_transfers (
    id               SERIAL  PRIMARY KEY,
    transaction_hash CHAR(66) NOT NULL REFERENCES transactions(hash),
    log_index        INTEGER  NOT NULL,
    token_address    CHAR(42) NOT NULL REFERENCES tokens(address),
    from_address     CHAR(42),              -- nullable (mints)
    to_address       CHAR(42),              -- nullable (burns)
    amount           NUMERIC(78,0),         -- ERC20
    token_id         NUMERIC(78,0),         -- ERC721 / ERC1155
    timestamp        BIGINT   NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tt_from_address  ON token_transfers (from_address);
CREATE INDEX IF NOT EXISTS idx_tt_to_address    ON token_transfers (to_address);
CREATE INDEX IF NOT EXISTS idx_tt_token         ON token_transfers (token_address);
CREATE INDEX IF NOT EXISTS idx_tt_timestamp     ON token_transfers (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_tt_tx_hash       ON token_transfers (transaction_hash);

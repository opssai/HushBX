import { ethers } from "ethers";
import { logger } from "./logger.js";

const ERC20_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 value)"
];
const ERC721_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"
];
const ERC1155_ABI = [
  "event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)",
  "event TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values)"
];

const erc20Interface = new ethers.Interface(ERC20_ABI);
const erc721Interface = new ethers.Interface(ERC721_ABI);
const erc1155Interface = new ethers.Interface(ERC1155_ABI);

const TOPIC_TRANSFER = ethers.id("Transfer(address,address,uint256)");
const TOPIC_TRANSFER_SINGLE = ethers.id("TransferSingle(address,address,address,uint256,uint256)");
const TOPIC_TRANSFER_BATCH = ethers.id("TransferBatch(address,address,address,uint256[],uint256[])");

export interface DecodedEvent {
  type: "ERC20" | "ERC721" | "ERC1155";
  name: string;
  args: any;
}

export function parseEvent(log: { topics: string[]; data: string }): DecodedEvent | null {
  const topic0 = log.topics[0];

  try {
    if (topic0 === TOPIC_TRANSFER) {
      // Could be ERC20 or ERC721. ERC721 has 3 indexed topics (topic0, from, to, tokenId) 
      // where tokenId is in topics[3]. ERC20 has 2 indexed topics + data.
      if (log.topics.length === 4) {
        const decoded = erc721Interface.parseLog(log);
        if (decoded) return { type: "ERC721", name: "Transfer", args: decoded.args.toObject() };
      } else if (log.topics.length === 3) {
        const decoded = erc20Interface.parseLog(log);
        if (decoded) return { type: "ERC20", name: "Transfer", args: decoded.args.toObject() };
      }
    }

    if (topic0 === TOPIC_TRANSFER_SINGLE) {
      const decoded = erc1155Interface.parseLog(log);
      if (decoded) return { type: "ERC1155", name: "TransferSingle", args: decoded.args.toObject() };
    }

    if (topic0 === TOPIC_TRANSFER_BATCH) {
      const decoded = erc1155Interface.parseLog(log);
      if (decoded) return { type: "ERC1155", name: "TransferBatch", args: decoded.args.toObject() };
    }
  } catch (err) {
    logger.debug({ hash: topic0, log }, "Failed to decode log");
  }

  return null;
}

export function parseMethodId(input: string): string | null {
  if (!input || input === "0x" || input.length < 10) return null;
  return input.slice(0, 10); // 0x + 8 hex chars
}

export const CHAIN_CONFIG = {
  name: "Hush Chain",
  chainId: 47755852468,
  symbol: "HUSH",
  tokenName: "Hush Token",
  decimals: 18,
  rpcUrl: "https://rpc.hushnetworks.in",
  wsUrl: "wss://rpc.hushnetworks.in",
  faucetUrl: "https://faucet.hushnetworks.in",
  explorerName: "HushChain Explorer",
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000",
  wsApiUrl: process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000",
};

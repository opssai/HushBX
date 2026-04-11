"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import useSWR from "swr";
import { CHAIN_CONFIG } from "@/config/chain";
import { Address, Skeleton, StatusBadge } from "@/components/Core";
import {
  Wallet,
  History,
  Coins,
  ArrowUpRight,
  ArrowDownLeft,
  Download,
} from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function AddressPage({
  params,
}: {
  params: { address: string };
}) {
  const [activeTab, setActiveTab] = useState<"txs" | "tokens">("txs");
  const { data: details } = useSWR(
    `${CHAIN_CONFIG.apiUrl}/api/address/${params.address}`,
    fetcher
  );
  const { data: txs } = useSWR(
    `${CHAIN_CONFIG.apiUrl}/api/address/${params.address}/txs`,
    fetcher
  );
  const { data: tokenBalances } = useSWR(
    `${CHAIN_CONFIG.apiUrl}/api/address/${params.address}/tokens`,
    fetcher
  );

  if (!details) return <AddressSkeleton />;

  const downloadCSV = () => {
    if (!txs) return;
    const headers = ["Hash", "Block", "Timestamp", "From", "To", "Value (HUSH)", "Status"];
    const rows = txs.map((tx: any) => [
      tx.hash,
      tx.blockNumber,
      tx.timestamp ? new Date(tx.timestamp * 1000).toISOString() : "",
      tx.fromAddress,
      tx.toAddress || "",
      (parseInt(tx.value) / 1e18).toString(),
      tx.status === 1 ? "Success" : "Failed",
    ]);

    const csvContent = [headers, ...rows].map((e) => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `txs_${params.address}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
            <Wallet className="text-blue-500" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Address
              <span className="text-sm font-mono text-neutral-500 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                {details.isContract ? "Contract" : "EOA"}
              </span>
            </h1>
            <p className="text-neutral-400 font-mono text-sm break-all">
              {params.address}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card p-6 rounded-xl border border-neutral-800">
          <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider mb-1">
            Balance
          </p>
          <p className="text-2xl font-bold">
            — {CHAIN_CONFIG.symbol}
          </p>
          <p className="text-xs text-neutral-600 mt-1">Requires RPC call</p>
        </div>
        <div className="bg-card p-6 rounded-xl border border-neutral-800 text-neutral-400 text-sm">
          <div className="flex justify-between mb-2">
            <span>First Seen</span>
            <span className="text-neutral-200">
              {details.creationBlock ? `Block #${details.creationBlock}` : "—"}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Last Seen</span>
            <span className="text-neutral-200">
              {details.lastSeenTimestamp
                ? `${formatDistanceToNow(details.lastSeenTimestamp * 1000)} ago`
                : "—"}
            </span>
          </div>
        </div>
        <div className="bg-card p-6 rounded-xl border border-neutral-800">
          <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider mb-1">
            Total Transactions
          </p>
          <p className="text-2xl font-bold">
            {details.txCount != null ? Number(details.txCount).toLocaleString() : "—"}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex gap-4 border-b border-neutral-800 items-center justify-between">
          <div className="flex gap-4">
            <TabButton
              active={activeTab === "txs"}
              onClick={() => setActiveTab("txs")}
              label="Transactions"
              icon={<History size={16} />}
            />
            <TabButton
              active={activeTab === "tokens"}
              onClick={() => setActiveTab("tokens")}
              label="Token Balances"
              icon={<Coins size={16} />}
            />
          </div>
          {activeTab === "txs" && txs && txs.length > 0 && (
            <button
              onClick={downloadCSV}
              className="flex items-center gap-2 text-xs font-medium text-neutral-400 hover:text-white transition-colors bg-neutral-900 px-3 py-1.5 rounded border border-neutral-800 hover:border-neutral-700"
            >
              <Download size={14} />
              Export CSV
            </button>
          )}
        </div>

        {activeTab === "txs" ? (
          <div className="bg-card rounded-xl border border-neutral-800 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-neutral-500 uppercase bg-neutral-900/50">
                <tr>
                  <th className="px-6 py-4 font-medium">Hash</th>
                  <th className="px-6 py-4 font-medium">Method</th>
                  <th className="px-6 py-4 font-medium">Block</th>
                  <th className="px-6 py-4 font-medium">Age</th>
                  <th className="px-6 py-4 font-medium">Direction</th>
                  <th className="px-6 py-4 font-medium">From / To</th>
                  <th className="px-6 py-4 font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {!txs
                  ? Array(5)
                      .fill(0)
                      .map((_, i) => <Skeleton key={i} className="h-14 mx-6 my-2" />)
                  : txs.length === 0
                  ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-neutral-500 italic">
                        No transactions found for this address
                      </td>
                    </tr>
                  )
                  : txs.map((tx: any) => {
                      const isOut =
                        tx.fromAddress?.toLowerCase() === params.address.toLowerCase();
                      return (
                        <tr key={tx.hash} className="card-hover">
                          <td className="px-6 py-4">
                            <Link
                              href={`/tx/${tx.hash}`}
                              className="text-blue-500 font-mono truncate block w-32"
                            >
                              {tx.hash}
                            </Link>
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-blue-500/10 text-blue-400 px-2 py-1 rounded text-[10px] font-bold uppercase border border-blue-500/20">
                              {tx.methodName || "Transfer"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <Link
                              href={`/block/${tx.blockNumber}`}
                              className="text-blue-500"
                            >
                              {tx.blockNumber}
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-neutral-400 whitespace-nowrap">
                            {tx.timestamp
                              ? formatDistanceToNow(tx.timestamp * 1000)
                              : "—"}
                          </td>
                          <td className="px-6 py-4">
                            {isOut ? (
                              <span className="flex items-center gap-1 text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 text-[10px] font-bold w-fit">
                                OUT <ArrowUpRight size={12} />
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20 text-[10px] font-bold w-fit">
                                IN <ArrowDownLeft size={12} />
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 font-mono">
                            <Address
                              address={isOut ? tx.toAddress : tx.fromAddress}
                            />
                          </td>
                          <td className="px-6 py-4 font-medium whitespace-nowrap">
                            {(parseInt(tx.value) / 1e18).toFixed(4)}{" "}
                            {CHAIN_CONFIG.symbol}
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {!tokenBalances || tokenBalances.length === 0 ? (
              <div className="col-span-full py-12 text-center text-neutral-500 border border-neutral-800 border-dashed rounded-xl">
                No token balances found
              </div>
            ) : (
              tokenBalances.map((token: any) => (
                <div
                  key={token.address}
                  className="bg-card p-4 rounded-xl border border-neutral-800 flex justify-between items-center card-hover"
                >
                  <div>
                    <Link
                      href={`/token/${token.address}`}
                      className="font-bold hover:text-blue-500"
                    >
                      {token.name || "Unknown Token"}
                    </Link>
                    <p className="text-xs text-neutral-500">{token.symbol}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold">
                      {(
                        parseInt(token.balance) /
                        Math.pow(10, token.decimals || 18)
                      ).toLocaleString()}
                    </p>
                    <p className="text-[10px] text-neutral-600 truncate w-32">
                      {token.address}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-3 flex items-center gap-2 text-sm font-medium transition-colors relative ${
        active ? "text-blue-500" : "text-neutral-500 hover:text-neutral-300"
      }`}
    >
      {icon}
      {label}
      {active && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />
      )}
    </button>
  );
}

function AddressSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="w-12 h-12 rounded-xl" />
        <Skeleton className="h-8 w-64" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

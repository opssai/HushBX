"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { CHAIN_CONFIG } from "@/config/chain";
import { Address, Skeleton } from "@/components/Core";
import { Box, ArrowRight, Zap, Database, Activity } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function Home() {
  const { data: stats } = useSWR(`${CHAIN_CONFIG.apiUrl}/api/stats`, fetcher, {
    refreshInterval: 10000,
  });
  const { data: blocks } = useSWR(`${CHAIN_CONFIG.apiUrl}/api/blocks`, fetcher, {
    refreshInterval: 6000,
  });
  const { data: txs } = useSWR(`${CHAIN_CONFIG.apiUrl}/api/txs`, fetcher, {
    refreshInterval: 6000,
  });

  const [liveBlocks, setLiveBlocks] = useState<any[]>([]);
  const [liveTxs, setLiveTxs] = useState<any[]>([]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${CHAIN_CONFIG.wsApiUrl}/ws`);
      ws.onmessage = (event) => {
        try {
          const { type, data } = JSON.parse(event.data);
          if (type === "block") {
            setLiveBlocks((prev: any[]) => [data, ...prev].slice(0, 5));
          } else if (type === "tx") {
            setLiveTxs((prev: any[]) => [data, ...prev].slice(0, 5));
          }
        } catch {}
      };
      ws.onerror = () => {}; // Silently fail — fallback to SWR polling
    } catch {}
    return () => ws?.close();
  }, []);

  const displayBlocks = [...liveBlocks, ...(blocks || [])].slice(0, 10);
  const displayTxs = [...liveTxs, ...(txs || [])].slice(0, 10);

  return (
    <div className="space-y-8">
      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          title="Latest Block"
          value={stats?.latestBlock ? `#${Number(stats.latestBlock).toLocaleString()}` : "—"}
          icon={<Database className="text-blue-500" />}
        />
        <StatsCard
          title="Total Transactions"
          value={stats?.totalTransactions ? Number(stats.totalTransactions).toLocaleString() : "—"}
          icon={<Activity className="text-cyan-500" />}
        />
        <StatsCard
          title="Avg Block Time"
          value="~2s"
          icon={<Zap className="text-amber-500" />}
        />
        <StatsCard
          title="Gas Price"
          value={
            stats?.gasPrice
              ? `${(parseInt(stats.gasPrice) / 1e9).toFixed(2)} Gwei`
              : "—"
          }
          icon={<Zap className="text-purple-500" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Latest Blocks */}
        <section className="bg-card rounded-xl border border-neutral-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-800 flex justify-between items-center">
            <h2 className="font-semibold">Latest Blocks</h2>
            <Link
              href="/blocks"
              className="text-xs text-blue-500 hover:text-blue-400 font-medium uppercase tracking-wider"
            >
              View All
            </Link>
          </div>
          <div className="divide-y divide-neutral-800">
            {!blocks
              ? Array(6)
                  .fill(0)
                  .map((_, i) => <Skeleton key={i} className="h-20 mx-6 my-4 w-auto" />)
              : displayBlocks.map((block: any) => (
                  <div
                    key={block.hash || block.number}
                    className="px-6 py-4 flex items-center justify-between card-hover"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
                        <Box size={20} className="text-neutral-500" />
                      </div>
                      <div>
                        <Link href={`/block/${block.number}`} className="text-blue-500 font-medium">
                          #{block.number}
                        </Link>
                        <p className="text-xs text-neutral-500">
                          {block.timestamp
                            ? `${formatDistanceToNow(block.timestamp * 1000)} ago`
                            : "—"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Address address={block.miner} className="text-sm" />
                      <p className="text-xs text-neutral-500">Miner</p>
                    </div>
                  </div>
                ))}
          </div>
        </section>

        {/* Latest Transactions */}
        <section className="bg-card rounded-xl border border-neutral-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-800 flex justify-between items-center">
            <h2 className="font-semibold">Latest Transactions</h2>
            <Link
              href="/txs"
              className="text-xs text-blue-500 hover:text-blue-400 font-medium uppercase tracking-wider"
            >
              View All
            </Link>
          </div>
          <div className="divide-y divide-neutral-800">
            {!txs
              ? Array(6)
                  .fill(0)
                  .map((_, i) => <Skeleton key={i} className="h-20 mx-6 my-4 w-auto" />)
              : displayTxs.map((tx: any) => (
                  <div
                    key={tx.hash}
                    className="px-6 py-4 flex items-center justify-between card-hover"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
                        <ArrowRight size={20} className="text-neutral-500" />
                      </div>
                      <div className="max-w-[200px]">
                        <Link
                          href={`/tx/${tx.hash}`}
                          className="text-blue-500 font-medium block truncate"
                        >
                          {tx.hash}
                        </Link>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-neutral-500 whitespace-nowrap">
                            {tx.timestamp
                              ? `${formatDistanceToNow(tx.timestamp * 1000)} ago`
                              : "—"}
                          </span>
                          <span className="bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border border-blue-500/20">
                            {tx.methodName || "Transfer"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-neutral-500">From</span>
                        <Address address={tx.fromAddress || tx.from} />
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-neutral-500">To</span>
                        <Address address={tx.toAddress || tx.to} />
                      </div>
                    </div>
                  </div>
                ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function StatsCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="bg-card p-6 rounded-xl border border-neutral-800 flex items-center gap-4">
      <div className="w-12 h-12 rounded-full bg-neutral-900 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider">{title}</p>
        <p className="text-xl font-bold">{value}</p>
      </div>
    </div>
  );
}

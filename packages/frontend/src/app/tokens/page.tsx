"use client";

import useSWR from "swr";
import { CHAIN_CONFIG } from "@/config/chain";
import { Skeleton } from "@/components/Core";
import { Coins, ChevronRight } from "lucide-react";
import Link from "next/link";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function TokensPage() {
  const { data: tokens } = useSWR(`${CHAIN_CONFIG.apiUrl}/api/tokens`, fetcher);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Tracked Tokens</h1>
      </div>

      <div className="bg-card rounded-xl border border-neutral-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-neutral-500 uppercase bg-neutral-900/50">
            <tr>
              <th className="px-6 py-4 font-medium">Token Name</th>
              <th className="px-6 py-4 font-medium">Symbol</th>
              <th className="px-6 py-4 font-medium">Volume (24h)</th>
              <th className="px-6 py-4 font-medium">Type</th>
              <th className="px-6 py-4 font-medium">Address</th>
              <th className="px-6 py-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {!tokens ? Array(10).fill(0).map((_, i) => <Skeleton key={i} className="h-14 mx-6 my-2" />) :
              tokens.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-500 italic">No tracked tokens found yet</td>
                </tr>
              ) :
              tokens.map((token: any) => (
                <tr key={token.address} className="card-hover">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/10">
                        <Coins size={16} className="text-amber-500" />
                      </div>
                      <span className="font-bold">{token.name || "Unknown"}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-neutral-400">{token.symbol || "???"}</td>
                  <td className="px-6 py-4 text-neutral-400">
                    {token.volume24h ? (parseInt(token.volume24h) / Math.pow(10, token.decimals || 18)).toLocaleString() : "0"} {token.symbol}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400 text-[10px] font-bold uppercase border border-neutral-700">
                      {token.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-neutral-500">{token.address}</td>
                  <td className="px-6 py-4 text-right">
                    <Link href={`/token/${token.address}`} className="inline-flex items-center gap-1 text-blue-500 hover:text-blue-400 font-medium transition-colors">
                      Details <ChevronRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

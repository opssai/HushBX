"use client";

import useSWR from "swr";
import { CHAIN_CONFIG } from "@/config/chain";
import { Address, Skeleton } from "@/components/Core";
import { Coins, History } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function TokenPage({ params }: { params: { address: string } }) {
  const { data: token } = useSWR(
    `${CHAIN_CONFIG.apiUrl}/api/tokens/${params.address}`,
    fetcher
  );
  const { data: transfers } = useSWR(
    `${CHAIN_CONFIG.apiUrl}/api/tokens/${params.address}/transfers`,
    fetcher
  );

  if (!token) return <TokenSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
          <Coins className="text-amber-500" size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold">
            {token.name || "Unknown Token"}{" "}
            <span className="text-neutral-500">({token.symbol || "???"})</span>
          </h1>
          <p className="text-neutral-400 font-mono text-sm break-all">
            {params.address}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card p-6 rounded-xl border border-neutral-800">
          <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider mb-1">
            Total Supply
          </p>
          <p className="text-xl font-bold">
            {token.totalSupply
              ? (
                  parseInt(token.totalSupply) /
                  Math.pow(10, token.decimals || 18)
                ).toLocaleString()
              : "—"}{" "}
            <span className="text-sm text-neutral-500">{token.symbol}</span>
          </p>
        </div>
        <div className="bg-card p-6 rounded-xl border border-neutral-800">
          <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider mb-1">
            Decimals
          </p>
          <p className="text-xl font-bold">{token.decimals ?? 18}</p>
        </div>
        <div className="bg-card p-6 rounded-xl border border-neutral-800">
          <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider mb-1">
            Type
          </p>
          <p className="text-xl font-bold uppercase">{token.type || "ERC20"}</p>
        </div>
        <div className="bg-card p-6 rounded-xl border border-neutral-800">
          <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider mb-1">
            Contract
          </p>
          <Link
            href={`/address/${params.address}`}
            className="text-blue-500 hover:underline text-sm font-mono"
          >
            {params.address.slice(0, 8)}...{params.address.slice(-6)}
          </Link>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <History size={20} className="text-neutral-500" />
          Recent Transfers
        </h2>
        <div className="bg-card rounded-xl border border-neutral-800 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-neutral-500 uppercase bg-neutral-900/50">
              <tr>
                <th className="px-6 py-4 font-medium">Tx Hash</th>
                <th className="px-6 py-4 font-medium">Age</th>
                <th className="px-6 py-4 font-medium">From</th>
                <th className="px-6 py-4 font-medium">To</th>
                <th className="px-6 py-4 font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {!transfers
                ? Array(5)
                    .fill(0)
                    .map((_, i) => <Skeleton key={i} className="h-14 mx-6 my-2" />)
                : transfers.length === 0
                ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-neutral-500 italic">
                      No transfers found
                    </td>
                  </tr>
                )
                : transfers.map((tx: any, idx: number) => (
                    <tr key={idx} className="card-hover">
                      <td className="px-6 py-4">
                        <Link
                          href={`/tx/${tx.transactionHash}`}
                          className="text-blue-500 font-mono truncate block w-32"
                        >
                          {tx.transactionHash}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-neutral-400 whitespace-nowrap">
                        {tx.timestamp ? formatDistanceToNow(tx.timestamp * 1000) : "—"}
                      </td>
                      <td className="px-6 py-4">
                        {tx.fromAddress ? (
                          <Address address={tx.fromAddress} />
                        ) : (
                          <span className="text-neutral-500">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {tx.toAddress ? (
                          <Address address={tx.toAddress} />
                        ) : (
                          <span className="text-neutral-500">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium">
                        {tx.amount
                          ? (
                              parseInt(tx.amount) /
                              Math.pow(10, token.decimals || 18)
                            ).toLocaleString()
                          : tx.tokenId || "—"}{" "}
                        <span className="text-neutral-500 text-xs">{token.symbol}</span>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function TokenSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="w-12 h-12 rounded-xl" />
        <Skeleton className="h-8 w-64" />
      </div>
      <div className="grid grid-cols-4 gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import useSWR from "swr";
import { CHAIN_CONFIG } from "@/config/chain";
import { Address, Skeleton, StatusBadge } from "@/components/Core";
import { Clock, Hash, User } from "lucide-react";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function BlockPage({ params }: { params: { id: string } }) {
  const { data: block } = useSWR(`${CHAIN_CONFIG.apiUrl}/api/blocks/${params.id}`, fetcher);
  const { data: txs } = useSWR(
    block ? `${CHAIN_CONFIG.apiUrl}/api/blocks/${block.number}/txs` : null,
    fetcher
  );

  if (!block) return <BlockSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold">Block #{block.number}</h1>
      </div>

      <div className="bg-card rounded-xl border border-neutral-800 divide-y divide-neutral-800">
        <InfoRow label="Block Height" value={block.number.toString()} icon={<Hash size={16} />} />
        <InfoRow
          label="Timestamp"
          value={`${format(block.timestamp * 1000, "PPPpp")} (${formatDistanceToNow(block.timestamp * 1000)} ago)`}
          icon={<Clock size={16} />}
        />
        <InfoRow label="Transactions" value={`${txs?.length ?? 0} transactions`} />
        <InfoRow label="Mined by" value={<Address address={block.miner} />} icon={<User size={16} />} />
        <InfoRow
          label="Gas Used"
          value={`${(+block.gasUsed).toLocaleString()} (${((+block.gasUsed / +block.gasLimit) * 100).toFixed(2)}%)`}
        />
        <InfoRow label="Gas Limit" value={(+block.gasLimit).toLocaleString()} />
        <InfoRow label="Hash" value={<span className="font-mono text-sm break-all">{block.hash}</span>} />
        <InfoRow
          label="Parent Hash"
          value={
            <Link href={`/block/${block.parentHash}`} className="text-blue-500 font-mono text-sm break-all">
              {block.parentHash}
            </Link>
          }
        />
        {block.baseFee && (
          <InfoRow label="Base Fee" value={`${(+block.baseFee / 1e9).toFixed(4)} Gwei`} />
        )}
      </div>

      <section>
        <h2 className="text-xl font-bold mb-4">Transactions</h2>
        <div className="bg-card rounded-xl border border-neutral-800 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-neutral-500 uppercase bg-neutral-900/50">
              <tr>
                <th className="px-6 py-4 font-medium">Tx Hash</th>
                <th className="px-6 py-4 font-medium">Method</th>
                <th className="px-6 py-4 font-medium">From</th>
                <th className="px-6 py-4 font-medium">To</th>
                <th className="px-6 py-4 font-medium">Value</th>
                <th className="px-6 py-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {!txs
                ? Array(5)
                    .fill(0)
                    .map((_, i) => <Skeleton key={i} className="h-12 mx-6 my-2" />)
                : txs.length === 0
                ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-neutral-500 italic">
                      No transactions in this block
                    </td>
                  </tr>
                )
                : txs.map((tx: any) => (
                    <tr key={tx.hash} className="card-hover">
                      <td className="px-6 py-4">
                        <Link href={`/tx/${tx.hash}`} className="text-blue-500 font-mono truncate block w-32">
                          {tx.hash}
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-blue-500/10 text-blue-400 px-2 py-1 rounded text-[10px] font-bold uppercase border border-blue-500/20">
                          {tx.methodId ? tx.methodId.slice(0, 10) : "Transfer"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Address address={tx.fromAddress} />
                      </td>
                      <td className="px-6 py-4">
                        {tx.toAddress ? <Address address={tx.toAddress} /> : <span className="text-neutral-500">Contract Creation</span>}
                      </td>
                      <td className="px-6 py-4 font-medium">
                        {(parseInt(tx.value) / 1e18).toFixed(4)} HUSH
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={tx.status} />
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

function InfoRow({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 px-6 py-4 text-sm">
      <div className="text-neutral-500 flex items-center gap-2 mb-1 md:mb-0">
        {icon}
        {label}:
      </div>
      <div className="md:col-span-2 font-medium break-all">{value}</div>
    </div>
  );
}

function BlockSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="bg-card rounded-xl border border-neutral-800 p-6 space-y-4">
        {Array(8)
          .fill(0)
          .map((_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
      </div>
    </div>
  );
}

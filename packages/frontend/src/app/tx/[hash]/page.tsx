"use client";

import type { ReactNode } from "react";
import useSWR from "swr";
import { CHAIN_CONFIG } from "@/config/chain";
import { Address, Skeleton, StatusBadge } from "@/components/Core";
import { Clock, Hash, Zap, Database, Info, FileText } from "lucide-react";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function TxPage({ params }: { params: { hash: string } }) {
  const { data: tx } = useSWR(`${CHAIN_CONFIG.apiUrl}/api/txs/${params.hash}`, fetcher);

  if (!tx) return <TxSkeleton />;

  const valueHush = parseInt(tx.value) / 1e18;
  const fee = (parseInt(tx.gasUsed || "0") * parseInt(tx.gasPrice || "0")) / 1e18;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold">Transaction Details</h1>
      </div>

      <div className="bg-card rounded-xl border border-neutral-800 divide-y divide-neutral-800">
        <InfoRow
          label="Transaction Hash"
          value={<span className="font-mono text-sm break-all">{tx.hash}</span>}
          icon={<Hash size={16} />}
        />
        <InfoRow
          label="Method"
          value={
            <span className="bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded text-xs font-bold uppercase border border-blue-500/20">
              {tx.methodName || "Transfer"}
            </span>
          }
          icon={<Zap size={16} />}
        />
        <InfoRow label="Status" value={<StatusBadge status={tx.status} />} />
        <InfoRow
          label="Block"
          value={
            <Link href={`/block/${tx.blockNumber}`} className="text-blue-500 hover:underline">
              {tx.blockNumber}
            </Link>
          }
          icon={<Database size={16} />}
        />
        <InfoRow
          label="Timestamp"
          value={
            tx.timestamp
              ? `${format(tx.timestamp * 1000, "PPPpp")} (${formatDistanceToNow(tx.timestamp * 1000)} ago)`
              : "—"
          }
          icon={<Clock size={16} />}
        />

        <div className="h-px bg-neutral-800/50" />

        <InfoRow label="From" value={<Address address={tx.fromAddress} />} />
        <InfoRow
          label="To"
          value={
            tx.toAddress ? (
              <Address address={tx.toAddress} />
            ) : (
              <span className="text-neutral-500 italic">Contract Creation</span>
            )
          }
        />

        <div className="h-px bg-neutral-800/50" />

        <InfoRow
          label="Value"
          value={<span className="text-lg font-bold">{valueHush.toLocaleString()} HUSH</span>}
        />
        <InfoRow label="Transaction Fee" value={`${fee.toFixed(8)} HUSH`} />
        <InfoRow
          label="Gas Price"
          value={`${(parseInt(tx.gasPrice || "0") / 1e9).toFixed(4)} Gwei`}
        />
        <InfoRow
          label="Gas Used / Limit"
          value={`${parseInt(tx.gasUsed || "0").toLocaleString()}`}
        />
      </div>

      {/* Input Data */}
      <section className="space-y-4">
        <div className="bg-card rounded-xl border border-neutral-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-900/30 flex items-center gap-2">
            <FileText size={18} className="text-neutral-500" />
            <h2 className="font-semibold">Input Data</h2>
          </div>
          <div className="p-6">
            <div className="bg-black/40 rounded-lg p-4 font-mono text-xs overflow-x-auto whitespace-pre-wrap text-neutral-400 border border-neutral-800">
              {tx.input === "0x" || !tx.input ? "0x (Native Transfer)" : tx.input}
            </div>
          </div>
        </div>

        {/* Logs */}
        {tx.logs && tx.logs.length > 0 && (
          <div className="bg-card rounded-xl border border-neutral-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-900/30 flex items-center gap-2">
              <Info size={18} className="text-neutral-500" />
              <h2 className="font-semibold">Logs ({tx.logs.length})</h2>
            </div>
            <div className="p-6 space-y-6">
              {tx.logs.map((log: any, idx: number) => (
                <div key={idx} className="space-y-3 border-b border-neutral-800 pb-6 last:border-0 last:pb-0">
                  <div className="flex gap-4 text-sm">
                    <span className="text-neutral-500 w-24 shrink-0">Address:</span>
                    <Address address={log.address} />
                  </div>
                  <div className="flex gap-4 text-sm">
                    <span className="text-neutral-500 w-24 shrink-0">Topics:</span>
                    <div className="flex flex-col gap-1 overflow-x-auto w-full">
                      {log.topics?.map((t: string, i: number) => (
                        <span key={i} className="font-mono text-xs bg-neutral-900 px-2 py-1 rounded text-neutral-400">
                          [{i}] {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  {log.decodedEvent && (
                    <div className="flex gap-4 text-sm">
                      <span className="text-neutral-500 w-24 shrink-0">Decoded:</span>
                      <div className="bg-blue-500/5 border border-blue-500/10 rounded p-3 text-xs flex-1">
                        <p className="font-bold text-blue-400 mb-1">{log.decodedEvent.name}</p>
                        <pre className="text-neutral-300 overflow-x-auto">
                          {JSON.stringify(log.decodedEvent.args, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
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
      <div className="md:col-span-2 font-medium">{value}</div>
    </div>
  );
}

function TxSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <div className="bg-card rounded-xl border border-neutral-800 p-6 space-y-4">
        {Array(10)
          .fill(0)
          .map((_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
      </div>
    </div>
  );
}

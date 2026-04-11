import Link from "next/link";
import { ClipboardCopy } from "lucide-react";
import labels from "@/config/labels.json";

export function Address({ address, className = "" }: { address: string; className?: string }) {
  if (!address) return null;
  const addr = address.toLowerCase();
  const label = (labels as any)[addr];
  const short = label ? label : `${address.slice(0, 6)}...${address.slice(-4)}`;

  const copy = () => {
    navigator.clipboard.writeText(address);
  };

  return (
    <div className={`flex items-center gap-1.5 font-mono ${className}`}>
      <Link href={`/address/${address}`} className={`hover:opacity-80 transition-opacity ${label ? "bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded border border-blue-500/20 text-xs font-bold" : "text-blue-500"}`}>
        {short}
      </Link>
      <button onClick={copy} className="p-1 hover:bg-neutral-800 rounded transition-colors text-neutral-500 hover:text-white">
        <ClipboardCopy size={12} />
      </button>
    </div>
  );
}

export function StatusBadge({ status }: { status: number | null }) {
  if (status === 1) {
    return <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-500 border border-green-500/20 text-xs font-medium">Success</span>;
  }
  return <span className="px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 text-xs font-medium">Failed</span>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-neutral-800 rounded ${className}`} />;
}

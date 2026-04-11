"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CHAIN_CONFIG } from "@/config/chain";
import { Skeleton } from "@/components/Core";

function SearchLogic() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get("q");

  useEffect(() => {
    if (!query) {
      router.push("/");
      return;
    }

    const performSearch = async () => {
      try {
        const res = await fetch(`${CHAIN_CONFIG.apiUrl}/api/search?q=${query}`);
        const data = await res.json();

        if (data.type === "block") {
          router.push(`/block/${data.number}`);
        } else if (data.type === "tx") {
          router.push(`/tx/${data.hash}`);
        } else if (data.type === "address") {
          router.push(`/address/${data.address}`);
        } else {
          router.push(`/?error=not-found&q=${query}`);
        }
      } catch (err) {
        console.error("Search error:", err);
        router.push("/");
      }
    };

    performSearch();
  }, [query, router]);

  return (
    <div className="flex flex-col items-center justify-center py-20 space-y-4">
      <Skeleton className="w-16 h-16 rounded-full" />
      <h2 className="text-xl font-bold animate-pulse">Searching Hush Chain...</h2>
      <p className="text-neutral-500 font-mono text-sm">{query}</p>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SearchLogic />
    </Suspense>
  );
}

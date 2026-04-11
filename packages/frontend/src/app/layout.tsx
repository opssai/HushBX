import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { CHAIN_CONFIG } from "@/config/chain";
import Link from "next/link";
import { ClipboardCopy, Search } from "lucide-react";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: CHAIN_CONFIG.explorerName,
  description: `Production-grade block explorer for ${CHAIN_CONFIG.name}`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen flex flex-col`}>
        {/* Navbar */}
        <nav className="border-b border-neutral-800 bg-black/50 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/" className="text-xl font-bold bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
                {CHAIN_CONFIG.explorerName}
              </Link>
              <div className="hidden md:flex gap-6 text-sm font-medium text-neutral-400">
                <Link href="/blocks" className="hover:text-white transition-colors">Blocks</Link>
                <Link href="/txs" className="hover:text-white transition-colors">Transactions</Link>
                <Link href="/tokens" className="hover:text-white transition-colors">Tokens</Link>
              </div>
            </div>

            <form action="/search" method="GET" className="flex-1 max-w-md mx-4 relative group">
              <input 
                name="q"
                type="text" 
                placeholder="Search by Address / Tx Hash / Block" 
                className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-blue-500 transition-all text-white"
              />
              <button type="submit" className="absolute right-3 top-2.5 text-neutral-500 group-focus-within:text-blue-500 transition-colors">
                <Search size={16} />
              </button>
            </form>

            <div className="flex items-center gap-4 text-xs font-mono text-neutral-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                {CHAIN_CONFIG.name}
              </span>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-neutral-800 bg-neutral-950 py-8 mt-auto">
          <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-neutral-500">
            <div>
              Chain ID: <span className="text-neutral-300">{CHAIN_CONFIG.chainId}</span> | 
              Native: <span className="text-neutral-300">{CHAIN_CONFIG.symbol}</span>
            </div>
            <div>
              Powered by <span className="text-neutral-300 font-semibold">{CHAIN_CONFIG.name}</span>
            </div>
            <div className="flex gap-4">
              <a href={CHAIN_CONFIG.faucetUrl} className="hover:text-white">Faucet</a>
              <a href="#" className="hover:text-white">Support</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

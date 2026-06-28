"use client";

// Wallet context for PoHW. We only need the wallet's Ed25519 keypair to *sign* proofs
// off-chain, so there is deliberately no ConnectionProvider / RPC here — nothing touches
// the chain. Standard wallets (Phantom, Solflare, Backpack…) are auto-detected via the
// Wallet Standard, so the `wallets` array can stay empty.

import { Buffer } from "buffer";
import type { ReactNode } from "react";
import { WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import "@solana/wallet-adapter-react-ui/styles.css";

// web3.js PublicKey touches Buffer; polyfill it in the browser bundle.
if (typeof globalThis !== "undefined" && !(globalThis as unknown as { Buffer?: unknown }).Buffer) {
  (globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
}

export function SolanaProvider({ children }: { children: ReactNode }) {
  return (
    <WalletProvider wallets={[]} autoConnect>
      <WalletModalProvider>{children}</WalletModalProvider>
    </WalletProvider>
  );
}

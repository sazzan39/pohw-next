// lib/pohw.ts
// Pure, framework-agnostic PoHW core: canonicalization, hashing, Ed25519 sign/verify.
// Signing is delegated to an injected Signer (a Solana wallet, or an ephemeral keypair).
// No React, no Next — runs in the browser, a route handler, or a CLI.

import bs58 from "bs58";
import nacl from "tweetnacl";

export type Subject = { name: string; role: string };
export type Attestation = { name: string; relationship: string; statement: string };

export type Evidence = {
  build: {
    repo: string;
    commits: number;
    contributors: number;
    design_versions: number;
    span_days: number;
    source: "github" | "manual"; // were the build numbers fetched from GitHub, or self-entered?
  };
  effort: { tracked_hours: number; sessions: number };
  ai_assistance: { disclosed_share_pct: number; note: string };
  peer_attestations: Attestation[];
};

export type Proof = {
  protocol: "PoHW/1";
  alg: "Ed25519";
  created_at: string;
  subject: Subject;
  project: string;
  evidence: Evidence;
  evidence_hash: string;
  public_key: string; // base58 Ed25519 public key — i.e. the maker's Solana address
  signature: string;  // base64, Ed25519 over canon(proof without `signature`)
};

/** An Ed25519 signer: a connected Solana wallet, or an ephemeral keypair for demos. */
export type Signer = {
  address: string; // base58 public key (Solana address)
  signMessage: (message: Uint8Array) => Promise<Uint8Array>;
};

export type Check = { ok: boolean; title: string; detail: string };
export type VerifyResult = { pass: boolean; title: string; checks: Check[]; proof: Proof | null };

const enc = new TextEncoder();

/* ---------- encoding helpers ---------- */
function buf2hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function bytes2b64(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}
function b642bytes(b64: string): Uint8Array {
  const s = atob(b64);
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

/** Deterministic JSON: keys sorted recursively, so the same data always hashes identically. */
export function canon(o: unknown): string {
  if (o === null || typeof o !== "object") return JSON.stringify(o);
  if (Array.isArray(o)) return "[" + o.map(canon).join(",") + "]";
  const obj = o as Record<string, unknown>;
  return (
    "{" +
    Object.keys(obj)
      .sort()
      .map((k) => JSON.stringify(k) + ":" + canon(obj[k]))
      .join(",") +
    "}"
  );
}

export async function sha256hex(str: string): Promise<string> {
  return buf2hex(await crypto.subtle.digest("SHA-256", enc.encode(str)));
}

/* ---------- Ed25519 (Solana-compatible) ---------- */

/** Verify a base64 Ed25519 signature over `message` from a base58 public key. */
function verifyEd25519(addressB58: string, sigB64: string, message: string): boolean {
  try {
    const pub = bs58.decode(addressB58);
    const sig = b642bytes(sigB64);
    if (pub.length !== 32 || sig.length !== 64) return false;
    return nacl.sign.detached.verify(enc.encode(message), sig, pub);
  } catch {
    return false;
  }
}

/**
 * A throwaway Ed25519 signer, for the in-app sample where no wallet is connected.
 * Produces a fully valid, self-verifying proof signed by a fresh keypair.
 */
export function ephemeralSigner(): Signer {
  const kp = nacl.sign.keyPair();
  return {
    address: bs58.encode(kp.publicKey),
    signMessage: async (m) => nacl.sign.detached(m, kp.secretKey),
  };
}

/* ---------- create & verify ---------- */
export async function createProof(
  input: { subject: Subject; project: string; evidence: Evidence },
  signer: Signer
): Promise<Proof> {
  const evidence_hash = await sha256hex(canon(input.evidence));
  const payload = {
    protocol: "PoHW/1" as const,
    alg: "Ed25519" as const,
    created_at: new Date().toISOString(),
    subject: input.subject,
    project: input.project,
    evidence: input.evidence,
    evidence_hash,
    public_key: signer.address,
  };
  const sig = await signer.signMessage(enc.encode(canon(payload)));
  return { ...payload, signature: bytes2b64(sig) };
}

export async function verifyProof(raw: string | Proof): Promise<VerifyResult> {
  let proof: Proof;
  try {
    proof = (typeof raw === "string" ? JSON.parse(raw) : raw) as Proof;
  } catch {
    return {
      pass: false,
      title: "Malformed",
      proof: null,
      checks: [{ ok: false, title: "Valid JSON", detail: "Could not parse — this isn't valid JSON." }],
    };
  }

  const checks: Check[] = [];
  const need = ["protocol", "evidence", "evidence_hash", "public_key", "signature"] as const;
  const structOk = need.every((k) => k in proof);
  checks.push({
    ok: structOk,
    title: "Well-formed PoHW proof",
    detail: structOk ? `protocol ${proof.protocol ?? "?"}` : "Missing required fields.",
  });
  if (!structOk) return { pass: false, title: "Malformed", checks, proof };

  const recomputed = await sha256hex(canon(proof.evidence));
  const hashOk = recomputed === proof.evidence_hash;
  checks.push({
    ok: hashOk,
    title: "Evidence integrity",
    detail: hashOk
      ? "SHA-256 of evidence matches the sealed hash."
      : "Evidence was altered after sealing — hash mismatch.",
  });

  const { signature, ...payload } = proof;
  const sigOk = verifyEd25519(proof.public_key, signature, canon(payload));
  checks.push({
    ok: sigOk,
    title: "Signature authenticity",
    detail: sigOk
      ? "Ed25519 signature valid for the embedded Solana address; untampered."
      : "Signature invalid — record or signing key was changed.",
  });

  const pass = structOk && hashOk && sigOk;
  return { pass, title: pass ? "Verified" : "Tampered", checks, proof };
}

/** Stable visual seed for the seal — same evidence always yields the same seal. */
export const sealSeed = (proof: Proof): string => proof.evidence_hash.slice(0, 8);

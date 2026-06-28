# PoHW (Proof of Human Work)

**PoHW** is a Web3 protocol that creates **tamper-proof, cryptographically verifiable proof of how digital work was created**. Instead of proving *who* created the work or detecting AI, PoHW proves the **integrity, transparency, and existence** of the creative process.

Using cryptographic hashing, digital signatures, and **Solana** for immutable timestamping, PoHW enables developers, designers, researchers, freelancers, and students to share portable proof that their work has not been altered and existed at a verifiable point in time.

---

## Problem

In the AI era, creating convincing portfolios, resumes, projects, and code has become easier than ever. However, there is no reliable way to verify:

* How a project was actually created
* Whether evidence has been modified
* When the work originally existed
* The creator's disclosed use of AI

PoHW solves this by creating a cryptographically signed, tamper-evident proof of the creation process.

---

## Features

* Cryptographically signed Proof of Human Work
* SHA-256 evidence hashing
* ECDSA P-256 digital signatures
* Offline proof verification
* Deterministic visual security seal
* AI assistance disclosure
* Peer attestations
* Portable JSON proof
* Solana blockchain timestamping (roadmap)

---

## Tech Stack

* Next.js 16
* TypeScript
* App Router
* Web Crypto API
* Turbopack
* Plain CSS
* Solana (Proof Timestamp Layer)

---

## Project Structure

```text
pohw/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   └── Pohw.tsx
├── lib/
│   ├── pohw.ts
│   └── seal.tsx
└── README.md
```

> If your project uses `src/`, place `components/` and `lib/` inside `src/`.

---

## Quick Start

### 1. Create the project

```bash
npx create-next-app@latest pohw --yes
cd pohw
```

Requirements:

* Node.js 20.9+
* Next.js 16
* App Router
* TypeScript

---

### 2. Replace/Add Files

Replace:

```text
app/layout.tsx
app/page.tsx
app/globals.css
```

Add:

```text
components/Pohw.tsx
lib/pohw.ts
lib/seal.tsx
```

---

### 3. Run

```bash
npm install
npm run dev
```

Visit:

```
http://localhost:3000
```

---

## How PoHW Works

```text
Collect Evidence
        │
        ▼
Canonical JSON
        │
        ▼
SHA-256 Hash
        │
        ▼
ECDSA Signature
        │
        ▼
PoHW Proof
        │
        ▼
Offline Verification
```

The proof contains:

* Project metadata
* Build evidence
* Time tracking
* AI disclosure
* Peer attestations
* Public key
* Digital signature

If even a single byte changes after signing, verification fails.

---

## Why Solana?

PoHW already guarantees:

* Integrity
* Authenticity
* Tamper detection

Solana adds:

* Immutable timestamps
* Proof of existence
* Public verification
* Decentralized trust
* Extremely low transaction fees

Instead of storing project files on-chain, PoHW stores only the **SHA-256 hash** of the proof, preserving privacy while creating a permanent public record.

---

## Design Principles

* Do **not** detect AI.
* Do **not** verify identity.
* Do **prove integrity.**
* Do **prove authenticity.**
* Do **prove existence.**

Honest AI disclosure is encouraged over attempting to prove "100% human" work.

---

## Current Status

* Create Proof
* Download Proof JSON
* Verify Proof
* Offline Verification
* Tamper Detection
* Deterministic Security Seal

---

## Roadmap

### Phase 1

* Core cryptographic protocol

### Phase 2

* GitHub evidence integration

### Phase 3

* Solana hash anchoring

### Phase 4

* Export/Import signing keys

### Phase 5

* Peer counter-signatures

### Phase 6

* Universal creator reputation protocol

---

## Future Integrations

* GitHub
* Figma
* Linear
* Jira
* Notion
* Google Docs
* VS Code
* Time tracking providers
* Wallet authentication

---

## License

MIT License

---

## Vision

**GitHub stores your code. PoHW proves your work. Solana proves it existed.**

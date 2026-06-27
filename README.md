# PoHW in Next.js — quick start

## 1. Scaffold (Next.js 16, App Router, TypeScript — all defaults)

```bash
npx create-next-app@latest pohw --yes
cd pohw
```

`--yes` accepts the recommended defaults (TypeScript, ESLint, Tailwind, App Router, `@/*` alias).
Requires Node 20.9+. Turbopack is the default bundler — no flag needed.

## 2. Drop in these files (overwrite where they already exist)

```
pohw/
├─ app/
│  ├─ layout.tsx      ← replace
│  ├─ page.tsx        ← replace
│  └─ globals.css     ← replace
├─ components/
│  └─ Pohw.tsx        ← new   (the whole UI, a client component)
└─ lib/
   ├─ pohw.ts         ← new   (crypto + proof core — pure, testable)
   └─ seal.tsx        ← new   (deterministic guilloché seal)
```

If create-next-app put your code under `src/`, move `components/` and `lib/` under `src/`
too (the `@/*` alias points at the project root or `src/` automatically).

## 3. Run

```bash
npm run dev      # http://localhost:3000
```

## Why it's structured this way

- **`lib/pohw.ts` is framework-agnostic** — no React, no Next. You can unit-test it,
  call it from a route handler, or reuse it in a CLI. All the cryptography lives here:
  `canon()`, `sha256hex()`, `createProof()`, `verifyProof()`.
- **`components/Pohw.tsx` is the only client component** (`"use client"`) — it owns form
  state and calls the lib. Split it into `CreatePanel` / `VerifyPanel` later if you like.
- **`lib/seal.tsx`** renders the seal as real SVG/JSX (no `dangerouslySetInnerHTML`).

## Sensible next steps

1. **Make one evidence source real**: add `app/api/github/route.ts` that fetches a repo's
   commit count server-side, so build evidence can't be self-inflated.
2. **Persist identity**: export/import the private key (JWK) instead of regenerating per session.
3. **Test the core**: `lib/pohw.ts` is pure — add a Vitest spec asserting a clean proof
   verifies and a tampered one fails.
# pohw-next

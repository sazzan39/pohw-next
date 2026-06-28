// lib/seal.tsx
// Deterministic guilloché "security seal" generated from a hex seed.
// Same seed -> identical seal, so a verifier renders the exact mark the maker sealed.

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function Seal({
  seed,
  color = "#1f7a5c",
  size = 96,
}: {
  seed: string;
  color?: string;
  size?: number;
}) {
  const seedNum = parseInt(seed.slice(0, 8), 16) >>> 0;
  const rnd = mulberry32(seedNum);
  const cx = 50,
    cy = 50;

  // concentric rose curves
  const rings: { d: string; w: number; o: number }[] = [];
  for (let r = 0; r < 3; r++) {
    const R = 34 - r * 8;
    const k = 2 + Math.floor(rnd() * 5);
    const depth = 0.45 + rnd() * 0.5;
    const phase = rnd() * 6.283;
    let d = "";
    for (let i = 0; i <= 180; i++) {
      const t = (i / 180) * Math.PI * 2;
      const rad = R * (1 - depth * 0.18) + R * depth * 0.18 * Math.cos(k * t + phase);
      const x = cx + rad * Math.cos(t);
      const y = cy + rad * Math.sin(t);
      d += (i === 0 ? "M" : "L") + x.toFixed(2) + " " + y.toFixed(2);
    }
    rings.push({ d: d + "Z", w: +(0.7 - r * 0.12).toFixed(2), o: +(0.85 - r * 0.18).toFixed(2) });
  }

  // outer tick ring
  const ticks: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const nT = 48;
  for (let i = 0; i < nT; i++) {
    const a = (i / nT) * Math.PI * 2;
    const r1 = 41,
      r2 = i % 4 === 0 ? 37 : 39;
    ticks.push({
      x1: +(cx + r1 * Math.cos(a)).toFixed(2),
      y1: +(cy + r1 * Math.sin(a)).toFixed(2),
      x2: +(cx + r2 * Math.cos(a)).toFixed(2),
      y2: +(cy + r2 * Math.sin(a)).toFixed(2),
    });
  }

  const id = seed.slice(0, 6).toUpperCase();

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Proof seal ${id}`}>
      <circle cx="50" cy="50" r="45" fill="none" stroke={color} strokeWidth="1.1" />
      <circle cx="50" cy="50" r="44" fill={color} opacity="0.04" />
      {ticks.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={color} strokeWidth="0.5" opacity="0.55" />
      ))}
      {rings.map((r, i) => (
        <path key={i} d={r.d} fill="none" stroke={color} strokeWidth={r.w} opacity={r.o} />
      ))}
      <circle cx="50" cy="50" r="13.5" fill={color} opacity="0.07" />
      <text x="50" y="52.5" textAnchor="middle" fontFamily="var(--font-mono), monospace" fontSize="7.5" fontWeight="600" fill={color}>
        {id}
      </text>
      <text x="50" y="61" textAnchor="middle" fontFamily="var(--font-ui), sans-serif" fontSize="3.4" letterSpacing="0.5" fill={color} opacity="0.8">
        PoHW SEAL
      </text>
    </svg>
  );
}

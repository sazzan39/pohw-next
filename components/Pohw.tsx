"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useWallet } from "@solana/wallet-adapter-react";
import {
  createProof,
  verifyProof,
  sealSeed,
  ephemeralSigner,
  type Proof,
  type Attestation,
  type Evidence,
  type VerifyResult,
} from "@/lib/pohw";
import { Seal } from "@/lib/seal";

// Wallet button reads localStorage on mount, so render it client-only to avoid hydration mismatch.
const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false }
);

/* ---------- small inline icons ---------- */
const Icn = ({ d }: { d: React.ReactNode }) => (
  <svg className="ev-icn" viewBox="0 0 16 16" fill="none">{d}</svg>
);
const gitI = <Icn d={<><circle cx="4" cy="4" r="2" stroke="currentColor" strokeWidth="1.3" /><circle cx="4" cy="12" r="2" stroke="currentColor" strokeWidth="1.3" /><circle cx="12" cy="8" r="2" stroke="currentColor" strokeWidth="1.3" /><path d="M4 6v4M6 12h2a2 2 0 002-2V10" stroke="currentColor" strokeWidth="1.3" /></>} />;
const clockI = <Icn d={<><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="M8 5v3l2 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></>} />;
const aiI = <Icn d={<><rect x="3" y="3" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M6 6h4M6 10h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></>} />;
const layerI = <Icn d={<><path d="M8 2l5 3-5 3-5-3 5-3z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /><path d="M3 8l5 3 5-3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></>} />;
const checkMini = <svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

type Tab = "create" | "verify" | "protocol";

const emptyForm = {
  name: "", role: "", project: "",
  repo: "", commits: "", contributors: "", versions: "", days: "",
  hours: "", sessions: "", ai: 20, aiNote: "",
};

export default function Pohw() {
  const { publicKey, signMessage } = useWallet();
  const [tab, setTab] = useState<Tab>("create");
  const [form, setForm] = useState({ ...emptyForm });
  const [atts, setAtts] = useState<Attestation[]>([{ name: "", relationship: "", statement: "" }]);
  const [proof, setProof] = useState<Proof | null>(null);
  const [stampKey, setStampKey] = useState(0);
  const [signing, setSigning] = useState(false);
  const [toast, setToast] = useState("");

  const [ghBusy, setGhBusy] = useState(false);
  const [ghStatus, setGhStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [buildVerified, setBuildVerified] = useState(false);

  const [vInput, setVInput] = useState("");
  const [result, setResult] = useState<VerifyResult | null>(null);

  const set = (k: keyof typeof form, v: string | number) => setForm((f) => ({ ...f, [k]: v }));
  // editing a build number by hand invalidates the GitHub-verified badge
  const setBuild = (k: keyof typeof form, v: string) => { set(k, v); setBuildVerified(false); setGhStatus(null); };
  const num = (s: string) => (Number.isNaN(parseInt(s, 10)) ? 0 : parseInt(s, 10));
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2200); };

  async function fetchGithub() {
    if (!form.repo.trim()) { flash("Enter a repo first"); return; }
    setGhBusy(true); setGhStatus(null);
    try {
      const res = await fetch(`/api/github?repo=${encodeURIComponent(form.repo.trim())}`);
      const data = await res.json();
      if (!res.ok) { setGhStatus({ ok: false, msg: data.error || "Fetch failed" }); setBuildVerified(false); return; }
      setForm((f) => ({ ...f, repo: data.repo, commits: String(data.commits), contributors: String(data.contributors), days: String(data.span_days) }));
      setBuildVerified(true);
      setGhStatus({ ok: true, msg: `${data.commits} commits · ${data.contributors} contributors · ${data.span_days} days active` });
    } catch {
      setGhStatus({ ok: false, msg: "Network error" });
    } finally {
      setGhBusy(false);
    }
  }

  function gatherEvidence(): { subject: { name: string; role: string }; project: string; evidence: Evidence } {
    const peers = atts.filter((a) => a.name.trim() || a.statement.trim());
    return {
      subject: { name: form.name.trim() || "Anonymous maker", role: form.role.trim() },
      project: form.project.trim() || "Untitled project",
      evidence: {
        build: { repo: form.repo.trim(), commits: num(form.commits), contributors: num(form.contributors), design_versions: num(form.versions), span_days: num(form.days), source: buildVerified ? "github" : "manual" },
        effort: { tracked_hours: num(form.hours), sessions: num(form.sessions) },
        ai_assistance: { disclosed_share_pct: Number(form.ai), note: form.aiNote.trim() },
        peer_attestations: peers,
      },
    };
  }

  async function handleSign() {
    if (!publicKey || !signMessage) {
      flash("Connect a Solana wallet to sign");
      return;
    }
    setSigning(true);
    try {
      const signer = { address: publicKey.toBase58(), signMessage };
      const p = await createProof(gatherEvidence(), signer);
      setProof(p);
      setStampKey((k) => k + 1);
      flash("Signed by your wallet & sealed");
    } catch (e) {
      console.error(e);
      flash("Wallet rejected the signature");
    }
    setSigning(false);
  }

  async function handleVerify(text?: string) {
    const raw = (text ?? vInput).trim();
    if (!raw) { flash("Paste a proof first"); return; }
    setResult(await verifyProof(raw));
  }

  async function loadSample() {
    setForm({
      name: "mira.dev", role: "Frontend Developer", project: "Checkout redesign for Acme",
      repo: "github.com/mira/acme-checkout", commits: "148", contributors: "3", versions: "22", days: "31",
      hours: "96", sessions: "34", ai: 25,
      aiNote: "AI generated test scaffolding and a first pass on form validation. Architecture, state logic, and all UX decisions authored and reviewed by me.",
    });
    setBuildVerified(true);
    setAtts([{ name: "Lena Ortiz", relationship: "Engineering lead", statement: "Reviewed every PR over the month. The tricky optimistic-update logic and the accessibility work were unmistakably Mira's own." }]);
    const p = await createProof({
      subject: { name: "mira.dev", role: "Frontend Developer" },
      project: "Checkout redesign for Acme",
      evidence: {
        build: { repo: "github.com/mira/acme-checkout", commits: 148, contributors: 3, design_versions: 22, span_days: 31, source: "github" },
        effort: { tracked_hours: 96, sessions: 34 },
        ai_assistance: { disclosed_share_pct: 25, note: "AI generated test scaffolding and a first pass on form validation. Architecture, state logic, and all UX decisions authored and reviewed by me." },
        peer_attestations: [{ name: "Lena Ortiz", relationship: "Engineering lead", statement: "Reviewed every PR over the month. The tricky optimistic-update logic and the accessibility work were unmistakably Mira's own." }],
      },
    }, ephemeralSigner());
    setVInput(JSON.stringify(p, null, 2));
    flash("Sample loaded — hit Verify");
  }

  const proofJson = proof ? JSON.stringify(proof, null, 2) : "";
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "proof";
  function download() {
    if (!proof) return;
    const blob = new Blob([proofJson], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "pohw-" + slug(proof.project) + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
    flash("Downloaded");
  }

  return (
    <>
      <header className="bar"><div className="wrap bar-in">
        <div className="mark">
          <svg className="glyph" viewBox="0 0 32 32" fill="none" aria-hidden>
            <circle cx="16" cy="16" r="14" stroke="#1f7a5c" strokeWidth="1.5" />
            <circle cx="16" cy="16" r="9.5" stroke="#1f7a5c" strokeWidth="1" opacity=".5" />
            <path d="M11 16.5l3.4 3.4L21 13" stroke="#e7eef0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <b>PoHW</b><span>Proof of Human Work</span>
        </div>
        <div className="bar-right">
          <nav className="tabs" role="tablist">
            {(["create", "verify", "protocol"] as Tab[]).map((t) => (
              <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)} role="tab">
                {t === "create" ? "Create proof" : t === "verify" ? "Verify" : "How it works"}
              </button>
            ))}
          </nav>
          <WalletMultiButton />
        </div>
      </div></header>

      <main className="wrap">
        {/* ============ CREATE ============ */}
        <section className={"panel" + (tab === "create" ? " on" : "")} role="tabpanel">
          <div className="lede">
            <h1>Prove <em>how</em> the work was made.</h1>
            <p>Sign the evidence with your wallet. Anyone can verify it — tamper with a byte and the seal breaks.</p>
          </div>

          <div className="grid">
            <div className="form">
              <fieldset className="fset">
                <legend><span className="n">A</span> Maker &amp; work</legend>
                <div className="row">
                  <div className="field half"><label className="lab">Name or handle</label><input type="text" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. mira.dev" /></div>
                  <div className="field half"><label className="lab">Role</label><input type="text" value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="Frontend Developer" /></div>
                  <div className="field"><label className="lab">Project title</label><input type="text" value={form.project} onChange={(e) => set("project", e.target.value)} placeholder="Checkout redesign for Acme" /></div>
                </div>
              </fieldset>

              <fieldset className="fset">
                <legend><span className="n">B</span> Build evidence
                  {buildVerified && <span className="verified-pill">{checkMini} GitHub-verified</span>}
                </legend>
                <div className="hint">Pull the real numbers from a public GitHub repo — no self-reported counts.</div>
                <div className="row">
                  <div className="field">
                    <label className="lab">GitHub repository</label>
                    <div className="with-btn">
                      <input type="url" className="mono-in" value={form.repo} onChange={(e) => setBuild("repo", e.target.value)} placeholder="github.com/vercel/next.js" />
                      <button type="button" className="fetch-btn" onClick={fetchGithub} disabled={ghBusy}>{checkMini}{ghBusy ? "Fetching…" : "Fetch"}</button>
                    </div>
                    {ghStatus && <div className={"gh-status " + (ghStatus.ok ? "ok" : "err")}>{ghStatus.ok ? checkMini : null}{ghStatus.msg}</div>}
                  </div>
                  <div className="field half"><label className="lab">Commits</label><input type="number" min={0} value={form.commits} onChange={(e) => setBuild("commits", e.target.value)} placeholder="148" /></div>
                  <div className="field half"><label className="lab">Contributors</label><input type="number" min={0} value={form.contributors} onChange={(e) => setBuild("contributors", e.target.value)} placeholder="1" /></div>
                  <div className="field half"><label className="lab">Design versions</label><input type="number" min={0} value={form.versions} onChange={(e) => set("versions", e.target.value)} placeholder="22" /></div>
                  <div className="field half"><label className="lab">Span (days)</label><input type="number" min={0} value={form.days} onChange={(e) => setBuild("days", e.target.value)} placeholder="31" /></div>
                </div>
              </fieldset>

              <fieldset className="fset">
                <legend><span className="n">C</span> Effort</legend>
                <div className="row">
                  <div className="field half"><label className="lab">Tracked hours</label><input type="number" min={0} value={form.hours} onChange={(e) => set("hours", e.target.value)} placeholder="96" /></div>
                  <div className="field half"><label className="lab">Work sessions</label><input type="number" min={0} value={form.sessions} onChange={(e) => set("sessions", e.target.value)} placeholder="34" /></div>
                </div>
              </fieldset>

              <fieldset className="fset">
                <legend><span className="n">D</span> AI assistance</legend>
                <div className="field" style={{ marginTop: 6 }}>
                  <label className="lab">Share assisted by AI — disclose, don&apos;t hide</label>
                  <div className="slider-wrap">
                    <input type="range" min={0} max={100} value={form.ai} onChange={(e) => set("ai", Number(e.target.value))} />
                    <span className="ai-val">{form.ai}%</span>
                  </div>
                </div>
                <div className="field"><label className="lab">What AI was used for</label><textarea value={form.aiNote} onChange={(e) => set("aiNote", e.target.value)} placeholder="Boilerplate scaffolding and test stubs. Architecture, UX decisions, and final code authored and reviewed by me." /></div>
              </fieldset>

              <fieldset className="fset">
                <legend><span className="n">E</span> Peer attestations</legend>
                {atts.map((a, i) => (
                  <div className="att" key={i}>
                    <button className="rm" title="Remove" onClick={() => setAtts((xs) => xs.filter((_, j) => j !== i))}>×</button>
                    <div className="row">
                      <div className="field half" style={{ marginTop: 0 }}><label className="lab">Name</label><input type="text" value={a.name} onChange={(e) => setAtts((xs) => xs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Lena Ortiz" /></div>
                      <div className="field half" style={{ marginTop: 0 }}><label className="lab">Relationship</label><input type="text" value={a.relationship} onChange={(e) => setAtts((xs) => xs.map((x, j) => (j === i ? { ...x, relationship: e.target.value } : x)))} placeholder="Eng lead" /></div>
                      <div className="field" style={{ marginTop: 11 }}><label className="lab">Statement</label><textarea value={a.statement} onChange={(e) => setAtts((xs) => xs.map((x, j) => (j === i ? { ...x, statement: e.target.value } : x)))} placeholder="Reviewed every PR. The architecture and tricky state logic were clearly Mira's own." /></div>
                    </div>
                  </div>
                ))}
                <button className="add-att" onClick={() => setAtts((xs) => [...xs, { name: "", relationship: "", statement: "" }])}>+ Add an attestation</button>
              </fieldset>

              <div className="wallet-note">
                {publicKey
                  ? <>Signing as <code>{publicKey.toBase58().slice(0, 4)}…{publicKey.toBase58().slice(-4)}</code></>
                  : <>Connect a wallet to sign with your Solana key.</>}
              </div>
              <button className="btn primary" onClick={handleSign} disabled={signing || !publicKey}>{signing ? "Sealing…" : !publicKey ? "Connect wallet to sign" : "Sign & seal with wallet"}</button>
            </div>

            <div className="cert-col">
              <div className="cert">
                {!proof ? (
                  <div className="cert-empty">
                    <svg className="glyph" viewBox="0 0 32 32" fill="none" aria-hidden>
                      <rect x="6" y="3" width="20" height="26" rx="2" stroke="#7c7261" strokeWidth="1.4" />
                      <path d="M11 11h10M11 16h10M11 21h6" stroke="#7c7261" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                    <p>Your sealed proof appears here. Every field is optional.</p>
                  </div>
                ) : (
                  <ProofCard proof={proof} stampKey={stampKey} onCopy={() => navigator.clipboard.writeText(proofJson).then(() => flash("Proof copied to clipboard"))} onDownload={download} onVerify={() => { setVInput(proofJson); setTab("verify"); handleVerify(proofJson); }} />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ============ VERIFY ============ */}
        <section className={"panel" + (tab === "verify" ? " on" : "")} role="tabpanel">
          <div className="lede">
            <h1>Verify a proof. <em>Trust the math.</em></h1>
            <p>Paste a proof. The hash and signature are checked in your browser — no server, no account.</p>
          </div>
          <div className="vgrid">
            <div className="drop">
              <label className="lab">Paste proof JSON</label>
              <textarea value={vInput} onChange={(e) => setVInput(e.target.value)} placeholder={'{ "protocol": "PoHW/1", ... }'} />
              <div className="row">
                <button className="btn primary" style={{ marginTop: 0, flex: 1 }} onClick={() => handleVerify()}>Verify proof</button>
                <button className="btn ghost sm" onClick={loadSample}>Load a sample</button>
              </div>
            </div>
            {result ? <Verdict result={result} /> : <div className="verdict idle">Verdict appears here.</div>}
          </div>
        </section>

        {/* ============ PROTOCOL ============ */}
        <section className={"panel" + (tab === "protocol" ? " on" : "")} role="tabpanel">
          <div className="doc">
            <div className="callout"><b>Honest by design.</b><p>A signed &quot;60% AI-assisted&quot; beats an unverifiable &quot;100% human.&quot; PoHW proves integrity and disclosure — not AI purity, not identity.</p></div>

            <h2>How it works</h2>
            <ol className="steps">
              <li><b>Collect</b><span>Commits, design history, time, AI disclosure, attestations.</span></li>
              <li><b>Hash</b><span>Canonicalized and fingerprinted with SHA-256.</span></li>
              <li><b>Sign</b><span>Your Solana wallet signs it — Ed25519, key stays in the wallet.</span></li>
              <li><b>Verify</b><span>Anyone re-checks hash + signature. One changed byte fails it.</span></li>
            </ol>

            <h2>Where it fits</h2>
            <div className="pills">
              <span className="pill">Hiring</span><span className="pill">Freelance</span>
              <span className="pill">University</span><span className="pill">Open source</span>
              <span className="pill">Grants</span>
            </div>

            <h2>Next: anchor on Solana</h2>
            <p>Write the evidence hash on-chain so the sealing date is provable and the record gains an immutable witness.</p>
          </div>
        </section>
      </main>

      <div className={"toast" + (toast ? " show" : "")}>{toast}</div>
    </>
  );
}

/* ---------- proof certificate ---------- */
function ProofCard({ proof, stampKey, onCopy, onDownload, onVerify }: {
  proof: Proof; stampKey: number; onCopy: () => void; onDownload: () => void; onVerify: () => void;
}) {
  const ev = proof.evidence;
  const date = new Date(proof.created_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  return (
    <>
      <div className="cert-head">
        <div>
          <div className="t-eyebrow">Proof of Human Work · {date}</div>
          <h2>{proof.project}</h2>
          <div className="who"><b>{proof.subject.name}</b>{proof.subject.role ? " · " + proof.subject.role : ""}</div>
        </div>
        <div className="seal-box seal-anim" key={stampKey}><Seal seed={sealSeed(proof)} /></div>
      </div>

      <div className="cert-body">
        <div className="ev">
          <div className="ev-item"><div className="k">{gitI} Build{ev.build.source === "github" && <span className="tag-v">{checkMini} GitHub</span>}</div><div className="v">{ev.build.commits} commits{ev.build.contributors ? <> · {ev.build.contributors} {ev.build.contributors === 1 ? "contributor" : "contributors"}</> : null}{ev.build.repo && <><br /><small>{ev.build.repo}</small></>}</div></div>
          <div className="ev-item"><div className="k">{layerI} Design history</div><div className="v">{ev.build.design_versions} versions <small>over {ev.build.span_days} days</small></div></div>
          <div className="ev-item"><div className="k">{clockI} Effort</div><div className="v">{ev.effort.tracked_hours} h <small>across {ev.effort.sessions} sessions</small></div></div>
          <div className="ev-item"><div className="k">{aiI} AI assistance</div><div className="v">{ev.ai_assistance.disclosed_share_pct}% disclosed</div></div>
          {ev.ai_assistance.note && (
            <div className="ev-item full"><div className="k">{aiI} AI use</div><div className="v" style={{ fontWeight: 400, fontSize: 13 }}>{ev.ai_assistance.note}</div></div>
          )}
          {ev.peer_attestations.length > 0 && (
            <div className="att-list">
              <div className="k">Peer attestations ({ev.peer_attestations.length})</div>
              {ev.peer_attestations.map((a, i) => (
                <div className="att-q" key={i}>&quot;{a.statement || "Attested."}&quot;<span className="by">— {a.name || "Anonymous"}{a.relationship ? ", " + a.relationship : ""}</span></div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="cert-crypto">
        <div className="cr-row"><span className="lbl">Evidence</span><span className="val">{proof.evidence_hash}</span></div>
        <div className="cr-row"><span className="lbl">Signer</span><span className="val">{proof.public_key}</span></div>
        <div className="cr-row"><span className="lbl">Signature</span><span className="val">{proof.signature.slice(0, 52)}…</span></div>
        <div className="cr-row"><span className="lbl">Algorithm</span><span className="val"><span className="ok">{proof.alg}</span> · Solana wallet</span></div>
      </div>

      <div className="cert-actions">
        <button className="btn sm" onClick={onCopy}>Copy proof</button>
        <button className="btn sm" onClick={onDownload}>Download .json</button>
        <button className="btn sm" onClick={onVerify}>Verify it →</button>
      </div>
    </>
  );
}

/* ---------- verdict ---------- */
function Verdict({ result }: { result: VerifyResult }) {
  const { pass, title, checks, proof } = result;
  const tickP = <svg className="ci p" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8.3" stroke="currentColor" strokeWidth="1.5" /><path d="M6.3 10.2l2.4 2.4 5-5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const tickF = <svg className="ci f" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8.3" stroke="currentColor" strokeWidth="1.5" /><path d="M7 7l6 6M13 7l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
  const big = pass
    ? <svg className="vi" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#fff" strokeWidth="1.6" /><path d="M7.5 12.3l3 3 6-6.6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    : <svg className="vi" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#fff" strokeWidth="1.6" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>;
  return (
    <div className="verdict">
      <div className={"vhead " + (pass ? "pass" : "fail")}>
        {big}
        <div className="vt"><b>{title}</b><span>{pass ? "Authentic and unaltered." : "Failed — don't trust this record."}</span></div>
      </div>
      <div className="checks">
        {checks.map((c, i) => (
          <div className="chk" key={i}>{c.ok ? tickP : tickF}<div className="cb"><b>{c.title}</b><span>{c.detail}</span></div></div>
        ))}
      </div>
      {proof?.subject && (
        <div className="vsummary">
          Claimed by <b>{proof.subject.name || "?"}</b>{proof.subject.role ? ` (${proof.subject.role})` : ""} for <b>{proof.project || "?"}</b>. Discloses <b>{proof.evidence?.ai_assistance?.disclosed_share_pct ?? "?"}% AI assistance</b>{proof.evidence?.peer_attestations ? ` · ${proof.evidence.peer_attestations.length} peer attestation(s)` : ""}.
        </div>
      )}
    </div>
  );
}

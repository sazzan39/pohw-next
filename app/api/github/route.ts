// app/api/github/route.ts
// Fetches real build evidence for a public GitHub repo, server-side, so a maker can't
// just type "148 commits". Returns commit count, contributor count, and the active span.
// Unauthenticated GitHub allows 60 req/hour per IP; set GITHUB_TOKEN to raise that.

import { NextRequest, NextResponse } from "next/server";

function parseRepo(input: string): { owner: string; repo: string } | null {
  const s = input
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/^github\.com\//, "")
    .replace(/\.git$/, "");
  const m = s.match(/^([\w.-]+)\/([\w.-]+)/);
  return m ? { owner: m[1], repo: m[2] } : null;
}

// GitHub paginates; the `Link` header's rel="last" page number == total when per_page=1.
function lastPage(link: string | null): number | null {
  if (!link) return null;
  const m = link.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/);
  return m ? parseInt(m[1], 10) : null;
}

export async function GET(req: NextRequest) {
  const repoParam = req.nextUrl.searchParams.get("repo");
  if (!repoParam) return NextResponse.json({ error: "Add ?repo=owner/name" }, { status: 400 });

  const parsed = parseRepo(repoParam);
  if (!parsed) return NextResponse.json({ error: "Couldn't read that — use owner/name." }, { status: 400 });
  const { owner, repo } = parsed;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "pohw",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const base = `https://api.github.com/repos/${owner}/${repo}`;

  const repoRes = await fetch(base, { headers });
  if (repoRes.status === 404) return NextResponse.json({ error: "Repo not found (or it's private)." }, { status: 404 });
  if (repoRes.status === 403) return NextResponse.json({ error: "GitHub rate limit hit. Try later." }, { status: 429 });
  if (!repoRes.ok) return NextResponse.json({ error: `GitHub error ${repoRes.status}` }, { status: 502 });
  const r = await repoRes.json();

  // Commit count + first-commit date (for the real active span).
  let commits = 0;
  let firstDate: string | null = null;
  const cRes = await fetch(`${base}/commits?per_page=1`, { headers });
  if (cRes.ok) {
    const last = lastPage(cRes.headers.get("link"));
    commits = last ?? 1;
    if (last && last > 1) {
      const fRes = await fetch(`${base}/commits?per_page=1&page=${last}`, { headers });
      if (fRes.ok) firstDate = (await fRes.json())?.[0]?.commit?.committer?.date ?? null;
    } else {
      firstDate = (await cRes.json())?.[0]?.commit?.committer?.date ?? null;
    }
  }

  // Contributor count (incl. anonymous).
  let contributors = 0;
  const kRes = await fetch(`${base}/contributors?per_page=1&anon=true`, { headers });
  if (kRes.ok) contributors = lastPage(kRes.headers.get("link")) ?? 1;

  const start = firstDate ?? (r.created_at as string);
  const end = r.pushed_at as string;
  const span_days =
    start && end ? Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000)) : 0;

  return NextResponse.json({
    repo: `github.com/${owner}/${repo}`,
    commits,
    contributors,
    span_days,
    stars: r.stargazers_count ?? 0,
    language: r.language ?? null,
    default_branch: r.default_branch ?? "main",
    created_at: r.created_at,
    pushed_at: r.pushed_at,
    fetched_at: new Date().toISOString(),
  });
}

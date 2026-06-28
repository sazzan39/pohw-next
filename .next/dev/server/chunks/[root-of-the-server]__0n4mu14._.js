module.exports = [
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[project]/app/api/github/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET
]);
// app/api/github/route.ts
// Fetches real build evidence for a public GitHub repo, server-side, so a maker can't
// just type "148 commits". Returns commit count, contributor count, and the active span.
// Unauthenticated GitHub allows 60 req/hour per IP; set GITHUB_TOKEN to raise that.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
;
function parseRepo(input) {
    const s = input.trim().replace(/^https?:\/\//, "").replace(/^github\.com\//, "").replace(/\.git$/, "");
    const m = s.match(/^([\w.-]+)\/([\w.-]+)/);
    return m ? {
        owner: m[1],
        repo: m[2]
    } : null;
}
// GitHub paginates; the `Link` header's rel="last" page number == total when per_page=1.
function lastPage(link) {
    if (!link) return null;
    const m = link.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/);
    return m ? parseInt(m[1], 10) : null;
}
async function GET(req) {
    const repoParam = req.nextUrl.searchParams.get("repo");
    if (!repoParam) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "Add ?repo=owner/name"
    }, {
        status: 400
    });
    const parsed = parseRepo(repoParam);
    if (!parsed) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "Couldn't read that — use owner/name."
    }, {
        status: 400
    });
    const { owner, repo } = parsed;
    const headers = {
        Accept: "application/vnd.github+json",
        "User-Agent": "pohw"
    };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const base = `https://api.github.com/repos/${owner}/${repo}`;
    const repoRes = await fetch(base, {
        headers
    });
    if (repoRes.status === 404) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "Repo not found (or it's private)."
    }, {
        status: 404
    });
    if (repoRes.status === 403) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: "GitHub rate limit hit. Try later."
    }, {
        status: 429
    });
    if (!repoRes.ok) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: `GitHub error ${repoRes.status}`
    }, {
        status: 502
    });
    const r = await repoRes.json();
    // Commit count + first-commit date (for the real active span).
    let commits = 0;
    let firstDate = null;
    const cRes = await fetch(`${base}/commits?per_page=1`, {
        headers
    });
    if (cRes.ok) {
        const last = lastPage(cRes.headers.get("link"));
        commits = last ?? 1;
        if (last && last > 1) {
            const fRes = await fetch(`${base}/commits?per_page=1&page=${last}`, {
                headers
            });
            if (fRes.ok) firstDate = (await fRes.json())?.[0]?.commit?.committer?.date ?? null;
        } else {
            firstDate = (await cRes.json())?.[0]?.commit?.committer?.date ?? null;
        }
    }
    // Contributor count (incl. anonymous).
    let contributors = 0;
    const kRes = await fetch(`${base}/contributors?per_page=1&anon=true`, {
        headers
    });
    if (kRes.ok) contributors = lastPage(kRes.headers.get("link")) ?? 1;
    const start = firstDate ?? r.created_at;
    const end = r.pushed_at;
    const span_days = start && end ? Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000)) : 0;
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        repo: `github.com/${owner}/${repo}`,
        commits,
        contributors,
        span_days,
        stars: r.stargazers_count ?? 0,
        language: r.language ?? null,
        default_branch: r.default_branch ?? "main",
        created_at: r.created_at,
        pushed_at: r.pushed_at,
        fetched_at: new Date().toISOString()
    });
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__0n4mu14._.js.map
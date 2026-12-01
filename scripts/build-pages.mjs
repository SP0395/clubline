// Builds a static copy of the marketing landing page for GitHub Pages.
// Usage: run `next build`, start `next start -p 3001`, then `bun scripts/build-pages.mjs`.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ORIGIN = process.env.PAGES_ORIGIN ?? "http://127.0.0.1:3001";
const BASE_PATH = process.env.PAGES_BASE_PATH ?? "/clubline";
const OUT = "docs";

const res = await fetch(`${ORIGIN}/`, { headers: { accept: "text/html" } });
if (!res.ok) {
  console.error(`Fetching ${ORIGIN}/ failed: ${res.status}`);
  process.exit(1);
}
const html = await res.text();

// Point every root-relative URL at the GitHub Pages project path. The lookahead
// keeps self-closing tags such as `charSet="utf-8"/>` out of the rewrite.
const rewritten = html.replace(/(["'(])\/(?![/>])/g, `$1${BASE_PATH}/`);

// Every /_next asset the HTML points at must exist in this build, otherwise the
// snapshot and the copied static files come from different builds.
const referenced = [...rewritten.matchAll(/_next\/static\/[^"'\\\s)]+/g)].map((m) => m[0].split("?")[0]);
const missing = [...new Set(referenced)].filter((p) => !existsSync(join(".next", p.replace(/^_next\//, ""))));
if (missing.length > 0) {
  console.error(`Assets referenced by the page are missing from .next: ${missing.slice(0, 5).join(", ")}`);
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

cpSync(".next/static", join(OUT, "_next", "static"), { recursive: true });
if (existsSync("public")) cpSync("public", OUT, { recursive: true });

writeFileSync(join(OUT, "index.html"), rewritten);
// GitHub Pages skips paths starting with an underscore unless Jekyll is off.
writeFileSync(join(OUT, ".nojekyll"), "");
writeFileSync(
  join(OUT, "404.html"),
  `<!doctype html><meta charset="utf-8"><title>Not found — Clubline</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07090c;color:#e8ecf1;font:16px/1.6 system-ui,sans-serif;text-align:center;padding:2rem}
a{color:#c6ff2e}h1{font-size:1.6rem;margin:0 0 .5rem}p{margin:0 0 1.25rem;color:#9aa6b2}</style>
<div><h1>This is a static preview</h1>
<p>Only the Clubline landing page is published here. The builder app runs locally.</p>
<a href="${BASE_PATH}/">Back to the landing page</a></div>`,
);

console.log(`Wrote ${OUT}/index.html (${rewritten.length} bytes) with base path ${BASE_PATH}`);

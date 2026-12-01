// Builds a static copy of the marketing landing page for GitHub Pages.
// Usage: `bun run pages` (see scripts/publish-pages.mjs), or on its own against a
// running production server: `bun scripts/build-pages.mjs`.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const DEFAULT_ORIGIN = process.env.PAGES_ORIGIN ?? "http://127.0.0.1:3010";
const DEFAULT_BASE_PATH = process.env.PAGES_BASE_PATH ?? "/clubline";
const DEFAULT_OUT = process.env.PAGES_OUT ?? "docs";
const DEFAULT_NEXT_DIR = process.env.NEXT_DIST_DIR ?? ".next";

// Paths under the project that are real files, not app routes.
const STATIC_PREFIXES = ["_next/", "images/", "uploads/", "favicon"];

const escapeHtml = (value) =>
  value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);

/** Internal links the landing page points at, with query strings dropped. */
function appRoutes(html, prefix = "") {
  const routes = new Set();
  for (const match of html.matchAll(/href="\/(?!\/)([^"?#]*)/g)) {
    let path = match[1].replace(/\/+$/, "");
    if (prefix) {
      // A link to the site root arrives as the bare base path ("clubline").
      if (path === prefix.replace(/\/$/, "")) continue;
      if (path.startsWith(prefix)) path = path.slice(prefix.length);
    }
    if (!path) continue;
    if (/\.(html|jpe?g|png|svg|webp|ico|txt|xml|json|css|js|woff2?)$/i.test(path)) continue;
    if (STATIC_PREFIXES.some((prefix) => path.startsWith(prefix))) continue;
    routes.add(path);
  }
  return [...routes].sort();
}

/** Every non-dynamic app route, so direct URLs like /dashboard or /admin resolve. */
function sourceRoutes(root = "src/app") {
  const routes = [];
  const walk = (dir, segments) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const name = entry.name;
      if (name === "api" || name.startsWith("[") || name.startsWith("_")) continue;
      const path = join(dir, name);
      // Route groups such as (marketing) do not add a URL segment.
      if (name.startsWith("(") && name.endsWith(")")) {
        walk(path, segments);
        continue;
      }
      const next = [...segments, name];
      if (existsSync(join(path, "page.tsx"))) routes.push(`/${next.join("/")}`);
      walk(path, next);
    }
  };
  if (existsSync(root)) walk(root, []);
  return routes;
}

/** Dark notice page used for app routes and the 404 fallback. */
function noticePage({ basePath, route }) {
  const heading = route ? "This page runs in the app" : "That page isn't published here";
  const body = route
    ? `Only the landing page is published on GitHub Pages. <code>${escapeHtml(`/${route}`)}</code> is part of the Clubline builder, which runs on your machine.`
    : "Only the landing page is published on GitHub Pages.";
  const localUrl = route ? escapeHtml(`http://localhost:3000/${route}`) : "";
  const local = route
    ? `<p>Start it with:</p>
<pre><code>bun install
bun run dev</code></pre>
<p>then open <a href="${localUrl}">${localUrl}</a></p>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${route ? `${escapeHtml(`/${route}`)} — runs locally` : "Not found"} · Clubline</title>
<style>
:root{color-scheme:dark}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07090c;color:#e8ecf1;font:16px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;padding:2.5rem 1.5rem}
main{max-width:34rem}
h1{font-size:1.55rem;line-height:1.25;margin:0 0 .75rem;letter-spacing:-.02em}
p{margin:0 0 1rem;color:#9aa6b2}
code{font:0.92em ui-monospace,SFMono-Regular,Menlo,monospace;color:#c6ff2e}
pre{background:#10141a;border:1px solid #1e2530;border-radius:.6rem;padding:.9rem 1rem;overflow:auto}
pre code{color:#dfe6ee}
a{color:#c6ff2e}
.back{display:inline-block;margin-top:1.5rem;text-decoration:none;border:1px solid #2a3340;border-radius:.5rem;padding:.55rem .9rem}
.back:hover{background:#141a22}
.brand{font-weight:700;letter-spacing:.16em;text-transform:uppercase;font-size:.72rem;color:#6f7c8c;margin-bottom:1.25rem}
</style>
</head>
<body>
<main>
<p class="brand">Clubline</p>
<h1>${heading}</h1>
<p>${body}</p>
${local}
<a class="back" href="${basePath}/">← Back to the landing page</a>
</main>
</body>
</html>`;
}

export async function buildSnapshot({
  origin = DEFAULT_ORIGIN,
  basePath = DEFAULT_BASE_PATH,
  out = DEFAULT_OUT,
  nextDir = DEFAULT_NEXT_DIR,
} = {}) {
  const response = await fetch(`${origin}/`, { headers: { accept: "text/html" } });
  if (!response.ok) throw new Error(`Fetching ${origin}/ failed: ${response.status}`);
  const html = await response.text();

  // Stored without a leading slash so noticePage can add exactly one.
  const routes = [...new Set([...appRoutes(html, `${basePath.replace(/^\//, "")}/`), ...sourceRoutes()])]
    .map((route) => route.replace(/^\/+|\/+$/g, ""))
    .filter(Boolean)
    .sort();

  // Point root-relative URLs at the GitHub Pages project path. Only the first
  // segments that really are assets or app routes are touched, so the router's
  // own pathname in the RSC payload and self-closing tags stay intact.
  const firstSegments = new Set([
    "_next",
    "images",
    "uploads",
    "favicon",
    ...routes.map((route) => route.split("/")[0]),
  ]);
  let rewritten = html;
  for (const segment of firstSegments) {
    const pattern = new RegExp(`(["'(])/${segment}(?=[/"'?#\\\\>])`, "g");
    rewritten = rewritten.replace(pattern, `$1${basePath}/${segment}`);
  }
  // Links to the site root (`/`) need the base path as well, in the markup and in
  // the RSC payload the client router reads.
  rewritten = rewritten
    .replace(/((?:href|src|action|content)=")\/(?=")/g, `$1${basePath}/`)
    .replace(/(\\"(?:href|src|action|content)\\":\\")\/(?=\\")/g, `$1${basePath}/`);

  // Every /_next asset the HTML points at must exist in this build, otherwise the
  // snapshot and the copied static files come from different builds.
  const referenced = [...html.matchAll(/_next\/static\/[^"'\\\s)]+/g)].map((match) => match[0].split("?")[0]);
  const missing = [...new Set(referenced)].filter(
    (path) => !existsSync(join(nextDir, path.replace(/^_next\//, ""))),
  );
  if (missing.length > 0) {
    throw new Error(`Assets referenced by the page are missing from ${nextDir}: ${missing.slice(0, 5).join(", ")}`);
  }

  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  cpSync(join(nextDir, "static"), join(out, "_next", "static"), { recursive: true });
  if (existsSync("public")) cpSync("public", out, { recursive: true });

  // Hydration can put back links that the client rendered before the rewrite, so
  // keep every root-relative link under the base path while the page is alive.
  const linkFixer = `<script>(function(){var b=${JSON.stringify(basePath)};function f(){var as=document.querySelectorAll("a[href]");for(var i=0;i<as.length;i++){var h=as[i].getAttribute("href");if(h&&h.charAt(0)==="/"&&h!==b&&h.indexOf(b+"/")!==0){as[i].setAttribute("href",b+h)}}}f();document.addEventListener("DOMContentLoaded",f);new MutationObserver(f).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]});document.addEventListener("click",function(e){var t=e.target;var a=t&&t.closest?t.closest("a"):null;if(!a)return;if(a.getAttribute("target")==="_blank")return;var h=a.getAttribute("href");if(!h||h.charAt(0)!=="/")return;if(h===b||h.indexOf(b+"/")===0){e.preventDefault();e.stopPropagation();window.location.assign(h)}},true)})()</script>`;
  const page = rewritten.includes("</body>") ? rewritten.replace("</body>", `${linkFixer}</body>`) : rewritten + linkFixer;

  writeFileSync(join(out, "index.html"), page);
  // GitHub Pages skips paths starting with an underscore unless Jekyll is off.
  writeFileSync(join(out, ".nojekyll"), "");

  for (const route of routes) {
    const file = join(out, ...route.split("/"), "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, noticePage({ basePath, route }));
  }
  writeFileSync(join(out, "404.html"), noticePage({ basePath }));

  return { bytes: rewritten.length, routes };
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename ?? import.meta.url.replace(/^file:\/\//, ""));
if (invokedDirectly) {
  const result = await buildSnapshot();
  console.log(
    `Wrote ${DEFAULT_OUT}/index.html (${result.bytes} bytes) and ${result.routes.length} app-route notice pages`,
  );
}

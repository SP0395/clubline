// One command that rebuilds the static landing page snapshot and publishes it:
//   bun run pages
// Builds into .next-pages so a running `bun run dev` (which owns .next) is untouched.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { buildSnapshot } from "./build-pages.mjs";

const NEXT_DIR = ".next-pages";
const PORT = Number(process.env.PAGES_PORT ?? 3010);
const BASE_PATH = process.env.PAGES_BASE_PATH ?? "/clubline";
const NEXT_BIN = "node_modules/next/dist/bin/next";
const SITE_URL = "https://sp0395.github.io/clubline/";

function step(label) {
  console.log(`\n▸ ${label}`);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.status !== 0) {
    console.error(`\n${command} ${args.join(" ")} failed with exit code ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

function output(command, args) {
  return spawnSync(command, args, { encoding: "utf8" });
}

async function waitForServer(url, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (response.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((done) => setTimeout(done, 1000));
  }
  return false;
}

function stopServer(child) {
  if (child.exitCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

if (!existsSync(NEXT_BIN)) {
  console.error(`Next.js CLI not found at ${NEXT_BIN}. Run bun install first.`);
  process.exit(1);
}

// Links, chunks and router data must all resolve under /clubline.
const buildEnv = { ...process.env, NEXT_DIST_DIR: NEXT_DIR, NEXT_BASE_PATH: BASE_PATH };

step(`Building Next.js into ${NEXT_DIR}`);
run("node", [NEXT_BIN, "build"], { env: buildEnv });

step(`Starting the production server on port ${PORT}`);
const server = spawn("node", [NEXT_BIN, "start", "-p", String(PORT)], {
  env: buildEnv,
  stdio: ["ignore", "ignore", "pipe"],
});
let serverErrors = "";
server.stderr.on("data", (chunk) => {
  serverErrors += chunk.toString();
  if (serverErrors.length > 4000) serverErrors = serverErrors.slice(-4000);
});

let snapshot;
try {
  const origin = `http://127.0.0.1:${PORT}${BASE_PATH}`;
  if (!(await waitForServer(`${origin}/`))) {
    console.error(`The production server never answered on ${origin}/.`);
    if (serverErrors.trim()) console.error(serverErrors.trim());
    process.exit(1);
  }

  step("Snapshotting the landing page into docs/");
  snapshot = await buildSnapshot({ origin, basePath: BASE_PATH, out: "docs", nextDir: NEXT_DIR });
  console.log(`  docs/index.html: ${snapshot.bytes} bytes, ${snapshot.routes.length} app-route notice pages`);
} finally {
  stopServer(server);
}

step("Committing docs/");
const dirty = output("git", ["status", "--porcelain", "docs"]).stdout.trim();
if (dirty) {
  run("git", ["add", "docs"]);
  run("git", ["commit", "-m", "Update the GitHub Pages landing page snapshot"]);
} else {
  console.log("  docs/ is unchanged");
}

step("Pushing to GitHub");
run("git", ["push", "origin", "main"]);

console.log(`\nPublished. GitHub Pages rebuilds in about a minute: ${SITE_URL}`);

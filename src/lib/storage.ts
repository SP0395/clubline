import fs from "node:fs";
import path from "node:path";

/**
 * Serverless hosts (Vercel, Lambda, Netlify…) ship the deployment bundle as a
 * read-only filesystem. Anything written at runtime must go to the OS temp
 * directory instead.
 *
 * `process.env.VERCEL` is not a reliable signal: the project setting
 * "Automatically expose System Environment Variables" can hide it, which made
 * the app try `mkdir('/var/task/data')` and crash. So we always probe the disk
 * and fall back to the temp directory when a location is not writable.
 */
const SERVERLESS =
  !!process.env.VERCEL ||
  !!process.env.NETLIFY ||
  !!process.env.AWS_LAMBDA_FUNCTION_NAME ||
  !!process.env.AWS_EXECUTION_ENV;

const resolved = new Map<string, string>();
let probeSeq = 0;

/**
 * The OS temp directory, read from the environment rather than `os.tmpdir()`.
 * Next's build-time file tracing resolves `os.tmpdir()` statically and then
 * globs the whole temp directory (which can contain unreadable files and break
 * the build); an env lookup stays unknown to the tracer, so it is skipped.
 */
function tempRoot(): string {
  const env = process.env;
  return env.CLUBLINE_TMP_ROOT || env.TMPDIR || env.TEMP || env.TMP || "/tmp";
}

function isWritable(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.clubline-write-test-${process.pid}-${probeSeq++}`);
    fs.writeFileSync(probe, "");
    fs.rmSync(probe, { force: true });
    return true;
  } catch {
    return false;
  }
}

/**
 * Return an absolute, writable directory for runtime data.
 *
 * @param name      Folder name to use inside the temp directory.
 * @param preferred Locations to try first when running outside a serverless
 *                  host (for example `<cwd>/data`).
 */
export function storageDir(name: string, ...preferred: string[]): string {
  const key = `${name}\0${preferred.join("\0")}`;
  const cached = resolved.get(key);
  if (cached) return cached;

  const candidates = [
    process.env.CLUBLINE_STORAGE_DIR ? path.join(process.env.CLUBLINE_STORAGE_DIR, name) : undefined,
    ...(SERVERLESS ? [] : preferred),
    path.join(tempRoot(), name),
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    if (isWritable(candidate)) {
      resolved.set(key, candidate);
      return candidate;
    }
  }

  // The temp directory should always be writable; let the real error surface otherwise.
  const fallback = path.join(tempRoot(), name);
  fs.mkdirSync(fallback, { recursive: true });
  resolved.set(key, fallback);
  return fallback;
}

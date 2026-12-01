import { one, run } from "@/lib/db";

/**
 * Small fixed-window rate limiter backed by the database so limits hold across
 * processes. Returns true when the call is allowed.
 */
export function rateLimit(key: string, limit: number, windowSeconds: number): boolean {
  const now = Date.now();
  const bucket = one<{ count: number; reset_at: string }>("SELECT count, reset_at FROM rate_limits WHERE key = ?", [key]);
  if (!bucket || new Date(bucket.reset_at).getTime() < now) {
    const resetAt = new Date(now + windowSeconds * 1000).toISOString();
    run(
      "INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at",
      [key, resetAt],
    );
    return true;
  }
  if (bucket.count >= limit) return false;
  run("UPDATE rate_limits SET count = count + 1 WHERE key = ?", [key]);
  return true;
}

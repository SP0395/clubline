import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { one, run } from "@/lib/db";
import { mapUser } from "@/lib/db/repo";
import type { UserRole, UserRow } from "@/lib/types";

export const SESSION_COOKIE = "clubline_session";
const MAX_AGE = 60 * 60 * 24 * 14;

/**
 * Sessions are self-contained signed cookies rather than database rows.
 *
 * Serverless hosts (Vercel) run several isolated instances, each with its own
 * ephemeral `/tmp` SQLite file, so a session written by one instance is missing
 * on the next request that lands elsewhere — logins bounced back to `/login`.
 * A signed cookie can be verified by any instance; the user is then resolved by
 * email, which is stable across instances.
 *
 * A persistent database (Postgres/Turso) is still required for durable data;
 * see the README.
 */
const SECRET =
  process.env.SESSION_SECRET ||
  process.env.SUPER_ADMIN_PASSWORD ||
  "clubline-local-session-secret";

interface SessionPayload {
  v: 1;
  u: string;
  e: string;
  r: UserRole;
  i: string | null;
  x: number; // expiry, epoch seconds
}

export interface SessionRecord {
  user: UserRow;
  impersonatedTenantId: string | null;
}

function sign(data: string): string {
  return createHmac("sha256", SECRET).update(data).digest("base64url");
}

function encode(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `v1.${data}.${sign(data)}`;
}

function decode(token: string): SessionPayload | null {
  const [version, data, signature] = token.split(".");
  if (version !== "v1" || !data || !signature) return null;
  const expected = sign(data);
  if (signature.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (payload.v !== 1 || !payload.e || typeof payload.x !== "number") return null;
    if (payload.x * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function createSession(user: Pick<UserRow, "id" | "email" | "role">) {
  const now = Date.now();
  const payload: SessionPayload = {
    v: 1,
    u: user.id,
    e: user.email.toLowerCase(),
    r: user.role,
    i: null,
    x: Math.floor(now / 1000) + MAX_AGE,
  };
  const store = await cookies();
  store.set(SESSION_COOKIE, encode(payload), cookieOptions(MAX_AGE));
  run("UPDATE users SET last_login_at = ? WHERE id = ?", [new Date(now).toISOString(), user.id]);
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function readSession(): Promise<SessionRecord | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = decode(token);
  if (!payload) return null;

  // Resolve the account on this instance by its stable login email.
  const row = one<Record<string, unknown>>("SELECT * FROM users WHERE email = ?", [payload.e]);
  if (!row) return null;
  const user = mapUser(row);
  if (user.status !== "active") return null;

  return { user, impersonatedTenantId: payload.i ?? null };
}

export async function setImpersonation(tenantId: string | null) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return;
  const payload = decode(token);
  if (!payload) return;
  const remaining = Math.max(60, payload.x - Math.floor(Date.now() / 1000));
  store.set(SESSION_COOKIE, encode({ ...payload, i: tenantId }), cookieOptions(remaining));
}

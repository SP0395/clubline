import { cookies } from "next/headers";
import { one, run } from "@/lib/db";
import { newSessionToken, sessionKey } from "@/lib/auth/password";
import { mapUser } from "@/lib/db/repo";
import type { UserRow } from "@/lib/types";

export const SESSION_COOKIE = "clubline_session";
const MAX_AGE = 60 * 60 * 24 * 14;

export interface SessionRecord {
  user: UserRow;
  impersonatedTenantId: string | null;
}

export async function createSession(userId: string) {
  const token = newSessionToken();
  const now = new Date();
  const expires = new Date(now.getTime() + MAX_AGE * 1000);
  run("DELETE FROM sessions WHERE expires_at < ?", [now.toISOString()]);
  run("INSERT INTO sessions (token, user_id, impersonated_tenant_id, expires_at, created_at) VALUES (?, ?, NULL, ?, ?)", [
    sessionKey(token),
    userId,
    expires.toISOString(),
    now.toISOString(),
  ]);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
  run("UPDATE users SET last_login_at = ? WHERE id = ?", [now.toISOString(), userId]);
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token = ?", [sessionKey(token)]);
  store.delete(SESSION_COOKIE);
}

export async function readSession(): Promise<SessionRecord | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const key = sessionKey(token);
  const row = one<{ user_id: string; impersonated_tenant_id: string | null; expires_at: string }>(
    "SELECT user_id, impersonated_tenant_id, expires_at FROM sessions WHERE token = ?",
    [key],
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run("DELETE FROM sessions WHERE token = ?", [key]);
    return null;
  }
  const userRow = one<Record<string, unknown>>("SELECT * FROM users WHERE id = ?", [row.user_id]);
  if (!userRow) return null;
  const user = mapUser(userRow);
  if (user.status !== "active") return null;
  return { user, impersonatedTenantId: row.impersonated_tenant_id };
}

export async function setImpersonation(tenantId: string | null) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return;
  run("UPDATE sessions SET impersonated_tenant_id = ? WHERE token = ?", [tenantId, sessionKey(token)]);
}

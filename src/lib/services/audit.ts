import { insertRecord } from "@/lib/db/repo";
import { nowIso } from "@/lib/db";
import { sendWebhook } from "@/lib/services/webhook";
import type { SessionUser } from "@/lib/types";

export async function requestIp(): Promise<string> {
  try {
    const { headers } = await import("next/headers");
    const store = await headers();
    return store.get("x-forwarded-for")?.split(",")[0]?.trim() || store.get("x-real-ip") || "127.0.0.1";
  } catch {
    return "127.0.0.1";
  }
}

export interface AuditInput {
  tenantId?: string | null;
  actor: SessionUser | { id: string; email: string } | null;
  action: string;
  target?: string;
  detail?: string;
  ip?: string;
}

export async function audit(input: AuditInput): Promise<void> {
  insertRecord("audit_logs", {
    tenantId: input.tenantId ?? null,
    actorId: input.actor?.id ?? null,
    actorEmail: input.actor?.email ?? "system",
    action: input.action,
    target: input.target ?? "",
    detail: input.detail ?? "",
    ip: input.ip ?? (await requestIp().catch(() => "127.0.0.1")),
    createdAt: nowIso(),
  });
}

export function notify(input: { tenantId?: string | null; title: string; body?: string; kind?: string }) {
  insertRecord("notifications", {
    tenantId: input.tenantId ?? null,
    title: input.title,
    body: input.body ?? "",
    kind: input.kind ?? "info",
    read: false,
    createdAt: nowIso(),
  });
  // Every notification is also a platform event: deliver it to the saved webhook.
  sendWebhook("notification", {
    tenantId: input.tenantId ?? null,
    kind: input.kind ?? "info",
    title: input.title,
    body: input.body ?? "",
  });
}

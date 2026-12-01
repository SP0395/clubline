import { nowIso, one } from "@/lib/db";
import { insertRecord } from "@/lib/db/repo";
import { mapForm } from "@/lib/db/repo";
import type { FormRow } from "@/lib/types";

export function countSubmissions(tenantId: string): number {
  return one<{ n: number }>("SELECT COUNT(*) AS n FROM submissions WHERE tenant_id = ?", [tenantId])?.n ?? 0;
}

/** Public forms must belong to the tenant, which is derived from the site, never the request body. */
export function ensureForm(tenantId: string, formId?: string): FormRow {
  if (formId) {
    const row = one<Record<string, unknown>>("SELECT * FROM forms WHERE id = ? AND tenant_id = ?", [formId, tenantId]);
    if (row) return mapForm(row);
  }
  const existing = one<Record<string, unknown>>("SELECT * FROM forms WHERE tenant_id = ? ORDER BY created_at LIMIT 1", [tenantId]);
  if (existing) return mapForm(existing);
  const id = insertRecord("forms", {
    tenantId,
    name: "Website enquiries",
    description: "Created automatically when the first website message arrived.",
    fields: "name,email,phone,message",
    active: true,
    createdAt: nowIso(),
  });
  const created = one<Record<string, unknown>>("SELECT * FROM forms WHERE id = ?", [id])!;
  return mapForm(created);
}

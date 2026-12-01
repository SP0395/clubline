"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { all } from "@/lib/db";
import { deleteRecord, insertRecord, updateRecord, websiteByTenant } from "@/lib/db/repo";
import { entityByKey } from "@/lib/entities";
import { fromDateTimeInput } from "@/lib/format";
import { audit } from "@/lib/services/audit";

function readValues(entityKey: string, formData: FormData): { values: Record<string, unknown>; error?: string } {
  const config = entityByKey(entityKey);
  if (!config) return { values: {}, error: "Unknown record type" };
  const values: Record<string, unknown> = {};
  for (const field of config.fields) {
    const raw = formData.get(field.name);
    if (field.type === "checkbox") {
      values[field.name] = raw === "on" || raw === "true";
      continue;
    }
    const text = String(raw ?? "").trim();
    if (field.required && !text) return { values, error: `${field.label} is required.` };
    if (field.type === "number") {
      values[field.name] = text === "" ? null : Number(text);
    } else if (field.type === "datetime") {
      values[field.name] = text ? fromDateTimeInput(text) : null;
    } else {
      values[field.name] = text;
    }
  }
  return { values };
}

export async function saveEntityAction(formData: FormData) {
  const context = await requireTenant();
  const entityKey = String(formData.get("entity") ?? "");
  const config = entityByKey(entityKey);
  if (!config) redirect("/dashboard");

  const { values, error } = readValues(entityKey, formData);
  if (error) redirect(`${config.route}?error=${encodeURIComponent(error)}`);

  const id = String(formData.get("id") ?? "");
  if (entityKey === "standings") {
    const played = Number(values.played ?? 0) || Number(values.won ?? 0) + Number(values.drawn ?? 0) + Number(values.lost ?? 0);
    values.played = played;
    if (!Number(values.points ?? 0)) values.points = Number(values.won ?? 0) * 3 + Number(values.drawn ?? 0);
  }
  if (entityKey === "news") {
    if (!values.slug) values.slug = String(values.title ?? "story").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60);
  }

  if (id) {
    const row = all<{ tenant_id: string }>(`SELECT tenant_id FROM ${config.table} WHERE id = ?`, [id])[0];
    if (!row || row.tenant_id !== context.tenantId) redirect(`${config.route}?error=Not%20found`);
    updateRecord(config.table, id, values);
    await audit({ tenantId: context.tenantId, actor: context.user, action: `${entityKey}.update`, target: String(values.name ?? values.title ?? values.team ?? id) });
  } else {
    insertRecord(config.table, { tenantId: context.tenantId, ...values });
    await audit({ tenantId: context.tenantId, actor: context.user, action: `${entityKey}.create`, target: String(values.name ?? values.title ?? values.team ?? values.opponent ?? "") });
  }

  const website = websiteByTenant(context.tenantId);
  if (website) revalidatePath(`/s/${website.subdomain}`, "layout");
  revalidatePath(config.route);
  revalidatePath("/dashboard");
  redirect(`${config.route}?saved=1`);
}

export async function deleteEntityAction(formData: FormData) {
  const context = await requireTenant();
  const entityKey = String(formData.get("entity") ?? "");
  const id = String(formData.get("id") ?? "");
  const config = entityByKey(entityKey);
  if (!config || !id) redirect("/dashboard");

  const row = all<{ tenant_id: string }>(`SELECT tenant_id FROM ${config.table} WHERE id = ?`, [id])[0];
  if (!row || row.tenant_id !== context.tenantId) redirect(`${config.route}?error=Not%20found`);

  if (entityKey === "teams") {
    all<{ id: string }>("SELECT id FROM players WHERE team_id = ? AND tenant_id = ?", [id, context.tenantId]).forEach((player) =>
      deleteRecord("players", player.id, context.tenantId),
    );
    all<{ id: string }>("SELECT id FROM games WHERE team_id = ? AND tenant_id = ?", [id, context.tenantId]).forEach((game) =>
      deleteRecord("games", game.id, context.tenantId),
    );
  }

  deleteRecord(config.table, id, context.tenantId);
  await audit({ tenantId: context.tenantId, actor: context.user, action: `${entityKey}.delete`, target: id });
  const website = websiteByTenant(context.tenantId);
  if (website) revalidatePath(`/s/${website.subdomain}`, "layout");
  revalidatePath(config.route);
  redirect(`${config.route}?deleted=1`);
}

export async function updateSubmissionAction(formData: FormData) {
  const context = await requireTenant();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "new");
  if (!["new", "contacted", "archived"].includes(status)) redirect("/dashboard/forms");
  const row = all<{ tenant_id: string }>("SELECT tenant_id FROM submissions WHERE id = ?", [id])[0];
  if (!row || row.tenant_id !== context.tenantId) redirect("/dashboard/forms?error=Not%20found");
  updateRecord("submissions", id, { status });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "submission.status", target: id, detail: status });
  revalidatePath("/dashboard/forms");
  redirect("/dashboard/forms?saved=1");
}

export async function archiveAllSubmissionsAction() {
  const context = await requireTenant();
  all<{ id: string }>("SELECT id FROM submissions WHERE tenant_id = ? AND status != 'archived'", [context.tenantId]).forEach((row) =>
    updateRecord("submissions", row.id, { status: "archived" }),
  );
  await audit({ tenantId: context.tenantId, actor: context.user, action: "submission.archive_all" });
  redirect("/dashboard/forms?saved=1");
}


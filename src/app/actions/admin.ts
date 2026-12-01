"use server";

import { resolveTxt } from "node:dns/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import { nowIso, one } from "@/lib/db";
import {
  deleteRecord,
  insertRecord,
  invoicesFor,
  listAllTemplates,
  pagesByWebsite,
  platformSettings,
  savePlatformSetting,
  templateByKey,
  tenantById,
  updateRecord,
  userByEmail,
  websiteByTenant,
  websiteBySubdomain,
  domainsForTenant,
  mediaForTenant,
} from "@/lib/db/repo";
import { createPage, defaultSettings, pageLimitFor, publishPage, unpublishPage } from "@/lib/services/site";
import { changePlan, setInvoiceStatus } from "@/lib/services/billing";
import { audit, notify } from "@/lib/services/audit";
import { sendEmail } from "@/lib/services/email";
import { integrationConfig, mailCredentials, verifyStripeKey } from "@/lib/services/integrations";
import { slugify, uniqueValue } from "@/lib/ids";
import { PLAN_ORDER, formatPrice, type PlanOverrides } from "@/lib/plans";
import { PLAN_KEYS, FEATURE_FLAGS, featureMatrix, sectionPlanMap } from "@/lib/features";
import { SECTION_MAP } from "@/lib/sections/catalog";
import type { SectionType } from "@/lib/types";
import { TEMPLATE_SEEDS } from "@/lib/templates/catalog";
import { storageDir } from "@/lib/storage";
import type { InvoiceRow, PlanKey, TenantStatus } from "@/lib/types";

function settings() {
  return platformSettings();
}

function trialDays() {
  return Math.max(1, Math.min(60, Number(settings().trialDays ?? 14) || 14));
}

export async function createCustomerAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const sport = String(formData.get("sport") ?? "Soccer");
  const timezone = String(formData.get("timezone") ?? "America/Chicago");
  const planKey = String(formData.get("planKey") ?? "starter") as PlanKey;
  const ownerName = String(formData.get("ownerName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (name.length < 2) redirect("/admin/customers?error=Organization%20name%20is%20too%20short");
  if (!email.includes("@")) redirect("/admin/customers?error=Enter%20a%20valid%20owner%20email");
  if (password.length < 8) redirect("/admin/customers?error=Temporary%20password%20must%20be%208%2B%20characters");
  if (userByEmail(email)) redirect("/admin/customers?error=That%20email%20already%20has%20an%20account");
  if (!PLAN_ORDER.includes(planKey)) redirect("/admin/customers?error=Unknown%20plan");

  const takenSlugs = new Set<string>(["admin", "dashboard", "api", "s", "d", "login", "signup", "editor", "preview"]);
  (await import("@/lib/db/repo")).listTenants().forEach((tenant) => takenSlugs.add(tenant.slug));
  const slug = uniqueValue(slugify(name), takenSlugs);
  const tenantId = insertRecord("tenants", { name, slug, sport, status: "active", planKey, timezone, season: String(new Date().getFullYear()), createdAt: nowIso() });

  const userId = insertRecord("users", { email, name: ownerName || email.split("@")[0], passwordHash: hashPassword(password), role: "client", status: "active", createdAt: nowIso(), lastLoginAt: null });
  insertRecord("memberships", { tenantId, userId, role: "owner", createdAt: nowIso() });

  const subdomain = uniqueValue(slug, new Set(["www", "app"]));
  const theme = TEMPLATE_SEEDS[0].theme;
  const websiteId = insertRecord("websites", {
    tenantId,
    name,
    subdomain,
    customDomain: null,
    domainStatus: "pending",
    settings: defaultSettings(theme, name),
    status: "draft",
    publishedAt: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  const days = trialDays();
  insertRecord("subscriptions", {
    tenantId,
    planKey,
    status: "trialing",
    seats: 1,
    storageLimitMb: PLAN_ORDER.includes(planKey) ? (await import("@/lib/plan-catalog")).catalogPlan(planKey).storageMb : 512,
    pageLimit: pageLimitFor(tenantId, planKey),
    currentPeriodEnd: new Date(Date.now() + days * 864e5).toISOString(),
    cancelAtPeriodEnd: false,
    stripeCustomerId: null,
    createdAt: nowIso(),
  });

  createPage({
    tenantId,
    websiteId,
    title: "Home",
    slug: "home",
    isHome: true,
    templateKey: "blank",
    seedSections: [{ type: "hero" }, { type: "about" }, { type: "schedule" }, { type: "registration" }, { type: "contact" }],
  });

  notify({ tenantId, title: "Welcome to Clubline", body: `Your ${days}-day trial is ready. Finish onboarding to publish.`, kind: "account" });
  await audit({ tenantId, actor: context.user, action: "tenant.create", target: name, detail: `${email} · ${planKey}` });
  revalidatePath("/admin/customers");
  revalidatePath("/admin");
  redirect(`/admin/customers/${tenantId}?created=1`);
}

export async function updateCustomerAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const tenantId = String(formData.get("tenantId") ?? "");
  const tenant = tenantById(tenantId);
  if (!tenant) redirect("/admin/customers?error=Customer%20not%20found");

  const name = String(formData.get("name") ?? tenant.name).trim();
  const status = String(formData.get("status") ?? tenant.status) as TenantStatus;
  const planKey = String(formData.get("planKey") ?? tenant.planKey) as PlanKey;
  if (!["active", "suspended", "deactivated"].includes(status)) redirect(`/admin/customers/${tenantId}?error=Invalid%20status`);

  updateRecord("tenants", tenantId, {
    name: name.length >= 2 ? name : tenant.name,
    sport: String(formData.get("sport") ?? tenant.sport),
    timezone: String(formData.get("timezone") ?? tenant.timezone),
    season: String(formData.get("season") ?? tenant.season),
    status,
  });

  const website = websiteByTenant(tenantId);
  if (website && status !== "active") {
    pagesByWebsite(website.id).forEach((page) => {
      if (page.status === "published") unpublishPage(tenantId, page.id);
    });
    updateRecord("websites", website.id, { status: "draft", updatedAt: nowIso() });
  }

  if (PLAN_ORDER.includes(planKey) && planKey !== tenant.planKey) {
    await changePlan(tenantId, planKey, context.user);
  }

  await audit({ tenantId, actor: context.user, action: "tenant.update", target: name, detail: `status ${status}` });
  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${tenantId}`);
  redirect(`/admin/customers/${tenantId}?saved=1`);
}

export async function websiteAdminAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const tenantId = String(formData.get("tenantId") ?? "");
  const op = String(formData.get("op") ?? "");
  const website = websiteByTenant(tenantId);
  if (!website) redirect("/admin/websites?error=Website%20not%20found");

  if (op === "pause") {
    pagesByWebsite(website.id).forEach((page) => page.status === "published" && unpublishPage(tenantId, page.id));
    updateRecord("websites", website.id, { status: "draft", updatedAt: nowIso() });
    await audit({ tenantId, actor: context.user, action: "website.pause", target: website.name });
  } else if (op === "publish") {
    const pages = pagesByWebsite(website.id);
    const target = pages.find((page) => page.isHome) ?? pages[0];
    if (target) publishPage(tenantId, target.id, context.user);
  } else if (op === "subdomain") {
    const next = slugify(String(formData.get("subdomain") ?? ""));
    if (next.length < 2) redirect("/admin/websites?error=Subdomain%20is%20too%20short");
    const taken = websiteBySubdomain(next);
    if (taken && taken.id !== website.id) redirect("/admin/websites?error=That%20subdomain%20is%20taken");
    updateRecord("websites", website.id, { subdomain: next, updatedAt: nowIso() });
    await audit({ tenantId, actor: context.user, action: "website.subdomain", target: next });
  }
  revalidatePath("/admin/websites");
  redirect("/admin/websites?saved=1");
}

export async function templateAdminAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const op = String(formData.get("op") ?? "");
  const id = String(formData.get("id") ?? "");
  const template = id ? listAllTemplates().find((item) => item.id === id) : undefined;

  if (op === "create") {
    const name = String(formData.get("name") ?? "").trim();
    const basedOn = templateByKey(String(formData.get("basedOn") ?? "elite-soccer"));
    if (name.length < 2) redirect("/admin/templates?error=Name%20is%20too%20short");
    const key = uniqueValue(slugify(name), new Set(listAllTemplates().map((item) => item.key)));
    insertRecord("templates", {
      key,
      name,
      sport: String(formData.get("sport") ?? basedOn?.sport ?? "Soccer"),
      category: String(formData.get("category") ?? "Club"),
      tier: String(formData.get("tier") ?? "free"),
      featured: false,
      description: String(formData.get("description") ?? ""),
      theme: basedOn?.theme ?? TEMPLATE_SEEDS[0].theme,
      pages: basedOn?.pages ?? [],
      version: 1,
      installs: 0,
      status: "draft",
      tenantId: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    await audit({ actor: context.user, action: "template.create", target: name, detail: `From ${basedOn?.key ?? "seed"}` });
  } else if (template && op === "duplicate") {
    const key = uniqueValue(slugify(`${template.name} copy`), new Set(listAllTemplates().map((item) => item.key)));
    insertRecord("templates", {
      key,
      name: `${template.name} copy`,
      sport: template.sport,
      category: template.category,
      tier: template.tier,
      featured: false,
      description: template.description,
      theme: template.theme,
      pages: template.pages,
      version: 1,
      installs: 0,
      status: "draft",
      tenantId: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    await audit({ actor: context.user, action: "template.duplicate", target: template.name });
  } else if (template && op === "update") {
    updateRecord("templates", template.id, {
      name: String(formData.get("name") ?? template.name),
      category: String(formData.get("category") ?? template.category),
      sport: String(formData.get("sport") ?? template.sport),
      tier: String(formData.get("tier") ?? template.tier),
      description: String(formData.get("description") ?? template.description),
      featured: formData.get("featured") === "on",
      status: String(formData.get("status") ?? template.status),
      version: template.version + 1,
      updatedAt: nowIso(),
    });
    await audit({ actor: context.user, action: "template.update", target: template.name, detail: "Published new version" });
  } else if (template && op === "delete") {
    deleteRecord("templates", template.id);
    await audit({ actor: context.user, action: "template.delete", target: template.name });
  }
  revalidatePath("/admin/templates");
  redirect("/admin/templates?saved=1");
}

export async function sectionAdminAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const type = String(formData.get("type") ?? "");
  const disabled = new Set<string>((settings().disabledSections as string[]) ?? []);
  if (disabled.has(type)) disabled.delete(type);
  else disabled.add(type);
  savePlatformSetting("disabledSections", Array.from(disabled));
  await audit({ actor: context.user, action: "section.toggle", target: type, detail: disabled.has(type) ? "Disabled" : "Enabled" });
  revalidatePath("/admin/sections");
  revalidatePath("/admin/widgets");
  redirect(String(formData.get("returnTo") ?? "/admin/sections") + "?saved=1");
}

export async function sectionPlanAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const type = String(formData.get("type") ?? "");
  const minPlan = String(formData.get("minPlan") ?? "starter");
  const returnTo = String(formData.get("returnTo") ?? "/admin/sections");
  const target = returnTo.startsWith("/admin/") ? returnTo : "/admin/sections";
  if (!SECTION_MAP[type as SectionType]) redirect(`${target}?error=Unknown%20section`);
  if (!PLAN_KEYS.includes(minPlan as PlanKey)) redirect(`${target}?error=Unknown%20plan`);

  const map = sectionPlanMap(platformSettings());
  map[type] = minPlan as PlanKey;
  savePlatformSetting("sectionPlans", map);
  await audit({ actor: context.user, action: "section.plan", target: type, detail: `Minimum plan: ${minPlan}` });
  revalidatePath("/admin/sections");
  revalidatePath("/admin/widgets");
  revalidatePath("/admin/features");
  redirect(`${target}?saved=1`);
}

export async function featureMatrixAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const matrix = featureMatrix(settings());
  for (const plan of PLAN_KEYS) {
    for (const flag of FEATURE_FLAGS) {
      matrix[plan][flag.key] = formData.get(`flag:${flag.key}:${plan}`) === "on";
    }
  }
  savePlatformSetting("planFeatures", matrix);
  await audit({ actor: context.user, action: "plan.features", target: "matrix", detail: "Plan feature matrix updated" });
  revalidatePath("/admin/features");
  revalidatePath("/editor");
  redirect("/admin/features?saved=1");
}

export async function userAdminAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const userId = String(formData.get("userId") ?? "");
  const op = String(formData.get("op") ?? "");
  const row = one<Record<string, unknown>>("SELECT * FROM users WHERE id = ?", [userId]);
  if (!row) redirect("/admin/users?error=User%20not%20found");

  if (op === "status") {
    const status = String(formData.get("status") ?? "active");
    if (userId === context.user.id) redirect("/admin/users?error=You%20cannot%20disable%20your%20own%20account");
    updateRecord("users", userId, { status: status === "disabled" ? "disabled" : "active" });
    if (status === "disabled") {
      (await import("@/lib/db")).run("DELETE FROM sessions WHERE user_id = ?", [userId]);
    }
    await audit({ actor: context.user, action: "user.status", target: String(row.email), detail: status });
  } else if (op === "role") {
    const role = String(formData.get("role") ?? "client");
    if (userId === context.user.id) redirect("/admin/users?error=You%20cannot%20change%20your%20own%20role");
    updateRecord("users", userId, { role: role === "super_admin" ? "super_admin" : "client" });
    await audit({ actor: context.user, action: "user.role", target: String(row.email), detail: role });
  } else if (op === "password") {
    const password = String(formData.get("password") ?? "");
    if (password.length < 8) redirect("/admin/users?error=Password%20must%20be%208%2B%20characters");
    updateRecord("users", userId, { passwordHash: hashPassword(password) });
    (await import("@/lib/db")).run("DELETE FROM sessions WHERE user_id = ?", [userId]);
    await audit({ actor: context.user, action: "user.password_reset", target: String(row.email) });
  }
  revalidatePath("/admin/users");
  redirect("/admin/users?saved=1");
}

export async function ticketAdminAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const id = String(formData.get("id") ?? "");
  const op = String(formData.get("op") ?? "");
  const ticket = one<Record<string, unknown>>("SELECT * FROM tickets WHERE id = ?", [id]);
  if (!ticket) redirect("/admin/tickets?error=Ticket%20not%20found");

  if (op === "reply") {
    const reply = String(formData.get("reply") ?? "").trim();
    if (!reply) redirect("/admin/tickets?error=Write%20a%20reply");
    const status = String(formData.get("status") ?? "pending");
    const updatedAt = nowIso();
    updateRecord("tickets", id, { reply, status: ["open", "pending", "resolved"].includes(status) ? status : "pending", updatedAt });
    insertRecord("ticket_messages", {
      ticketId: id,
      tenantId: String(ticket.tenant_id),
      authorRole: "support",
      authorName: context.user.name,
      body: reply,
      createdAt: updatedAt,
    });
    notify({ tenantId: String(ticket.tenant_id), title: `Support replied: ${String(ticket.subject)}`, body: reply, kind: "support" });
    const customer = ticket.user_id ? one<{ email: string }>("SELECT email FROM users WHERE id = ?", [String(ticket.user_id)]) : undefined;
    if (customer?.email) {
      await sendEmail({
        to: customer.email,
        subject: `Clubline support: ${String(ticket.subject)}`,
        html: `<p>${reply.replace(/</g, "&lt;").replace(/\n/g, "<br />")}</p><p style="color:#666">Reply to this email or open Support in your dashboard.</p>`,
        tenantId: String(ticket.tenant_id),
      });
    }
    await audit({ tenantId: String(ticket.tenant_id), actor: context.user, action: "ticket.reply", target: String(ticket.subject) });
  } else if (op === "status") {
    const status = String(formData.get("status") ?? "open");
    updateRecord("tickets", id, { status: ["open", "pending", "resolved"].includes(status) ? status : "open", updatedAt: nowIso() });
    await audit({ tenantId: String(ticket.tenant_id), actor: context.user, action: "ticket.status", target: String(ticket.subject), detail: status });
  }
  revalidatePath("/admin/tickets");
  redirect("/admin/tickets?saved=1");
}

export async function broadcastAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const tenantId = String(formData.get("tenantId") ?? "");
  if (!title) redirect("/admin/notifications?error=Add%20a%20title");
  if (tenantId) {
    notify({ tenantId, title, body, kind: "broadcast" });
  } else {
    const { listTenants } = await import("@/lib/db/repo");
    listTenants().forEach((tenant) => notify({ tenantId: tenant.id, title, body, kind: "broadcast" }));
    notify({ tenantId: null, title, body, kind: "broadcast" });
  }
  await audit({ tenantId: tenantId || null, actor: context.user, action: "notification.broadcast", target: title, detail: tenantId ? "Single tenant" : "All tenants" });
  revalidatePath("/admin/notifications");
  redirect("/admin/notifications?saved=1");
}

export async function billingAdminAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const tenantId = String(formData.get("tenantId") ?? "");
  const invoiceId = String(formData.get("invoiceId") ?? "");
  const status = String(formData.get("status") ?? "paid") as InvoiceRow["status"];
  const invoice = invoicesFor(tenantId).find((item) => item.id === invoiceId);
  if (!invoice) redirect("/admin/billing?error=Invoice%20not%20found");
  await setInvoiceStatus(tenantId, invoiceId, status, context.user);
  revalidatePath("/admin/billing");
  redirect("/admin/billing?saved=1");
}

export async function adminDomainAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const tenantId = String(formData.get("tenantId") ?? "");
  const id = String(formData.get("domainId") ?? "");
  const op = String(formData.get("op") ?? "");
  const row = one<Record<string, unknown>>("SELECT * FROM domains WHERE id = ? AND tenant_id = ?", [id, tenantId]);
  if (!row) redirect("/admin/domains?error=Domain%20not%20found");
  const website = websiteByTenant(tenantId);

  if (op === "verify") {
    const expected = `clubline-verify=${String(row.verification_token)}`;
    let records: string[][] = [];
    try {
      records = await resolveTxt(String(row.domain));
    } catch {
      records = [];
    }
    if (records.some((entry) => entry.join("") === expected)) {
      updateRecord("domains", id, { status: "verified", verifiedAt: nowIso() });
      if (website) updateRecord("websites", website.id, { customDomain: String(row.domain), domainStatus: "verified", updatedAt: nowIso() });
      await audit({ tenantId, actor: context.user, action: "domain.verify", target: String(row.domain), detail: "Admin DNS check matched" });
      revalidatePath("/admin/domains");
      redirect("/admin/domains?saved=1");
    }
    updateRecord("domains", id, { status: "failed" });
    redirect(`/admin/domains?error=${encodeURIComponent(`TXT record ${expected} not found for ${String(row.domain)}`)}`);
  }
  if (op === "remove") {
    deleteRecord("domains", id, tenantId);
    if (website?.customDomain === String(row.domain)) updateRecord("websites", website.id, { customDomain: null, domainStatus: "pending" });
    await audit({ tenantId, actor: context.user, action: "domain.remove", target: String(row.domain) });
  }
  revalidatePath("/admin/domains");
  redirect("/admin/domains?deleted=1");
}

export async function mediaAdminAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const tenantId = String(formData.get("tenantId") ?? "");
  const id = String(formData.get("id") ?? "");
  const media = mediaForTenant(tenantId).find((item) => item.id === id);
  if (!media) redirect("/admin/media?error=File%20not%20found");
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  deleteRecord("media", id, tenantId);
  if (media.url.startsWith("/uploads/")) {
    const baseDir = storageDir("uploads", path.join(process.cwd(), "public", "uploads"));
    await fs.unlink(path.join(baseDir, media.url.replace(/^\/uploads\//, ""))).catch(() => undefined);
  }
  await audit({ tenantId, actor: context.user, action: "media.admin_delete", target: media.name });
  revalidatePath("/admin/media");
  redirect("/admin/media?deleted=1");
}

export async function platformSettingsAction(formData: FormData) {
  const context = await requireSuperAdmin();
  savePlatformSetting("platformName", String(formData.get("platformName") ?? "Clubline").slice(0, 60));
  savePlatformSetting("supportEmail", String(formData.get("supportEmail") ?? "").slice(0, 120));
  savePlatformSetting("trialDays", Math.max(1, Math.min(60, Number(formData.get("trialDays") ?? 14) || 14)));
  savePlatformSetting("signupsEnabled", formData.get("signupsEnabled") === "on");
  savePlatformSetting("maintenanceMode", formData.get("maintenanceMode") === "on");
  savePlatformSetting("maintenanceMessage", String(formData.get("maintenanceMessage") ?? "").slice(0, 300));
  await audit({ actor: context.user, action: "platform.settings", target: "Platform settings" });
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function planCatalogAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const overrides: PlanOverrides = {};
  for (const key of PLAN_ORDER) {
    const price = Math.round(Number(formData.get(`${key}_price`) ?? 0) * 100);
    const pages = Math.round(Number(formData.get(`${key}_pages`) ?? 0));
    const storageGb = Number(formData.get(`${key}_storage`) ?? 0);
    const seats = Math.round(Number(formData.get(`${key}_seats`) ?? 0));
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(pages) || pages < 1 || !Number.isFinite(storageGb) || storageGb <= 0 || !Number.isFinite(seats) || seats < 1) {
      redirect("/admin/subscriptions?error=Every%20plan%20needs%20a%20price%2C%20at%20least%20one%20page%2C%20storage%20above%20zero%20and%20one%20seat");
    }
    overrides[key] = { priceCents: price, pageLimit: pages, storageMb: Math.round(storageGb * 1024), seats };
  }
  savePlatformSetting("planCatalog", overrides);
  await audit({
    actor: context.user,
    action: "platform.plan_catalog",
    target: "Plan catalog",
    detail: PLAN_ORDER.map((key) => `${key}: ${formatPrice(overrides[key]?.priceCents ?? 0)} / ${overrides[key]?.pageLimit} pages / ${Math.round((overrides[key]?.storageMb ?? 0) / 1024)} GB / ${overrides[key]?.seats} seats`).join(" · "),
  });
  for (const path of ["/admin/subscriptions", "/dashboard/subscription", "/", "/signup"]) revalidatePath(path);
  redirect("/admin/subscriptions?saved=1");
}

export async function integrationsAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const current = integrationConfig();
  const text = (name: string, fallback: string, max = 200) => {
    const value = String(formData.get(name) ?? "").trim();
    return (value || fallback).slice(0, max);
  };
  const paymentProvider = String(formData.get("paymentProvider") ?? "none") === "stripe" ? "stripe" : "none";
  const webhookUrl = text("webhookUrl", current.other.webhookUrl, 300);
  if (webhookUrl && !/^https:\/\/[^\s]+$/i.test(webhookUrl)) {
    redirect("/admin/settings?error=Webhook%20URLs%20must%20be%20https%3A%2F%2F%20endpoints");
  }
  const mailProviderRaw = String(formData.get("mailProvider") ?? "none");
  const mailProvider = ["resend", "postmark", "none"].includes(mailProviderRaw) ? (mailProviderRaw as "resend" | "postmark" | "none") : "none";
  savePlatformSetting("integrations", {
    payment: {
      provider: paymentProvider,
      mode: String(formData.get("paymentMode") ?? "test") === "live" ? "live" : "test",
      publishableKey: text("publishableKey", current.payment.publishableKey, 200),
      secretKey: text("secretKey", current.payment.secretKey, 200),
      currency: text("currency", current.payment.currency || "USD", 8).toUpperCase(),
    },
    mail: {
      provider: mailProvider,
      fromName: text("mailFromName", current.mail.fromName || "Clubline", 80),
      fromEmail: text("mailFromEmail", current.mail.fromEmail, 120),
      apiKey: text("mailApiKey", current.mail.apiKey, 200),
    },
    other: {
      openaiKey: text("openaiKey", current.other.openaiKey, 200),
      mapsKey: text("mapsKey", current.other.mapsKey, 200),
      webhookUrl,
    },
  });
  await audit({ actor: context.user, action: "platform.integrations", target: "Integrations", detail: `${paymentProvider} payments · ${mailProvider} mail` });
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function testStripeAction() {
  const context = await requireSuperAdmin();
  const config = integrationConfig().payment;
  const result = await verifyStripeKey(config.secretKey);
  await audit({ actor: context.user, action: "integration.test", target: "Stripe", detail: result.detail });
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.detail.slice(0, 160))}`);
}

export async function testEmailAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const to = String(formData.get("to") ?? "").trim() || context.user.email;
  const result = await sendEmail({
    to,
    subject: "Clubline mail integration test",
    html: `<p>This message confirms your mail provider is connected to Clubline.</p><p>Provider: ${mailCredentials().provider}</p>`,
  });
  await audit({ actor: context.user, action: "integration.test", target: "Mail", detail: `${result.delivered ? "delivered" : "failed"}: ${result.reason}` });
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?${result.delivered ? "ok" : "error"}=${encodeURIComponent(`Mail test to ${to}: ${result.reason}`)}`);
}

export async function quickTenantAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const tenantId = String(formData.get("tenantId") ?? "");
  const op = String(formData.get("op") ?? "");
  const tenant = tenantById(tenantId);
  if (!tenant) redirect("/admin");
  if (op === "suspend") updateRecord("tenants", tenantId, { status: "suspended" });
  if (op === "activate") updateRecord("tenants", tenantId, { status: "active" });
  await audit({ tenantId, actor: context.user, action: `tenant.${op}`, target: tenant.name });
  revalidatePath("/admin");
  redirect("/admin?saved=1");
}


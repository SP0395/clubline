"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { resolveTxt } from "node:dns/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireTenant, requireTenantOwner } from "@/lib/auth/guards";
import { nowIso, one } from "@/lib/db";
import {
  deleteRecord,
  domainsForTenant,
  insertRecord,
  invoicesFor,
  listReusableSections,
  mediaForTenant,
  pageById,
  pagesByWebsite,
  platformSettings,
  sectionById,
  subscriptionFor,
  updateRecord,
  userByEmail,
  websiteByTenant,
} from "@/lib/db/repo";
import {
  createPage,
  duplicatePage,
  pageLimitFor,
  pagesUsed,
  publishPage,
  removePage,
  setHomePage,
  uniquePageSlug,
  unpublishPage,
  installTemplate,
} from "@/lib/services/site";
import { cancelPlan, changePlan, retrySimulatedPayment } from "@/lib/services/billing";
import { listTemplates } from "@/lib/db/repo";
import { audit, notify } from "@/lib/services/audit";
import { PLAN_ORDER, planOf } from "@/lib/plans";
import { planFeature } from "@/lib/features";
import { storageDir } from "@/lib/storage";
import type { Branding, PageStatus, PlanKey, Seo, Theme, ThemeFont, WebsiteSettings } from "@/lib/types";

const FONTS: ThemeFont[] = ["display", "sans", "serif", "condensed", "mono"];

function siteRevalidate(tenantId: string, extra?: string) {
  const website = websiteByTenant(tenantId);
  if (website) {
    revalidatePath(`/s/${website.subdomain}`, "layout");
    if (website.customDomain) revalidatePath(`/d/${website.customDomain}`, "layout");
  }
  revalidatePath("/dashboard", "layout");
  if (extra) revalidatePath(extra);
}

function ownedPage(tenantId: string, pageId: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("Page not found");
  return page;
}

/* ------------------------------- pages ------------------------------- */

export async function pageAction(formData: FormData) {
  const context = await requireTenant();
  const op = String(formData.get("op") ?? "");
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const pageId = String(formData.get("pageId") ?? "");

  if (op === "create") {
    const title = String(formData.get("title") ?? "").trim();
    if (!title) redirect("/dashboard/pages?error=Give%20the%20page%20a%20title");
    const limit = pageLimitFor(context.tenantId, context.tenant.planKey);
    if (pagesUsed(website.id) >= limit) redirect(`/dashboard/pages?error=${encodeURIComponent(`Your plan allows ${limit} pages. Upgrade to add more.`)}`);
    const templateKey = String(formData.get("templateKey") ?? "blank");
    const created = createPage({
      tenantId: context.tenantId,
      websiteId: website.id,
      title,
      slug: String(formData.get("slug") ?? "") || title,
      status: "draft",
      seedSections:
        templateKey === "blank"
          ? [{ type: "hero" }, { type: "about" }, { type: "contact" }]
          : undefined,
    });
    await audit({ tenantId: context.tenantId, actor: context.user, action: "page.create", target: created.title, detail: `/${created.slug}` });
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect(`/editor/${created.id}`);
  }

  const page = ownedPage(context.tenantId, pageId);

  if (op === "duplicate") {
    const limit = pageLimitFor(context.tenantId, context.tenant.planKey);
    if (pagesUsed(website.id) >= limit) redirect(`/dashboard/pages?error=${encodeURIComponent(`Your plan allows ${limit} pages.`)}`);
    const copy = duplicatePage(context.tenantId, pageId);
    await audit({ tenantId: context.tenantId, actor: context.user, action: "page.duplicate", target: page.title, detail: copy.title });
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect(`/dashboard/pages?saved=1`);
  }

  if (op === "delete") {
    if (pagesByWebsite(website.id).length <= 1) redirect("/dashboard/pages?error=Keep%20at%20least%20one%20page");
    removePage(context.tenantId, pageId);
    await audit({ tenantId: context.tenantId, actor: context.user, action: "page.delete", target: page.title });
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect("/dashboard/pages?deleted=1");
  }

  if (op === "publish") {
    publishPage(context.tenantId, pageId, context.user);
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect("/dashboard/pages?saved=1");
  }

  if (op === "unpublish") {
    unpublishPage(context.tenantId, pageId);
    await audit({ tenantId: context.tenantId, actor: context.user, action: "page.unpublish", target: page.title });
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect("/dashboard/pages?saved=1");
  }

  if (op === "home") {
    setHomePage(context.tenantId, pageId);
    await audit({ tenantId: context.tenantId, actor: context.user, action: "page.home", target: page.title });
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect("/dashboard/pages?saved=1");
  }

  if (op === "move") {
    const direction = String(formData.get("direction") ?? "up");
    const ordered = pagesByWebsite(website.id);
    const index = ordered.findIndex((item) => item.id === pageId);
    const swapWith = direction === "up" ? ordered[index - 1] : ordered[index + 1];
    if (swapWith) {
      updateRecord("pages", page.id, { sortOrder: swapWith.sortOrder });
      updateRecord("pages", swapWith.id, { sortOrder: page.sortOrder });
    }
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect("/dashboard/pages");
  }

  if (op === "meta") {
    const title = String(formData.get("title") ?? "").trim();
    if (!title) redirect("/dashboard/pages?error=Title%20is%20required");
    const slug = uniquePageSlug(website.id, String(formData.get("slug") ?? "") || title, page.id);
    const status = String(formData.get("status") ?? "draft") as PageStatus;
    const parentId = String(formData.get("parentId") ?? "");
    if (parentId === page.id) redirect("/dashboard/pages?error=A%20page%20cannot%20be%20its%20own%20parent");
    updateRecord("pages", page.id, {
      title,
      slug,
      navLabel: String(formData.get("navLabel") ?? "") || title,
      showInNav: formData.get("showInNav") === "on",
      parentId: parentId || null,
      status: status === "published" ? page.status : status,
      updatedAt: nowIso(),
    });
    if (status === "published" && page.status !== "published") publishPage(context.tenantId, pageId, context.user);
    if (status !== "published" && page.status === "published") unpublishPage(context.tenantId, pageId);
    await audit({ tenantId: context.tenantId, actor: context.user, action: "page.meta", target: title });
    siteRevalidate(context.tenantId, "/dashboard/pages");
    redirect("/dashboard/pages?saved=1");
  }

  redirect("/dashboard/pages");
}

/* ------------------------------- theme ------------------------------- */

function pickColor(value: FormDataEntryValue | null, fallback: string) {
  const text = String(value ?? "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(text) ? text : fallback;
}

export async function saveThemeAction(formData: FormData) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const current = website.settings.theme;
  const fontValue = String(formData.get("font") ?? current.font) as ThemeFont;
  const headingValue = String(formData.get("headingFont") ?? current.headingFont) as ThemeFont;
  const theme: Theme = {
    primary: pickColor(formData.get("primary"), current.primary),
    accent: pickColor(formData.get("accent"), current.accent),
    bg: pickColor(formData.get("bg"), current.bg),
    surface: pickColor(formData.get("surface"), current.surface),
    text: pickColor(formData.get("text"), current.text),
    muted: pickColor(formData.get("muted"), current.muted),
    line: pickColor(formData.get("line"), current.line),
    font: FONTS.includes(fontValue) ? fontValue : current.font,
    headingFont: FONTS.includes(headingValue) ? headingValue : current.headingFont,
    radius: Math.max(0, Math.min(40, Number(formData.get("radius") ?? current.radius) || 0)),
    spacing: Math.max(0.8, Math.min(1.5, Number(formData.get("spacing") ?? current.spacing) || 1)),
    uppercaseHeadings: formData.get("uppercaseHeadings") === "on",
  };
  updateRecord("websites", website.id, { settings: { ...website.settings, theme }, updatedAt: nowIso() });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "theme.update", target: website.name });
  siteRevalidate(context.tenantId, "/dashboard/theme");
  redirect("/dashboard/theme?saved=1");
}

/* ---------------------------- header/footer --------------------------- */

export async function saveNavigationAction(formData: FormData) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");

  const pages = pagesByWebsite(website.id);
  const visible = new Set(formData.getAll("navPage").map(String));
  const parentByPage = new Map<string, string>();
  pages.forEach((page) => parentByPage.set(page.id, String(formData.get(`parent_${page.id}`) ?? "")));
  pages.forEach((page) => {
    updateRecord("pages", page.id, {
      showInNav: visible.has(page.id),
      navLabel: String(formData.get(`label_${page.id}`) ?? "") || page.title,
      parentId: parentByPage.get(page.id) || null,
      updatedAt: nowIso(),
    });
  });

  const social: Branding["social"] = [];
  const platforms = formData.getAll("socialPlatform").map(String);
  const urls = formData.getAll("socialUrl").map(String);
  platforms.forEach((platform, index) => {
    if (platform.trim() && urls[index]?.trim()) social.push({ platform: platform.trim(), url: urls[index].trim() });
  });

  const branding: Branding = {
    ...website.settings.branding,
    logoText: String(formData.get("logoText") ?? website.settings.branding.logoText),
    logoUrl: String(formData.get("logoUrl") ?? ""),
    faviconUrl: String(formData.get("faviconUrl") ?? ""),
    tagline: String(formData.get("tagline") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    address: String(formData.get("address") ?? ""),
    social,
    primaryCta: {
      label: String(formData.get("ctaLabel") ?? "") || "Register",
      href: String(formData.get("ctaHref") ?? "") || "/registration",
    },
  };
  const settings: WebsiteSettings = {
    ...website.settings,
    nav: [],
    branding,
    footer: {
      about: String(formData.get("footerAbout") ?? ""),
      copyright: String(formData.get("copyright") ?? ""),
    },
  };
  updateRecord("websites", website.id, { settings, updatedAt: nowIso() });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "navigation.update", target: website.name });
  siteRevalidate(context.tenantId, "/dashboard/navigation");
  redirect("/dashboard/navigation?saved=1");
}

export async function saveTemplateAction(formData: FormData) {
  const context = await requireTenant();
  const templateKey = String(formData.get("templateKey") ?? "");
  const mode = String(formData.get("mode") ?? "replace") as "replace" | "home-only";
  if (!templateKey) redirect("/dashboard/templates");
  const chosen = listTemplates().find((template) => template.key === templateKey);
  if (chosen?.tier === "premium" && !planFeature(platformSettings(), context.tenant.planKey, "premiumTemplates")) {
    redirect("/dashboard/templates?error=Premium%20templates%20require%20the%20Growth%20plan%20or%20higher");
  }
  let failed = false;
  try {
    const result = installTemplate({ tenantId: context.tenantId, templateKey, mode, actor: context.user });
    await audit({ tenantId: context.tenantId, actor: context.user, action: "template.install", target: templateKey, detail: `${result.pagesCreated} pages · ${mode}` });
  } catch {
    failed = true;
  }
  siteRevalidate(context.tenantId, "/dashboard/templates");
  redirect(failed ? "/dashboard/templates?error=That%20template%20could%20not%20be%20installed" : "/dashboard/templates?saved=1");
}

/* ------------------------------ domains ------------------------------ */

export async function domainAction(formData: FormData) {
  const context = await requireTenantOwner("/dashboard/domains");
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const op = String(formData.get("op") ?? "");
  const id = String(formData.get("domainId") ?? "");

  if (op === "add") {
    if (context.tenant.planKey === "starter") redirect("/dashboard/domains?error=Custom%20domains%20require%20the%20Growth%20plan");
    const domain = String(formData.get("domain") ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) redirect("/dashboard/domains?error=Enter%20a%20valid%20domain%20such%20as%20club.com");
    const taken = one<{ id: string }>("SELECT id FROM domains WHERE domain = ?", [domain]);
    const subTaken = one<{ id: string }>("SELECT id FROM websites WHERE subdomain = ?", [domain]);
    if (taken || subTaken) redirect("/dashboard/domains?error=That%20domain%20is%20already%20connected");
    if (domainsForTenant(context.tenantId).length >= 3) redirect("/dashboard/domains?error=Up%20to%203%20domains%20per%20site");
    insertRecord("domains", {
      tenantId: context.tenantId,
      websiteId: website.id,
      domain,
      status: "pending",
      verificationToken: Math.random().toString(36).slice(2, 14),
      createdAt: nowIso(),
      verifiedAt: null,
    });
    await audit({ tenantId: context.tenantId, actor: context.user, action: "domain.add", target: domain });
    redirect("/dashboard/domains?saved=1");
  }

  const row = one<Record<string, unknown>>("SELECT * FROM domains WHERE id = ? AND tenant_id = ?", [id, context.tenantId]);
  if (!row) redirect("/dashboard/domains?error=Domain%20not%20found");
  const domain = String(row.domain);

  if (op === "remove") {
    deleteRecord("domains", id, context.tenantId);
    if (website.customDomain === domain) {
      updateRecord("websites", website.id, { customDomain: null, domainStatus: "pending", updatedAt: nowIso() });
    }
    await audit({ tenantId: context.tenantId, actor: context.user, action: "domain.remove", target: domain });
    siteRevalidate(context.tenantId, "/dashboard/domains");
    redirect("/dashboard/domains?deleted=1");
  }

  if (op === "verify") {
    const expected = `clubline-verify=${String(row.verification_token)}`;
    let records: string[][] = [];
    try {
      records = await resolveTxt(domain);
    } catch {
      records = [];
    }
    const found = records.some((entry) => entry.join("") === expected);
    if (found) {
      updateRecord("domains", id, { status: "verified", verifiedAt: nowIso() });
      updateRecord("websites", website.id, { customDomain: domain, domainStatus: "verified", updatedAt: nowIso() });
      await audit({ tenantId: context.tenantId, actor: context.user, action: "domain.verify", target: domain, detail: "DNS TXT matched" });
      siteRevalidate(context.tenantId, "/dashboard/domains");
      redirect("/dashboard/domains?saved=1");
    }
    updateRecord("domains", id, { status: "failed" });
    await audit({ tenantId: context.tenantId, actor: context.user, action: "domain.verify_failed", target: domain, detail: expected });
    redirect(`/dashboard/domains?error=${encodeURIComponent(`TXT record ${expected} was not found for ${domain}. DNS can take up to 24 hours.`)}`);
  }

  redirect("/dashboard/domains");
}

/* --------------------------- reusable blocks -------------------------- */

export async function reusableSectionAction(formData: FormData) {
  const context = await requireTenant();
  const id = String(formData.get("id") ?? "");
  const section = listReusableSections(context.tenantId).find((item) => item.id === id);
  if (!section) redirect("/dashboard/library?error=Section%20not%20found");
  const op = String(formData.get("op") ?? "");
  if (op === "rename") {
    const name = String(formData.get("name") ?? "").trim();
    if (name) updateRecord("sections", id, { name, updatedAt: nowIso() });
  } else if (op === "delete") {
    deleteRecord("sections", id, context.tenantId);
  }
  await audit({ tenantId: context.tenantId, actor: context.user, action: `section.reusable_${op}`, target: section.name });
  siteRevalidate(context.tenantId, "/dashboard/library");
  redirect("/dashboard/library?saved=1");
}

/* -------------------------------- media ------------------------------- */

export async function deleteMediaAction(formData: FormData) {
  const context = await requireTenant();
  const id = String(formData.get("id") ?? "");
  const media = mediaForTenant(context.tenantId).find((item) => item.id === id);
  if (!media) redirect("/dashboard/website?error=File%20not%20found");
  deleteRecord("media", id, context.tenantId);
  if (media.url.startsWith("/uploads/")) {
    const baseDir = storageDir("uploads", path.join(process.cwd(), "public", "uploads"));
    const filePath = path.join(baseDir, media.url.replace(/^\/uploads\//, ""));
    await fs.unlink(filePath).catch(() => undefined);
  }
  await audit({ tenantId: context.tenantId, actor: context.user, action: "media.delete", target: media.name });
  siteRevalidate(context.tenantId, "/dashboard/website");
  redirect("/dashboard/website?deleted=1");
}

/* ------------------------------- billing ------------------------------ */

export async function changePlanAction(formData: FormData) {
  const context = await requireTenantOwner("/dashboard/subscription");
  const planKey = String(formData.get("planKey") ?? "") as PlanKey;
  if (!PLAN_ORDER.includes(planKey)) redirect("/dashboard/subscription?error=Choose%20a%20plan");
  await changePlan(context.tenantId, planKey, context.user);
  siteRevalidate(context.tenantId, "/dashboard/subscription");
  redirect("/dashboard/subscription?saved=1");
}

export async function cancelPlanAction(formData: FormData) {
  const context = await requireTenantOwner("/dashboard/subscription");
  await cancelPlan(context.tenantId, formData.get("resume") === "1", context.user);
  siteRevalidate(context.tenantId, "/dashboard/subscription");
  redirect("/dashboard/subscription?saved=1");
}

export async function retryPaymentAction() {
  const context = await requireTenantOwner("/dashboard/subscription");
  const subscription = subscriptionFor(context.tenantId);
  const failed = invoicesFor(context.tenantId).find((invoice) => invoice.status === "failed" || invoice.status === "open");
  await retrySimulatedPayment(context.tenantId, context.user, failed?.id);
  siteRevalidate(context.tenantId, "/dashboard/subscription");
  redirect("/dashboard/subscription?saved=1");
}

/* ------------------------- support & notifications ---------------------- */

export async function createTicketAction(formData: FormData) {
  const context = await requireTenant();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const priority = String(formData.get("priority") ?? "normal");
  if (!subject || !message) redirect("/dashboard/support?error=Add%20a%20subject%20and%20message");
  const createdAt = nowIso();
  const ticketId = insertRecord("tickets", {
    tenantId: context.tenantId,
    userId: context.user.id,
    subject,
    message,
    priority: ["low", "normal", "high", "urgent"].includes(priority) ? priority : "normal",
    status: "open",
    reply: "",
    createdAt,
    updatedAt: createdAt,
  });
  insertRecord("ticket_messages", {
    ticketId,
    tenantId: context.tenantId,
    authorRole: "client",
    authorName: context.user.name,
    body: message,
    createdAt,
  });
  notify({ tenantId: null, title: `New support ticket from ${context.tenant.name}`, body: subject, kind: "support" });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "ticket.create", target: subject });
  revalidatePath("/dashboard/support");
  revalidatePath("/admin/tickets");
  redirect(`/dashboard/support?ticket=${ticketId}`);
}

/** Customer replies on one of their own tickets. */
export async function ticketReplyAction(formData: FormData) {
  const context = await requireTenant();
  const ticketId = String(formData.get("ticketId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const ticket = one<{ id: string; subject: string }>("SELECT id, subject FROM tickets WHERE id = ? AND tenant_id = ?", [ticketId, context.tenantId]);
  if (!ticket) redirect("/dashboard/support?error=Ticket%20not%20found");
  if (!body) redirect(`/dashboard/support?ticket=${ticketId}&error=Write%20a%20reply`);
  const createdAt = nowIso();
  insertRecord("ticket_messages", {
    ticketId,
    tenantId: context.tenantId,
    authorRole: "client",
    authorName: context.user.name,
    body,
    createdAt,
  });
  updateRecord("tickets", ticketId, { status: "open", updatedAt: createdAt });
  notify({ tenantId: null, title: `Customer replied: ${ticket.subject}`, body: body.slice(0, 160), kind: "support" });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "ticket.reply", target: ticket.subject });
  revalidatePath("/dashboard/support");
  revalidatePath("/admin/tickets");
  redirect(`/dashboard/support?ticket=${ticketId}`);
}

/** Customer closes or reopens their own ticket. */
export async function ticketStatusAction(formData: FormData) {
  const context = await requireTenant();
  const ticketId = String(formData.get("ticketId") ?? "");
  const status = String(formData.get("status") ?? "") === "resolved" ? "resolved" : "open";
  const ticket = one<{ id: string; subject: string }>("SELECT id, subject FROM tickets WHERE id = ? AND tenant_id = ?", [ticketId, context.tenantId]);
  if (!ticket) redirect("/dashboard/support?error=Ticket%20not%20found");
  updateRecord("tickets", ticketId, { status, updatedAt: nowIso() });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "ticket.status", target: ticket.subject, detail: status });
  revalidatePath("/dashboard/support");
  revalidatePath("/admin/tickets");
  redirect(`/dashboard/support?ticket=${ticketId}`);
}

export async function markNotificationsReadAction() {
  const context = await requireTenant();
  const rows = (await import("@/lib/db/repo")).notificationsFor(context.tenantId);
  rows.filter((row) => !row.read).forEach((row) => updateRecord("notifications", row.id, { read: true }));
  redirect("/dashboard/notifications");
}

/* ------------------------------ team access ---------------------------- */

export async function teamAccessAction(formData: FormData) {
  const context = await requireTenantOwner("/dashboard/settings");
  const op = String(formData.get("op") ?? "");
  const membershipId = String(formData.get("membershipId") ?? "");

  if (op === "invite") {
    const allowedSeats = Math.max(subscriptionFor(context.tenantId)?.seats ?? 1, planOf(context.tenant.planKey).seats);
    const usedSeats = one<{ n: number }>("SELECT COUNT(*) AS n FROM memberships WHERE tenant_id = ?", [context.tenantId])?.n ?? 0;
    if (usedSeats >= allowedSeats) {
      redirect(`/dashboard/settings?error=${encodeURIComponent(`Your plan includes ${allowedSeats} team seat${allowedSeats === 1 ? "" : "s"}. Upgrade to invite more people.`)}`);
    }
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const user = userByEmail(email);
    if (!user) redirect("/dashboard/settings?error=That%20person%20needs%20a%20Clubline%20account%20first");
    const existing = one<{ id: string }>("SELECT id FROM memberships WHERE tenant_id = ? AND user_id = ?", [context.tenantId, user.id]);
    if (existing) redirect("/dashboard/settings?error=They%20already%20have%20access");
    insertRecord("memberships", { tenantId: context.tenantId, userId: user.id, role: String(formData.get("role") ?? "editor"), createdAt: nowIso() });
    await audit({ tenantId: context.tenantId, actor: context.user, action: "member.add", target: email });
  } else if (op === "remove") {
    const row = one<{ id: string; user_id: string }>("SELECT id, user_id FROM memberships WHERE id = ? AND tenant_id = ?", [membershipId, context.tenantId]);
    if (row && row.user_id !== context.user.id) {
      deleteRecord("memberships", membershipId, context.tenantId);
      await audit({ tenantId: context.tenantId, actor: context.user, action: "member.remove", target: row.user_id });
    }
  }
  siteRevalidate(context.tenantId, "/dashboard/settings");
  redirect("/dashboard/settings?saved=1");
}

export async function saveSeoAction(formData: FormData) {
  const context = await requireTenant();
  const pageId = String(formData.get("pageId") ?? "");
  const page = ownedPage(context.tenantId, pageId);
  const seo: Seo = {
    title: String(formData.get("seoTitle") ?? "").slice(0, 120),
    description: String(formData.get("seoDescription") ?? "").slice(0, 320),
    ogImage: String(formData.get("ogImage") ?? ""),
    noindex: formData.get("noindex") === "on",
  };
  updateRecord("pages", page.id, { seo, updatedAt: nowIso() });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "seo.update", target: page.title });
  siteRevalidate(context.tenantId, "/dashboard/seo");
  redirect("/dashboard/seo?saved=1");
}

export async function saveAnalyticsAction(formData: FormData) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const provider = ["ga4", "plausible", ""].includes(String(formData.get("provider") ?? "")) ? String(formData.get("provider") ?? "") : "";
  const id = String(formData.get("id") ?? "").trim().slice(0, 120);
  const target = ["integrations", "settings"].includes(String(formData.get("returnTo") ?? "")) ? "/dashboard/settings" : "/dashboard/analytics";
  if (provider === "ga4" && !/^G-[A-Z0-9]{4,20}$/i.test(id)) redirect(`${target}?error=GA4%20measurement%20IDs%20look%20like%20G-XXXXXXX`);
  if (provider === "plausible" && !/^[a-z0-9.-]{3,120}$/i.test(id)) redirect(`${target}?error=Enter%20the%20site%20domain%20for%20Plausible`);
  updateRecord("websites", website.id, {
    settings: { ...website.settings, analytics: { provider, id } },
    updatedAt: nowIso(),
  });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "analytics.update", target: provider || "none" });
  siteRevalidate(context.tenantId, "/dashboard/analytics");
  revalidatePath("/dashboard/settings");
  redirect(`${target}?saved=1`);
}

/** Saves the customer's marketing tags; they are injected into published pages only. */
export async function saveIntegrationsAction(formData: FormData) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const rawPixel = String(formData.get("metaPixel") ?? "").trim();
  const metaPixel = rawPixel.replace(/\D/g, "");
  if (rawPixel && (metaPixel.length < 10 || metaPixel.length > 20)) redirect("/dashboard/settings?error=Meta%20Pixel%20IDs%20are%2010%E2%80%9320%20digits");
  const searchConsole = String(formData.get("searchConsole") ?? "").trim().slice(0, 120);
  updateRecord("websites", website.id, {
    settings: {
      ...website.settings,
      integrations: { metaPixel, searchConsole },
    },
    updatedAt: nowIso(),
  });
  await audit({ tenantId: context.tenantId, actor: context.user, action: "integrations.update", target: searchConsole ? "Search Console + pixel" : "Marketing tags" });
  revalidatePath("/dashboard/settings");
  siteRevalidate(context.tenantId, `/s/${website.subdomain}`);
  redirect("/dashboard/settings?saved=1");
}

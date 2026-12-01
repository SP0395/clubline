"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, setImpersonation } from "@/lib/auth/session";
import { authContext, requireSuperAdmin, requireTenantOwner } from "@/lib/auth/guards";
import { verifyPassword } from "@/lib/auth/password";
import { insertRecord, listMembershipsForUser, tenantById, userByEmail, websiteByTenant } from "@/lib/db/repo";
import { nowIso } from "@/lib/db";
import { slugify, uniqueValue } from "@/lib/ids";
import { catalogPlan } from "@/lib/plan-catalog";
import { defaultSettings } from "@/lib/services/site";
import { getTemplateSeed } from "@/lib/templates/catalog";
import { audit, notify } from "@/lib/services/audit";
import { rateLimit } from "@/lib/rate-limit";
import { all } from "@/lib/db";

export interface FormState {
  error?: string;
  success?: string;
}

const emailSchema = z.string().trim().toLowerCase().email();

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success || !password) return { error: "Enter your email and password." };
  if (!rateLimit(`login:${parsed.data}`, 8, 300)) {
    return { error: "Too many attempts. Wait five minutes and try again." };
  }

  const user = userByEmail(parsed.data);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Email or password is incorrect." };
  }
  if (user.status !== "active") return { error: "This account has been disabled. Contact platform support." };

  if (user.role !== "super_admin") {
    const membership = listMembershipsForUser(user.id)[0];
    const tenant = membership ? tenantById(membership.tenantId) : undefined;
    if (!tenant) return { error: "This account is not linked to an organization." };
    if (tenant.status !== "active") return { error: "This organization is suspended. Contact platform support." };
  }

  await createSession(user);
  await audit({ tenantId: null, actor: user, action: "auth.login", target: user.email, detail: "Password sign-in" });
  redirect(user.role === "super_admin" ? "/admin" : "/dashboard");
}

export async function signOutAction() {
  const context = await authContext();
  if (context) {
    await audit({ tenantId: context.tenant?.id ?? null, actor: context.user, action: "auth.logout", target: context.user.email });
  }
  await destroySession();
  redirect("/login");
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: emailSchema,
  password: z.string().min(8, "Use at least 8 characters").max(100),
  organization: z.string().trim().min(2, "Enter your organization name").max(80),
  sport: z.string().trim().min(2).max(40),
  planKey: z.enum(["starter", "growth", "pro", "enterprise"]),
  templateKey: z.string().trim().min(2).max(60),
  cardName: z.string().trim().min(2, "Enter the name on your card").max(80),
  cardNumber: z.string().trim().regex(/^\d{13,19}$/, "Enter a valid card number").transform((value) => value.replace(/\s+/g, "")),
  cardExpiry: z.string().trim().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Enter the expiry as MM/YY"),
  cardCvc: z.string().trim().regex(/^\d{3,4}$/, "Enter the 3–4 digit security code"),
  cardZip: z.string().trim().min(3, "Enter the card billing ZIP").max(10),
});

function cardBrand(number: string): string {
  if (/^4/.test(number)) return "Visa";
  if (/^5[1-5]/.test(number) || /^2[2-7]/.test(number)) return "Mastercard";
  if (/^3[47]/.test(number)) return "American Express";
  if (/^6/.test(number)) return "Discover";
  return "Card";
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    organization: String(formData.get("organization") ?? ""),
    sport: String(formData.get("sport") ?? "Soccer"),
    planKey: String(formData.get("planKey") ?? "growth"),
    templateKey: String(formData.get("templateKey") ?? ""),
    cardName: String(formData.get("cardName") ?? ""),
    cardNumber: String(formData.get("cardNumber") ?? "").replace(/\s+/g, ""),
    cardExpiry: String(formData.get("cardExpiry") ?? ""),
    cardCvc: String(formData.get("cardCvc") ?? ""),
    cardZip: String(formData.get("cardZip") ?? ""),
  };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details." };
  const { platformSettings } = await import("@/lib/db/repo");
  if (platformSettings().signupsEnabled === false) {
    return { error: "Self-serve signups are closed right now. Contact the Clubline team to create an account." };
  }
  if (!rateLimit(`signup:${raw.email}`, 5, 3600)) return { error: "Too many attempts. Try again later." };
  if (userByEmail(parsed.data.email)) return { error: "An account with that email already exists. Sign in instead." };

  const plan = catalogPlan(parsed.data.planKey);
  const template = getTemplateSeed(parsed.data.templateKey);
  if (!template) return { error: "Choose a template for your website." };
  if (template.tier === "premium" && !plan.premiumTemplates) {
    return { error: `${template.name} is a premium template and is not included on the ${plan.name} plan. Pick a basic template or upgrade.` };
  }
  const [expiryMonth, expiryYear] = parsed.data.cardExpiry.split("/");
  const cardExpiresAt = new Date(2000 + Number(expiryYear), Number(expiryMonth), 1).getTime();
  if (cardExpiresAt <= Date.now()) return { error: "That card has expired." };

  const takenTenant = new Set<string>(["www", "app", "admin", "api", "dashboard", "s", "d", "login", "signup", "editor", "preview", "uploads", "images"]);
  const takenSite = new Set<string>(["www", "app", "admin", "api", "dashboard", "s", "d", "login", "signup", "editor", "preview", "uploads", "images"]);
  all<{ slug: string }>("SELECT slug FROM tenants").forEach((row) => takenTenant.add(row.slug));
  all<{ subdomain: string }>("SELECT subdomain FROM websites").forEach((row) => takenSite.add(row.subdomain));
  const orgSlug = uniqueValue(slugify(parsed.data.organization), takenTenant);
  const subdomain = uniqueValue(slugify(parsed.data.organization), takenSite);

  const { hashPassword } = await import("@/lib/auth/password");
  const now = nowIso();
  const userId = insertRecord("users", {
    email: parsed.data.email,
    name: parsed.data.name,
    passwordHash: hashPassword(parsed.data.password),
    role: "client",
    status: "active",
    createdAt: now,
    lastLoginAt: now,
  });
  const tenantId = insertRecord("tenants", {
    name: parsed.data.organization,
    slug: orgSlug,
    sport: parsed.data.sport,
    status: "active",
    planKey: plan.key,
    timezone: "America/Chicago",
    season: "2026",
    createdAt: now,
  });
  insertRecord("memberships", { tenantId, userId, role: "owner", createdAt: now });

  insertRecord("subscriptions", {
    tenantId,
    planKey: plan.key,
    status: "trialing",
    seats: plan.seats,
    storageLimitMb: plan.storageMb,
    pageLimit: plan.pageLimit,
    currentPeriodEnd: new Date(Date.now() + 14 * 864e5).toISOString(),
    cancelAtPeriodEnd: false,
    stripeCustomerId: null,
    paymentBrand: cardBrand(parsed.data.cardNumber),
    paymentLast4: parsed.data.cardNumber.slice(-4),
    createdAt: now,
  });

  const theme = template.theme;
  const settings = defaultSettings(theme, parsed.data.organization);
  settings.branding = { ...settings.branding, logoText: parsed.data.organization };
  // The site itself is built by the onboarding step, which owns structure
  // (single- vs multi-page), template install and the first publish.
  insertRecord("websites", {
    tenantId,
    name: parsed.data.organization,
    subdomain,
    customDomain: null,
    domainStatus: "pending",
    settings,
    status: "draft",
    publishedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  notify({
    tenantId: null,
    title: "New customer",
    body: `${parsed.data.organization} signed up on the ${plan.name} plan with the ${template.name} template.`,
    kind: "tenant",
  });
  await createSession({ id: userId, email: parsed.data.email, role: "client" });
  await audit({
    tenantId,
    actor: { id: userId, email: parsed.data.email },
    action: "tenant.create",
    target: parsed.data.organization,
    detail: `Self-serve signup · ${plan.name} · ${template.key} · ${cardBrand(parsed.data.cardNumber)} ending ${parsed.data.cardNumber.slice(-4)}`,
  });
  redirect(`/onboarding?template=${encodeURIComponent(template.key)}`);
}

export async function impersonateAction(formData: FormData) {
  const context = await requireSuperAdmin();
  const tenantId = String(formData.get("tenantId") ?? "");
  const tenant = tenantById(tenantId);
  if (!tenant) redirect("/admin/customers");
  await setImpersonation(tenantId);
  await audit({
    tenantId,
    actor: context.user,
    action: "tenant.impersonate",
    target: tenant.name,
    detail: "Super admin support impersonation started",
  });
  redirect("/dashboard");
}

export async function stopImpersonationAction() {
  const context = await requireSuperAdmin();
  if (context.impersonating && context.tenant) {
    await audit({ tenantId: context.tenant.id, actor: context.user, action: "tenant.impersonate_end", target: context.tenant.name });
  }
  await setImpersonation(null);
  redirect("/admin/customers");
}

export async function demoLoginAction(formData: FormData) {
  if (process.env.NODE_ENV === "production" && process.env.SHOW_DEMO_ACCOUNTS !== "1") redirect("/login");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const user = userByEmail(email);
  // The platform console is never reachable through the one-click demo buttons.
  if (!user || user.role === "super_admin" || !verifyPassword(password, user.passwordHash)) redirect("/login?error=demo");
  await createSession(user);
  await audit({ tenantId: null, actor: user, action: "auth.login", target: user.email, detail: "Demo account sign-in" });
  redirect("/dashboard");
}

export async function saveTenantProfileAction(formData: FormData) {
  const context = await requireTenantOwner("/dashboard/settings");
  const name = String(formData.get("name") ?? "").trim();
  const sport = String(formData.get("sport") ?? context.tenant.sport);
  const timezone = String(formData.get("timezone") ?? context.tenant.timezone);
  const season = String(formData.get("season") ?? context.tenant.season);
  if (name.length >= 2) {
    const { updateRecord } = await import("@/lib/db/repo");
    updateRecord("tenants", context.tenant.id, { name, sport, timezone, season });
    const website = websiteByTenant(context.tenant.id);
    if (website) {
      updateRecord("websites", website.id, {
        name,
        settings: { ...website.settings, branding: { ...website.settings.branding, logoText: website.settings.branding.logoText || name } },
      });
    }
    await audit({ tenantId: context.tenant.id, actor: context.user, action: "tenant.update", target: name });
  }
  redirect("/dashboard/settings?saved=1");
}


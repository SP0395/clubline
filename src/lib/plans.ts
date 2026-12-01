import type { PlanKey } from "@/lib/types";

export interface PlanDef {
  key: PlanKey;
  name: string;
  priceCents: number;
  cadence: string;
  pageLimit: number;
  storageMb: number;
  seats: number;
  premiumTemplates: boolean;
  advancedSections: boolean;
  analytics: boolean;
  ai: boolean;
  whiteLabel: boolean;
  support: string;
  blurb: string;
  features: string[];
}

export const PLANS: Record<PlanKey, PlanDef> = {
  starter: {
    key: "starter",
    name: "Starter",
    priceCents: 1900,
    cadence: "per month",
    pageLimit: 1,
    storageMb: 512,
    seats: 1,
    premiumTemplates: false,
    advancedSections: false,
    analytics: false,
    ai: false,
    whiteLabel: false,
    support: "Email support",
    blurb: "A single-page site on a Clubline subdomain — perfect for a brand new club.",
    features: ["Single-page website", "Template library", "Standard editor", "Clubline subdomain", "Registration forms"],
  },
  growth: {
    key: "growth",
    name: "Growth",
    priceCents: 4900,
    cadence: "per month",
    pageLimit: 10,
    storageMb: 5120,
    seats: 3,
    premiumTemplates: true,
    advancedSections: true,
    analytics: false,
    ai: false,
    whiteLabel: false,
    support: "Priority email support",
    blurb: "A full club website with premium templates, custom domain and sports content.",
    features: ["Up to 10 pages", "Premium templates", "Advanced sections", "Custom domain", "Sponsors & news modules"],
  },
  pro: {
    key: "pro",
    name: "Pro",
    priceCents: 9900,
    cadence: "per month",
    pageLimit: 30,
    storageMb: 20480,
    seats: 5,
    premiumTemplates: true,
    advancedSections: true,
    analytics: true,
    ai: true,
    whiteLabel: false,
    support: "Priority support + onboarding call",
    blurb: "For multi-team organizations that need advanced widgets, analytics and AI help.",
    features: ["Up to 30 pages", "Advanced sports widgets", "Site analytics", "AI copy assistant", "Additional branding options"],
  },
  enterprise: {
    key: "enterprise",
    name: "Enterprise",
    priceCents: 29900,
    cadence: "per month",
    pageLimit: 200,
    storageMb: 102400,
    seats: 10,
    premiumTemplates: true,
    advancedSections: true,
    analytics: true,
    ai: true,
    whiteLabel: true,
    support: "Dedicated success manager",
    blurb: "Leagues, tournaments and multi-property organizations with custom limits.",
    features: ["Custom page & storage limits", "White-label options", "Advanced integrations", "Priority support", "Multiple domains"],
  },
};

export const PLAN_ORDER: PlanKey[] = ["starter", "growth", "pro", "enterprise"];

/* ------------------------------ plan catalog ------------------------------ */

/** Editable parts of a plan. Stored by the super admin under the `planCatalog` platform setting. */
export interface PlanOverride {
  priceCents?: number;
  pageLimit?: number;
  storageMb?: number;
  seats?: number;
}

export type PlanOverrides = Partial<Record<PlanKey, PlanOverride>>;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

/** Parses stored overrides, ignoring anything that is not a sane number. */
export function planOverridesFrom(settings: Record<string, unknown> | undefined): PlanOverrides {
  const stored = settings?.planCatalog;
  if (!stored || typeof stored !== "object") return {};
  const output: PlanOverrides = {};
  for (const key of PLAN_ORDER) {
    const row = (stored as Record<string, unknown>)[key];
    if (!row || typeof row !== "object") continue;
    const source = row as Record<string, unknown>;
    const entry: PlanOverride = {};
    if (Number.isFinite(Number(source.priceCents))) entry.priceCents = clamp(Number(source.priceCents), 0, 10_000_000);
    if (Number.isFinite(Number(source.pageLimit))) entry.pageLimit = clamp(Number(source.pageLimit), 1, 2000);
    if (Number.isFinite(Number(source.storageMb))) entry.storageMb = clamp(Number(source.storageMb), 64, 1_048_576);
    if (Number.isFinite(Number(source.seats))) entry.seats = clamp(Number(source.seats), 1, 500);
    if (Object.keys(entry).length) output[key] = entry;
  }
  return output;
}

export function plansWith(overrides: PlanOverrides = {}): Record<PlanKey, PlanDef> {
  const output = {} as Record<PlanKey, PlanDef>;
  for (const key of PLAN_ORDER) {
    output[key] = { ...PLANS[key], ...(overrides[key] ?? {}) };
  }
  return output;
}

export function planOf(key: PlanKey | string | undefined): PlanDef {
  return PLANS[(key as PlanKey) ?? "starter"] ?? PLANS.starter;
}

/** Page allowance in plain words — a one-page plan describes the site shape, not a quota. */
export function pageLabel(plan: PlanDef): string {
  return plan.pageLimit === 1 ? "Single-page site" : `Up to ${plan.pageLimit} pages`;
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

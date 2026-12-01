import type { PlanKey, SectionType } from "@/lib/types";
import { SECTION_MAP } from "@/lib/sections/catalog";

/** Plan gating shared by the admin console, the editor and the server-side guards. */

export const PLAN_KEYS: PlanKey[] = ["starter", "growth", "pro", "enterprise"];

export const PLAN_LABEL: Record<PlanKey, string> = {
  starter: "Starter",
  growth: "Growth",
  pro: "Pro",
  enterprise: "Enterprise",
};

export function planRank(key: PlanKey | string | undefined): number {
  const index = PLAN_KEYS.indexOf((key as PlanKey) ?? "starter");
  return index === -1 ? 0 : index;
}

export function planAtLeast(key: PlanKey | string | undefined, minimum: PlanKey): boolean {
  return planRank(key) >= planRank(minimum);
}

/* -------------------------------- features -------------------------------- */

export type FeatureKey = "premiumTemplates" | "advancedSections" | "analytics" | "ai" | "whiteLabel";

export interface FeatureDef {
  key: FeatureKey;
  label: string;
  hint: string;
}

export const FEATURE_FLAGS: FeatureDef[] = [
  { key: "premiumTemplates", label: "Premium templates", hint: "Install templates marked Premium in the template library." },
  { key: "advancedSections", label: "Advanced sections & widgets", hint: "Unlock sections assigned to the Growth tier or higher in the section library." },
  { key: "analytics", label: "Site analytics", hint: "View traffic reports and connect an analytics provider." },
  { key: "ai", label: "AI copy assistant", hint: "Generate and rewrite copy from inside the visual editor." },
  { key: "whiteLabel", label: "White label", hint: "Remove the “Made with Clubline” footer credit." },
];

export const FEATURE_DEFAULTS: Record<FeatureKey, Record<PlanKey, boolean>> = {
  premiumTemplates: { starter: false, growth: true, pro: true, enterprise: true },
  advancedSections: { starter: false, growth: true, pro: true, enterprise: true },
  analytics: { starter: false, growth: false, pro: true, enterprise: true },
  ai: { starter: false, growth: false, pro: true, enterprise: true },
  whiteLabel: { starter: false, growth: false, pro: false, enterprise: true },
};

export type FeatureMatrix = Record<PlanKey, Record<FeatureKey, boolean>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Stored matrix merged over the defaults, so adding a new flag needs no migration. */
export function featureMatrix(settings: Record<string, unknown>): FeatureMatrix {
  const stored = isRecord(settings.planFeatures) ? settings.planFeatures : {};
  const output = {} as FeatureMatrix;
  for (const plan of PLAN_KEYS) {
    const row = isRecord(stored[plan]) ? (stored[plan] as Record<string, unknown>) : {};
    output[plan] = {} as Record<FeatureKey, boolean>;
    for (const flag of FEATURE_FLAGS) {
      const value = row[flag.key];
      output[plan][flag.key] = typeof value === "boolean" ? value : FEATURE_DEFAULTS[flag.key][plan];
    }
  }
  return output;
}

export function planFeature(settings: Record<string, unknown>, planKey: PlanKey | string | undefined, feature: FeatureKey): boolean {
  const plan = (PLAN_KEYS.includes(planKey as PlanKey) ? planKey : "starter") as PlanKey;
  return featureMatrix(settings)[plan][feature];
}

/* -------------------------------- sections -------------------------------- */

/**
 * Recommended tier for every section. The super admin can override any of these in
 * Admin → Section library; the editor and the save API both read the stored overrides.
 */
export const DEFAULT_SECTION_PLANS: Partial<Record<SectionType, PlanKey>> = {
  hero: "starter",
  about: "starter",
  stats: "starter",
  gallery: "starter",
  testimonial: "starter",
  faq: "starter",
  contact: "starter",
  cta: "starter",
  announcement: "starter",
  features: "starter",
  video: "starter",
  ticker: "growth",
  scoreboard: "growth",
  programs: "growth",
  teams: "growth",
  players: "growth",
  coaches: "growth",
  schedule: "growth",
  results: "growth",
  standings: "growth",
  events: "growth",
  news: "growth",
  sponsors: "growth",
  pricing: "growth",
  registration: "growth",
  steps: "starter",
  hours: "growth",
  timeline: "growth",
  comparison: "growth",
  bracket: "pro",
  countdown: "pro",
  map: "pro",
};

export type SectionPlanMap = Record<string, PlanKey>;

export function sectionPlanMap(settings: Record<string, unknown>): SectionPlanMap {
  const stored = isRecord(settings.sectionPlans) ? settings.sectionPlans : {};
  const output: SectionPlanMap = {};
  for (const def of Object.values(SECTION_MAP)) {
    const candidate = stored[def.type];
    output[def.type] = PLAN_KEYS.includes(candidate as PlanKey)
      ? (candidate as PlanKey)
      : (DEFAULT_SECTION_PLANS[def.type] ?? "starter");
  }
  return output;
}

export function sectionMinPlan(map: SectionPlanMap, type: SectionType | string): PlanKey {
  return map[type] ?? DEFAULT_SECTION_PLANS[type as SectionType] ?? "starter";
}

export function canUseSection(map: SectionPlanMap, planKey: PlanKey | string | undefined, type: SectionType | string): boolean {
  return planAtLeast(planKey, sectionMinPlan(map, type));
}

/** A flag that also unlocks every section at that tier (used for the "advanced sections" feature). */
export function sectionUnlocked(settings: Record<string, unknown>, planKey: PlanKey | string | undefined, type: SectionType | string): boolean {
  if (!planFeature(settings, planKey, "advancedSections") && planRank(sectionMinPlan(sectionPlanMap(settings), type)) > 0) return false;
  return canUseSection(sectionPlanMap(settings), planKey, type);
}

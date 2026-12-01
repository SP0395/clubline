import { planFeature, sectionUnlocked } from "@/lib/features";
import { SECTION_DEFS } from "@/lib/sections/catalog";
import { TEMPLATE_SEEDS } from "@/lib/templates/catalog";
import type { PlanKey } from "@/lib/types";

/**
 * Catalog entitlements per plan. Counts come from the real template and section
 * catalogs, so adding a design or a block updates every pricing surface.
 * Server-side only — the editor bundle must not pull the whole catalog in.
 */

export interface Entitlement {
  available: number;
  total: number;
}

export interface PlanEntitlements {
  templates: Entitlement;
  sections: Entitlement;
}

export function templateEntitlement(settings: Record<string, unknown>, planKey: PlanKey | string | undefined): Entitlement {
  const premium = planFeature(settings, planKey, "premiumTemplates");
  return {
    available: TEMPLATE_SEEDS.filter((template) => premium || template.tier === "free").length,
    total: TEMPLATE_SEEDS.length,
  };
}

export function sectionEntitlement(settings: Record<string, unknown>, planKey: PlanKey | string | undefined): Entitlement {
  return {
    available: SECTION_DEFS.filter((def) => sectionUnlocked(settings, planKey, def.type)).length,
    total: SECTION_DEFS.length,
  };
}

export function planEntitlements(settings: Record<string, unknown>, planKey: PlanKey | string | undefined): PlanEntitlements {
  return {
    templates: templateEntitlement(settings, planKey),
    sections: sectionEntitlement(settings, planKey),
  };
}

/** Default (unmodified) entitlements — used by marketing and signup, before any admin overrides. */
export function defaultEntitlements(planKey: PlanKey | string | undefined): PlanEntitlements {
  return planEntitlements({}, planKey);
}

import { platformSettings } from "@/lib/db/repo";
import { PLANS, planOverridesFrom, plansWith, planOf } from "@/lib/plans";
import type { PlanDef } from "@/lib/plans";
import type { PlanKey } from "@/lib/types";

/**
 * The plans as the platform currently sells them: the shipped catalog merged
 * with whatever the super admin saved in Admin → Subscription management.
 * Server-side only; client components receive the numbers as props.
 */

export function planCatalog(): Record<PlanKey, PlanDef> {
  return plansWith(planOverridesFrom(platformSettings()));
}

export function catalogPlan(key: PlanKey | string | undefined): PlanDef {
  const catalog = planCatalog();
  const plan = catalog[(key as PlanKey) ?? "starter"];
  return plan ?? PLANS[(key as PlanKey) ?? "starter"] ?? planOf(key);
}

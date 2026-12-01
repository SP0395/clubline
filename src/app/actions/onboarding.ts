"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireTenant } from "@/lib/auth/guards";
import { nowIso } from "@/lib/db";
import { pagesByWebsite, subscriptionFor, updateRecord, websiteByTenant } from "@/lib/db/repo";
import { installStructure, publishPage } from "@/lib/services/site";
import { getTemplateSeed, TEMPLATE_SEEDS } from "@/lib/templates/catalog";
import { audit, notify } from "@/lib/services/audit";
import { planCatalog } from "@/lib/plan-catalog";

const schema = z.object({
  mode: z.enum(["single", "multi"]),
  templateKey: z.string().min(2).max(60),
});

export async function completeOnboardingAction(formData: FormData) {
  const context = await requireTenant("/onboarding");
  const parsed = schema.safeParse({
    mode: String(formData.get("mode") ?? "single"),
    templateKey: String(formData.get("templateKey") ?? "elite-soccer"),
  });
  if (!parsed.success) redirect("/onboarding?error=invalid");

  const { tenant, user } = context;
  const website = websiteByTenant(tenant.id);
  if (!website) redirect("/onboarding?error=website");
  if (pagesByWebsite(website.id).length > 0) redirect("/dashboard");

  const template = getTemplateSeed(parsed.data.templateKey) ?? TEMPLATE_SEEDS[0];
  const subscription = subscriptionFor(tenant.id);

  // A multi-page site on Starter starts an explicit Growth trial, so the
  // premium check runs against the plan the customer will end up on.
  const catalog = planCatalog();
  const effectivePlan =
    parsed.data.mode === "multi" && tenant.planKey === "starter" ? catalog.growth : catalog[tenant.planKey] ?? catalog.starter;
  if (template.tier === "premium" && !effectivePlan.premiumTemplates) {
    redirect(`/onboarding?error=premium&template=${encodeURIComponent(template.key)}`);
  }

  if (parsed.data.mode === "multi" && tenant.planKey === "starter") {
    // A multi-page site cannot fit the starter limit, so start an explicit Growth trial.
    const growth = catalog.growth;
    if (subscription) {
      updateRecord("subscriptions", subscription.id, {
        planKey: "growth",
        status: "trialing",
        pageLimit: growth.pageLimit,
        storageLimitMb: growth.storageMb,
        currentPeriodEnd: new Date(Date.now() + 14 * 864e5).toISOString(),
      });
    }
    updateRecord("tenants", tenant.id, { planKey: "growth" });
    notify({
      tenantId: tenant.id,
      title: "Growth trial started",
      body: `Multi-page sites need Growth. Your 14-day trial includes ${growth.pageLimit} pages.`,
      kind: "billing",
    });
  }

  installStructure({ tenantId: tenant.id, templateKey: template.key, mode: parsed.data.mode });

  // A generated site should open straight away: publish the home page the install just created.
  const created = pagesByWebsite(website.id);
  const home = created.find((page) => page.isHome) ?? created[0];
  if (home) {
    try {
      publishPage(tenant.id, home.id, user);
    } catch {
      // Publishing is best effort here; the customer can still publish from the dashboard.
    }
  }
  await audit({
    tenantId: tenant.id,
    actor: user,
    action: "site.onboarding",
    target: template.name,
    detail: `${parsed.data.mode === "single" ? "Single-page" : "Multi-page"} site created from ${template.key}`,
  });
  await audit({ tenantId: tenant.id, actor: user, action: "template.install", target: template.name, detail: "Installed during onboarding" });
  void nowIso;

  redirect("/dashboard?welcome=1");
}

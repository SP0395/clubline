import {
  listReusableSections,
  listTemplates,
  mediaForTenant,
  pagesByWebsite,
  platformSettings,
  sectionsByPage,
  sportsData,
  websiteByTenant,
} from "@/lib/db/repo";
import { resolveNav, sectionSnapshotFromRow } from "@/lib/services/site";
import { planOf } from "@/lib/plans";
import { planFeature, sectionPlanMap } from "@/lib/features";
import type { EditorBootstrap } from "@/components/editor/types";
import type { PageRow, TenantRow } from "@/lib/types";

/**
 * Everything the visual editor needs, built for one page of one tenant.
 *
 * Shared by `/editor/[pageId]` and `/dashboard/editor` so both entry points open
 * the same editor. Returns null when the tenant has no website, which the
 * callers turn into a redirect to onboarding.
 */
export function buildEditorBootstrap(tenant: TenantRow, page: PageRow): EditorBootstrap | null {
  const website = websiteByTenant(tenant.id);
  if (!website) return null;

  const pages = pagesByWebsite(website.id);
  const plan = planOf(tenant.planKey);
  const settings = platformSettings();

  return {
    page: {
      id: page.id,
      title: page.title,
      slug: page.slug,
      status: page.status,
      isHome: page.isHome,
      seo: page.seo,
      updatedAt: page.updatedAt,
      publishedAt: page.publishedAt,
    },
    disabledSections: (settings.disabledSections as string[]) ?? [],
    sectionPlans: sectionPlanMap(settings),
    sections: sectionsByPage(page.id).map(sectionSnapshotFromRow),
    theme: website.settings.theme,
    branding: website.settings.branding,
    nav: resolveNav(website, pages),
    data: sportsData(tenant.id),
    pages: pages.map((item) => ({ id: item.id, title: item.title, isHome: item.isHome, status: item.status })),
    media: mediaForTenant(tenant.id).map((item) => ({ id: item.id, name: item.name, url: item.url, mime: item.mime })),
    reusable: listReusableSections(tenant.id).map((section) => ({
      id: section.id,
      name: section.name,
      type: section.type,
      content: section.content,
      design: section.design,
      responsive: section.responsive,
    })),
    templates: listTemplates().map((template) => ({
      key: template.key,
      name: template.name,
      sport: template.sport,
      category: template.category,
      tier: template.tier,
      pages: template.pages.length,
      theme: template.theme,
    })),
    tenant: {
      name: tenant.name,
      sport: tenant.sport,
      timezone: tenant.timezone,
      planKey: tenant.planKey,
      planName: plan.name,
      canUseAi: planFeature(settings, tenant.planKey, "ai"),
      subdomain: website.subdomain,
      customDomain: website.customDomain,
      siteStatus: website.status,
    },
  };
}

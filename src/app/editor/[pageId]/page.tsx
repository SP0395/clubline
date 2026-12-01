import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import {
  listReusableSections,
  listTemplates,
  mediaForTenant,
  pageById,
  platformSettings,
  pagesByWebsite,
  sectionsByPage,
  sportsData,
  websiteByTenant,
} from "@/lib/db/repo";
import { resolveNav, sectionSnapshotFromRow } from "@/lib/services/site";
import { planOf } from "@/lib/plans";
import { planFeature, sectionPlanMap } from "@/lib/features";
import { EditorApp } from "@/components/editor/EditorApp";
import type { EditorBootstrap } from "@/components/editor/types";

export const metadata: Metadata = { title: "Visual editor — Clubline" };

export default async function EditorPage({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params;
  const context = await requireTenant(`/editor/${pageId}`);
  const page = pageById(pageId);
  if (!page || page.tenantId !== context.tenantId) notFound();

  const website = websiteByTenant(context.tenantId);
  if (!website) notFound();

  const pages = pagesByWebsite(website.id);
  const data = sportsData(context.tenant.id);
  const plan = planOf(context.tenant.planKey);
  const settings = platformSettings();

  const bootstrap: EditorBootstrap = {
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
    data,
    pages: pages.map((item) => ({ id: item.id, title: item.title, isHome: item.isHome, status: item.status })),
    media: mediaForTenant(context.tenantId).map((item) => ({ id: item.id, name: item.name, url: item.url, mime: item.mime })),
    reusable: listReusableSections(context.tenantId).map((section) => ({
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
      name: context.tenant.name,
      sport: context.tenant.sport,
      timezone: context.tenant.timezone,
      planKey: context.tenant.planKey,
      planName: plan.name,
      canUseAi: planFeature(settings, context.tenant.planKey, "ai"),
      subdomain: website.subdomain,
      customDomain: website.customDomain,
      siteStatus: website.status,
    },
  };

  return <EditorApp bootstrap={bootstrap} />;
}

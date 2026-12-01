import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { pageById, pagesByWebsite, sectionsByPage, sportsData, websiteByTenant } from "@/lib/db/repo";
import { resolveNav, sectionSnapshotFromRow } from "@/lib/services/site";
import { SitePage } from "@/components/site/SiteRenderer";
import type { SiteCtx } from "@/components/site/Sections";

export const metadata: Metadata = { title: "Preview — Clubline", robots: { index: false, follow: false } };

export default async function PreviewPage({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params;
  const context = await requireTenant(`/preview/${pageId}`);
  const page = pageById(pageId);
  if (!page || page.tenantId !== context.tenantId) notFound();
  const website = websiteByTenant(context.tenantId);
  if (!website) notFound();

  const ctx: SiteCtx = {
    tenantName: context.tenant.name,
    sport: context.tenant.sport,
    timezone: context.tenant.timezone,
    data: sportsData(context.tenant.id),
    branding: website.settings.branding,
    theme: website.settings.theme,
    subdomain: website.subdomain,
  };

  return (
    <SitePage
      ctx={ctx}
      sections={sectionsByPage(page.id).map(sectionSnapshotFromRow).filter((section) => section.visible)}
      nav={resolveNav(website, pagesByWebsite(website.id))}
      theme={website.settings.theme}
      footer={website.settings.footer}
      basePath={`/s/${website.subdomain}`}
      planKey={context.tenant.planKey}
      banner={`Editor preview · ${page.status === "published" ? "live page" : "unpublished draft"} · changes save automatically`}
    />
  );
}

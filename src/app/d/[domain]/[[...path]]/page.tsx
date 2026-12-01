import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadSiteByDomain, resolveSitePage } from "@/lib/site/data";
import { PublicSitePage, buildMetadata } from "@/components/site/PublicSitePage";
import { Maintenance } from "@/components/site/Maintenance";
import { platformSettings } from "@/lib/db/repo";

type Params = { domain: string; path?: string[] };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { domain, path } = await params;
  const context = loadSiteByDomain(decodeURIComponent(domain));
  if (!context) return { title: "Website not found" };
  const page = resolveSitePage(context, path ?? []);
  if (!page) return { title: "Page not found" };
  return buildMetadata(context, page);
}

export default async function CustomDomainPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { domain, path } = await params;
  const query = await searchParams;
  const context = loadSiteByDomain(decodeURIComponent(domain));
  if (!context || context.website.domainStatus !== "verified") notFound();
  const settings = platformSettings();
  if (settings.maintenanceMode === true) {
    return <Maintenance name={context.tenant.name} message={String(settings.maintenanceMessage ?? "We are performing scheduled maintenance and will be back shortly.")} />;
  }
  return <PublicSitePage context={context} subdomain={context.website.subdomain} path={path ?? []} searchParams={query} basePath="" />;
}

import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { authContext } from "@/lib/auth/guards";
import { loadSiteBySubdomain, resolveSitePage } from "@/lib/site/data";
import { PublicSitePage, buildMetadata } from "@/components/site/PublicSitePage";
import { Maintenance } from "@/components/site/Maintenance";
import { platformSettings } from "@/lib/db/repo";

type Params = { site: string; path?: string[] };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { site, path } = await params;
  const context = loadSiteBySubdomain(site);
  if (!context) return { title: "Website not found" };
  const page = resolveSitePage(context, path ?? []);
  if (!page) return { title: "Page not found" };
  return buildMetadata(context, page);
}

export default async function PublishedSitePage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { site, path } = await params;
  const query = await searchParams;
  const context = loadSiteBySubdomain(site);
  if (!context) notFound();
  const settings = platformSettings();
  if (settings.maintenanceMode === true) {
    return <Maintenance name={context.tenant.name} message={String(settings.maintenanceMessage ?? "We are performing scheduled maintenance and will be back shortly.")} />;
  }

  // A signed-in owner opening an unpublished page gets their draft preview instead of a 404.
  if (!resolveSitePage(context, path ?? [])) {
    const session = await authContext();
    const home = context.pages.find((page) => page.isHome);
    if (session?.tenant?.id === context.tenant.id && home) redirect(`/preview/${home.id}`);
  }
  return <PublicSitePage context={context} subdomain={context.website.subdomain} path={path ?? []} searchParams={query} />;
}

import { notFound } from "next/navigation";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { SitePage } from "@/components/site/SiteRenderer";
import { SiteIntegrations } from "@/components/site/SiteIntegrations";
import type { SiteCtx } from "@/components/site/Sections";
import { pageContent, resolveSitePage, siteNav, type SiteContext } from "@/lib/site/data";
import { trackView } from "@/lib/services/analytics";
import { planOf } from "@/lib/plans";
import type { PageRow } from "@/lib/types";

function ctxFor(context: SiteContext, subdomain: string): SiteCtx {
  return {
    tenantName: context.tenant.name,
    sport: context.tenant.sport,
    timezone: context.tenant.timezone,
    data: context.data,
    branding: context.website.settings.branding,
    theme: context.website.settings.theme,
    subdomain,
  };
}

export function buildMetadata(context: SiteContext, page: PageRow): Metadata {
  const content = pageContent(context, page);
  const branding = content.branding;
  const title = page.seo.title || `${page.title} | ${context.tenant.name}`;
  const description = page.seo.description || branding.tagline || context.website.name;
  const ogImage = page.seo.ogImage || branding.logoUrl;
  const verification = context.website.settings.integrations?.searchConsole?.trim();
  return {
    title,
    description,
    ...(verification ? { verification: { google: verification } } : {}),
    robots: page.seo.noindex ? { index: false, follow: false } : { index: true, follow: true },
    alternates: { canonical: `/s/${context.website.subdomain}${page.isHome ? "" : `/${page.slug}`}` },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: context.tenant.name,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export async function PublicSitePage({
  context,
  subdomain,
  path,
  searchParams,
  basePath,
}: {
  context: SiteContext;
  subdomain: string;
  path: string[];
  searchParams: Record<string, string | string[] | undefined>;
  basePath?: string;
}) {
  const page = resolveSitePage(context, path);
  if (!page) notFound();

  const content = pageContent(context, page);
  const nav = siteNav(context);
  const plan = planOf(context.tenant.planKey);

  try {
    const referrer = (await headers()).get("referer") ?? "";
    trackView(context.tenant.id, page.id, `/${path.join("/")}`, referrer);
  } catch {
    // Analytics must never break a public page.
  }

  const banner =
    searchParams.registered === "1"
      ? "Thanks — your registration request has been received."
      : searchParams.message === "sent"
        ? "Message sent. The club will reply shortly."
        : typeof searchParams.message === "string"
          ? searchParams.message
          : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    name: context.tenant.name,
    sport: context.tenant.sport,
    url: `/s/${context.website.subdomain}`,
    ...(content.branding.email ? { email: content.branding.email } : {}),
    ...(content.branding.phone ? { telephone: content.branding.phone } : {}),
    ...(content.branding.address ? { address: { "@type": "PostalAddress", streetAddress: content.branding.address } } : {}),
  };

  return (
    <>
      <SiteIntegrations analytics={context.website.settings.analytics} integrations={context.website.settings.integrations ?? { metaPixel: "", searchConsole: "" }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SitePage
        ctx={ctxFor(context, subdomain)}
        sections={content.sections}
        nav={nav}
        theme={content.theme}
        footer={context.website.settings.footer}
        basePath={basePath ?? `/s/${subdomain}`}
        planKey={plan.key}
        banner={banner}
      />
    </>
  );
}

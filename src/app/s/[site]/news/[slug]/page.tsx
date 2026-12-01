import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadSiteBySubdomain, siteNav } from "@/lib/site/data";
import { SiteFooter, SiteHeader } from "@/components/site/SiteRenderer";
import { themeVars } from "@/lib/theme";
import { formatDate } from "@/lib/format";
import { sanitizeHtml, safeImageUrl } from "@/lib/sanitize";
import { planOf } from "@/lib/plans";
import type { SiteCtx } from "@/components/site/Sections";

type Params = { site: string; slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { site, slug } = await params;
  const context = loadSiteBySubdomain(site);
  const item = context?.data.news.find((news) => news.slug === slug && news.status === "published");
  if (!context || !item) return { title: "Article not found" };
  return {
    title: `${item.title} | ${context.tenant.name}`,
    description: item.excerpt,
    openGraph: { title: item.title, description: item.excerpt, type: "article", images: item.imageUrl ? [{ url: item.imageUrl }] : [] },
  };
}

export default async function NewsArticlePage({ params }: { params: Promise<Params> }) {
  const { site, slug } = await params;
  const context = loadSiteBySubdomain(site);
  if (!context) notFound();
  const item = context.data.news.find((news) => news.slug === slug && news.status === "published");
  if (!item) notFound();

  const { tenant, website } = context;
  const ctx: SiteCtx = {
    tenantName: tenant.name,
    sport: tenant.sport,
    timezone: tenant.timezone,
    data: context.data,
    branding: website.settings.branding,
    theme: website.settings.theme,
    subdomain: website.subdomain,
  };
  const nav = siteNav(context);
  const base = `/s/${website.subdomain}`;

  return (
    <div className="site min-h-screen" style={themeVars(website.settings.theme)}>
      <SiteHeader ctx={ctx} nav={nav} basePath={base} planKey={tenant.planKey} />
      <article className="mx-auto max-w-[820px] px-5 py-14">
        <a href={base} className="text-[0.75rem] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--primary)" }}>
          ← Back to {tenant.name}
        </a>
        <p className="mt-6 text-[0.7rem] font-bold uppercase tracking-[0.18em]" style={{ color: "var(--primary)" }}>{item.category}</p>
        <h1 className="mt-3 text-[clamp(2rem,5vw,3.4rem)] font-black leading-[0.96]" style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)" }}>
          {item.title}
        </h1>
        <p className="mt-4 text-[0.8rem]" style={{ color: "var(--muted)" }}>
          {item.author} · {formatDate(item.publishedAt, tenant.timezone)}
        </p>
        {safeImageUrl(item.imageUrl) ? (
          <img src={safeImageUrl(item.imageUrl)} alt={item.title} className="mt-7 w-full rounded-[var(--radius)] object-cover" style={{ maxHeight: 460 }} />
        ) : null}
        <p className="mt-7 text-[1.05rem] font-medium leading-relaxed">{item.excerpt}</p>
        <div className="site-prose mt-5 text-[0.98rem]" dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.body) }} />
        <div className="mt-10 border-t pt-6" style={{ borderColor: "var(--line)" }}>
          <a href={`${base}#registration`} className="site-btn">Join the club</a>
        </div>
      </article>
      <SiteFooter ctx={ctx} nav={nav} basePath={base} footer={website.settings.footer} whiteLabel={planOf(tenant.planKey).whiteLabel} />
    </div>
  );
}

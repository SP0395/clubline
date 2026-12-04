import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site/SiteRenderer";
import type { SiteCtx } from "@/components/site/Sections";
import { getTemplateSeed } from "@/lib/templates/catalog";
import { previewBranding, previewData, previewNav } from "@/lib/templates/preview";
import { themeVars } from "@/lib/theme";
import { formatDate } from "@/lib/format";
import { sanitizeHtml, safeImageUrl } from "@/lib/sanitize";

type Params = { key: string; slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { key, slug } = await params;
  const template = getTemplateSeed(key);
  const item = template ? previewData(template).news.find((news) => news.slug === slug) : undefined;
  if (!template || !item) return { title: "Article not found" };
  return {
    title: `${item.title} | ${template.name}`,
    description: item.excerpt,
    robots: { index: false, follow: false },
  };
}

/**
 * Sample article for a public template preview. The news cards rendered by the
 * preview link here, so a prospective customer can click through the design
 * without a real tenant site existing.
 */
export default async function TemplateNewsArticlePage({ params }: { params: Promise<Params> }) {
  const { key, slug } = await params;
  const template = getTemplateSeed(key);
  if (!template) notFound();

  const data = previewData(template);
  const item = data.news.find((news) => news.slug === slug && news.status === "published");
  if (!item) notFound();

  const ctx: SiteCtx = {
    tenantName: template.name,
    sport: template.sport,
    timezone: "America/Chicago",
    data,
    branding: previewBranding(template),
    theme: template.theme,
    subdomain: template.key,
    siteBase: `/templates/${template.key}`,
  };
  const nav = previewNav(template);
  const base = `/templates/${template.key}`;
  const image = safeImageUrl(item.imageUrl);

  return (
    <div className="site min-h-screen" style={themeVars(template.theme)}>
      <SiteHeader ctx={ctx} nav={nav} basePath={base} planKey="enterprise" />
      <article className="mx-auto max-w-[820px] px-5 py-14">
        <a href={base} className="text-[0.75rem] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--primary)" }}>
          ← Back to {template.name}
        </a>
        <p className="mt-6 text-[0.7rem] font-bold uppercase tracking-[0.18em]" style={{ color: "var(--primary)" }}>{item.category}</p>
        <h1 className="mt-3 text-[clamp(2rem,5vw,3.4rem)] font-black leading-[0.96]" style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)" }}>
          {item.title}
        </h1>
        <p className="mt-4 text-[0.8rem]" style={{ color: "var(--muted)" }}>
          {item.author} · {formatDate(item.publishedAt, ctx.timezone)}
        </p>
        {image ? (
          <img src={image} alt={item.title} className="mt-7 w-full rounded-[var(--radius)] object-cover" style={{ maxHeight: 460 }} />
        ) : null}
        <p className="mt-7 text-[1.05rem] font-medium leading-relaxed">{item.excerpt}</p>
        <div className="site-prose mt-5 text-[0.98rem]" dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.body) }} />
        <div className="mt-10 border-t pt-6" style={{ borderColor: "var(--line)" }}>
          <a href="/signup" className="site-btn">Start free</a>
        </div>
      </article>
      <SiteFooter
        ctx={ctx}
        nav={nav}
        basePath={base}
        footer={{
          about: template.description,
          copyright: `© ${new Date().getFullYear()} ${template.name} · sample template preview`,
        }}
        whiteLabel
      />
    </div>
  );
}

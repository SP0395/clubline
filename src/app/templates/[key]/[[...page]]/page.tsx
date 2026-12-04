import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/site/SiteRenderer";
import type { SiteCtx } from "@/components/site/Sections";
import { getTemplateSeed, TEMPLATE_SEEDS } from "@/lib/templates/catalog";
import { previewBranding, previewData, previewNav, previewSections } from "@/lib/templates/preview";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = { title: "Template preview — Clubline", robots: { index: false, follow: false } };

export async function generateStaticParams() {
  return TEMPLATE_SEEDS.map((template) => ({ key: template.key }));
}

/**
 * Public template preview: what a prospective customer sees when they press
 * "Preview" on a template card in signup. No auth, no tenant data — sample
 * content only, so the full design can be judged before signing up.
 */
export default async function TemplatePreviewPage({ params }: { params: Promise<{ key: string; page?: string[] }> }) {
  const { key, page: pageParts } = await params;
  const template = getTemplateSeed(key);
  if (!template) notFound();

  const slug = (pageParts ?? []).filter(Boolean).join("/");
  const page =
    (slug ? template.pages.find((item) => item.slug === slug) : undefined) ??
    template.pages.find((item) => item.isHome) ??
    template.pages[0];
  if (!page) notFound();

  const ctx: SiteCtx = {
    tenantName: template.name,
    sport: template.sport,
    timezone: "America/Chicago",
    data: previewData(template),
    branding: previewBranding(template),
    theme: template.theme,
    subdomain: template.key,
    siteBase: `/templates/${template.key}`,
  };

  return (
    <div className="min-h-screen bg-ink">
      <div className="border-b border-edge bg-ink-2">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="min-w-0 text-[11px] text-moss">
            <span className="font-semibold text-chalk">{template.name}</span> · {template.sport} ·{" "}
            {template.tier === "premium" ? "Premium" : "Included"} <span className="text-moss/60">· live template preview</span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {template.pages.map((item) => (
              <Link
                key={item.slug}
                href={`/templates/${template.key}${item.isHome ? "" : `/${item.slug}`}`}
                className={`rounded px-2 py-1 text-[10.5px] font-semibold transition ${
                  item.slug === page.slug ? "bg-volt text-ink" : "border border-edge text-moss hover:text-chalk"
                }`}
              >
                {item.title}
              </Link>
            ))}
            <ThemeToggle scope="site" className="ml-1" />
            <Link href="/signup" className="ml-1 rounded bg-volt px-2.5 py-1 text-[10.5px] font-semibold text-ink">
              Start free
            </Link>
          </div>
        </div>
      </div>

      <div className="overflow-hidden">
        <SitePage
          ctx={ctx}
          sections={previewSections(page)}
          nav={previewNav(template)}
          theme={template.theme}
          footer={{
            about: template.description,
            copyright: `© ${new Date().getFullYear()} ${template.name} · sample template preview`,
          }}
          basePath={`/templates/${template.key}`}
          planKey="enterprise"
          banner={`${template.name} · ${page.title}`}
        />
      </div>
    </div>
  );
}

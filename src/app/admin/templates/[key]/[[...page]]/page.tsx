import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { templateByKey } from "@/lib/db/repo";
import { SitePage } from "@/components/site/SiteRenderer";
import type { SiteCtx } from "@/components/site/Sections";
import { previewBranding, previewData, previewNav, previewSections } from "@/lib/templates/preview";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = { title: "Template preview — Clubline", robots: { index: false, follow: false } };

export default async function AdminTemplatePreview({ params }: { params: Promise<{ key: string; page?: string[] }> }) {
  await requireSuperAdmin();
  const { key, page: pageParts } = await params;
  const template = templateByKey(key);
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
    // News cards link to the public sample article, which exists at /templates/<key>/news/<slug>.
    siteBase: `/templates/${template.key}`,
  };

  const tabClass = (active: boolean) =>
    `rounded px-2 py-1 text-[10.5px] font-semibold transition ${
      active ? "bg-volt text-ink" : "border border-edge text-moss hover:text-chalk"
    }`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-edge bg-ink-2 px-3 py-2.5">
        <div className="text-[11.5px] text-moss">
          <span className="font-semibold text-chalk">{template.name}</span> · {template.sport} · {template.tier} · v{template.version} ·{" "}
          {template.pages.length} pages
          <span className="block text-[10px] text-moss/70">Sample content only — this preview never loads a customer&apos;s data.</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {template.pages.map((item) => (
            <Link
              key={item.slug}
              href={`/admin/templates/${template.key}${item.isHome ? "" : `/${item.slug}`}`}
              className={tabClass(item.slug === page.slug)}
            >
              {item.title}
            </Link>
          ))}
          <ThemeToggle scope="site" className="ml-1" />
          <Link href="/admin/templates" className="ml-1 rounded border border-edge px-2 py-1 text-[10.5px] text-moss hover:text-chalk">
            Back to templates
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-edge">
        <SitePage
          ctx={ctx}
          sections={previewSections(page)}
          nav={previewNav(template)}
          theme={template.theme}
          footer={{ about: template.description, copyright: `© ${new Date().getFullYear()} ${template.name} · sample template preview` }}
          basePath={`/admin/templates/${template.key}`}
          planKey="enterprise"
          banner={`Template preview · ${template.name} · ${page.title}`}
        />
      </div>
    </div>
  );
}

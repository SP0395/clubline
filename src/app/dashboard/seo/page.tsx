import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { pagesByWebsite, websiteByTenant } from "@/lib/db/repo";
import { saveSeoAction } from "@/app/actions/site";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader } from "@/components/ui";
import { ImageField } from "@/components/ImageField";

export const metadata = { title: "SEO — Clubline" };

export default async function SeoPage({ searchParams }: { searchParams: Promise<{ page?: string; saved?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const pages = pagesByWebsite(website.id);
  const selected = pages.find((page) => page.id === query.page) ?? pages.find((page) => page.isHome) ?? pages[0];
  const url = `${website.customDomain ?? `${website.subdomain}.clubline.app`}/${selected?.isHome ? "" : selected?.slug ?? ""}`;
  const checks = [
    { label: "Title between 30 and 60 characters", ok: (selected?.seo.title.length ?? 0) >= 30 && (selected?.seo.title.length ?? 0) <= 60 },
    { label: "Description between 70 and 160 characters", ok: (selected?.seo.description.length ?? 0) >= 70 && (selected?.seo.description.length ?? 0) <= 160 },
    { label: "Social share image set", ok: Boolean(selected?.seo.ogImage) },
    { label: "Page is indexable", ok: !selected?.seo.noindex },
  ];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Design" title="SEO" description="Per-page titles, descriptions, social images and indexing. The public site renders these as metadata plus JSON-LD." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">SEO saved.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_1.3fr]">
        <Card title="Pages" padded={false}>
          <ul className="divide-y divide-edge/70">
            {pages.map((page) => (
              <li key={page.id}>
                <Link href={`/dashboard/seo?page=${page.id}`} className={`flex items-center justify-between gap-2 px-4 py-2.5 transition hover:bg-panel/40 ${selected?.id === page.id ? "bg-panel/60" : ""}`}>
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] text-chalk">{page.title}</span>
                    <span className="block truncate font-mono text-[10px] text-moss">/{page.slug}</span>
                  </span>
                  <Badge tone={page.seo.description.length >= 70 ? "live" : "warn"}>{page.seo.description.length >= 70 ? "Ready" : "Needs copy"}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        {selected ? (
          <div className="space-y-4">
            <Card title="Search result preview">
              <div className="rounded-lg border border-edge bg-white p-4">
                <p className="truncate text-[11px] text-[#3c4043]">https://{url}</p>
                <p className="mt-0.5 truncate text-[16px] text-[#1a0dab]">{selected.seo.title || selected.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[12px] text-[#4d5156]">{selected.seo.description || "Add a description so search engines and social cards show the right summary."}</p>
              </div>
              <ul className="mt-3 space-y-1.5">
                {checks.map((check) => (
                  <li key={check.label} className="flex items-center gap-2 text-[11.5px] text-moss">
                    <span className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] ${check.ok ? "bg-mint/20 text-mint" : "bg-amber/20 text-amber"}`}>{check.ok ? "✓" : "!"}</span>
                    {check.label}
                  </li>
                ))}
              </ul>
            </Card>

            <Card title={`Edit SEO — ${selected.title}`}>
              <form action={saveSeoAction} className="space-y-2.5">
                <input type="hidden" name="pageId" value={selected.id} />
                <Field label="Meta title" hint={`${selected.seo.title.length}/60 characters`}>
                  <input name="seoTitle" defaultValue={selected.seo.title} className={inputClass} />
                </Field>
                <Field label="Meta description" hint={`${selected.seo.description.length}/160 characters`}>
                  <textarea name="seoDescription" rows={3} defaultValue={selected.seo.description} className={`${inputClass} resize-y`} />
                </Field>
                <Field label="Social share image" hint="1200×630 works best. Upload a file or paste a URL.">
                  <ImageField name="ogImage" defaultValue={selected.seo.ogImage} />
                </Field>
                <label className="flex items-center gap-2 rounded-md border border-edge bg-panel/30 px-3 py-2 text-[12px] text-moss">
                  <input type="checkbox" name="noindex" defaultChecked={selected.seo.noindex} className="accent-volt" />
                  Hide this page from search engines (noindex)
                </label>
                <button className={`${buttonPrimary} w-full`}>Save SEO</button>
              </form>
            </Card>
          </div>
        ) : null}
      </div>
    </div>
  );
}

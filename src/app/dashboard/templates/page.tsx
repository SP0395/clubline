import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { listTemplates, pagesByWebsite, platformSettings, websiteByTenant } from "@/lib/db/repo";
import { planOf } from "@/lib/plans";
import { planFeature } from "@/lib/features";
import { planEntitlements } from "@/lib/entitlements";
import { saveTemplateAction } from "@/app/actions/site";
import { Badge, buttonPrimary, Card, PageHeader } from "@/components/ui";
import { Confirm } from "@/components/Confirm";

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const templates = listTemplates();
  const plan = planOf(context.tenant.planKey);
  const premiumTemplates = planFeature(platformSettings(), context.tenant.planKey, "premiumTemplates");
  const catalog = planEntitlements(platformSettings(), context.tenant.planKey);
  const pages = pagesByWebsite(website.id);
  const home = pages.find((page) => page.isHome) ?? pages[0];
  const categories = Array.from(new Set(templates.map((template) => template.category)));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Templates"
        title="Switch your site design"
        description="Every template is a full design system — layout, sections, typography and colour — not a recolour. Installing one rebuilds your pages from the template's structure."
      />

      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Template installed. Your homepage now uses the new structure.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <Card title="Current design" subtitle={`Home page template: ${home?.templateKey || "custom"}`}>
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-moss">
          <span className="font-mono text-chalk">{home?.templateKey || "custom"}</span>
          <Badge tone={premiumTemplates ? "live" : "warn"}>
            {plan.name} plan · {catalog.templates.available} of {catalog.templates.total} templates
          </Badge>
          <span>Installing replaces the home page and keeps a publish snapshot you can roll back to.</span>
        </div>
      </Card>

      {categories.map((category) => (
        <section key={category} className="space-y-2">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-moss">{category}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {templates.filter((template) => template.category === category).map((template) => {
              const locked = template.tier === "premium" && !premiumTemplates;
              return (
                <article key={template.id} className="flex flex-col overflow-hidden rounded-xl border border-edge bg-ink-2">
                  <div className="relative h-28" style={{ background: `linear-gradient(135deg, ${template.theme.bg} 0%, ${template.theme.surface} 55%, ${template.theme.primary} 140%)` }}>
                    <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
                      <span className="font-display text-[19px] leading-none" style={{ color: template.theme.text }}>{template.name.split(" ")[0]}</span>
                      <span className="flex gap-1">
                        {[template.theme.primary, template.theme.accent, template.theme.bg].map((color, index) => (
                          <span key={index} className="h-4 w-4 rounded-full border border-black/20" style={{ background: color }} />
                        ))}
                      </span>
                    </div>
                    <span className="absolute left-3 top-3 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em]" style={{ background: template.theme.accent, color: template.theme.bg }}>
                      {template.sport}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-chalk">{template.name}</h3>
                      <Badge tone={template.tier === "premium" ? "warn" : "neutral"}>{template.tier}</Badge>
                    </div>
                    <p className="mt-1 flex-1 text-[11px] leading-relaxed text-moss">{template.description}</p>
                    <p className="mt-2 text-[10px] uppercase tracking-[0.1em] text-moss/70">
                      {template.pages.length} pages · {template.pages.reduce((total, page) => total + page.sections.length, 0)} sections · {template.installs} installs · v{template.version}
                    </p>
                    {locked ? (
                      <>
                        <Link href="/dashboard/subscription" className={`${buttonPrimary} mt-3 justify-center text-[10.5px]`}>
                          Upgrade to install
                        </Link>
                        <p className="mt-1.5 text-[10px] text-amber">Premium template — available on Growth and above.</p>
                      </>
                    ) : (
                      <form action={saveTemplateAction} className="mt-3 flex items-center gap-1.5">
                        <input type="hidden" name="templateKey" value={template.key} />
                        <select name="mode" className="min-w-0 flex-1 rounded border border-edge bg-ink px-2 py-1.5 text-[10.5px] text-moss" defaultValue="replace">
                          <option value="replace">Full site</option>
                          <option value="home-only">Home page only</option>
                        </select>
                        <Confirm
                          message={`Install ${template.name}? This rebuilds your page structure. Published snapshots stay available for rollback.`}
                          className={`${buttonPrimary} text-[10.5px]`}
                          confirmLabel="Install now"
                        >
                          Install
                        </Confirm>
                      </form>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

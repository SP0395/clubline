import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireTenant } from "@/lib/auth/guards";
import { pagesByWebsite, websiteByTenant } from "@/lib/db/repo";
import { TEMPLATE_SEEDS, templateImage } from "@/lib/templates/catalog";
import { completeOnboardingAction } from "@/app/actions/onboarding";
import { buttonPrimary } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Choose your site structure — Clubline" };

const SINGLE_PAGE = ["Hero", "About", "Programs", "Teams", "Coaches", "Schedule", "Gallery", "Sponsors", "Registration", "Contact", "Footer"];
const MULTI_PAGE = ["Home", "About", "Teams", "Programs", "Coaches", "Schedule", "Results", "Standings", "Events", "News", "Gallery", "Sponsors", "Contact"];

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string; template?: string }> }) {
  const context = await requireTenant("/onboarding");
  const { error, template: templateParam } = await searchParams;
  const website = websiteByTenant(context.tenant.id);
  if (website && pagesByWebsite(website.id).length > 0) redirect("/dashboard");
  const templates = TEMPLATE_SEEDS;
  const preferred = templates.find((item) => item.key === templateParam);
  const preferredKey = preferred?.key ?? templates[0].key;

  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-edge">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
            <span className="font-display text-lg">Clubline</span>
          </Link>
          <span className="text-[11px] text-moss">Signed in as {context.user.email}</span>
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-volt">Step 2 of 2 · Website setup</p>
            <h1 className="font-display mt-3 text-[clamp(2.1rem,4vw,3.2rem)] leading-[0.92]">
              Let&apos;s build {context.tenant.name}.
            </h1>
            <p className="mt-3 max-w-[600px] text-[13px] leading-relaxed text-moss">
              Choose how your site is structured, then pick a design. Everything can be changed later in the visual editor.
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-ink-2 px-3 py-2 text-[11px] text-moss">
            <span className="font-semibold text-chalk">{PLANS[context.tenant.planKey].name}</span> plan · {website?.subdomain}.clubline.app
          </div>
        </div>

        {error ? (
          <p className="mt-6 rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">
            {error === "premium"
              ? "That template is Premium. Choose a multi-page site (starts a Growth trial) or pick a basic template."
              : "Something was missing — choose a structure and a template, then try again."}
          </p>
        ) : null}

        <form action={completeOnboardingAction} className="mt-8 space-y-8">
          <section>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.16em] text-moss">1. Website structure</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label className="group cursor-pointer">
                <input type="radio" name="mode" value="single" defaultChecked className="peer sr-only" />
                <div className="h-full rounded-xl border border-edge bg-ink-2 p-5 transition peer-checked:border-volt peer-checked:bg-volt/[0.04]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-panel text-volt"><Icon name="layout" size={16} /></span>
                  <h3 className="mt-4 text-[15px] font-semibold">Single-page website</h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-moss">
                    One scrolling homepage with anchored navigation. Ideal for a fast, mobile-first launch.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {SINGLE_PAGE.map((item) => (
                      <span key={item} className="rounded border border-edge/70 px-1.5 py-0.5 text-[9px] text-moss">{item}</span>
                    ))}
                  </div>
                </div>
              </label>

              <label className="group cursor-pointer">
                <input type="radio" name="mode" value="multi" className="peer sr-only" />
                <div className="h-full rounded-xl border border-edge bg-ink-2 p-5 transition peer-checked:border-volt peer-checked:bg-volt/[0.04]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-panel text-volt"><Icon name="layers" size={16} /></span>
                  <h3 className="mt-4 text-[15px] font-semibold">Multi-page website</h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-moss">
                    Separate pages, dropdown navigation, per-page SEO and room to grow. Multi-page needs Growth — on Starter this starts a 14-day Growth trial.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {MULTI_PAGE.map((item) => (
                      <span key={item} className="rounded border border-edge/70 px-1.5 py-0.5 text-[9px] text-moss">{item}</span>
                    ))}
                  </div>
                </div>
              </label>
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-[13px] font-bold uppercase tracking-[0.16em] text-moss">2. Choose a template</h2>
              <p className="text-[11px] text-moss">
                {preferred ? <>Template from signup: <span className="text-chalk">{preferred.name}</span> · </> : null}
                Every template is fully editable, with all of its sections included.
              </p>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((template) => (
                <label key={template.key} className="cursor-pointer">
                  <input type="radio" name="templateKey" value={template.key} defaultChecked={template.key === preferredKey} className="peer sr-only" />
                  <div className="h-full overflow-hidden rounded-xl border border-edge bg-ink-2 transition peer-checked:border-volt peer-checked:ring-1 peer-checked:ring-volt/40">
                    <div className="relative h-[104px] overflow-hidden" style={{ background: template.theme.bg }}>
                      <img
                        src={templateImage(template.key)}
                        alt={`${template.sport} template preview`}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div
                        aria-hidden
                        className="absolute inset-0"
                        style={{ background: `linear-gradient(150deg, ${template.theme.bg}f5 4%, ${template.theme.bg}cc 55%, ${template.theme.bg}77 100%)` }}
                      />
                      <div className="absolute inset-0 p-3" style={{ color: template.theme.text }}>
                        <p className="text-[6px] uppercase tracking-[0.2em]" style={{ color: template.theme.primary }}>{template.sport}</p>
                        <p className="mt-1 max-w-[80%] text-[13px] font-black uppercase leading-[0.9]">
                          {template.pages[0]?.sections.find((section) => section.type === "hero")?.content?.headline as string ?? template.name}
                        </p>
                        <div className="mt-2 flex gap-1">
                          <span className="rounded-sm px-1.5 py-0.5 text-[6px] font-bold" style={{ background: template.theme.primary, color: template.theme.bg }}>JOIN</span>
                          <span className="rounded-sm border px-1.5 py-0.5 text-[6px]" style={{ borderColor: template.theme.line }}>SCHEDULE</span>
                        </div>
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[12px] font-semibold">{template.name}</p>
                        {template.tier === "premium" ? (
                          <span className="shrink-0 rounded-full border border-amber/40 px-1.5 py-0.5 text-[8px] uppercase text-amber">Premium</span>
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-moss">{template.description}</p>
                      <a
                        href={`/templates/${template.key}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-moss transition hover:text-volt"
                      >
                        Preview ↗
                      </a>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge bg-ink-2 p-4">
            <p className="max-w-[560px] text-[11px] leading-relaxed text-moss">
              We will generate your pages and sections now. Nothing is public until you press <span className="font-semibold text-chalk">Publish</span> in the editor.
            </p>
            <button type="submit" className={`${buttonPrimary} px-5 py-2.5`}>
              Generate my website <Icon name="arrow" size={14} />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readSession } from "@/lib/auth/session";
import { SignupForm, type TemplateOption } from "./SignupForm";
import { TEMPLATE_SEEDS, templateImage, type TemplateSeed } from "@/lib/templates/catalog";
import { defaultEntitlements } from "@/lib/entitlements";
import { PLAN_ORDER, pageLabel } from "@/lib/plans";
import { planCatalog } from "@/lib/plan-catalog";
import type { PlanKey } from "@/lib/types";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Start free — Clubline" };

function heroImage(template: TemplateSeed): string {
  return templateImage(template.key);
}

function templateOptions(): TemplateOption[] {
  return TEMPLATE_SEEDS.map((template) => ({
    key: template.key,
    name: template.name,
    sport: template.sport,
    tier: template.tier,
    description: template.description,
    headline:
      (template.pages[0]?.sections.find((section) => section.type === "hero")?.content?.headline as string | undefined) ?? template.name,
    image: heroImage(template),
    theme: {
      bg: template.theme.bg,
      surface: template.theme.surface,
      text: template.theme.text,
      primary: template.theme.primary,
      line: template.theme.line,
    },
  }));
}

function planOptions() {
  const catalog = planCatalog();
  return PLAN_ORDER.map((key) => {
    const plan = catalog[key];
    return {
      key,
      name: plan.name,
      priceCents: plan.priceCents,
      pageLimit: plan.pageLimit,
      pageLabel: pageLabel(plan),
      seats: plan.seats,
      storageMb: plan.storageMb,
      premiumTemplates: plan.premiumTemplates,
    };
  });
}

function planEntitlements(): Record<PlanKey, { templates: number; sections: number }> {
  return Object.fromEntries(
    PLAN_ORDER.map((key) => {
      const catalog = defaultEntitlements(key);
      return [key, { templates: catalog.templates.available, sections: catalog.sections.available }];
    }),
  ) as Record<PlanKey, { templates: number; sections: number }>;
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ plan?: string; template?: string }> }) {
  const session = await readSession();
  if (session) redirect(session.user.role === "super_admin" ? "/admin" : "/dashboard");

  // The landing page hands over the plan or template a visitor already picked,
  // so the wizard opens on that choice instead of the default.
  const { plan: planParam, template: templateParam } = await searchParams;
  const plans = planOptions();
  const initialPlanKey = plans.find((item) => item.key === planParam)?.key;
  const initialTemplateKey = TEMPLATE_SEEDS.find((item) => item.key === templateParam)?.key;

  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-edge">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
            <span className="font-display text-lg">Clubline</span>
          </Link>
          <Link href="/login" className="text-[12px] font-semibold text-moss transition hover:text-chalk">
            Already have an account? Sign in
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 lg:grid-cols-[1fr_540px] lg:py-16">
        <div>
          <p className="eyebrow text-volt">Start free · 14-day trial</p>
          <h1 className="font-display mt-3 max-w-[560px] text-[clamp(2.4rem,5vw,3.9rem)] leading-[0.9]">
            Your club website, live this afternoon.
          </h1>
          <p className="mt-4 max-w-[520px] text-[14px] leading-relaxed text-moss">
            Pick a plan, a sport-specific template and your card details in one go. Then choose a one-page or multi-page structure and we build it — no code, no designer, no plugin updates.
          </p>

          <figure className="mt-7 overflow-hidden rounded-xl border border-edge bg-ink-2">
            <div className="relative">
              <img
                src="/images/hero-action.jpg"
                alt="A match in progress at a club that runs its website on Clubline"
                className="h-[190px] w-full object-cover sm:h-[220px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
              <figcaption className="absolute inset-x-4 bottom-3 flex flex-wrap items-end justify-between gap-2">
                <span className="max-w-[300px] text-[11.5px] leading-snug text-chalk">
                  Every design is a real sports site — preview it full size before you pick one.
                </span>
                <Link
                  href="/templates/elite-soccer"
                  target="_blank"
                  className="rounded border border-chalk/30 bg-ink/60 px-2.5 py-1 text-[10.5px] font-semibold text-chalk backdrop-blur transition hover:border-volt hover:text-volt"
                >
                  See a live template ↗
                </Link>
              </figcaption>
            </div>
          </figure>

          <div className="mt-8 grid gap-2 sm:grid-cols-2">
            {[
              { icon: "monitor" as const, title: "Visual editor", copy: "Drag, drop, undo and autosave on a real canvas." },
              { icon: "bolt" as const, title: "Live sports data", copy: "Schedules, results and tables update everywhere at once." },
              { icon: "layout" as const, title: `${TEMPLATE_SEEDS.length} templates`, copy: "Distinct designs for clubs, academies, leagues and events." },
              { icon: "shield" as const, title: "Tenant isolation", copy: "Your data is never visible to another organization." },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-edge bg-ink-2 p-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-panel text-volt">
                  <Icon name={item.icon} size={15} />
                </span>
                <p className="mt-3 text-[13px] font-semibold">{item.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-moss">{item.copy}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-xl border border-edge bg-ink-2 p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">Included on every plan</p>
            <ul className="mt-3 grid gap-1.5 text-[11.5px] text-moss sm:grid-cols-2">
              <li>· Visual editor with autosave</li>
              <li>· Schedules, rosters and results</li>
              <li>· Registration forms</li>
              <li>· 14-day trial, cancel any time</li>
            </ul>
          </div>
        </div>

        <div className="rounded-2xl border border-edge bg-ink-2 p-6">
          <h2 className="font-display text-xl">Create your account</h2>
          <p className="mt-1 text-[12px] text-moss">Account, plan, template and card now — site structure next.</p>
          <div className="mt-5">
            <SignupForm
              templates={templateOptions()}
              plans={plans}
              planCatalog={planEntitlements()}
              initialPlanKey={initialPlanKey}
              initialTemplateKey={initialTemplateKey}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

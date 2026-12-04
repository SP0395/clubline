import Link from "next/link";
import type { Metadata } from "next";
import { TEMPLATE_SEEDS, templateImage } from "@/lib/templates/catalog";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Browse every Clubline sports website template. Each one ships with its own palette, type scale and section mix — open a full-size preview before you pick.",
};

// Templates that also have a seeded demo tenant, so the card can link to a live site.
const DEMO_SITES: Record<string, string> = {
  "elite-soccer": "lakeside-united",
  "basketball-academy": "summit-hoops",
  "baseball-organization": "pine-valley",
  "training-facility": "metro-elite",
  "tournament-organizer": "gulf-coast-classic",
};

export default function TemplatesIndexPage() {
  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-edge">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
            <span className="font-display text-lg">Clubline</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden text-[12px] font-semibold text-chalk sm:block">Templates</span>
            <ThemeToggle />
            <Link href="/login" className="text-[12px] font-semibold text-moss transition hover:text-chalk">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-md bg-volt px-3.5 py-2 text-[13px] font-bold text-ink transition hover:brightness-110"
            >
              Start free
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1240px] px-5 py-14 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[620px]">
            <p className="eyebrow text-volt">Template library</p>
            <h1 className="font-display mt-3 text-[clamp(2.1rem,4.6vw,3.4rem)] leading-[0.9]">
              {TEMPLATE_SEEDS.length} sports.<br />
              {TEMPLATE_SEEDS.length} design languages.
            </h1>
          </div>
          <p className="max-w-[330px] text-[13px] leading-relaxed text-moss lg:pb-1">
            Each template ships with its own palette, type scale, hero treatment and section mix — not a colour swap of the same page.
            Open any of them full size, no account needed.
          </p>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATE_SEEDS.map((template) => {
            const demo = DEMO_SITES[template.key];
            return (
              <div
                key={template.key}
                className="group overflow-hidden rounded-xl border border-edge bg-ink transition duration-300 hover:-translate-y-1 hover:border-volt/40 hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,0.9)]"
              >
                <div className="relative h-[152px] overflow-hidden border-b border-edge" style={{ background: template.theme.surface }}>
                  <img
                    src={templateImage(template.key)}
                    alt={`${template.sport} website template preview`}
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{ background: `linear-gradient(150deg, ${template.theme.bg}f5 6%, ${template.theme.bg}cc 52%, ${template.theme.bg}66 100%)` }}
                  />
                  <div className="relative flex h-full flex-col p-3">
                    <p className="text-[6px] uppercase tracking-[0.18em]" style={{ color: template.theme.primary }}>{template.sport}</p>
                    <p
                      className="mt-1.5 max-w-[88%] text-[13px] font-black uppercase leading-[0.9]"
                      style={{ color: template.theme.text, fontFamily: template.theme.headingFont === "serif" ? "Georgia, serif" : "var(--font-display)" }}
                    >
                      {(template.pages[0]?.sections.find((section) => section.type === "hero")?.content?.headline as string) ?? template.name}
                    </p>
                    <div className="mt-auto flex gap-1">
                      <span className="rounded px-1.5 py-0.5 text-[6px] font-bold" style={{ background: template.theme.primary, color: template.theme.bg }}>JOIN</span>
                      <span className="rounded border px-1.5 py-0.5 text-[6px]" style={{ borderColor: template.theme.line, color: template.theme.text }}>SCHEDULE</span>
                    </div>
                  </div>
                  <Link
                    href={`/templates/${template.key}`}
                    className="absolute right-2 top-2 rounded border border-white/25 bg-black/55 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-white/90 backdrop-blur transition hover:border-volt hover:text-volt"
                  >
                    Preview ↗
                  </Link>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-semibold leading-tight text-chalk">{template.name}</p>
                    <span
                      className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[8px] uppercase tracking-[0.08em] ${
                        template.tier === "premium" ? "border-amber/40 text-amber" : "border-edge text-moss"
                      }`}
                    >
                      {template.tier}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-moss">{template.description}</p>
                  <p className="mt-2.5 text-[10px] text-moss/80">{template.category} · {template.pages.length} pages</p>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-edge/70 pt-2.5">
                    {demo ? (
                      <a href={`/s/${demo}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-moss transition hover:text-chalk">
                        Live demo <Icon name="external" size={10} />
                      </a>
                    ) : (
                      <span className="text-[10px] text-moss/60">Template preview</span>
                    )}
                    <Link
                      href={`/signup?template=${template.key}`}
                      className="inline-flex items-center gap-1 rounded-md border border-volt/40 bg-volt/10 px-2 py-1 text-[10px] font-bold text-volt transition hover:bg-volt hover:text-ink"
                    >
                      Use it <Icon name="arrow" size={10} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-edge">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-5 py-5 text-[11px] text-moss">
          <span>Every template is fully editable in the visual editor.</span>
          <Link href="/signup" className="font-semibold text-volt transition hover:underline">
            Start free →
          </Link>
        </div>
      </footer>
    </div>
  );
}

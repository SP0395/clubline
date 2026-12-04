import Link from "next/link";
import { TEMPLATE_SEEDS, templateImage } from "@/lib/templates/catalog";
import { PLAN_ORDER, pageLabel } from "@/lib/plans";
import { planCatalog } from "@/lib/plan-catalog";
import { LandingMotion } from "@/components/landing/LandingMotion";
import { AnimatedPricing } from "@/components/landing/AnimatedPricing";
import { defaultEntitlements } from "@/lib/entitlements";
import { tenantsCount, pagesCount, listTenants } from "@/lib/db/repo";
import { SECTION_DEFS } from "@/lib/sections/catalog";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

const DEMO_SITES: Record<string, string> = {
  "elite-soccer": "lakeside-united",
  "basketball-academy": "summit-hoops",
  "baseball-organization": "pine-valley",
  "training-facility": "metro-elite",
  "tournament-organizer": "gulf-coast-classic",
};

const FEATURES = [
  { icon: "monitor" as const, title: "A real visual editor", copy: "Three panels, drag-and-drop sections, inline text editing, device previews, undo/redo and autosave." },
  { icon: "bolt" as const, title: "Sports data that stays in sync", copy: "Update one game result and every schedule, scoreboard, ticker and standings block updates with it." },
  { icon: "layout" as const, title: "Distinct sports templates", copy: "Different layouts and type systems for soccer, basketball, football, baseball, hockey, tennis, volleyball, training and events." },
  { icon: "shield" as const, title: "Isolated by tenant", copy: "Every query is scoped to the signed-in organization. Platform staff access is explicit, audited impersonation." },
  { icon: "publish" as const, title: "Publishing built in", copy: "Versioned page snapshots, XML sitemaps, robots.txt, Open Graph, structured data and custom domains." },
  { icon: "credit" as const, title: "Plans and limits", copy: "Starter, Growth, Pro and Enterprise with page, storage and feature limits the platform admin can change." },
];

const MODULES = [
  "Team directory",
  "Player profiles",
  "Coach profiles",
  "Game schedule",
  "Live scoreboard",
  "Match results",
  "League standings",
  "Tournament brackets",
  "Upcoming events",
  "Training programs",
  "Membership plans",
  "Registration forms",
  "Sponsor logos",
  "News and articles",
  "Photo gallery",
  "Video highlights",
];

const SHOTS = [
  { src: "/images/landing-soccer.jpg", label: "Lakeside United", detail: "Soccer · Pro plan", meta: "Austin, TX" },
  { src: "/images/landing-basketball.jpg", label: "Summit Hoops", detail: "Basketball · Growth", meta: "Denver, CO" },
  { src: "/images/landing-baseball.jpg", label: "Pine Valley LL", detail: "Baseball · Starter", meta: "Pine Valley, CA" },
];

const SPORTS = ["Soccer", "Basketball", "Football", "Baseball", "Hockey", "Tennis", "Volleyball", "Training", "Tournaments", "Leagues"];

export default function LandingPage() {
  const tenants = tenantsCount();
  const pages = pagesCount();
  const demos = listTenants().filter((tenant) => tenant.status === "active");

  return (
    <div className="min-h-screen bg-ink">
      <LandingMotion />
      <header className="sticky top-0 z-50 border-b border-edge/80 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-5">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink shadow-[0_0_24px_-4px_rgba(198,255,61,0.6)]">C</span>
            <span className="font-display text-lg leading-none">Clubline</span>
            <span className="hidden rounded-full border border-edge px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-moss sm:block">Sports websites</span>
          </Link>
          <nav className="hidden items-center gap-1 rounded-full border border-edge/70 bg-panel/40 p-1 text-[12.5px] text-moss backdrop-blur md:flex">
            {[
              { label: "Platform", href: "#platform" },
              { label: "Editor", href: "#editor" },
              { label: "Templates", href: "#templates" },
              { label: "Pricing", href: "#pricing" },
            ].map((item) => (
              <a key={item.href} href={item.href} className="rounded-full px-3.5 py-1.5 transition hover:bg-panel hover:text-chalk">
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="hidden text-[13px] font-semibold text-moss transition hover:text-chalk sm:block">Sign in</Link>
            <Link href="/signup" className="inline-flex items-center gap-1.5 rounded-md bg-volt px-3.5 py-2 text-[13px] font-bold text-ink transition hover:brightness-110">
              Sign up <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-edge">
        <div aria-hidden className="pointer-events-none absolute inset-0 spotlight" />
        <div aria-hidden className="pointer-events-none absolute inset-0 hero-grid opacity-70" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:pb-24 lg:pt-20">
          <div>
            <div data-hero className="inline-flex items-center gap-2 rounded-full border border-edge bg-panel/60 py-1 pl-1 pr-3 backdrop-blur">
              <span className="rounded-full bg-volt/15 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-volt">New</span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-moss">Click-to-edit every section</span>
            </div>
            <h1 data-hero className="font-display mt-7 text-[clamp(2.9rem,6.6vw,5.2rem)] leading-[0.85] tracking-[-0.03em]">
              Run the club.
              <br />
              The site runs
              <br />
              <span className="text-volt">itself.</span>
            </h1>
            <p data-hero className="mt-7 max-w-[512px] text-[15px] leading-relaxed text-moss sm:text-[16px]">
              Clubline is a white-label platform for clubs, academies, leagues and tournaments. Publish a sports website with drag-and-drop editing and data that updates everywhere at once.
            </p>
            <div data-hero className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="group inline-flex items-center gap-2 rounded-md bg-volt px-5 py-3 text-sm font-bold text-ink shadow-[0_12px_32px_-14px_rgba(198,255,61,0.8)] transition hover:brightness-110">
                Start building free <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
              </Link>
              <a href="/s/lakeside-united" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-edge bg-panel/40 px-5 py-3 text-sm font-semibold text-chalk backdrop-blur transition hover:border-moss/70 hover:bg-panel">
                See a live club <Icon name="external" size={13} />
              </a>
            </div>
            <ul data-hero className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-moss">
              {["14-day trial", "Card at signup, nothing charged", "Plans from $19/mo"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <Icon name="check" size={11} className="text-volt" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative lg:pl-2" data-hero>
            <div aria-hidden className="absolute -inset-8 rounded-[40px] bg-volt/[0.06] blur-3xl" />
            <div className="relative overflow-hidden rounded-2xl border border-edge bg-ink-2 shadow-[0_60px_120px_-45px_rgba(0,0,0,0.95)] ring-1 ring-white/[0.04]">
              <div className="flex items-center gap-3 border-b border-edge bg-panel/50 px-3 py-2.5">
                <span className="flex gap-1.5">
                  {["#2c3a34", "#2c3a34", "#2c3a34"].map((color, index) => <span key={index} className="h-2 w-2 rounded-full" style={{ background: color }} />)}
                </span>
                <span className="mx-auto flex items-center gap-1.5 rounded-md border border-edge bg-ink px-2.5 py-1 text-[10px] text-moss">
                  <Icon name="lock" size={9} /> lakesideunited.com
                </span>
                <span className="flex items-center gap-1.5 rounded-md bg-mint/15 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-mint">
                  <span className="h-1 w-1 rounded-full bg-mint" /> Live
                </span>
              </div>
              <div className="grid grid-cols-[60px_1fr] sm:grid-cols-[74px_1fr_88px]">
                <div className="border-r border-edge bg-panel/25 p-2">
                  <p className="mb-1.5 px-0.5 text-[7.5px] uppercase tracking-[0.14em] text-moss/70">Sections</p>
                  {["Hero", "Ticker", "Score", "Schedule", "Table", "Squad", "News"].map((label, index) => (
                    <div
                      key={label}
                      className={`mb-1 flex items-center gap-1 rounded-md px-1.5 py-1.5 text-[8.5px] ${
                        index === 0 ? "bg-volt/15 text-volt ring-1 ring-volt/40" : "text-moss"
                      }`}
                    >
                      <span className="text-[7px] opacity-50">⠿</span> {label}
                    </div>
                  ))}
                </div>
                <div className="bg-[#080a09] p-2.5 sm:p-3">
                  <div className="relative overflow-hidden rounded-lg border border-[#26302a]">
                    <div className="relative">
                      <img src="/images/landing-soccer.jpg" alt="Club website hero with match photography" className="h-[136px] w-full object-cover sm:h-[166px]" />
                      <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/60 to-black/15" />
                      <div className="absolute inset-0 p-3">
                        <p className="text-[7px] uppercase tracking-[0.2em] text-[#d7ff3e]">Lakeside United · Austin, TX</p>
                        <p className="mt-1.5 max-w-[72%] text-[19px] font-black uppercase leading-[0.84] text-white sm:text-[22px]">
                          Built for<br />the badge.
                        </p>
                        <div className="mt-2.5 flex gap-1.5">
                          <span className="rounded bg-[#d7ff3e] px-2 py-1 text-[7px] font-bold text-[#07090c]">Join the club</span>
                          <span className="rounded border border-white/25 px-2 py-1 text-[7px] text-white">Fixtures</span>
                        </div>
                      </div>
                      <span aria-hidden className="pointer-events-none absolute inset-1 rounded border border-[#d7ff3e]/60" />
                      <span className="absolute left-1 top-0 rounded-b bg-[#d7ff3e] px-1.5 py-0.5 text-[6.5px] font-bold uppercase tracking-[0.1em] text-[#07090c]">Hero</span>
                    </div>
                    <div className="grid grid-cols-2 border-t border-[#26302a] bg-[#0c110f]">
                      {[
                        { kicker: "Next fixture", match: "vs Docklands City", time: "Sat · 7:00 PM" },
                        { kicker: "Following", match: "at St. Anne's", time: "Dec 5 · 3:00 PM" },
                      ].map((row, index) => (
                        <div key={row.match} className={`p-2 ${index === 0 ? "border-r border-[#26302a]" : ""}`}>
                          <p className="text-[6.5px] uppercase tracking-[0.14em] text-[#9aa69a]">{row.kicker}</p>
                          <p className="mt-0.5 text-[8.5px] text-white">{row.match}</p>
                          <p className="text-[7px] text-[#9aa69a]">{row.time}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between rounded-md border border-edge/70 bg-panel/40 px-2 py-1.5">
                    <span className="text-[8px] text-moss">Click any text to edit it</span>
                    <span className="text-[8px] font-semibold text-volt">Autosaved</span>
                  </div>
                </div>
                <div className="hidden border-l border-edge bg-panel/25 p-2 sm:block">
                  <p className="text-[7.5px] uppercase tracking-[0.14em] text-moss/70">Inspector</p>
                  <div className="mt-1.5 space-y-1">
                    <div className="h-3.5 rounded border border-edge/70" />
                    <div className="h-3.5 rounded border border-edge/70" />
                  </div>
                  <p className="mt-2.5 text-[7.5px] uppercase tracking-[0.14em] text-moss/70">Palette</p>
                  <div className="mt-1 grid grid-cols-3 gap-1">
                    {["#d7ff3e", "#22d3a5", "#0a0c0b", "#131715", "#f4f7ef", "#9aa69a"].map((color) => (
                      <span key={color} className="h-3.5 rounded-sm border border-white/10" style={{ background: color }} />
                    ))}
                  </div>
                  <p className="mt-2.5 text-[7.5px] uppercase tracking-[0.14em] text-moss/70">Device</p>
                  <div className="mt-1 flex gap-1">
                    {(["desktop", "tablet", "mobile"] as const).map((device, index) => (
                      <span key={device} className={`rounded border p-1 ${index === 0 ? "border-volt/50 text-volt" : "border-edge text-moss"}`}>
                        <Icon name={device} size={9} />
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 space-y-1"><div className="h-1 rounded bg-edge" /><div className="h-1 w-2/3 rounded bg-edge" /></div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 left-3 hidden items-center gap-2.5 rounded-xl border border-edge bg-panel px-3.5 py-2.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mint/15 text-mint"><Icon name="check" size={11} /></span>
              <div>
                <p className="text-[11px] font-semibold leading-tight">Result published</p>
                <p className="text-[9.5px] text-moss">Schedule, table and ticker updated</p>
              </div>
            </div>
            <div className="absolute -right-2 top-8 hidden rounded-lg border border-volt/40 bg-ink px-2.5 py-1.5 text-[9.5px] font-semibold text-volt shadow-xl lg:block">
              Edit on canvas ✎
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-edge bg-ink-2/60">
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 px-5 sm:grid-cols-4">
          {[
            { label: "Workspaces", value: tenants },
            { label: "Pages", value: pages },
            { label: "Templates", value: TEMPLATE_SEEDS.length },
            { label: "Section types", value: SECTION_DEFS.length },
          ]
            .filter((stat) => stat.value > 0)
            .map((stat, index) => (
            <div
              key={stat.label}
              className={`px-2 py-6 sm:px-6 ${
                ["", "border-l border-edge", "border-t border-edge sm:border-t-0 sm:border-l", "border-t border-l border-edge sm:border-t-0"][index]
              }`}
            >
              <p className="font-display text-[26px] leading-none text-chalk" data-count={stat.value}>{stat.value}</p>
              <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-moss">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="overflow-hidden border-b border-edge bg-volt py-2.5 text-ink">
        <div className="marquee">
          {[0, 1].map((copy) => (
            <span key={copy} className="flex">
              {SPORTS.map((sport) => (
                <span key={`${copy}-${sport}`} className="mx-4 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em]">
                  {sport} <span className="text-ink/35">◆</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section id="platform" className="relative mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 lg:py-28">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr] lg:items-end" data-reveal>
          <div>
            <p className="eyebrow text-volt">The product</p>
            <h2 className="font-display mt-3 max-w-[620px] text-[clamp(2.1rem,4.6vw,3.5rem)] leading-[0.9]">Generic builders look good.<br />Club platforms look dated.</h2>
          </div>
          <p className="text-[14px] leading-relaxed text-moss lg:pb-2">
            Clubline is both: a design-first editor and a real sports content platform, with a separate console for the people running the SaaS.
          </p>
        </div>

        <div className="mt-11 grid gap-3 md:grid-cols-2 lg:grid-cols-3" data-stagger>
          {FEATURES.map((feature, index) => (
            <article key={feature.title} className="group relative overflow-hidden rounded-2xl border border-edge bg-gradient-to-b from-panel/60 to-ink p-6 transition duration-300 hover:border-volt/40 hover:from-panel">
              <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-volt/10 opacity-0 blur-2xl transition duration-500 group-hover:opacity-100" />
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-ink text-volt transition group-hover:border-volt/40">
                  <Icon name={feature.icon} size={16} />
                </span>
                <span className="font-display text-[11px] tabular-nums text-moss/40">{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-5 text-[15px] font-semibold text-chalk">{feature.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-moss">{feature.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-edge bg-ink-2">
        <div className="mx-auto max-w-[1240px] px-5 py-16 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.86fr_1.14fr] lg:items-center">
            <div data-reveal>
              <p className="eyebrow text-volt">Proof, not mockups</p>
              <h2 className="font-display mt-3 text-[clamp(2rem,4.2vw,3.2rem)] leading-[0.9]">Real clubs.<br />Real seasons.<br />Real websites.</h2>
              <p className="mt-5 max-w-[420px] text-[14px] leading-relaxed text-moss">
                Soccer, basketball and baseball organizations run their public presence on Clubline. Every demo below is a live site built in the same editor your club gets.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {["Night fixtures", "Indoor courts", "Travel teams", "Tournaments", "Academies"].map((tag) => (
                  <span key={tag} className="rounded-full border border-edge bg-ink px-3 py-1.5 text-[11px] text-moss">{tag}</span>
                ))}
              </div>
              <a href="/s/lakeside-united" target="_blank" rel="noreferrer" className="group mt-7 inline-flex items-center gap-2 rounded-md border border-edge bg-panel/40 px-4 py-2.5 text-[12px] font-bold text-chalk transition hover:border-volt/50">
                Open a live club site <Icon name="external" size={12} className="text-volt transition group-hover:translate-x-0.5" />
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[1.18fr_0.82fr]" data-stagger>
              <figure className="group relative col-span-2 overflow-hidden rounded-xl border border-edge sm:col-span-1 sm:row-span-2">
                <img src={SHOTS[0].src} alt={`${SHOTS[0].label} club website photography`} className="h-[190px] w-full object-cover transition duration-700 group-hover:scale-105 sm:h-full sm:min-h-[318px]" />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2 py-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-mint backdrop-blur">
                  <span className="h-1 w-1 rounded-full bg-mint" /> Live
                </span>
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3.5 pb-3 pt-10">
                  <p className="text-[13px] font-semibold text-white">{SHOTS[0].label}</p>
                  <p className="text-[10px] text-white/60">{SHOTS[0].detail} · {SHOTS[0].meta}</p>
                </figcaption>
              </figure>
              {SHOTS.slice(1).map((shot) => (
                <figure key={shot.src} className="group relative overflow-hidden rounded-xl border border-edge">
                  <img src={shot.src} alt={`${shot.label} club website photography`} className="h-[128px] w-full object-cover transition duration-700 group-hover:scale-105 sm:h-[152px]" loading="lazy" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent px-3 pb-2.5 pt-8">
                    <p className="text-[11px] font-semibold text-white">{shot.label}</p>
                    <p className="text-[9px] text-white/60">{shot.detail}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="editor" className="scroll-mt-24 border-b border-edge bg-ink-2">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-20 lg:grid-cols-[0.86fr_1.14fr] lg:items-center lg:py-24">
          <div data-reveal>
            <p className="eyebrow text-volt">The editor</p>
            <h2 className="font-display mt-3 text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.9]">Three panels.<br />Zero code.</h2>
            <p className="mt-5 text-[14px] leading-relaxed text-moss">
              Add sections from a visual library, drag them into place, then edit words directly on the canvas. Design controls cover typography, colour, spacing, backgrounds, borders, shadows and per-device visibility.
            </p>
            <ul className="mt-7 grid gap-2.5 sm:grid-cols-2">
              {[
                "Drag to reorder, duplicate, hide or delete",
                "Inline editing on headings and buttons",
                "Undo, redo, autosave and revisions",
                "Desktop, tablet and mobile previews",
                "Keyboard-accessible drag and drop",
                "Publish snapshots so drafts stay private",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-moss">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-volt/15 text-volt"><Icon name="check" size={9} /></span>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/login" className="group mt-8 inline-flex items-center gap-2 rounded-md bg-volt px-4 py-2.5 text-[13px] font-bold text-ink transition hover:brightness-110">
              Try the editor with a demo club <Icon name="arrow" size={14} className="transition group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl border border-edge bg-ink shadow-[0_50px_100px_-45px_rgba(0,0,0,0.9)]" data-reveal>
            <div className="flex items-center justify-between gap-3 border-b border-edge bg-panel/40 px-3 py-2">
              <div className="flex gap-1">
                {["Sections", "Elements", "Pages", "Media"].map((tab, index) => (
                  <span key={tab} className={`rounded-md px-2 py-1 text-[10px] ${index === 0 ? "bg-panel text-chalk ring-1 ring-edge" : "text-moss"}`}>{tab}</span>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {(["undo", "redo", "desktop", "tablet", "mobile"] as const).map((icon) => (
                  <span key={icon} className="rounded border border-edge p-1 text-moss"><Icon name={icon} size={10} /></span>
                ))}
                <span className="rounded bg-volt px-2 py-1 text-[10px] font-bold text-ink">Publish</span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[132px_1fr]">
              <div className="border-b border-edge p-2.5 sm:border-b-0 sm:border-r">
                <p className="px-1 text-[8px] uppercase tracking-[0.14em] text-moss/70">Add a section</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-1">
                  {[
                    { label: "Hero", icon: "monitor" as const },
                    { label: "Schedule", icon: "calendar" as const },
                    { label: "Standings", icon: "list" as const },
                    { label: "Pricing", icon: "credit" as const },
                    { label: "Gallery", icon: "image" as const },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-1.5 rounded-md border border-edge bg-ink-2 px-2 py-1.5 text-[9.5px] text-chalk">
                      <span className="text-volt"><Icon name={item.icon} size={10} /></span> {item.label}
                    </div>
                  ))}
                </div>
                <div className="mt-2 rounded-md border border-dashed border-edge px-2 py-1.5 text-center text-[8px] text-moss">Drag onto canvas</div>
              </div>
              <div className="bg-[#080a09] p-3">
                <div className="overflow-hidden rounded-lg border border-[#26302a]">
                  <div className="flex items-center justify-between border-b border-[#26302a] bg-[#0c110f] px-2 py-1.5 text-[8px] text-[#9aa69a]">
                    <span>Hero · Lakeside United</span><span className="text-[#d7ff3e]">Selected</span>
                  </div>
                  <div className="relative">
                    <img src="/images/landing-soccer.jpg" alt="Editor canvas showing a club hero section" className="h-[150px] w-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/55 to-black/10" />
                    <div className="absolute inset-0 p-3.5">
                      <p className="text-[7px] uppercase tracking-[0.2em] text-[#d7ff3e]">Lakeside United</p>
                      <p className="mt-1.5 text-[21px] font-black uppercase leading-[0.86] text-white">Built for<br />the badge.</p>
                      <div className="mt-2.5 flex gap-1.5">
                        <span className="rounded bg-[#d7ff3e] px-2 py-1 text-[7px] font-bold text-black">REGISTER</span>
                        <span className="rounded border border-white/25 px-2 py-1 text-[7px] text-white">SCHEDULE</span>
                      </div>
                    </div>
                    <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded border border-[#d7ff3e]/60" />
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-[#d7ff3e] px-1.5 py-0.5 text-[6.5px] font-bold text-black">+ Add section</span>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[
                    { title: "Schedule", rows: [["vs Docklands City", "Sat 7:00"], ["at St. Anne's", "Dec 5"]] },
                    { title: "Standings", rows: [["1 Lakeside", "24"], ["2 Docklands", "21"]] },
                  ].map((block) => (
                    <div key={block.title} className="rounded-md border border-[#26302a] bg-[#0c110f] p-2">
                      <div className="flex items-center justify-between text-[7.5px] text-[#9aa69a]"><span>{block.title}</span><span>⠿</span></div>
                      <div className="mt-1 space-y-1">
                        {block.rows.map(([left, right]) => (
                          <div key={left} className="flex items-center justify-between rounded bg-black/30 px-1.5 py-1 text-[7px] text-white/80">
                            <span>{left}</span><span>{right}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between rounded-md border border-volt/25 bg-volt/[0.05] px-2 py-1.5">
                  <span className="text-[8px] text-volt">Editing: Hero headline</span>
                  <span className="text-[8px] text-moss">Autosaved · just now</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="templates" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
          <div className="max-w-[580px]">
            <p className="eyebrow text-volt">Templates</p>
            <h2 className="font-display mt-3 text-[clamp(2.1rem,4.6vw,3.4rem)] leading-[0.9]">
              {TEMPLATE_SEEDS.length} sports.<br />{TEMPLATE_SEEDS.length} design languages.
            </h2>
          </div>
          <p className="max-w-[330px] text-[13px] leading-relaxed text-moss lg:pb-1">
            Each template ships with its own palette, type scale, hero treatment and section mix — not a colour swap of the same page.
          </p>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
          {TEMPLATE_SEEDS.map((template) => {
            const demo = DEMO_SITES[template.key];
            return (
              <div key={template.key} className="group overflow-hidden rounded-xl border border-edge bg-ink transition duration-300 hover:-translate-y-1 hover:border-volt/40 hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,0.9)]">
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
                  <a
                    href={`/templates/${template.key}`}
                    target="_blank"
                    rel="noreferrer"
                    className="absolute right-2 top-2 rounded border border-white/25 bg-black/55 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-white/90 backdrop-blur transition hover:border-volt hover:text-volt"
                  >
                    Preview ↗
                  </a>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-semibold leading-tight text-chalk">{template.name}</p>
                    <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[8px] uppercase tracking-[0.08em] ${template.tier === "premium" ? "border-amber/40 text-amber" : "border-edge text-moss"}`}>{template.tier}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-moss">{template.description}</p>
                  <p className="mt-2.5 text-[10px] text-moss/80">{template.category} · {template.pages.length} pages</p>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-edge/70 pt-2.5">
                    {demo ? (
                      <a href={`/s/${demo}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-moss transition hover:text-chalk">Live demo <Icon name="external" size={10} /></a>
                    ) : (
                      <span className="text-[10px] text-moss/60">Template preview</span>
                    )}
                    <Link href={`/signup?template=${template.key}`} className="inline-flex items-center gap-1 rounded-md border border-volt/40 bg-volt/10 px-2 py-1 text-[10px] font-bold text-volt transition hover:bg-volt hover:text-ink">
                      Use it <Icon name="arrow" size={10} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-y border-edge bg-ink-2">
        <div className="mx-auto max-w-[1240px] px-5 py-16 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
            <div>
              <p className="eyebrow text-volt">Section library</p>
              <h2 className="font-display mt-3 max-w-[640px] text-[clamp(1.9rem,3.8vw,2.9rem)] leading-[0.92]">Everything a sports site needs. Nothing it doesn&apos;t.</h2>
            </div>
            <p className="max-w-[300px] text-[12.5px] leading-relaxed text-moss">
              Drop in a section, fill it with your data, publish. No plugins, no page-builders bolted on.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-1.5">
            {MODULES.map((module) => (
              <span key={module} className="rounded-full border border-edge bg-ink px-3 py-1.5 text-[11px] text-moss transition hover:border-volt/40 hover:text-chalk">{module}</span>
            ))}
          </div>
          <p className="mt-7 max-w-[720px] text-[12px] leading-relaxed text-moss/70">
            Scores shown on a website come from the organization&apos;s own schedule and results. Clubline does not display live in-game scores unless a data provider is connected.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 py-20 lg:py-24">
        <div className="grid gap-4 lg:grid-cols-2" data-stagger>
          {[
            {
              kicker: "Platform console",
              title: "Built for the operator",
              items: ["Customer management", "Website oversight", "Template management", "Section library", "Widget controls", "Subscriptions", "Billing & invoices", "Domains", "Media storage", "Users & roles", "Support tickets", "Audit logs"],
              cta: "Open the platform console",
            },
            {
              kicker: "Client console",
              title: "Simple for the club",
              items: ["Website overview", "Visual editor", "Pages & navigation", "Theme & branding", "Teams & players", "Schedules & results", "Standings", "Events & news", "Gallery & sponsors", "Registration forms", "SEO & analytics", "Domains & billing"],
              cta: "Sign in to a demo club",
            },
          ].map((card) => (
            <div key={card.title} className="relative overflow-hidden rounded-2xl border border-edge bg-gradient-to-b from-panel/60 to-ink p-6 sm:p-7">
              <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-volt/[0.06] blur-3xl" />
              <p className="eyebrow text-volt">{card.kicker}</p>
              <h3 className="font-display mt-2 text-2xl">{card.title}</h3>
              <ul className="mt-5 grid gap-x-6 gap-y-2 text-[12.5px] text-moss sm:grid-cols-2">
                {card.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-volt" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/login" className="group mt-6 inline-flex items-center gap-1.5 text-[12px] font-bold text-volt">
                {card.cta} <Icon name="arrow" size={13} className="transition group-hover:translate-x-0.5" />
              </Link>
            </div>
          ))}
        </div>

        {demos.length ? (
          <div className="mt-4 rounded-2xl border border-edge bg-ink-2 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">Live demo websites</p>
              <span className="text-[10px] text-moss/60">{demos.length} published workspaces</span>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {demos.map((tenant) => (
                <a key={tenant.id} href={`/s/${tenant.slug}`} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1.5 rounded-lg border border-edge bg-ink px-3 py-1.5 text-[11px] text-chalk transition hover:border-volt/50 hover:bg-panel">
                  {tenant.name} <span className="text-moss transition group-hover:text-volt">↗</span>
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section id="pricing" className="scroll-mt-24 border-y border-edge bg-ink-2">
        <div className="mx-auto max-w-[1240px] px-5 py-20 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
            <div>
              <p className="eyebrow text-volt">Pricing</p>
              <h2 className="font-display mt-3 text-[clamp(2.1rem,4.4vw,3.2rem)] leading-[0.92]">Plans the platform<br />can change.</h2>
            </div>
            <p className="max-w-[340px] text-[13px] leading-relaxed text-moss lg:pb-1">
              Page, storage and feature limits are stored per subscription — no code change needed to adjust a customer.
            </p>
          </div>
          <AnimatedPricing
            plans={PLAN_ORDER.map((key) => {
              const plan = planCatalog()[key];
              const catalog = defaultEntitlements(key);
              return {
                key,
                name: plan.name,
                priceCents: plan.priceCents,
                blurb: plan.blurb,
                features: plan.features,
                pageLimit: plan.pageLimit,
                pageLabel: pageLabel(plan),
                storageMb: plan.storageMb,
                templateCount: catalog.templates.available,
                sectionCount: catalog.sections.available,
                highlight: key === "growth",
              };
            })}
          />
        </div>
      </section>

      <section className="relative overflow-hidden border-b border-edge">
        <div aria-hidden className="pointer-events-none absolute inset-0 spotlight" />
        <div aria-hidden className="pointer-events-none absolute inset-0 hero-grid opacity-50" />
        <div className="relative mx-auto max-w-[880px] px-5 py-20 text-center lg:py-28" data-reveal>
          <p className="eyebrow text-volt">Kick-off</p>
          <h2 className="font-display mx-auto mt-4 max-w-[760px] text-[clamp(2.2rem,5.4vw,4rem)] leading-[0.88]">
            Your next season starts on a better website.
          </h2>
          <p className="mx-auto mt-6 max-w-[520px] text-[14px] leading-relaxed text-moss">
            Spin up a workspace, pick a template for your sport, and publish a club site before your next fixture. Migration help is included on every plan.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="group inline-flex items-center gap-2 rounded-md bg-volt px-6 py-3.5 text-sm font-bold text-ink shadow-[0_16px_40px_-16px_rgba(198,255,61,0.8)] transition hover:brightness-110">
              Create your workspace <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
            </Link>
            <a href="/s/lakeside-united" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-edge bg-panel/40 px-6 py-3.5 text-sm font-semibold text-chalk transition hover:border-moss/70 hover:bg-panel">
              Browse a live site <Icon name="external" size={13} />
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11.5px] text-moss">
            {["Free during trial", "Your own domain", "Cancel anytime"].map((item) => (
              <li key={item} className="flex items-center gap-1.5"><Icon name="check" size={11} className="text-volt" /> {item}</li>
            ))}
          </ul>
        </div>
      </section>

      <footer>
        <div className="mx-auto max-w-[1240px] px-5 py-14">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
                <span className="font-display text-base">Clubline</span>
              </div>
              <p className="mt-4 max-w-[300px] text-[12.5px] leading-relaxed text-moss">
                Sports website platform for clubs, academies, leagues and tournaments. Built by people who spend their weekends at the ground.
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss/70">Product</p>
              <ul className="mt-3.5 space-y-2 text-[12.5px] text-moss">
                {[
                  { label: "Platform", href: "#platform" },
                  { label: "Visual editor", href: "#editor" },
                  { label: "Templates", href: "#templates" },
                  { label: "Pricing", href: "#pricing" },
                ].map((item) => (
                  <li key={item.label}><a href={item.href} className="transition hover:text-chalk">{item.label}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss/70">Get started</p>
              <ul className="mt-3.5 space-y-2 text-[12.5px] text-moss">
                <li><Link href="/signup" className="transition hover:text-chalk">Start free</Link></li>
                <li><Link href="/login" className="transition hover:text-chalk">Sign in</Link></li>
                <li><a href="/s/lakeside-united" className="transition hover:text-chalk">Live demo club</a></li>
                <li><Link href="/login" className="transition hover:text-chalk">Platform admin</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-6 text-[11px] text-moss/70">
            <p>© {new Date().getFullYear()} Clubline. Sports websites that run themselves.</p>
            <p>{tenants} workspaces · {pages} pages published</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

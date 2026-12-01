import { one } from "@/lib/db";
import { pageById, pagesByWebsite, sectionsByPage, websiteByTenant } from "@/lib/db/repo";
import { updateSection } from "@/lib/services/sections";
import { createPage, publishPage } from "@/lib/services/site";
import type { Section } from "@/lib/types";

type Seed = { type: Section["type"]; name?: string; content?: Record<string, unknown>; design?: Record<string, unknown> };

/**
 * Pre-built demo content: one published page in the Lakeside United demo site
 * that shows 30 blocks — from a plain announcement bar (Starter) to a live
 * countdown, comparison table and map (Pro) — so the whole section library can
 * be seen, edited and copied without building anything first.
 *
 * Runs once per database. An existing page or an admin edit is never touched.
 */
export const SHOWCASE_PAGE_SLUG = "section-library";

/**
 * Plan cards for the demo pricing block.
 * name|price|details|description|points;button label;button link — one plan per line.
 */
export const SHOWCASE_PRICING_PLANS =
  "Junior Academy|$145/mo|U8–U12 · Tue & Thu, 5:30–6:45pm|Two sessions a week with a licensed coach, plus free play on Saturdays.|Licensed coach every session;Kit included;Free play on Saturday mornings|Join Junior Academy|#registration\nGoalkeeper School|$95/mo|U11–U18 · Sundays, 9–10:30am|Specialist keeping sessions capped at eight players.|Capped at eight keepers;Former college goalkeepers;Weekly ball striking|Book a keeper trial|#registration\nElite Pathway|$225/mo|U13–U18 · Mon, Wed, Fri, 6–8pm|Three sessions a week, video review and college recruitment support.|Video review after every game;College recruiting support;Strength and conditioning|Apply for Elite Pathway|#registration";

/** The first demo seed, replaced in place only when the page was never edited. */
const SHOWCASE_PRICING_PLANS_V1 =
  "Junior Academy|$145/mo|U8–U12 · Tue & Thu, 5:30–6:45pm|Two sessions a week with a licensed coach, plus free play on Saturdays.\nElite Pathway|$225/mo|U13–U18 · Mon, Wed, Fri, 6–8pm|Three sessions a week, video review and college recruitment support.\nGoalkeeper School|$95/mo|U11–U18 · Sundays, 9–10:30am|Specialist keeping sessions capped at eight players.";

export const SHOWCASE_SECTIONS: Seed[] = [
  {
    type: "announcement",
    name: "Announcement bar · Starter",
    content: {
      text: "This is the Clubline section library — 30 blocks on one page, from this announcement bar to the live countdown further down.",
      ctaLabel: "Register for tryouts",
      ctaHref: "/registration",
      tone: "accent",
    },
  },
  {
    type: "hero",
    name: "Hero banner · Starter",
    content: {
      eyebrow: "Section library · 30 blocks",
      headline: "Every block, on one page.",
      sub: "Scroll from top to bottom to see all 30 sections — the basics every Starter site gets and the advanced blocks that come with Growth, Pro and Enterprise. All of it built in the visual editor.",
      layout: "banner",
      badge: "Starter → Enterprise",
      ctaLabel: "Register for tryouts",
      ctaHref: "/registration",
      secondaryLabel: "See the schedule",
      secondaryHref: "/schedule",
      image: "/images/hero-stadium.jpg",
    },
    design: { padTop: 76, padBottom: 64 },
  },
  {
    type: "ticker",
    name: "Score ticker · Growth",
    content: { label: "Latest", items: "", speed: 40 },
  },
  {
    type: "scoreboard",
    name: "Live scoreboard · Growth",
    content: { title: "Matchday", image: "/images/hero-action.jpg", showCountdown: true },
  },
  {
    type: "stats",
    name: "Stat strip · Starter",
    content: { title: "The club in numbers", items: "14|Teams\n420|Players\n9|State titles\n1998|Founded", note: "" },
    design: { background: "surface" },
  },
  {
    type: "features",
    name: "Feature grid · Starter",
    content: {
      title: "What a membership includes",
      sub: "Three-column cards with an icon, a heading and a line of copy — the fastest way to explain what you offer.",
      items:
        "⚽|Licensed coaching|Every session is run by a background-checked, licensed coach.\n🏟|Two turf fields|Full-size turf plus a lighted training pitch, open until 10pm.\n🎓|College pathway|Film sessions and recruiting support for players aiming at the next level.",
      columns: 3,
    },
  },
  {
    type: "about",
    name: "Story / rich text · Starter",
    content: {
      eyebrow: "Our story",
      heading: "A club run by its community.",
      body: "<p>We started in 1998 with one team and a borrowed field. Today more than 400 players train here every week, from first-timers to college commits.</p><p>No egos, no paywalls. Just soccer on Saturday and a clubhouse that stays open too late.</p>",
      bullets: "Volunteer-led coaching\nScholarships for 1 in 5 players\nFree equipment library",
      image: "/images/gallery-huddle.jpg",
      layout: "image-right",
    },
  },
  {
    type: "steps",
    name: "How to join · Starter",
    content: {
      title: "How to join",
      sub: "Numbered steps that walk a family from first click to first session.",
      items:
        "Register|Create an account and pick an age group.\nBook a trial|A coach confirms a session within a day.\nStart the season|Pay online and collect your kit at the first practice.",
      note: "Financial aid is available — ask before you pay anything.",
    },
  },
  {
    type: "programs",
    name: "Programs · Growth",
    content: {
      title: "Programs & pathways",
      sub: "Cards pulled straight from Programs in the dashboard — change a price once and it updates here.",
      limit: 6,
    },
  },
  {
    type: "teams",
    name: "Team directory · Growth",
    content: { title: "Our teams", sub: "From U10 juniors to the first team, with coach and age group.", columns: 3 },
  },
  {
    type: "players",
    name: "Player cards · Growth",
    content: { title: "Players to watch", sub: "Roster cards bound to your player records.", limit: 6, layout: "cards" },
  },
  {
    type: "coaches",
    name: "Coach profiles · Growth",
    content: { title: "The coaching staff", sub: "Licences, roles and contact details from your staff list.", limit: 4 },
  },
  {
    type: "schedule",
    name: "Game schedule · Growth",
    content: { title: "Upcoming fixtures", sub: "Times shown in Central Time.", limit: 5, showVenue: true },
  },
  {
    type: "results",
    name: "Match results · Growth",
    content: { title: "Recent results", sub: "", limit: 5 },
  },
  {
    type: "standings",
    name: "League standings · Growth",
    content: { title: "Premier Division table", division: "Premier Division", note: "Updated after every matchday." },
  },
  {
    type: "countdown",
    name: "Kickoff countdown · Pro",
    content: { title: "Next kickoff", sub: "A live countdown built from the schedule — nothing to update by hand.", teamId: "all" },
    design: { background: "surface" },
  },
  {
    type: "timeline",
    name: "Club timeline · Growth",
    content: {
      title: "How we got here",
      sub: "Milestones from founding to today.",
      items:
        "1998|One team, one field|Twelve families put up the first goals and called it Lakeside.\n2007|The clubhouse opens|Volunteers built the pavilion that still hosts every fundraiser.\n2016|Girls program launches|Two teams became eight in three seasons.\n2026|420 players|Fourteen squads and a scholarship fund for one in five players.",
    },
  },
  {
    type: "comparison",
    name: "Comparison table · Growth",
    content: {
      title: "Season at a glance",
      sub: "A simple table for year-on-year numbers, league rules or membership tiers.",
      columns: "Metric,2025,2026",
      items: "Squads fielded|10|14\nPlayers registered|310|420\nLeague titles|2|4\nScholarships awarded|38|84",
    },
  },
  {
    type: "news",
    name: "News & articles · Growth",
    content: { title: "Club news", sub: "Most recent stories from the newsroom.", limit: 3, layout: "grid" },
  },
  {
    type: "gallery",
    name: "Photo gallery · Starter",
    content: { title: "Matchday gallery", sub: "Images from your media library, cropped to a grid.", limit: 6, columns: 3 },
  },
  {
    type: "events",
    name: "Upcoming events · Growth",
    content: { title: "Upcoming events", sub: "", limit: 3 },
  },
  {
    type: "sponsors",
    name: "Sponsor logos · Growth",
    content: { title: "Club partners", sub: "", style: "grid" },
    design: { background: "surface" },
  },
  {
    type: "pricing",
    name: "Membership plans · Growth",
    content: {
      title: "Membership",
      sub: "Cancel any time. Scholarships available for every program.",
      highlight: "Elite Pathway",
      ctaLabel: "Choose",
      ctaHref: "#registration",
      items: SHOWCASE_PRICING_PLANS,
    },
  },
  {
    type: "testimonial",
    name: "Testimonial · Starter",
    content: {
      quote: "My daughter joined at six and has never asked to skip a practice. The coaches know every kid by name.",
      name: "Amanda Reyes",
      role: "Parent, U10 Girls",
      image: "/images/gallery-huddle.jpg",
    },
    design: { background: "surface" },
  },
  {
    type: "hours",
    name: "Opening hours · Growth",
    content: {
      title: "Clubhouse hours",
      sub: "Front office is staffed during these hours.",
      items: "Monday–Friday|6:00 – 21:00\nSaturday|8:00 – 16:00\nSunday|Closed",
      note: "Holiday hours are posted on the news page.",
    },
  },
  {
    type: "registration",
    name: "Registration form · Growth",
    content: {
      title: "Join the club",
      sub: "Every submission lands in the dashboard with the player's details, and the front office can reply from there.",
      cta: "Request a spot",
      note: "No payment required to register interest.",
    },
    design: { background: "surface" },
  },
  {
    type: "faq",
    name: "FAQ · Starter",
    content: {
      title: "Questions, answered",
      sub: "",
      items:
        "What should my player bring?|Cleats, shin guards and a water bottle. We lend everything else.\nDo you offer scholarships?|Yes — one in five players receives support. Email us and we'll send the form.\nCan parents watch practice?|Always. The bleachers are open and coffee is on.",
    },
  },
  {
    type: "contact",
    name: "Contact · Starter",
    content: { title: "Find us", sub: "Front office open weekdays, 9am–5pm.", showMap: false },
  },
  {
    type: "map",
    name: "Map & directions · Pro",
    content: {
      title: "Find the field",
      sub: "Address comes from Header & Footer unless you override it here.",
      address: "",
      height: 320,
    },
  },
  {
    type: "cta",
    name: "Call to action · Starter",
    content: {
      headline: "Matchday starts here.",
      sub: "Join 420 players and 1,200 families who make this club work.",
      ctaLabel: "Become a member",
      ctaHref: "/registration",
      image: "/images/hero-stadium.jpg",
    },
    design: { background: "primary" },
  },
];

/**
 * The pricing block is now authored on the section, so an untouched demo page gets its
 * three plan cards filled in. A page an admin has already edited is left alone.
 */
function upgradeShowcasePricing(tenantId: string, pageId: string) {
  const pricing = sectionsByPage(pageId).find((section) => section.type === "pricing");
  if (!pricing) return;
  const content = pricing.content;
  const items = String(content.items ?? "").trim();
  // Only an empty block or the earlier demo seed is upgraded; plans an admin wrote are kept.
  if (items && items !== SHOWCASE_PRICING_PLANS_V1) return;
  if (!items && (content.title !== "Membership" || content.sub !== "Cancel any time. Scholarships available for every program.")) return;
  updateSection(tenantId, pricing.id, {
    content: {
      ...content,
      ctaLabel: content.ctaLabel || "Choose",
      ctaHref: content.ctaHref || "#registration",
      items: SHOWCASE_PRICING_PLANS,
    },
  });
  if (pageById(pageId)?.status === "published") {
    try {
      publishPage(tenantId, pageId);
    } catch {
      // Republishing is best effort; the editor reads the draft either way.
    }
  }
}

export function syncDemoShowcase(): void {
  const tenant = one<{ id: string }>("SELECT id FROM tenants WHERE slug = ?", ["lakeside-united"]);
  if (!tenant) return;
  const website = websiteByTenant(tenant.id);
  if (!website) return;
  const existing = pagesByWebsite(website.id).find((page) => page.slug === SHOWCASE_PAGE_SLUG);
  if (existing) {
    upgradeShowcasePricing(tenant.id, existing.id);
    return;
  }

  const page = createPage({
    tenantId: tenant.id,
    websiteId: website.id,
    title: "Section library",
    slug: SHOWCASE_PAGE_SLUG,
    seo: {
      title: "Section library | Lakeside United SC",
      description: "All 30 Clubline sections in one page — from a basic announcement bar to a live countdown.",
    },
    seedSections: SHOWCASE_SECTIONS,
  });
  try {
    publishPage(tenant.id, page.id);
  } catch {
    // Publishing is best effort; the page still opens in the editor.
  }
}

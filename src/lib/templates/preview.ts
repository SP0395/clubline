import { BASE_DESIGN } from "@/lib/sections/catalog";
import type { SectionSnapshot } from "@/lib/services/site";
import type { SiteSportsData } from "@/lib/site/data";
import type { Branding, NavItem } from "@/lib/types";
import type { TemplatePageSeed, TemplateSeed } from "./catalog";

/**
 * Rendering inputs for the super-admin template preview. The preview shows a
 * design before anyone installs it, so it uses sample sports data instead of a
 * real tenant's rows — the platform team never has to browse a customer site.
 */

const DAY = 864e5;
const at = (offsetDays: number, hour = 18, minute = 0): string => {
  const date = new Date(Date.now() + offsetDays * DAY);
  date.setUTCHours(hour + 6, minute, 0, 0);
  return date.toISOString();
};

export function previewSections(page: TemplatePageSeed): SectionSnapshot[] {
  return page.sections.map((section, index) => ({
    id: `preview-${page.slug}-${index}`,
    type: section.type,
    name: section.name ?? section.type,
    content: section.content ?? {},
    design: { ...BASE_DESIGN, ...(section.design ?? {}) },
    responsive: { hideDesktop: false, hideTablet: false, hideMobile: false },
    visible: true,
    sortOrder: index,
  }));
}

export function previewNav(seed: TemplateSeed): NavItem[] {
  return seed.pages.map((page) => ({
    id: page.slug,
    label: page.navLabel ?? page.title,
    href: page.isHome ? "" : `/${page.slug}`,
  }));
}

export function previewBranding(seed: TemplateSeed): Branding {
  const first = seed.name.split(" ")[0];
  // The header button must point at a page this template actually ships, so the
  // preview never links to a /registration page the design does not have.
  const target =
    seed.pages.find((page) => !page.isHome && ["registration", "join", "contact", "programs", "membership"].includes(page.slug)) ??
    seed.pages.find((page) => !page.isHome) ??
    seed.pages.find((page) => page.isHome);
  return {
    logoText: seed.name,
    logoUrl: "",
    faviconUrl: "",
    tagline: seed.description,
    email: `hello@${first.toLowerCase()}.example`,
    phone: "(512) 555-0100",
    address: "1200 Riverside Drive, Austin, TX",
    social: [
      { platform: "Instagram", url: "https://instagram.com" },
      { platform: "Facebook", url: "https://facebook.com" },
    ],
    primaryCta: { label: "Register", href: target && !target.isHome ? `/${target.slug}` : "" },
  };
}

export function previewData(seed: TemplateSeed): SiteSportsData {
  const tenantId = `preview-${seed.key}`;
  const teams = [
    { name: "First Team", ageGroup: "Senior", coach: "Dana Whitfield" },
    { name: "U16 Academy", ageGroup: "U16", coach: "Marcus Reed" },
    { name: "U14 Academy", ageGroup: "U14", coach: "Priya Nair" },
    { name: "U12 Development", ageGroup: "U12", coach: "Tom Alvarez" },
  ].map((team, index) => ({
    id: `team-${index}`,
    tenantId,
    name: team.name,
    ageGroup: team.ageGroup,
    gender: "Mixed",
    coach: team.coach,
    logoUrl: "",
    sortOrder: index,
  }));

  return {
    teams,
    players: [
      { name: "Jordan Alvarez", position: "Forward", number: 9, hometown: "Austin, TX", stats: "14 goals" },
      { name: "Maya Cohen", position: "Midfield", number: 8, hometown: "Round Rock, TX", stats: "11 assists" },
      { name: "Elliot Park", position: "Defender", number: 4, hometown: "Cedar Park, TX", stats: "18 starts" },
      { name: "Sam Rivera", position: "Goalkeeper", number: 1, hometown: "Austin, TX", stats: "7 clean sheets" },
      { name: "Nia Bello", position: "Forward", number: 11, hometown: "Pflugerville, TX", stats: "9 goals" },
      { name: "Theo Marsh", position: "Midfield", number: 6, hometown: "Georgetown, TX", stats: "12 starts" },
    ].map((player, index) => ({
      id: `player-${index}`,
      tenantId,
      teamId: "team-0",
      name: player.name,
      position: player.position,
      number: player.number,
      height: "5'9\"",
      hometown: player.hometown,
      bio: `${player.name} joined the club through the academy pathway and has been a fixture in the ${player.position.toLowerCase()} rotation.`,
      photoUrl: "",
      stats: player.stats,
    })),
    coaches: [
      { name: "Dana Whitfield", role: "Director of coaching", license: "UEFA A" },
      { name: "Marcus Reed", role: "U16 head coach", license: "UEFA B" },
      { name: "Priya Nair", role: "U14 head coach", license: "USSF A" },
      { name: "Tom Alvarez", role: "Goalkeeping coach", license: "USSF B" },
    ].map((coach, index) => ({
      id: `coach-${index}`,
      tenantId,
      name: coach.name,
      role: coach.role,
      license: coach.license,
      email: `${coach.name.split(" ")[0].toLowerCase()}@club.example`,
      bio: `${coach.name} has coached at the club since 2016 and leads the ${coach.role.toLowerCase()} programme.`,
      photoUrl: "",
    })),
    games: [
      { offset: 3, opponent: "Docklands City", home: true, status: "scheduled" as const, scoreFor: null, scoreAgainst: null },
      { offset: 10, opponent: "St. Anne's Athletic", home: false, status: "scheduled" as const, scoreFor: null, scoreAgainst: null },
      { offset: 17, opponent: "Riverside Rovers", home: true, status: "scheduled" as const, scoreFor: null, scoreAgainst: null },
      { offset: -4, opponent: "Northgate United", home: true, status: "final" as const, scoreFor: 3, scoreAgainst: 1 },
      { offset: -11, opponent: "Harbour View", home: false, status: "final" as const, scoreFor: 2, scoreAgainst: 2 },
      { offset: -18, opponent: "Elmwood Town", home: false, status: "final" as const, scoreFor: 1, scoreAgainst: 0 },
      { offset: -25, opponent: "Westlake Rangers", home: true, status: "final" as const, scoreFor: 0, scoreAgainst: 2 },
    ].map((game, index) => ({
      id: `game-${index}`,
      tenantId,
      teamId: "team-0",
      opponent: game.opponent,
      competition: index < 3 ? "Premier Division" : "Premier Division",
      venue: game.home ? "Riverside Park" : "Away ground",
      home: game.home,
      startsAt: at(game.offset),
      status: game.status,
      scoreFor: game.scoreFor,
      scoreAgainst: game.scoreAgainst,
      notes: "",
      round: "",
    })),
    standings: [
      { team: seed.name, w: 11, d: 3, l: 2, gf: 34, ga: 16 },
      { team: "Docklands City", w: 10, d: 4, l: 2, gf: 31, ga: 18 },
      { team: "Riverside Rovers", w: 9, d: 3, l: 4, gf: 28, ga: 22 },
      { team: "St. Anne's Athletic", w: 8, d: 4, l: 4, gf: 26, ga: 21 },
      { team: "Northgate United", w: 6, d: 5, l: 5, gf: 22, ga: 24 },
      { team: "Harbour View", w: 4, d: 4, l: 8, gf: 18, ga: 29 },
    ].map((row, index) => ({
      id: `standing-${index}`,
      tenantId,
      team: row.team,
      division: "Premier Division",
      played: row.w + row.d + row.l,
      won: row.w,
      drawn: row.d,
      lost: row.l,
      pointsFor: row.gf,
      pointsAgainst: row.ga,
      points: row.w * 3 + row.d,
    })),
    events: [
      { title: "Open training night", offset: 5, price: "Free" },
      { title: "Club photo day", offset: 12, price: "Free" },
      { title: "Summer skills camp", offset: 26, price: "$120" },
    ].map((event, index) => ({
      id: `event-${index}`,
      tenantId,
      title: event.title,
      description: "Open to every member of the club, families welcome.",
      startsAt: at(event.offset, 10),
      location: "Riverside Park clubhouse",
      price: event.price,
      imageUrl: "/images/gallery-huddle.jpg",
    })),
    news: [
      { title: "Matchday guide: Docklands City at home", category: "Matchday", excerpt: "Parking, gates and the pre-match plan for Saturday's fixture." },
      { title: "Three academy players sign first contracts", category: "Club", excerpt: "The pathway keeps producing — three more graduates step up." },
      { title: "New kit reveal for the 2026 season", category: "Announcements", excerpt: "A first look at the home and away shirts." },
    ].map((post, index) => ({
      id: `news-${index}`,
      tenantId,
      title: post.title,
      slug: `sample-post-${index}`,
      excerpt: post.excerpt,
      body: `<p>${post.excerpt}</p><p>This is sample copy shown in the template preview.</p>`,
      category: post.category,
      author: "Club office",
      publishedAt: at(-index - 1, 9),
      imageUrl: "/images/hero-action.jpg",
      status: "published",
    })),
    sponsors: [
      { name: "Riverbend Bank", tier: "Principal" },
      { name: "Oak Street Physio", tier: "Gold" },
      { name: "Halftime Coffee", tier: "Gold" },
      { name: "Precision Kit Co.", tier: "Silver" },
    ].map((sponsor, index) => ({
      id: `sponsor-${index}`,
      tenantId,
      name: sponsor.name,
      tier: sponsor.tier,
      url: "https://example.com",
      logoUrl: "",
    })),
    programs: [
      { name: "Junior Academy", ages: "Ages 6–10", price: "$95/mo", schedule: "Tue & Thu · 5:30pm" },
      { name: "Development Squad", ages: "Ages 11–14", price: "$145/mo", schedule: "Mon, Wed & Sat" },
      { name: "Elite Pathway", ages: "Ages 15–18", price: "$210/mo", schedule: "Five sessions a week" },
    ].map((program, index) => ({
      id: `program-${index}`,
      tenantId,
      name: program.name,
      ages: program.ages,
      season: "2026 season",
      price: program.price,
      description: "Coached sessions with a written development plan and a review every eight weeks.",
      schedule: program.schedule,
    })),
    gallery: [1, 2, 3, 4, 5, 6].map((index) => ({
      id: `gallery-${index}`,
      tenantId,
      title: `Matchday ${index}`,
      url: index % 2 === 0 ? "/images/gallery-huddle.jpg" : "/images/hero-action.jpg",
      caption: "Sample gallery image from the club archive.",
      sortOrder: index,
    })),
    forms: [
      {
        id: "form-0",
        tenantId,
        name: "Registration",
        description: "Season registration and tryout requests.",
        fields: "name,email,phone,message",
        active: true,
        submissions: 0,
      },
    ],
  };
}

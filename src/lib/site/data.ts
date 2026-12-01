import {
  homePage,
  listMembershipsForTenant,
  pagesByWebsite,
  sportsData,
  submissionsForTenant,
  tenantById,
  websiteByDomain,
  websiteBySubdomain,
  websiteByTenant,
  mediaForTenant,
  domainsForTenant,
} from "@/lib/db/repo";
import { normalizeSnapshotSections, publishedSnapshot, resolveNav, liveSections } from "@/lib/services/site";
import { planOf } from "@/lib/plans";
import type { PageSnapshot, SectionSnapshot } from "@/lib/services/site";
import type {
  PageRow,
  CoachRow,
  EventRow,
  FormRow,
  GalleryRow,
  GameRow,
  MediaRow,
  NewsRow,
  PlayerRow,
  ProgramRow,
  SponsorRow,
  StandingRow,
  TeamRow,
  TenantRow,
  WebsiteRow,
} from "@/lib/types";

export interface SiteSportsData {
  teams: TeamRow[];
  players: PlayerRow[];
  coaches: CoachRow[];
  games: GameRow[];
  standings: StandingRow[];
  events: EventRow[];
  news: NewsRow[];
  sponsors: SponsorRow[];
  programs: ProgramRow[];
  gallery: GalleryRow[];
  forms: FormRow[];
}

export interface SiteContext {
  tenant: TenantRow;
  website: WebsiteRow;
  pages: PageRow[];
  data: SiteSportsData;
  media: MediaRow[];
}

export type SitePageContent = {
  page: PageRow;
  sections: SectionSnapshot[];
  theme: WebsiteRow["settings"]["theme"];
  branding: WebsiteRow["settings"]["branding"];
  snapshot: PageSnapshot | null;
};

export function siteContextFromWebsite(website: WebsiteRow): SiteContext | null {
  const tenant = tenantById(website.tenantId);
  if (!tenant || tenant.status === "suspended" || tenant.status === "deactivated") return null;
  return {
    tenant,
    website,
    pages: pagesByWebsite(website.id),
    data: sportsData(tenant.id),
    media: mediaForTenant(tenant.id),
  };
}

export function loadSiteBySubdomain(subdomain: string): SiteContext | null {
  const website = websiteBySubdomain(subdomain);
  if (!website) return null;
  return siteContextFromWebsite(website);
}

export function loadSiteByDomain(host: string): SiteContext | null {
  const website = websiteByDomain(host);
  if (!website) return null;
  return siteContextFromWebsite(website);
}

export function siteForTenant(tenantId: string): SiteContext | null {
  const website = websiteByTenant(tenantId);
  if (!website) return null;
  return siteContextFromWebsite(website);
}

export function resolveSitePage(context: SiteContext, slugParts: string[]): PageRow | undefined {
  const slug = slugParts.filter(Boolean).join("/");
  if (!slug) {
    const home = context.pages.find((page) => page.isHome);
    return home && home.status === "published" ? home : undefined;
  }
  const page = context.pages.find((item) => item.slug === slug || (slugParts.length === 1 && item.isHome && item.slug === slug));
  if (!page || page.status !== "published") return undefined;
  return page;
}

export function pageContent(context: SiteContext, page: PageRow): SitePageContent {
  const snapshot = publishedSnapshot(page.id);
  const sections = snapshot ? normalizeSnapshotSections(snapshot) : liveSections(page.id);
  return {
    page,
    sections: sections.filter((section) => section.visible),
    theme: snapshot?.theme ?? context.website.settings.theme,
    branding: snapshot?.branding ?? context.website.settings.branding,
    snapshot,
  };
}

export function siteNav(context: SiteContext) {
  return resolveNav(context.website, context.pages);
}

export function siteLimits(tenantId: string, planKey: string) {
  const plan = planOf(planKey);
  return { plan, domains: plan.key === "starter" ? 0 : plan.key === "growth" ? 1 : 5 };
}

export function tenantTeam(context: SiteContext, teamId: string): TeamRow | undefined {
  return context.data.teams.find((team) => team.id === teamId);
}

export function tenantMembers(tenantId: string) {
  return listMembershipsForTenant(tenantId);
}

export function tenantSiteMeta(tenantId: string) {
  const website = websiteByTenant(tenantId);
  if (!website) return null;
  return {
    website,
    home: homePage(website.id),
    domains: domainsForTenant(tenantId),
    submissions: submissionsForTenant(tenantId),
  };
}

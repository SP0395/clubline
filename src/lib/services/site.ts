import { all, nowIso, one, run, transaction } from "@/lib/db";
import {
  deleteRecord,
  homePage,
  insertRecord,
  mapPage,
  mapSection,
  pagesByWebsite,
  pageById,
  sectionsByPage,
  updateRecord,
  websiteByTenant,
} from "@/lib/db/repo";
import { rid, slugify, uniqueValue } from "@/lib/ids";
import { BASE_DESIGN, SECTION_MAP, sectionDefaults } from "@/lib/sections/catalog";
import { getTemplateSeed, TEMPLATE_SEEDS } from "@/lib/templates/catalog";
import { planOf } from "@/lib/plans";
import { catalogPlan } from "@/lib/plan-catalog";
import { subscriptionFor } from "@/lib/db/repo";
import { audit } from "@/lib/services/audit";
import type {
  Branding,
  NavItem,
  PageRow,
  PageStatus,
  Section,
  Seo,
  Theme,
  WebsiteRow,
  WebsiteSettings,
} from "@/lib/types";

export const SCHEMA_VERSION = 2;

export interface SectionSnapshot {
  id: string;
  type: Section["type"];
  name: string;
  content: Section["content"];
  design: Section["design"];
  responsive: Section["responsive"];
  visible: boolean;
  sortOrder: number;
}

export interface PageSnapshot {
  schemaVersion: number;
  pageId: string;
  sections: SectionSnapshot[];
  theme: Theme;
  seo: Seo;
  branding: Branding;
  publishedAt: string;
}

export function defaultBranding(name: string): Branding {
  return {
    logoText: name,
    logoUrl: "",
    faviconUrl: "",
    tagline: "",
    email: "",
    phone: "",
    address: "",
    social: [],
    primaryCta: { label: "Register", href: "/registration" },
  };
}

export function defaultSettings(theme: Theme, name: string): WebsiteSettings {
  return {
    theme,
    nav: [],
    footer: { about: "", copyright: `© ${new Date().getFullYear()} ${name}. All rights reserved.` },
    branding: defaultBranding(name),
    analytics: { provider: "", id: "" },
  };
}

export function pageLimitFor(tenantId: string, planKey: string): number {
  const subscription = subscriptionFor(tenantId);
  return subscription?.pageLimit ?? catalogPlan(planKey).pageLimit;
}

export function pagesUsed(websiteId: string): number {
  return one<{ n: number }>("SELECT COUNT(*) AS n FROM pages WHERE website_id = ?", [websiteId])?.n ?? 0;
}

export function uniquePageSlug(websiteId: string, base: string, ignoreId?: string): string {
  const taken = new Set(
    pagesByWebsite(websiteId)
      .filter((page) => page.id !== ignoreId)
      .map((page) => page.slug),
  );
  return uniqueValue(slugify(base), taken);
}

function insertSection(pageId: string, tenantId: string, seed: { type: Section["type"]; name?: string; content?: Record<string, unknown>; design?: Record<string, unknown> }, index: number) {
  const defaults = sectionDefaults(seed.type);
  return insertRecord("sections", {
    pageId,
    tenantId,
    type: seed.type,
    name: seed.name ?? SECTION_MAP[seed.type].label,
    content: { ...defaults.content, ...(seed.content ?? {}) },
    design: { ...defaults.design, ...(seed.design ?? {}) },
    responsive: { hideDesktop: false, hideTablet: false, hideMobile: false },
    visible: true,
    sortOrder: index,
    reusable: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
}

export function createPage(input: {
  tenantId: string;
  websiteId: string;
  title: string;
  slug?: string;
  isHome?: boolean;
  status?: PageStatus;
  seo?: Partial<Seo>;
  templateKey?: string;
  seedSections?: { type: Section["type"]; name?: string; content?: Record<string, unknown>; design?: Record<string, unknown> }[];
}): PageRow {
  const existing = pagesByWebsite(input.websiteId);
  const slug = input.slug ? uniquePageSlug(input.websiteId, input.slug) : uniquePageSlug(input.websiteId, input.title);
  const isHome = input.isHome ?? existing.length === 0;
  if (isHome) {
    for (const page of existing) updateRecord("pages", page.id, { isHome: false });
  }
  const now = nowIso();
  const pageId = insertRecord("pages", {
    websiteId: input.websiteId,
    tenantId: input.tenantId,
    title: input.title,
    slug,
    status: input.status ?? "draft",
    isHome,
    sortOrder: existing.length,
    seo: { title: input.seo?.title ?? `${input.title} | ${input.title}`, description: input.seo?.description ?? "", ogImage: "", noindex: false },
    navLabel: isHome ? "Home" : input.title,
    showInNav: true,
    templateKey: input.templateKey ?? "",
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
  });

  const seeds = input.seedSections ?? [];
  seeds.forEach((seed, index) => insertSection(pageId, input.tenantId, seed, index));
  return pageById(pageId)!;
}

export function createPageFromTemplate(input: {
  tenantId: string;
  websiteId: string;
  templateKey: string;
  templatePageIndex?: number;
  title?: string;
  slug?: string;
  isHome?: boolean;
}): PageRow {
  const seed = getTemplateSeed(input.templateKey) ?? TEMPLATE_SEEDS[0];
  const templatePage = seed.pages[input.templatePageIndex ?? 0] ?? seed.pages[0];
  return createPage({
    tenantId: input.tenantId,
    websiteId: input.websiteId,
    title: input.title ?? templatePage.title,
    slug: input.slug ?? templatePage.slug,
    isHome: input.isHome ?? templatePage.isHome,
    templateKey: seed.key,
    seo: templatePage.seo,
    seedSections: templatePage.sections,
  });
}

export function installTemplate(input: {
  tenantId: string;
  templateKey: string;
  mode?: "replace" | "home-only";
  actor?: { id: string; email: string };
}): { website: WebsiteRow; pagesCreated: number } {
  const website = websiteByTenant(input.tenantId);
  if (!website) throw new Error("No website for tenant");
  const seed = getTemplateSeed(input.templateKey) ?? TEMPLATE_SEEDS[0];
  const mode = input.mode ?? "replace";

  transaction(() => {
    if (mode === "replace") {
      run("DELETE FROM pages WHERE website_id = ? AND tenant_id = ?", [website.id, input.tenantId]);
      seed.pages.forEach((templatePage, index) => {
        createPage({
          tenantId: input.tenantId,
          websiteId: website.id,
          title: templatePage.title,
          slug: templatePage.slug,
          isHome: templatePage.isHome,
          templateKey: seed.key,
          seo: templatePage.seo,
          seedSections: templatePage.sections,
        });
        void index;
      });
    } else {
      const home = homePage(website.id);
      if (home) {
        run("DELETE FROM sections WHERE page_id = ? AND tenant_id = ?", [home.id, input.tenantId]);
        seed.pages[0]?.sections.forEach((section, index) => insertSection(home.id, input.tenantId, section, index));
        updateRecord("pages", home.id, { templateKey: seed.key, status: "draft", updatedAt: nowIso() });
      }
    }

    const settings = {
      ...website.settings,
      theme: seed.theme,
      branding: {
        ...website.settings.branding,
        logoText: website.settings.branding.logoText,
        tagline: seed.pages[0]?.seo.description ?? website.settings.branding.tagline,
      },
    };
    updateRecord("websites", website.id, { settings, updatedAt: nowIso() });
    const templateRow = one<{ id: string; installs: number }>("SELECT id, installs FROM templates WHERE key = ?", [seed.key]);
    if (templateRow) updateRecord("templates", templateRow.id, { installs: templateRow.installs + 1 });
  });

  if (input.actor) {
    void audit({
      tenantId: input.tenantId,
      actor: input.actor,
      action: "template.install",
      target: seed.name,
      detail: `Installed template ${seed.key}`,
    });
  }

  return { website: websiteByTenant(input.tenantId)!, pagesCreated: seed.pages.length };
}

const SINGLE_PAGE_ORDER: Section["type"][] = [
  "hero",
  "about",
  "programs",
  "teams",
  "coaches",
  "schedule",
  "gallery",
  "sponsors",
  "registration",
  "contact",
];

/** Onboarding writes either one long page or the template's full multipage structure. */
export function installStructure(input: { tenantId: string; templateKey: string; mode: "single" | "multi" }) {
  const seed = getTemplateSeed(input.templateKey) ?? TEMPLATE_SEEDS[0];
  const website = websiteByTenant(input.tenantId);
  if (!website) throw new Error("No website for tenant");

  if (input.mode === "multi") {
    const result = installTemplate({ tenantId: input.tenantId, templateKey: seed.key, mode: "replace" });
    return result;
  }

  transaction(() => {
    run("DELETE FROM pages WHERE website_id = ? AND tenant_id = ?", [website.id, input.tenantId]);
    const homeSections = seed.pages[0]?.sections ?? [];
    const ordered = SINGLE_PAGE_ORDER.map((type) =>
      homeSections.find((section) => section.type === type) ?? { type },
    );
    createPage({
      tenantId: input.tenantId,
      websiteId: website.id,
      title: "Home",
      slug: "home",
      isHome: true,
      templateKey: seed.key,
      seo: { title: `${website.name} | Official website`, description: seed.pages[0]?.seo.description ?? seed.description },
      seedSections: ordered,
    });
    updateRecord("websites", website.id, {
      settings: {
        ...website.settings,
        theme: seed.theme,
        footer: { ...website.settings.footer, about: seed.description },
        branding: { ...website.settings.branding, tagline: seed.pages[0]?.seo.description ?? "" },
      },
      updatedAt: nowIso(),
    });
    const templateRow = one<{ id: string; installs: number }>("SELECT id, installs FROM templates WHERE key = ?", [seed.key]);
    if (templateRow) updateRecord("templates", templateRow.id, { installs: templateRow.installs + 1 });
  });

  return { website: websiteByTenant(input.tenantId)!, pagesCreated: 1 };
}

export function rebuildPageFromTemplate(tenantId: string, pageId: string, templateKey: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  const seed = getTemplateSeed(templateKey) ?? TEMPLATE_SEEDS[0];
  transaction(() => {
    run("DELETE FROM sections WHERE page_id = ? AND tenant_id = ?", [pageId, tenantId]);
    seed.pages[0]?.sections.forEach((section, index) => insertSection(pageId, tenantId, section, index));
    updateRecord("pages", pageId, { templateKey: seed.key, updatedAt: nowIso(), status: "draft" });
  });
  const website = websiteByTenant(tenantId);
  if (website) updateRecord("websites", website.id, { settings: { ...website.settings, theme: seed.theme }, updatedAt: nowIso() });
}

export function duplicatePage(tenantId: string, pageId: string): PageRow {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  const sections = sectionsByPage(pageId);
  const copy = createPage({
    tenantId,
    websiteId: page.websiteId,
    title: `${page.title} (copy)`,
    slug: uniquePageSlug(page.websiteId, `${page.slug}-copy`),
    isHome: false,
    templateKey: page.templateKey,
    seo: { ...page.seo, title: `${page.seo.title} (copy)` },
  });
  for (const section of sections) {
    insertRecord("sections", {
      pageId: copy.id,
      tenantId,
      type: section.type,
      name: section.name,
      content: section.content,
      design: section.design,
      responsive: section.responsive,
      visible: section.visible,
      sortOrder: section.sortOrder,
      reusable: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
  }
  return pageById(copy.id)!;
}

export function removePage(tenantId: string, pageId: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  const websitePages = pagesByWebsite(page.websiteId);
  deleteRecord("pages", pageId, tenantId);
  const remaining = websitePages.filter((item) => item.id !== pageId);
  if (page.isHome && remaining[0]) {
    updateRecord("pages", remaining[0].id, { isHome: true, navLabel: "Home" });
  }
}

export function setHomePage(tenantId: string, pageId: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  for (const item of pagesByWebsite(page.websiteId)) updateRecord("pages", item.id, { isHome: item.id === pageId });
}

export function snapshotPage(page: PageRow, website: WebsiteRow): PageSnapshot {
  const sections = sectionsByPage(page.id).map((section) => ({
    id: section.id,
    type: section.type,
    name: section.name,
    content: section.content,
    design: section.design,
    responsive: section.responsive,
    visible: section.visible,
    sortOrder: section.sortOrder,
  }));
  return {
    schemaVersion: SCHEMA_VERSION,
    pageId: page.id,
    sections,
    theme: website.settings.theme,
    seo: page.seo,
    branding: website.settings.branding,
    publishedAt: nowIso(),
  };
}

export function publishPage(tenantId: string, pageId: string, actor?: { id: string; email: string }): PageRow {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  const website = websiteByTenant(tenantId);
  if (!website) throw new Error("No website");
  const snapshot = snapshotPage(page, website);
  const now = nowIso();
  transaction(() => {
    insertRecord("page_versions", {
      pageId,
      tenantId,
      kind: "published",
      label: "Published",
      snapshot,
      createdBy: actor?.id ?? null,
      createdAt: now,
    });
    updateRecord("pages", pageId, { status: "published", publishedAt: now, updatedAt: now });
    updateRecord("websites", website.id, { status: "live", publishedAt: website.publishedAt ?? now, updatedAt: now });
  });
  if (actor) void audit({ tenantId, actor, action: "page.publish", target: page.title, detail: `Published /${page.slug}` });
  return pageById(pageId)!;
}

export function unpublishPage(tenantId: string, pageId: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  updateRecord("pages", pageId, { status: "draft", updatedAt: nowIso() });
}

export function createRevision(tenantId: string, pageId: string, label: string, actor?: { id: string; email: string }) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  const website = websiteByTenant(tenantId);
  if (!website) throw new Error("No website");
  const snapshot = snapshotPage(page, website);
  const id = insertRecord("page_versions", {
    pageId,
    tenantId,
    kind: "revision",
    label: label || `Revision ${new Date().toLocaleString("en-US")}`,
    snapshot,
    createdBy: actor?.id ?? null,
    createdAt: nowIso(),
  });
  return id;
}

export function listVersions(pageId: string, kind?: string) {
  const rows = kind
    ? all<Record<string, unknown>>("SELECT * FROM page_versions WHERE page_id = ? AND kind = ? ORDER BY created_at DESC LIMIT 30", [pageId, kind])
    : all<Record<string, unknown>>("SELECT * FROM page_versions WHERE page_id = ? ORDER BY created_at DESC LIMIT 30", [pageId]);
  return rows.map((row) => ({
    id: String(row.id),
    kind: String(row.kind),
    label: String(row.label),
    createdAt: String(row.created_at),
    snapshot: JSON.parse(String(row.snapshot)) as PageSnapshot,
  }));
}

/** The live public page only ever reads the last published snapshot, so drafts never leak. */
export function publishedSnapshot(pageId: string): PageSnapshot | null {
  const row = one<{ snapshot: string }>(
    "SELECT snapshot FROM page_versions WHERE page_id = ? AND kind = 'published' ORDER BY created_at DESC LIMIT 1",
    [pageId],
  );
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.snapshot) as PageSnapshot;
    if (parsed.schemaVersion !== SCHEMA_VERSION || !Array.isArray(parsed.sections)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function restoreRevision(tenantId: string, pageId: string, versionId: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) throw new Error("FORBIDDEN");
  const row = one<{ snapshot: string }>("SELECT snapshot FROM page_versions WHERE id = ? AND page_id = ?", [versionId, pageId]);
  if (!row) throw new Error("Revision not found");
  const snapshot = JSON.parse(row.snapshot) as PageSnapshot;
  transaction(() => {
    run("DELETE FROM sections WHERE page_id = ? AND tenant_id = ?", [pageId, tenantId]);
    snapshot.sections.forEach((section, index) => {
      insertRecord("sections", {
        pageId,
        tenantId,
        type: section.type,
        name: section.name,
        content: section.content,
        design: { ...BASE_DESIGN, ...section.design },
        responsive: section.responsive,
        visible: section.visible,
        sortOrder: index,
        reusable: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    });
    updateRecord("pages", pageId, { updatedAt: nowIso(), status: "draft" });
  });
}

export function resolveNav(website: WebsiteRow, pages: PageRow[]): NavItem[] {
  const publicPages = pages.filter((page) => page.status === "published" && page.showInNav);
  const href = (page: PageRow) => (page.isHome ? "/" : `/${page.slug}`);
  const custom = website.settings.nav ?? [];
  if (custom.length) {
    const items: NavItem[] = [];
    for (const item of custom) {
      const match = pages.find((page) => href(page) === item.href);
      if (match && match.status !== "published") continue;
      items.push({
        ...item,
        children: (item.children ?? []).filter((child) => {
          const childMatch = pages.find((page) => href(page) === child.href);
          return !childMatch || childMatch.status === "published";
        }),
      });
    }
    return items;
  }
  return publicPages
    .filter((page) => !page.parentId)
    .sort((a, b) => Number(b.isHome) - Number(a.isHome) || a.sortOrder - b.sortOrder)
    .map((page) => ({
      id: page.id,
      label: page.navLabel || page.title,
      href: href(page),
      children: publicPages
        .filter((child) => child.parentId === page.id)
        .map((child) => ({ id: child.id, label: child.navLabel || child.title, href: href(child) })),
    }));
}

export function sectionSnapshotFromRow(section: Section): SectionSnapshot {
  return {
    id: section.id,
    type: section.type,
    name: section.name,
    content: section.content,
    design: { ...BASE_DESIGN, ...section.design },
    responsive: section.responsive,
    visible: section.visible,
    sortOrder: section.sortOrder,
  };
}

export function liveSections(pageId: string) {
  return sectionsByPage(pageId).map(sectionSnapshotFromRow);
}

export function normalizeSnapshotSections(snapshot: PageSnapshot): SectionSnapshot[] {
  return snapshot.sections
    .filter((section) => Boolean(SECTION_MAP[section.type]))
    .map((section) => ({
      ...section,
      design: { ...BASE_DESIGN, ...section.design },
      content: section.content ?? {},
      responsive: section.responsive ?? { hideDesktop: false, hideTablet: false, hideMobile: false },
    }));
}

export { mapSection, mapPage, rid, slugify };

import { nowIso, one, run, transaction } from "@/lib/db";
import { deleteRecord, insertRecord, pageById, sectionById, sectionsByPage, updateRecord } from "@/lib/db/repo";
import { rid } from "@/lib/ids";
import { BASE_DESIGN, SECTION_MAP, sectionDefaults } from "@/lib/sections/catalog";
import { uniquePageSlug } from "@/lib/services/site";
import type { PageStatus, Section, SectionContent, SectionDesign, SectionResponsive, SectionType, Seo } from "@/lib/types";

export const MAX_SECTIONS_PER_PAGE = 80;

export function ownedPage(tenantId: string, pageId: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) return undefined;
  return page;
}

export function ownedSection(tenantId: string, sectionId: string) {
  const section = sectionById(sectionId);
  if (!section || section.tenantId !== tenantId) return undefined;
  return section;
}

function resequence(pageId: string) {
  sectionsByPage(pageId).forEach((section, index) => {
    if (section.sortOrder !== index) updateRecord("sections", section.id, { sortOrder: index });
  });
}

export function addSection(tenantId: string, pageId: string, type: SectionType, atIndex?: number): Section {
  const page = ownedPage(tenantId, pageId);
  if (!page) throw new Error("FORBIDDEN");
  if (!SECTION_MAP[type]) throw new Error("Unknown section type");
  const existing = sectionsByPage(pageId);
  if (existing.length >= MAX_SECTIONS_PER_PAGE) throw new Error("This page has reached its section limit");

  const defaults = sectionDefaults(type);
  const index = atIndex === undefined ? existing.length : Math.max(0, Math.min(atIndex, existing.length));
  for (const section of existing) {
    if (section.sortOrder >= index) updateRecord("sections", section.id, { sortOrder: section.sortOrder + 1 });
  }
  const id = insertRecord("sections", {
    pageId,
    tenantId,
    type,
    name: SECTION_MAP[type].label,
    content: defaults.content,
    design: defaults.design,
    responsive: { hideDesktop: false, hideTablet: false, hideMobile: false },
    visible: true,
    sortOrder: index,
    reusable: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  updateRecord("pages", pageId, { updatedAt: nowIso() });
  return sectionById(id)!;
}

export function duplicateSection(tenantId: string, sectionId: string): Section {
  const section = ownedSection(tenantId, sectionId);
  if (!section) throw new Error("FORBIDDEN");
  const siblings = sectionsByPage(section.pageId);
  if (siblings.length >= MAX_SECTIONS_PER_PAGE) throw new Error("Section limit reached");
  const index = section.sortOrder + 1;
  for (const sibling of siblings) {
    if (sibling.sortOrder >= index) updateRecord("sections", sibling.id, { sortOrder: sibling.sortOrder + 1 });
  }
  const id = insertRecord("sections", {
    pageId: section.pageId,
    tenantId,
    type: section.type,
    name: section.name,
    content: section.content,
    design: section.design,
    responsive: section.responsive,
    visible: section.visible,
    sortOrder: index,
    reusable: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  return sectionById(id)!;
}

export function deleteSection(tenantId: string, sectionId: string) {
  const section = ownedSection(tenantId, sectionId);
  if (!section) throw new Error("FORBIDDEN");
  if (section.reusable) {
    // Global library entries are deleted from the library, not the canvas.
    deleteRecord("sections", sectionId, tenantId);
    return;
  }
  deleteRecord("sections", sectionId, tenantId);
  resequence(section.pageId);
  updateRecord("pages", section.pageId, { updatedAt: nowIso() });
}

export interface SectionPatch {
  name?: string;
  content?: SectionContent;
  design?: Partial<SectionDesign>;
  responsive?: Partial<SectionResponsive>;
  visible?: boolean;
  reusable?: boolean;
}

export function updateSection(tenantId: string, sectionId: string, patch: SectionPatch): Section {
  const section = ownedSection(tenantId, sectionId);
  if (!section) throw new Error("FORBIDDEN");
  const data: Record<string, unknown> = { updatedAt: nowIso() };
  if (patch.name !== undefined) data.name = patch.name.slice(0, 80);
  if (patch.content) data.content = { ...section.content, ...patch.content };
  if (patch.design) data.design = { ...BASE_DESIGN, ...section.design, ...patch.design };
  if (patch.responsive) data.responsive = { ...section.responsive, ...patch.responsive };
  if (patch.visible !== undefined) data.visible = patch.visible;
  if (patch.reusable !== undefined) data.reusable = patch.reusable;
  updateRecord("sections", sectionId, data);
  updateRecord("pages", section.pageId, { updatedAt: nowIso() });
  return sectionById(sectionId)!;
}

export function moveSection(tenantId: string, sectionId: string, direction: "up" | "down") {
  const section = ownedSection(tenantId, sectionId);
  if (!section) throw new Error("FORBIDDEN");
  const siblings = sectionsByPage(section.pageId);
  const index = siblings.findIndex((item) => item.id === sectionId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= siblings.length) return;
  const swap = siblings[target];
  const a = swap.sortOrder;
  const b = section.sortOrder;
  if (a === b) {
    updateRecord("sections", section.id, { sortOrder: target });
    updateRecord("sections", swap.id, { sortOrder: index });
  } else {
    updateRecord("sections", section.id, { sortOrder: a });
    updateRecord("sections", swap.id, { sortOrder: b });
  }
  updateRecord("pages", section.pageId, { updatedAt: nowIso() });
}

export function reorderSections(tenantId: string, pageId: string, orderedIds: string[]) {
  const page = ownedPage(tenantId, pageId);
  if (!page) throw new Error("FORBIDDEN");
  const siblings = sectionsByPage(pageId);
  const valid = new Set(siblings.map((section) => section.id));
  const ordered = orderedIds.filter((id) => valid.has(id));
  for (const section of siblings) if (!ordered.includes(section.id)) ordered.push(section.id);
  ordered.forEach((id, index) => updateRecord("sections", id, { sortOrder: index }));
  updateRecord("pages", pageId, { updatedAt: nowIso() });
}

export function saveAsReusable(tenantId: string, sectionId: string, name?: string) {
  const section = ownedSection(tenantId, sectionId);
  if (!section) throw new Error("FORBIDDEN");
  const id = insertRecord("sections", {
    pageId: section.pageId,
    tenantId,
    type: section.type,
    name: (name || `${section.name} (custom)`).slice(0, 80),
    content: section.content,
    design: section.design,
    responsive: section.responsive,
    visible: true,
    sortOrder: 0,
    reusable: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  return id;
}

export function insertReusableSection(tenantId: string, pageId: string, reusableId: string): Section {
  const page = ownedPage(tenantId, pageId);
  const source = ownedSection(tenantId, reusableId);
  if (!page || !source || !source.reusable) throw new Error("FORBIDDEN");
  const siblings = sectionsByPage(pageId);
  if (siblings.length >= MAX_SECTIONS_PER_PAGE) throw new Error("Section limit reached");
  const id = insertRecord("sections", {
    pageId,
    tenantId,
    type: source.type,
    name: source.name,
    content: source.content,
    design: source.design,
    responsive: source.responsive,
    visible: true,
    sortOrder: siblings.length,
    reusable: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  return sectionById(id)!;
}

export interface PageMetaPatch {
  title?: string;
  slug?: string;
  seo?: Partial<Seo>;
  status?: PageStatus;
  navLabel?: string;
  showInNav?: boolean;
  parentId?: string | null;
  sortOrder?: number;
}

export function updatePageMeta(tenantId: string, pageId: string, patch: PageMetaPatch) {
  const page = ownedPage(tenantId, pageId);
  if (!page) throw new Error("FORBIDDEN");
  const data: Record<string, unknown> = { updatedAt: nowIso() };
  if (patch.title !== undefined) data.title = patch.title.slice(0, 120) || page.title;
  if (patch.slug !== undefined && patch.slug !== page.slug) {
    data.slug = uniquePageSlug(page.websiteId, patch.slug || patch.title || page.slug, page.id);
  }
  if (patch.seo) data.seo = { ...page.seo, ...patch.seo };
  if (patch.navLabel !== undefined) data.navLabel = patch.navLabel.slice(0, 40);
  if (patch.showInNav !== undefined) data.showInNav = patch.showInNav;
  if (patch.parentId !== undefined) {
    if (patch.parentId && patch.parentId !== page.id && pageById(patch.parentId)?.tenantId === tenantId) data.parentId = patch.parentId;
    else data.parentId = null;
  }
  if (patch.sortOrder !== undefined) data.sortOrder = patch.sortOrder;
  if (patch.status !== undefined && patch.status !== "published") data.status = patch.status;
  updateRecord("pages", pageId, data);
  return pageById(pageId)!;
}

/** Persists the whole editor document atomically. Section ids are preserved for stable undo/redo. */
export function savePageDocument(
  tenantId: string,
  pageId: string,
  input: { sections: { id?: string; type: SectionType; name?: string; content: SectionContent; design: Partial<SectionDesign>; responsive: Partial<SectionResponsive>; visible?: boolean }[]; title?: string; seo?: Partial<Seo> },
) {
  const page = ownedPage(tenantId, pageId);
  if (!page) throw new Error("FORBIDDEN");
  if (input.sections.length > MAX_SECTIONS_PER_PAGE) throw new Error("Section limit reached");

  transaction(() => {
    const keepIds: string[] = [];
    input.sections.forEach((incoming, index) => {
      if (!SECTION_MAP[incoming.type]) return;
      const existing = incoming.id ? sectionById(incoming.id) : undefined;
      const validExisting = existing && existing.tenantId === tenantId && existing.pageId === pageId ? existing : undefined;
      const design = { ...BASE_DESIGN, ...(validExisting?.design ?? {}), ...incoming.design };
      if (validExisting) {
        updateRecord("sections", validExisting.id, {
          content: incoming.content,
          design,
          responsive: { ...validExisting.responsive, ...incoming.responsive },
          visible: incoming.visible ?? true,
          sortOrder: index,
          name: incoming.name ?? validExisting.name,
          updatedAt: nowIso(),
        });
        keepIds.push(validExisting.id);
      } else {
        const candidate = incoming.id && !sectionById(incoming.id) ? incoming.id : undefined;
        const id = insertRecord("sections", {
          ...(candidate ? { id: candidate } : {}),
          pageId,
          tenantId,
          type: incoming.type,
          name: incoming.name ?? SECTION_MAP[incoming.type].label,
          content: incoming.content,
          design,
          responsive: { hideDesktop: false, hideTablet: false, hideMobile: false, ...incoming.responsive },
          visible: incoming.visible ?? true,
          sortOrder: index,
          reusable: false,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        });
        keepIds.push(id);
      }
    });
    const existingRows = sectionsByPage(pageId);
    for (const row of existingRows) {
      if (!keepIds.includes(row.id) && !row.reusable) deleteRecord("sections", row.id, tenantId);
    }
    const data: Record<string, unknown> = { updatedAt: nowIso() };
    if (input.title !== undefined) data.title = input.title.slice(0, 120) || page.title;
    if (input.seo) data.seo = { ...page.seo, ...input.seo };
    updateRecord("pages", pageId, data);
  });
}

export function pageStats(pageId: string) {
  const sections = sectionsByPage(pageId);
  return {
    total: sections.length,
    hidden: sections.filter((section) => !section.visible).length,
    types: Array.from(new Set(sections.map((section) => section.type))),
  };
}

export function findSectionOrThrow(tenantId: string, sectionId: string) {
  const section = one<Record<string, unknown>>("SELECT * FROM sections WHERE id = ? AND tenant_id = ?", [sectionId, tenantId]);
  if (!section) throw new Error("FORBIDDEN");
  return section;
}

export { run, rid };

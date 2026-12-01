import { revalidatePath } from "next/cache";
import { pageById, platformSettings, sectionsByPage, websiteByTenant } from "@/lib/db/repo";
import { nowIso } from "@/lib/db";
import { savePageDocument } from "@/lib/services/sections";
import { handleApiError, requireApiTenant, assertSameOrigin, jsonError } from "@/lib/api";
import { PLAN_LABEL, canUseSection, sectionMinPlan, sectionPlanMap } from "@/lib/features";
import { SECTION_MAP } from "@/lib/sections/catalog";
import type { Seo, SectionDesign, SectionResponsive, SectionType } from "@/lib/types";

interface Body {
  sections?: {
    id?: string;
    type: SectionType;
    name?: string;
    content: Record<string, string | number | boolean>;
    design: Partial<SectionDesign>;
    responsive: Partial<SectionResponsive>;
    visible?: boolean;
  }[];
  title?: string;
  seo?: Partial<Seo>;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await assertSameOrigin(request);
    const context = await requireApiTenant();
    const { id } = await params;
    const page = pageById(id);
    if (!page || page.tenantId !== context.tenantId) return jsonError(404, "Page not found");

    const body = (await request.json()) as Body;
    if (!Array.isArray(body.sections)) return jsonError(400, "Sections payload is required");

    // Plan gate: existing sections keep working, but a brand-new section must be allowed by the plan.
    const planMap = sectionPlanMap(platformSettings());
    const existingIds = new Set(sectionsByPage(id).map((section) => section.id));
    const blocked = body.sections.find((section) => !existingIds.has(section.id ?? "") && !canUseSection(planMap, context.tenant?.planKey, section.type));
    if (blocked) {
      const label = SECTION_MAP[blocked.type]?.label ?? blocked.type;
      const required = PLAN_LABEL[sectionMinPlan(planMap, blocked.type)];
      return jsonError(403, `${label} is available on the ${required} plan. Upgrade to add it.`);
    }

    savePageDocument(context.tenantId, id, {
      sections: body.sections,
      title: typeof body.title === "string" ? body.title.slice(0, 120) : undefined,
      seo: body.seo,
    });

    const website = websiteByTenant(context.tenantId);
    if (website) revalidatePath(`/s/${website.subdomain}`, "layout");
    revalidatePath("/dashboard/pages");
    return Response.json({ ok: true, savedAt: nowIso() });
  } catch (error) {
    return handleApiError(error);
  }
}

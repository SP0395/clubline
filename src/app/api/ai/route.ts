import { z } from "zod";
import { handleApiError, requireApiTenant, assertSameOrigin, jsonError } from "@/lib/api";
import { generateCopy, type AiKind } from "@/lib/services/ai";
import { platformSettings } from "@/lib/db/repo";
import { canUseSection, planFeature, sectionPlanMap } from "@/lib/features";
import { SECTION_DEFS } from "@/lib/sections/catalog";
import { rateLimit } from "@/lib/rate-limit";

const KINDS = ["hero", "copy", "seo", "faq", "rewrite", "section-ideas", "template-advice", "page-plan"] as const;

const schema = z.object({
  kind: z.enum(KINDS),
  brief: z.string().max(600).default(""),
  field: z.string().max(40).optional(),
  fieldLabel: z.string().max(80).optional(),
  current: z.string().max(2000).optional(),
  existing: z.array(z.string().max(30)).max(40).optional(),
});

export async function POST(request: Request) {
  try {
    await assertSameOrigin(request);
    const context = await requireApiTenant();
    const settings = platformSettings();
    if (!planFeature(settings, context.tenant!.planKey, "ai")) return jsonError(403, "The AI assistant is not included in your plan");

    if (!rateLimit(`ai:${context.tenantId}`, 25, 3600)) return jsonError(429, "AI limit reached for this hour");

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return jsonError(400, "Describe what you need in 600 characters or fewer");

    // The server decides which sections a draft may contain, so a plan can never
    // hand a Starter tenant a Pro section that the save route would reject.
    const disabled = (settings.disabledSections as string[]) ?? [];
    const plans = sectionPlanMap(settings);
    const allowed = SECTION_DEFS
      .filter((def) => !disabled.includes(def.type) && canUseSection(plans, context.tenant!.planKey, def.type))
      .map((def) => def.type);

    const result = await generateCopy({
      kind: parsed.data.kind as AiKind,
      brief: parsed.data.brief,
      organization: context.tenant!.name,
      sport: context.tenant!.sport,
      planKey: context.tenant!.planKey,
      field: parsed.data.field,
      fieldLabel: parsed.data.fieldLabel,
      current: parsed.data.current,
      existing: parsed.data.existing,
      allowed,
    });
    return Response.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

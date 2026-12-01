import { revalidatePath } from "next/cache";
import { pageById, templateByKey, websiteByTenant } from "@/lib/db/repo";
import { rebuildPageFromTemplate } from "@/lib/services/site";
import { handleApiError, requireApiTenant, assertSameOrigin, jsonError } from "@/lib/api";
import { audit } from "@/lib/services/audit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await assertSameOrigin(request);
    const context = await requireApiTenant();
    const { id } = await params;
    const page = pageById(id);
    if (!page || page.tenantId !== context.tenantId) return jsonError(404, "Page not found");

    const body = (await request.json()) as { templateKey?: string };
    if (!body.templateKey) return jsonError(400, "Choose a template");
    const template = templateByKey(body.templateKey);
    if (!template || template.status !== "published") return jsonError(404, "Template not found");

    const plan = context.tenant!.planKey;
    if (template.tier === "premium" && plan === "starter") {
      return jsonError(403, "Premium templates require the Growth plan or above");
    }

    rebuildPageFromTemplate(context.tenantId, id, template.key);
    await audit({ tenantId: context.tenantId, actor: context.user, action: "page.template", target: template.name, detail: `Applied ${template.key} to /${page.slug}` });
    const website = websiteByTenant(context.tenantId);
    if (website) revalidatePath(`/s/${website.subdomain}`, "layout");
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

import { saveAsReusable, ownedSection } from "@/lib/services/sections";
import { handleApiError, requireApiTenant, assertSameOrigin, jsonError } from "@/lib/api";
import { audit } from "@/lib/services/audit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await assertSameOrigin(request);
    const context = await requireApiTenant();
    const { id } = await params;
    const section = ownedSection(context.tenantId, id);
    if (!section) return jsonError(404, "Section not found");

    const body = (await request.json().catch(() => ({}))) as { name?: string };
    const reusableId = saveAsReusable(context.tenantId, id, body.name);
    await audit({ tenantId: context.tenantId, actor: context.user, action: "section.reusable", target: section.name });
    return Response.json({ ok: true, id: reusableId });
  } catch (error) {
    return handleApiError(error);
  }
}

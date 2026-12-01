import { revalidatePath } from "next/cache";
import { pageById, websiteByTenant } from "@/lib/db/repo";
import { publishPage } from "@/lib/services/site";
import { handleApiError, requireApiTenant, assertSameOrigin, jsonError } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await assertSameOrigin(request);
    const context = await requireApiTenant();
    const { id } = await params;
    const page = pageById(id);
    if (!page || page.tenantId !== context.tenantId) return jsonError(404, "Page not found");

    const published = publishPage(context.tenantId, id, context.user);
    const website = websiteByTenant(context.tenantId);
    if (website) revalidatePath(`/s/${website.subdomain}`, "layout");
    revalidatePath(`/preview/${id}`);
    revalidatePath("/dashboard/pages");
    return Response.json({ ok: true, publishedAt: published.publishedAt });
  } catch (error) {
    return handleApiError(error);
  }
}

import { revalidatePath } from "next/cache";
import { pageById } from "@/lib/db/repo";
import { createRevision, listVersions, restoreRevision } from "@/lib/services/site";
import { handleApiError, requireApiTenant, assertSameOrigin, jsonError } from "@/lib/api";

async function ownedPage(tenantId: string, pageId: string) {
  const page = pageById(pageId);
  if (!page || page.tenantId !== tenantId) return null;
  return page;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const context = await requireApiTenant();
    const { id } = await params;
    if (!(await ownedPage(context.tenantId, id))) return jsonError(404, "Page not found");
    const versions = listVersions(id).map((version) => ({
      id: version.id,
      kind: version.kind,
      label: version.label,
      createdAt: version.createdAt,
      sectionCount: version.snapshot.sections.length,
    }));
    return Response.json({ revisions: versions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await assertSameOrigin(request);
    const context = await requireApiTenant();
    const { id } = await params;
    if (!(await ownedPage(context.tenantId, id))) return jsonError(404, "Page not found");

    const body = (await request.json().catch(() => ({}))) as { action?: string; versionId?: string; label?: string };
    if (body.action === "restore") {
      if (!body.versionId) return jsonError(400, "Choose a revision to restore");
      restoreRevision(context.tenantId, id, body.versionId);
    } else if (body.action === "revision") {
      createRevision(context.tenantId, id, String(body.label ?? "").slice(0, 120), context.user);
    } else {
      return jsonError(400, "Unknown revision action");
    }

    revalidatePath(`/editor/${id}`);
    revalidatePath(`/preview/${id}`);
    return Response.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

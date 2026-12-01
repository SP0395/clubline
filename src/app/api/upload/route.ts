import fs from "node:fs/promises";
import path from "node:path";
import { insertRecord, mediaForTenant, subscriptionFor } from "@/lib/db/repo";
import { nowIso } from "@/lib/db";
import { rid } from "@/lib/ids";
import { catalogPlan } from "@/lib/plan-catalog";
import { handleApiError, requireApiTenant, assertSameOrigin, jsonError, safeReturnTo } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/services/audit";

const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export async function POST(request: Request) {
  try {
    await assertSameOrigin(request);
    const context = await requireApiTenant();
    if (!rateLimit(`upload:${context.tenantId}`, 40, 3600)) return jsonError(429, "Upload limit reached for this hour");

    const form = await request.formData();
    const file = form.get("file");
    const returnTo = safeReturnTo(String(form.get("returnTo") ?? ""), "/dashboard/website");

    if (!(file instanceof File)) {
      return jsonError(400, "Choose a file to upload");
    }
    const extension = ALLOWED[file.type];
    if (!extension) return jsonError(415, "Upload a JPG, PNG, WebP, GIF, AVIF, MP4 or WebM file");
    if (file.size > MAX_BYTES) return jsonError(413, "Files must be 20 MB or smaller");

    const subscription = subscriptionFor(context.tenantId);
    const limitMb = subscription?.storageLimitMb ?? catalogPlan(context.tenant?.planKey).storageMb;
    const usedBytes = mediaForTenant(context.tenantId).reduce((sum, item) => sum + item.size, 0);
    if (usedBytes + file.size > limitMb * 1024 * 1024) {
      return jsonError(413, `This file would exceed your ${Math.round(limitMb / 1024)} GB storage limit. Delete media or upgrade your plan.`);
    }

    const isVercel = !!process.env.VERCEL;
    const baseDir = isVercel ? "/tmp/uploads" : path.join(process.cwd(), "public", "uploads");
    const dir = path.join(baseDir, context.tenantId.replace(/[^a-zA-Z0-9_-]/g, ""));
    await fs.mkdir(dir, { recursive: true });
    const name = `${rid("media")}.${extension}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(dir, name), buffer);

    const url = `/uploads/${context.tenantId.replace(/[^a-zA-Z0-9_-]/g, "")}/${name}`;
    const id = insertRecord("media", {
      tenantId: context.tenantId,
      name: file.name.slice(0, 120) || name,
      url,
      mime: file.type,
      size: file.size,
      width: 0,
      height: 0,
      createdAt: nowIso(),
    });
    await audit({ tenantId: context.tenantId, actor: context.user, action: "media.upload", target: file.name, detail: `${Math.round(file.size / 1024)} KB` });

    const wantsHtml = request.headers.get("accept")?.includes("text/html");
    if (wantsHtml && form.get("returnTo")) {
      return Response.redirect(new URL(`${returnTo}${returnTo.includes("?") ? "&" : "?"}uploaded=1`, request.url), 303);
    }
    return Response.json({ id, url, name: file.name, size: file.size, mime: file.type });
  } catch (error) {
    return handleApiError(error);
  }
}

import { headers } from "next/headers";
import { insertRecord, sportsData, tenantById, websiteBySubdomain } from "@/lib/db/repo";
import { nowIso } from "@/lib/db";
import { jsonError, safeReturnTo } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { notify } from "@/lib/services/audit";

function clean(value: FormDataEntryValue | null, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

export async function POST(request: Request) {
  let fallback = "/";
  try {
    const form = await request.formData();
    const site = clean(form.get("site"), 80).toLowerCase();
    const website = site ? websiteBySubdomain(site) : null;
    if (!website) return jsonError(404, "Website not found");
    const tenant = tenantById(website.tenantId);
    if (!tenant || tenant.status !== "active") return jsonError(403, "This website is not accepting submissions");

    const returnTo = safeReturnTo(String(form.get("returnTo") ?? ""), `/s/${website.subdomain}`);
    fallback = returnTo;

    const name = clean(form.get("name"), 120);
    const email = clean(form.get("email"), 160).toLowerCase();
    const phone = clean(form.get("phone"), 40);
    const ageGroup = clean(form.get("ageGroup"), 60);
    const rawMessage = clean(form.get("message"), 2000);
    if (!name) return jsonError(400, "Enter your name");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return jsonError(400, "Enter a valid email address");

    const headerStore = await headers();
    const ip = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() || headerStore.get("x-real-ip") || "127.0.0.1";
    if (!rateLimit(`registration:${website.tenantId}:${ip}`, 8, 3600)) {
      return jsonError(429, "Too many submissions from this connection. Try again later.");
    }
    if (!rateLimit(`registration-tenant:${website.tenantId}`, 120, 3600)) {
      return jsonError(429, "This form is receiving a lot of submissions right now. Try again shortly.");
    }

    const requestedFormId = clean(form.get("formId"), 80);
    const forms = sportsData(website.tenantId).forms;
    const matched = requestedFormId ? forms.find((item) => item.id === requestedFormId) : forms[0];
    if (requestedFormId && !matched) return jsonError(400, "That form is no longer available");
    if (matched && !matched.active) return jsonError(403, "This form is closed");

    const message = [ageGroup ? `Age group: ${ageGroup}` : "", rawMessage].filter(Boolean).join("\n\n");
    insertRecord("submissions", {
      tenantId: website.tenantId,
      formId: matched?.id ?? null,
      name,
      email,
      phone,
      message,
      createdAt: nowIso(),
      status: "new",
    });
    notify({ tenantId: website.tenantId, title: `New registration from ${name}`, body: email, kind: "submission" });

    return Response.redirect(new URL(returnTo, request.url), 303);
  } catch {
    return Response.redirect(new URL(`${fallback}${fallback.includes("?") ? "&" : "?"}message=${encodeURIComponent("We could not send that. Please try again.")}`, request.url), 303);
  }
}

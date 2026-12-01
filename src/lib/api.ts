import { headers } from "next/headers";
import { authContext, type AuthContext } from "@/lib/auth/guards";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function jsonError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

/** Rejects cross-site state changes. Browser form posts send Origin; compare it to Host. */
export async function assertSameOrigin(request: Request): Promise<void> {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Non-browser clients omit Origin, so fall back to the fetch metadata header.
    if (request.headers.get("sec-fetch-site") === "cross-site") throw new ApiError(403, "Cross-site request blocked");
    return;
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? (await headers()).get("host");
  try {
    if (new URL(origin).host !== host) throw new ApiError(403, "Cross-site request blocked");
  } catch {
    throw new ApiError(403, "Cross-site request blocked");
  }
}

export async function requireApiContext(): Promise<AuthContext> {
  const context = await authContext();
  if (!context) throw new ApiError(401, "Sign in to continue");
  return context;
}

export async function requireApiTenant(): Promise<AuthContext & { tenantId: string }> {
  const context = await requireApiContext();
  if (!context.tenant) throw new ApiError(403, "No organization linked to this account");
  if (context.tenant.status !== "active") throw new ApiError(403, "Organization suspended");
  return { ...context, tenantId: context.tenant.id };
}

export function handleApiError(error: unknown): Response {
  if (error instanceof ApiError) return jsonError(error.status, error.message);
  const message = error instanceof Error ? error.message : "Unexpected error";
  if (message === "FORBIDDEN" || message === "UNAUTHORIZED") return jsonError(403, "You do not have access to this resource");
  console.error("[api]", error);
  return jsonError(500, "Something went wrong");
}

export function safeReturnTo(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

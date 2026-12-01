import { notFound, redirect } from "next/navigation";
import { readSession } from "@/lib/auth/session";
import { listMembershipsForUser, tenantById } from "@/lib/db/repo";
import type { MembershipRow, TenantRow, UserRow } from "@/lib/types";

export interface AuthContext {
  user: UserRow;
  tenant: TenantRow | null;
  membership: MembershipRow | null;
  impersonating: boolean;
}

/** Every authenticated request resolves its tenant from the session, never from a URL or body param. */
export async function authContext(): Promise<AuthContext | null> {
  const session = await readSession();
  if (!session) return null;

  if (session.user.role === "super_admin" && session.impersonatedTenantId) {
    const tenant = tenantById(session.impersonatedTenantId);
    if (tenant) return { user: session.user, tenant, membership: null, impersonating: true };
  }

  const memberships = listMembershipsForUser(session.user.id);
  const membership = memberships[0] ?? null;
  const tenant = membership ? tenantById(membership.tenantId) ?? null : null;
  return { user: session.user, tenant, membership, impersonating: false };
}

export async function requireUser(next = "/dashboard"): Promise<AuthContext> {
  const context = await authContext();
  if (!context) redirect(`/login?next=${encodeURIComponent(next)}`);
  return context;
}

export async function requireSuperAdmin(next = "/admin"): Promise<AuthContext> {
  const context = await requireUser(next);
  if (context.user.role !== "super_admin") notFound();
  return context;
}

/** Tenant-scoped guard used by every client dashboard page and editor route. */
export async function requireTenant(next = "/dashboard"): Promise<AuthContext & { tenant: TenantRow; tenantId: string }> {
  const context = await requireUser(next);
  if (!context.tenant) redirect("/onboarding");
  return { ...context, tenant: context.tenant, tenantId: context.tenant.id };
}

/**
 * Owner-only guard for actions that change money, access or the tenant itself
 * (billing, team management, organization profile, domains). `next` is the page
 * to bounce back to with an explanation.
 */
export async function requireTenantOwner(next = "/dashboard"): Promise<AuthContext & { tenant: TenantRow; tenantId: string }> {
  const context = await requireTenant(next);
  if (context.user.role === "super_admin") return context;
  if (context.membership?.role !== "owner") {
    const target = next.includes("?") ? `${next}&` : `${next}?`;
    redirect(`${target}error=${encodeURIComponent("Only the workspace owner can do that")}`);
  }
  return context;
}

export function canManageTenant(context: AuthContext, tenantId: string): boolean {
  if (context.user.role === "super_admin") return true;
  return context.membership?.tenantId === tenantId;
}

export function assertTenant(context: AuthContext | null, tenantId: string): asserts context is AuthContext {
  if (!context) throw new Error("UNAUTHORIZED");
  if (context.user.role === "super_admin") return;
  if (!context.membership || context.membership.tenantId !== tenantId) throw new Error("FORBIDDEN");
}

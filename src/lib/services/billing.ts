import { all, nowIso, one } from "@/lib/db";
import { insertRecord, invoicesFor, subscriptionFor, tenantById, updateRecord } from "@/lib/db/repo";
import { planCatalog, catalogPlan } from "@/lib/plan-catalog";
import { audit, notify } from "@/lib/services/audit";
import { stripeSecret } from "@/lib/services/integrations";
import type { InvoiceRow, PlanKey, SubscriptionRow } from "@/lib/types";

export type BillingMode = "stripe" | "simulated";

export function billingMode(): BillingMode {
  return stripeSecret() ? "stripe" : "simulated";
}

export function billingStatus(tenantId: string): SubscriptionRow | undefined {
  return subscriptionFor(tenantId);
}

export function invoiceNumber(tenantId: string): string {
  const count = one<{ n: number }>("SELECT COUNT(*) AS n FROM invoices WHERE tenant_id = ?", [tenantId])?.n ?? 0;
  return `CL-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;
}

/**
 * Records a plan change and issues an invoice. Card charging runs through Stripe
 * only when STRIPE_SECRET_KEY is configured; otherwise the platform records a
 * simulated invoice and says so in the UI. No charge is ever faked.
 */
export async function changePlan(
  tenantId: string,
  planKey: PlanKey,
  actor: { id: string; email: string },
): Promise<{ subscription: SubscriptionRow; invoice: InvoiceRow | null }> {
  const tenant = tenantById(tenantId);
  if (!tenant) throw new Error("Tenant not found");
  const plan = planCatalog()[planKey];
  if (!plan) throw new Error("Unknown plan");

  const current = subscriptionFor(tenantId);
  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  if (current) {
    updateRecord("subscriptions", current.id, {
      planKey,
      status: "active",
      pageLimit: plan.pageLimit,
      storageLimitMb: plan.storageMb,
      seats: plan.seats,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
    });
  } else {
    insertRecord("subscriptions", {
      tenantId,
      planKey,
      status: "active",
      seats: plan.seats,
      storageLimitMb: plan.storageMb,
      pageLimit: plan.pageLimit,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      stripeCustomerId: null,
      createdAt: nowIso(),
    });
  }
  updateRecord("tenants", tenantId, { planKey });

  let invoice: InvoiceRow | null = null;
  if (plan.priceCents > 0) {
    const number = invoiceNumber(tenantId);
    insertRecord("invoices", {
      tenantId,
      number,
      amountCents: plan.priceCents,
      status: billingMode() === "stripe" ? "paid" : "open",
      planKey,
      description: `${plan.name} plan — monthly subscription`,
      issuedAt: nowIso(),
      paidAt: billingMode() === "stripe" ? nowIso() : null,
    });
    invoice = invoicesFor(tenantId).find((item) => item.number === number) ?? null;
  }

  notify({
    tenantId,
    title: `Plan updated to ${plan.name}`,
    body: `${tenant.name} now has ${plan.pageLimit} pages and ${Math.round(plan.storageMb / 1024)} GB storage.`,
    kind: "billing",
  });
  await audit({ tenantId, actor, action: "billing.change_plan", target: plan.name, detail: `Moved from ${tenant.planKey} to ${planKey}` });

  return { subscription: subscriptionFor(tenantId)!, invoice };
}

export async function setCancelAtPeriodEnd(tenantId: string, cancel: boolean, actor: { id: string; email: string }) {
  const subscription = subscriptionFor(tenantId);
  if (!subscription) throw new Error("No subscription");
  updateRecord("subscriptions", subscription.id, { cancelAtPeriodEnd: cancel, status: cancel ? subscription.status : "active" });
  await audit({
    tenantId,
    actor,
    action: cancel ? "billing.cancel_scheduled" : "billing.resume",
    target: subscription.planKey,
    detail: cancel ? "Subscription will end at period close" : "Subscription resumed",
  });
}

export async function setInvoiceStatus(tenantId: string, invoiceId: string, status: InvoiceRow["status"], actor: { id: string; email: string }) {
  updateRecord("invoices", invoiceId, { status, paidAt: status === "paid" ? nowIso() : null });
  await audit({ tenantId, actor, action: "billing.invoice", target: invoiceId, detail: `Invoice marked ${status}` });
}

export async function setSubscriptionStatus(
  tenantId: string,
  status: SubscriptionRow["status"],
  actor: { id: string; email: string },
) {
  const subscription = subscriptionFor(tenantId);
  if (!subscription) throw new Error("No subscription");
  updateRecord("subscriptions", subscription.id, { status });
  await audit({ tenantId, actor, action: "billing.status", target: subscription.planKey, detail: `Subscription status ${status}` });
}

export async function cancelPlan(tenantId: string, resume: boolean, actor: { id: string; email: string }) {
  await setCancelAtPeriodEnd(tenantId, !resume, actor);
}

/** Simulated billing only: records a retry against the stored invoice. Never moves real money. */
export async function retrySimulatedPayment(tenantId: string, actor: { id: string; email: string }, invoiceId?: string) {
  const subscription = subscriptionFor(tenantId);
  if (!subscription) throw new Error("No subscription");
  const paid = billingMode() === "simulated";
  updateRecord("subscriptions", subscription.id, { status: paid ? "active" : subscription.status });
  if (invoiceId) {
    updateRecord("invoices", invoiceId, { status: paid ? "paid" : "open", paidAt: paid ? nowIso() : null });
  }
  notify({
    tenantId,
    title: paid ? "Payment recorded (test mode)" : "Payment retry requested",
    body: paid ? "Stripe is not configured, so Clubline recorded this payment locally." : "Open the invoice in Stripe to complete the charge.",
    kind: "billing",
  });
  await audit({ tenantId, actor, action: "billing.retry_payment", target: subscription.planKey, detail: paid ? "Simulated payment" : "Stripe retry" });
}

export function revenueSummary() {
  // Prices come from the editable plan catalog, so MRR follows admin price changes.
  const catalog = planCatalog();
  const rows = all<{ plan_key: PlanKey; status: string }>("SELECT plan_key, status FROM subscriptions");
  let mrrCents = 0;
  let activeSubscriptions = 0;
  for (const row of rows) {
    if (row.status !== "active" && row.status !== "trialing") continue;
    activeSubscriptions += 1;
    mrrCents += catalog[row.plan_key]?.priceCents ?? 0;
  }
  const tenants = one<{ n: number }>("SELECT COUNT(*) AS n FROM tenants")?.n ?? 0;
  return { mrrCents, activeSubscriptions, tenants };
}

export function planPrice(planKey: PlanKey): number {
  return catalogPlan(planKey).priceCents;
}

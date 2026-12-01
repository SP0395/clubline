import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { invoicesFor, platformSettings, subscriptionFor, websiteByTenant } from "@/lib/db/repo";
import { billingMode } from "@/lib/services/billing";
import { formatPrice, PLAN_ORDER } from "@/lib/plans";
import { planCatalog } from "@/lib/plan-catalog";
import { planFeature } from "@/lib/features";
import { planEntitlements } from "@/lib/entitlements";
import { formatShortDate, money } from "@/lib/format";
import { changePlanAction, cancelPlanAction, retryPaymentAction } from "@/app/actions/site";
import { Badge, buttonPrimary, Card, PageHeader, StatCard, TableShell } from "@/components/ui";

export const metadata = { title: "Subscription — Clubline" };

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const subscription = subscriptionFor(context.tenantId);
  const invoices = invoicesFor(context.tenantId);
  const plans = planCatalog();
  const plan = plans[context.tenant.planKey] ?? plans.starter;
  const settings = platformSettings();
  const mode = billingMode();
  const catalog = planEntitlements(settings, context.tenant.planKey);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Growth"
        title="Subscription"
        description="Change plans, review invoices and manage renewal. Plan limits apply immediately across pages, storage and features."
      />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Subscription updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className={`rounded-lg border px-3 py-2 text-[11.5px] ${mode === "stripe" ? "border-mint/30 bg-mint/10 text-mint" : "border-amber/30 bg-amber/10 text-amber"}`}>
        {mode === "stripe"
          ? "Stripe is connected. Card charges run through your configured Stripe account."
          : "Billing is running in local test mode — Stripe is not configured on this deployment, so no card is ever charged. Invoices are recorded for the demo only."}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current plan" value={plan.name} hint={`${formatPrice(plan.priceCents)} ${plan.cadence}`} tone="live" />
        <StatCard label="Status" value={subscription?.status ?? "none"} hint={subscription?.cancelAtPeriodEnd ? "Cancels at period end" : "Auto-renews"} />
        <StatCard label="Renews" value={subscription ? formatShortDate(subscription.currentPeriodEnd, context.tenant.timezone) : "—"} />
        <StatCard label="Invoices" value={invoices.length} hint={`${invoices.filter((invoice) => invoice.status === "paid").length} paid`} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((key) => {
          const item = plans[key];
          const current = key === context.tenant.planKey;
          const rank = PLAN_ORDER.indexOf(key) > PLAN_ORDER.indexOf(context.tenant.planKey);
          return (
            <article key={key} className={`flex flex-col rounded-xl border p-4 ${current ? "border-volt/60 bg-volt/[0.04]" : "border-edge bg-ink-2"}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-semibold text-chalk">{item.name}</h2>
                {current ? <Badge tone="live">Current</Badge> : null}
              </div>
              <p className="font-display mt-2 text-[22px] text-chalk">{formatPrice(item.priceCents)}<span className="text-[10px] font-normal text-moss"> /mo</span></p>
              <p className="mt-1 flex-1 text-[11px] leading-relaxed text-moss">{item.blurb}</p>
              <ul className="mt-2 space-y-1 text-[10.5px] text-moss">
                {item.features.slice(0, 3).map((feature) => <li key={feature}>· {feature}</li>)}
              </ul>
              <form action={changePlanAction} className="mt-3">
                <input type="hidden" name="planKey" value={key} />
                <button disabled={current} className={`${current ? "border border-edge text-moss" : buttonPrimary} w-full rounded-md px-3 py-1.5 text-[11px] font-bold disabled:opacity-50`}>
                  {current ? "Your plan" : rank ? "Upgrade" : "Downgrade"}
                </button>
              </form>
            </article>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card title={`Invoices (${invoices.length})`} padded={false}>
          {invoices.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12px] text-moss">No invoices yet.</p>
          ) : (
            <TableShell head={["Invoice", "Description", "Issued", "Amount", "Status"]} minWidth={640}>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2 font-mono text-[11px] text-chalk">{invoice.number}</td>
                  <td className="px-3 py-2 text-[11px] text-moss">{invoice.description}</td>
                  <td className="px-3 py-2 text-[11px] text-moss">{formatShortDate(invoice.issuedAt, context.tenant.timezone)}</td>
                  <td className="px-3 py-2 text-[11px] text-chalk">{money(invoice.amountCents)}</td>
                  <td className="px-3 py-2"><Badge tone={invoice.status === "paid" ? "live" : invoice.status === "failed" ? "danger" : "warn"}>{invoice.status}</Badge></td>
                </tr>
              ))}
            </TableShell>
          )}
        </Card>

        <div className="space-y-3">
          {subscription?.status === "past_due" ? (
            <Card title="Payment failed" subtitle="Your last invoice could not be collected.">
              <p className="text-[11.5px] leading-relaxed text-moss">
                {mode === "stripe" ? "Retry the charge against your card on file." : "In test mode this records the payment locally so you can keep exploring the platform. No card is charged."}
              </p>
              <form action={retryPaymentAction} className="mt-2">
                <button className={`${buttonPrimary} w-full`}>{mode === "stripe" ? "Retry payment" : "Complete test payment"}</button>
              </form>
            </Card>
          ) : null}

          <Card title="Renewal">
            <p className="text-[11.5px] leading-relaxed text-moss">
              {subscription?.cancelAtPeriodEnd
                ? `Your subscription ends ${subscription ? formatShortDate(subscription.currentPeriodEnd, context.tenant.timezone) : "at period close"}. You can resume before then.`
                : "Your plan renews automatically each month. Cancelling keeps access until the end of the current period."}
            </p>
            <form action={cancelPlanAction} className="mt-2">
              <input type="hidden" name="resume" value={subscription?.cancelAtPeriodEnd ? "1" : "0"} />
              <button className={`${subscription?.cancelAtPeriodEnd ? buttonPrimary : "rounded-md border border-rose/40 px-3 py-2 text-[12px] font-semibold text-rose"} w-full`}>
                {subscription?.cancelAtPeriodEnd ? "Resume subscription" : "Cancel at period end"}
              </button>
            </form>
          </Card>

          <Card title="Plan limits">
            <ul className="space-y-1.5 text-[11.5px] text-moss">
              <li className="flex justify-between"><span>Pages</span><span className="text-chalk">{subscription?.pageLimit ?? plan.pageLimit}</span></li>
              <li className="flex justify-between"><span>Storage</span><span className="text-chalk">{Math.round((subscription?.storageLimitMb ?? plan.storageMb) / 1024)} GB</span></li>
              <li className="flex justify-between"><span>Templates</span><span className="text-chalk">{catalog.templates.available} of {catalog.templates.total}</span></li>
              <li className="flex justify-between"><span>Sections</span><span className="text-chalk">{catalog.sections.available} of {catalog.sections.total}</span></li>
              <li className="flex justify-between"><span>Premium templates</span><span className="text-chalk">{planFeature(settings, context.tenant.planKey, "premiumTemplates") ? "Yes" : "No"}</span></li>
              <li className="flex justify-between"><span>AI assistant</span><span className="text-chalk">{planFeature(settings, context.tenant.planKey, "ai") ? "Yes" : "No"}</span></li>
              <li className="flex justify-between"><span>Analytics</span><span className="text-chalk">{planFeature(settings, context.tenant.planKey, "analytics") ? "Yes" : "Basic"}</span></li>
              <li className="flex justify-between">
                <span>Card on file</span>
                <span className="text-chalk">
                  {subscription?.paymentLast4 ? `${subscription.paymentBrand} •••• ${subscription.paymentLast4}` : "None"}
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

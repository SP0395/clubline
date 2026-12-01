import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { listTenants, platformSettings, subscriptionFor } from "@/lib/db/repo";
import { planCatalogAction } from "@/app/actions/admin";
import { PLAN_ORDER, formatPrice, planOverridesFrom } from "@/lib/plans";
import { planCatalog } from "@/lib/plan-catalog";
import { revenueSummary } from "@/lib/services/billing";
import { formatShortDate } from "@/lib/format";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, StatCard, TableShell } from "@/components/ui";

export default async function AdminSubscriptions({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const tenants = listTenants();
  const rows = tenants.map((tenant) => ({ tenant, subscription: subscriptionFor(tenant.id) }));
  const revenue = revenueSummary();
  const catalog = planCatalog();
  const overrides = planOverridesFrom(platformSettings());
  const trialing = rows.filter((row) => row.subscription?.status === "trialing").length;
  const pastDue = rows.filter((row) => row.subscription?.status === "past_due").length;
  const planCounts = PLAN_ORDER.map((key) => ({ key, count: rows.filter((row) => row.subscription?.planKey === key).length }));

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Commerce" title="Subscription management" description="Plan, status, seats and limits for every customer. Plan changes are made from the customer record so limits and invoices stay in sync." />

      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Plan catalog saved. New signups and plan changes use these prices and limits.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="MRR" value={formatPrice(revenue.mrrCents)} tone="live" />
        <StatCard label="Active subscriptions" value={revenue.activeSubscriptions} hint={`${trialing} trialing`} />
        <StatCard label="Past due" value={pastDue} tone={pastDue ? "danger" : "neutral"} />
        <StatCard label="Customers" value={tenants.length} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {planCounts.map((item) => (
          <Card key={item.key} title={catalog[item.key].name} actions={<Badge tone="muted">{item.count}</Badge>}>
            <p className="font-display text-lg text-chalk">{formatPrice(catalog[item.key].priceCents)}<span className="text-[10px] font-normal text-moss"> /mo</span></p>
            <p className="mt-1 text-[10.5px] text-moss">
              {catalog[item.key].pageLimit} pages · {Math.round(catalog[item.key].storageMb / 1024)} GB · {catalog[item.key].seats} seats
            </p>
          </Card>
        ))}
      </div>

      <Card
        title="Plan catalog"
        subtitle="Prices and limits customers see. Saving updates the signup form, the public pricing page and every future plan change; existing subscriptions keep the limits they were sold."
      >
        <form action={planCatalogAction} className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[11.5px]">
              <thead>
                <tr className="border-b border-edge text-left text-[10px] uppercase tracking-[0.12em] text-moss">
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Price ($/mo)</th>
                  <th className="py-2 pr-3">Page limit</th>
                  <th className="py-2 pr-3">Storage (GB)</th>
                  <th className="py-2">Seats</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_ORDER.map((key) => {
                  const plan = catalog[key];
                  return (
                    <tr key={key} className="border-b border-edge/50 last:border-0">
                      <td className="py-2 pr-3">
                        <span className="font-semibold text-chalk">{plan.name}</span>
                        {overrides[key] ? <span className="ml-2 rounded-full border border-volt/40 px-1.5 py-0.5 text-[9px] uppercase text-volt">custom</span> : null}
                      </td>
                      <td className="py-2 pr-3">
                        <input name={`${key}_price`} type="number" min={0} step="0.01" defaultValue={(plan.priceCents / 100).toFixed(2)} className={`${inputClass} w-[92px]`} />
                      </td>
                      <td className="py-2 pr-3">
                        <input name={`${key}_pages`} type="number" min={1} step={1} defaultValue={plan.pageLimit} className={`${inputClass} w-[84px]`} />
                      </td>
                      <td className="py-2 pr-3">
                        <input name={`${key}_storage`} type="number" min={1} step="1" defaultValue={Math.round(plan.storageMb / 1024)} className={`${inputClass} w-[84px]`} />
                      </td>
                      <td className="py-2">
                        <input name={`${key}_seats`} type="number" min={1} step={1} defaultValue={plan.seats} className={`${inputClass} w-[76px]`} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[520px] text-[10.5px] leading-relaxed text-moss">
              Existing subscriptions keep their current page and storage limits until the plan is changed on the customer record. Invoices already issued are never rewritten.
            </p>
            <button className={buttonPrimary}>Save plan catalog</button>
          </div>
        </form>
      </Card>

      <Card title="Subscriptions" padded={false}>
        <TableShell head={["Customer", "Plan", "Status", "Pages", "Storage", "Renews", "Cancels"]} minWidth={780}>
          {rows.map(({ tenant, subscription }) => (
            <tr key={tenant.id} className="border-b border-edge/60 last:border-0">
              <td className="px-3 py-2.5">
                <Link href={`/admin/customers/${tenant.id}`} className="text-[12.5px] text-chalk hover:text-volt">{tenant.name}</Link>
              </td>
              <td className="px-3 py-2 text-[11px] capitalize text-moss">{subscription?.planKey ?? tenant.planKey}</td>
              <td className="px-3 py-2"><Badge tone={subscription?.status === "active" ? "live" : subscription?.status === "past_due" ? "danger" : "warn"}>{subscription?.status ?? "none"}</Badge></td>
              <td className="px-3 py-2 text-[11px] text-moss">{subscription?.pageLimit ?? "—"}</td>
              <td className="px-3 py-2 text-[11px] text-moss">{subscription ? `${Math.round(subscription.storageLimitMb / 1024)} GB` : "—"}</td>
              <td className="px-3 py-2 text-[11px] text-moss">{subscription ? formatShortDate(subscription.currentPeriodEnd) : "—"}</td>
              <td className="px-3 py-2 text-[11px] text-moss">{subscription?.cancelAtPeriodEnd ? "Yes" : "No"}</td>
            </tr>
          ))}
        </TableShell>
      </Card>
    </div>
  );
}

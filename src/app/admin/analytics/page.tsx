import { requireSuperAdmin } from "@/lib/auth/guards";
import { all, one } from "@/lib/db";
import { listTenants, tenantsCount } from "@/lib/db/repo";
import { platformViews } from "@/lib/services/analytics";
import { revenueSummary } from "@/lib/services/billing";
import { formatPrice } from "@/lib/plans";
import { Bar, Card, PageHeader, StatCard, TableShell } from "@/components/ui";

export default async function AdminAnalytics() {
  await requireSuperAdmin();
  const days = platformViews(14);
  const max = Math.max(1, ...days.map((day) => day.views));
  const revenue = revenueSummary();
  const views = one<{ n: number }>("SELECT COUNT(*) AS n FROM site_views")?.n ?? 0;
  const views7 = one<{ n: number }>("SELECT COUNT(*) AS n FROM site_views WHERE created_at >= ?", [new Date(Date.now() - 7 * 864e5).toISOString()])?.n ?? 0;
  const topTenants = all<{ tenant_id: string; views: number }>("SELECT tenant_id, COUNT(*) AS views FROM site_views GROUP BY tenant_id ORDER BY views DESC LIMIT 10").map((row) => ({
    tenant: listTenants().find((tenant) => tenant.id === row.tenant_id),
    views: Number(row.views),
  }));
  const pagesPublished = one<{ n: number }>("SELECT COUNT(*) AS n FROM pages WHERE status = 'published'")?.n ?? 0;
  const submissions = one<{ n: number }>("SELECT COUNT(*) AS n FROM submissions")?.n ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Platform" title="Platform analytics" description="Traffic across every published Clubline site, collected first-party on the public routes." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Views · 7 days" value={views7.toLocaleString("en-US")} hint={`${views.toLocaleString("en-US")} all-time`} tone="live" />
        <StatCard label="Customers" value={tenantsCount()} href="/admin/customers" />
        <StatCard label="Published pages" value={pagesPublished} />
        <StatCard label="Form conversions" value={submissions} hint={`MRR ${formatPrice(revenue.mrrCents)}`} />
      </div>

      <Card title="Platform views" subtitle="Last 14 days across all tenants.">
        <div className="flex h-40 items-end gap-1.5">
          {days.map((day) => (
            <div key={day.date} className="group relative flex flex-1 flex-col items-center justify-end" title={`${day.date}: ${day.views} views`}>
              <span className="mb-1 hidden text-[9px] text-chalk group-hover:block">{day.views}</span>
              <div className="w-full rounded-t bg-sky/60 transition group-hover:bg-sky" style={{ height: `${Math.max(2, (day.views / max) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[9.5px] text-moss">
          <span>{days[0]?.date}</span>
          <span>{days[days.length - 1]?.date}</span>
        </div>
      </Card>

      <Card title="Top customers by views" padded={false}>
        <TableShell head={["Customer", "Views", "Share"]} minWidth={460}>
          {topTenants.map((row) => (
            <tr key={row.tenant?.id ?? row.views} className="border-b border-edge/60 last:border-0">
              <td className="px-3 py-2 text-[12px] text-chalk">{row.tenant?.name ?? "Deleted customer"}</td>
              <td className="px-3 py-2 text-[11px] text-moss">{row.views.toLocaleString("en-US")}</td>
              <td className="w-40 px-3 py-2"><Bar value={row.views} max={topTenants[0]?.views ?? 1} tone="sky" /></td>
            </tr>
          ))}
        </TableShell>
      </Card>
    </div>
  );
}

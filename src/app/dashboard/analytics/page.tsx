import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { platformSettings, submissionsForTenant, websiteByTenant } from "@/lib/db/repo";
import { viewsForTenant } from "@/lib/services/analytics";
import { planFeature } from "@/lib/features";
import { saveAnalyticsAction } from "@/app/actions/site";
import { Bar, buttonPrimary, Card, Field, inputClass, PageHeader, StatCard, TableShell } from "@/components/ui";
import Link from "next/link";

export const metadata = { title: "Analytics — Clubline" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const views = viewsForTenant(context.tenantId);
  const submissions = submissionsForTenant(context.tenantId);
  const analyticsIncluded = planFeature(platformSettings(), context.tenant.planKey, "analytics");

  // The plan matrix promises traffic reports from Pro up, so the report is actually gated.
  if (!analyticsIncluded) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Growth" title="Analytics" description="Traffic reports are included from the Pro plan up." />
        <Card title="Analytics is not in your plan">
          <p className="text-[12.5px] leading-relaxed text-moss">
            Your published site still records first-party page views. Daily views, top pages, referrers and conversion rates unlock on Pro and Enterprise.
          </p>
          <Link href="/dashboard/subscription" className={`${buttonPrimary} mt-3 inline-flex`}>See plans</Link>
        </Card>
      </div>
    );
  }
  const max = Math.max(1, ...views.perDay.map((day) => day.views));
  const conversionRate = views.total === 0 ? 0 : Math.round((submissions.length / views.total) * 1000) / 10;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Growth"
        title="Analytics"
        description="First-party page views recorded on your published site — no cookies, no third-party tracker required."
        actions={!analyticsIncluded ? <Link href="/dashboard/subscription" className="rounded-md border border-amber/40 px-3 py-2 text-[12px] text-amber">Analytics is not in your plan</Link> : undefined}
      />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Analytics settings saved.</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Views · 30 days" value={views.last30.toLocaleString("en-US")} hint={`${views.total.toLocaleString("en-US")} all-time`} tone="live" />
        <StatCard label="Views · 7 days" value={views.last7.toLocaleString("en-US")} />
        <StatCard label="Submissions" value={submissions.length} hint={`${conversionRate}% of views`} />
        <StatCard label="Tracked pages" value={views.topPages.length} hint="Pages with at least one view" />
      </div>

      <Card title="Daily views" subtitle="Last 30 days, in your site's timezone.">
        <div className="flex h-40 items-end gap-1">
          {views.perDay.map((day) => (
            <div key={day.date} className="group relative flex flex-1 flex-col items-center justify-end" title={`${day.date}: ${day.views} views`}>
              <span className="mb-1 hidden text-[9px] text-chalk group-hover:block">{day.views}</span>
              <div className="w-full rounded-t bg-volt/70 transition group-hover:bg-volt" style={{ height: `${Math.max(2, (day.views / max) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[9.5px] text-moss">
          <span>{views.perDay[0]?.date}</span>
          <span>{views.perDay[views.perDay.length - 1]?.date}</span>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card title="Top pages" padded={false}>
          {views.topPages.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12px] text-moss">No views recorded yet. Publish a page and share the link.</p>
          ) : (
            <TableShell head={["Path", "Views", ""]} minWidth={320}>
              {views.topPages.map((page) => (
                <tr key={page.path} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2 font-mono text-[11px] text-chalk">{page.path}</td>
                  <td className="px-3 py-2 text-[11px] text-moss">{page.views}</td>
                  <td className="w-24 px-3 py-2"><Bar value={page.views} max={views.topPages[0]?.views ?? 1} /></td>
                </tr>
              ))}
            </TableShell>
          )}
        </Card>

        <Card title="Referrers" padded={false}>
          {views.referrers.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12px] text-moss">No referral data yet.</p>
          ) : (
            <TableShell head={["Source", "Views", ""]} minWidth={320}>
              {views.referrers.map((ref) => (
                <tr key={ref.source} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2 text-[11.5px] text-chalk">{ref.source}</td>
                  <td className="px-3 py-2 text-[11px] text-moss">{ref.views}</td>
                  <td className="w-24 px-3 py-2"><Bar value={ref.views} max={views.referrers[0]?.views ?? 1} tone="sky" /></td>
                </tr>
              ))}
            </TableShell>
          )}
        </Card>
      </div>

      <Card title="Third-party analytics" subtitle="Optional. The snippet is only added to your site when an ID is set.">
        <form action={saveAnalyticsAction} className="grid gap-2.5 sm:grid-cols-[160px_1fr_auto] sm:items-end">
          <Field label="Provider">
            <select name="provider" defaultValue={website.settings.analytics.provider} className={inputClass}>
              <option value="">None</option>
              <option value="ga4">Google Analytics 4</option>
              <option value="plausible">Plausible</option>
            </select>
          </Field>
          <Field label="Measurement ID / domain">
            <input name="id" defaultValue={website.settings.analytics.id} placeholder="G-XXXXXXX or club.com" className={inputClass} />
          </Field>
          <button className={buttonPrimary}>Save</button>
        </form>
      </Card>
    </div>
  );
}

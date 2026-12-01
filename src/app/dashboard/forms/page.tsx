import { requireTenant } from "@/lib/auth/guards";
import { sportsData, submissionsForTenant } from "@/lib/db/repo";
import { ENTITIES } from "@/lib/entities";
import { relativeTime } from "@/lib/format";
import { archiveAllSubmissionsAction, updateSubmissionAction } from "@/app/actions/records";
import { EntityScreen } from "@/components/dashboard/EntityScreen";
import { RecordsPanel } from "@/components/dashboard/RecordsPanel";
import { Badge, Card, PageHeader, StatCard, TableShell } from "@/components/ui";

export const metadata = { title: "Registration forms — Clubline" };

export default async function FormsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const context = await requireTenant();
  const data = sportsData(context.tenantId);
  const submissions = submissionsForTenant(context.tenantId);
  const config = ENTITIES.forms;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Content" title="Registration forms" description="Forms render on your site and store submissions here. No third-party form tool needed." />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Forms" value={data.forms.length} />
        <StatCard label="Submissions" value={submissions.length} />
        <StatCard label="Awaiting reply" value={submissions.filter((item) => item.status === "new").length} tone="live" />
      </div>

      <EntityScreen entity="forms" searchParams={searchParams} description={config.description}>
        <RecordsPanel
          config={config}
          rows={data.forms as unknown as Record<string, unknown>[]}
          teams={data.teams.map((team) => ({ id: team.id, name: team.name }))}
          timezone={context.tenant.timezone}
        />
      </EntityScreen>

      <Card
        title={`Submissions inbox (${submissions.length})`}
        subtitle="Captured from the registration section on your website."
        actions={
          submissions.length ? (
            <form action={archiveAllSubmissionsAction}>
              <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Archive all</button>
            </form>
          ) : null
        }
        padded={false}
      >
        {submissions.length === 0 ? (
          <p className="px-4 py-10 text-center text-[12px] text-moss">No submissions yet. Publish a page with the registration section to start collecting sign-ups.</p>
        ) : (
          <TableShell head={["Name", "Contact", "Message", "Received", "Status"]} minWidth={720}>
            {submissions.map((item) => (
              <tr key={item.id} className="border-b border-edge/60 align-top last:border-0">
                <td className="px-3 py-2.5 text-[12px] text-chalk">{item.name}</td>
                <td className="px-3 py-2.5 text-[11px] text-moss">{item.email}<span className="block">{item.phone}</span></td>
                <td className="max-w-[280px] px-3 py-2.5 text-[11px] text-moss">{item.message || "—"}</td>
                <td className="px-3 py-2.5 text-[11px] text-moss">{relativeTime(item.createdAt)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={item.status === "new" ? "warn" : item.status === "contacted" ? "live" : "neutral"}>{item.status}</Badge>
                    <form action={updateSubmissionAction} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={item.id} />
                      <select name="status" defaultValue={item.status} className="rounded border border-edge bg-ink px-1 py-0.5 text-[10px] text-moss">
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button className="rounded border border-edge px-1.5 py-0.5 text-[10px] text-moss hover:text-chalk">Save</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </TableShell>
        )}
      </Card>
    </div>
  );
}

import { requireSuperAdmin } from "@/lib/auth/guards";
import { listTenants, notificationsFor } from "@/lib/db/repo";
import { broadcastAction } from "@/app/actions/admin";
import { relativeTime } from "@/lib/format";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, StatCard } from "@/components/ui";

export default async function AdminNotifications({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const notifications = notificationsFor(null);
  const tenants = listTenants();

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Platform" title="Notifications" description="Broadcast a message to every customer dashboard, or target one organization." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Notification sent.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Platform messages" value={notifications.length} />
        <StatCard label="Unread by admins" value={notifications.filter((item) => !item.read).length} tone="live" />
        <StatCard label="Customers reachable" value={tenants.length} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.2fr]">
        <Card title="Send a message" subtitle="Broadcasts appear under Notifications in each dashboard.">
          <form action={broadcastAction} className="space-y-2.5">
            <Field label="Title"><input name="title" required placeholder="Scheduled maintenance on Sunday" className={inputClass} /></Field>
            <Field label="Message"><textarea name="body" rows={4} className={`${inputClass} resize-y`} /></Field>
            <Field label="Audience">
              <select name="tenantId" defaultValue="" className={inputClass}>
                <option value="">All customers</option>
                {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}
              </select>
            </Field>
            <button className={`${buttonPrimary} w-full`}>Send notification</button>
          </form>
        </Card>

        <Card title="Platform inbox" padded={false}>
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12px] text-moss">No platform notifications recorded.</p>
          ) : (
            <ul className="divide-y divide-edge/70">
              {notifications.map((item) => (
                <li key={item.id} className="px-4 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12px] font-medium text-chalk">{item.title}</p>
                    <Badge tone="muted">{item.kind}</Badge>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-moss">{item.body}</p>
                  <p className="mt-0.5 text-[9.5px] text-moss/60">{relativeTime(item.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

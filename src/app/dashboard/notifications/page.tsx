import { requireTenant } from "@/lib/auth/guards";
import { notificationsFor } from "@/lib/db/repo";
import { markNotificationsReadAction } from "@/app/actions/site";
import { relativeTime } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Notifications — Clubline" };

export default async function ClientNotificationsPage() {
  const context = await requireTenant();
  const notifications = notificationsFor(context.tenantId);
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Growth"
        title="Notifications"
        description="Billing changes, publishing events and platform messages for your organization."
        actions={unread ? <form action={markNotificationsReadAction}><button className="rounded-md border border-edge px-3 py-2 text-[12px] font-semibold text-moss hover:text-chalk">Mark all read ({unread})</button></form> : undefined}
      />
      <Card padded={false}>
        {notifications.length === 0 ? (
          <p className="px-4 py-10 text-center text-[12px] text-moss">No notifications yet.</p>
        ) : (
          <ul className="divide-y divide-edge/70">
            {notifications.map((item) => (
              <li key={item.id} className={`flex items-start gap-3 px-4 py-3 ${item.read ? "" : "bg-volt/[0.03]"}`}>
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${item.read ? "bg-edge" : "bg-volt"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[12.5px] font-semibold text-chalk">{item.title}</p>
                    <Badge tone="muted">{item.kind}</Badge>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-moss">{item.body}</p>
                </div>
                <span className="shrink-0 text-[10px] text-moss/70">{relativeTime(item.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { all, one } from "@/lib/db";
import { auditLogs, listTenants, openTicketCount, publishedPagesCount, tenantsCount, ticketsFor, usersCount, websiteByTenant } from "@/lib/db/repo";
import { revenueSummary } from "@/lib/services/billing";
import { formatPrice } from "@/lib/plans";
import { formatShortDate, money, relativeTime } from "@/lib/format";
import { quickTenantAction } from "@/app/actions/admin";
import { Badge, buttonGhost, buttonPrimary, Card, PageHeader, StatCard, TableShell } from "@/components/ui";

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const tenants = listTenants();
  const revenue = revenueSummary();
  const invoices = one<{ paid: number }>("SELECT COALESCE(SUM(amount_cents),0) AS paid FROM invoices WHERE status = 'paid'");
  const sites = all<{ n: number }>("SELECT COUNT(*) AS n FROM websites WHERE status = 'live'")[0]?.n ?? 0;
  const logs = auditLogs(8);
  const tickets = ticketsFor().filter((ticket) => ticket.status !== "resolved").slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Platform"
        title="Platform overview"
        description="Every customer, website and subscription across Clubline."
        actions={
          <>
            <Link href="/admin/customers" className={buttonGhost}>All customers</Link>
            <Link href="/admin/templates" className={buttonPrimary}>Template library</Link>
          </>
        }
      />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Customer updated.</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Customers" value={tenantsCount()} hint={`${tenants.filter((tenant) => tenant.status === "active").length} active`} tone="live" href="/admin/customers" />
        <StatCard label="MRR" value={formatPrice(revenue.mrrCents)} hint={`${revenue.activeSubscriptions} paying subscriptions`} href="/admin/subscriptions" />
        <StatCard label="Collected" value={money(invoices?.paid ?? 0)} hint="Paid invoices all-time" href="/admin/billing" />
        <StatCard label="Live websites" value={sites} hint={`${publishedPagesCount()} published pages`} href="/admin/websites" />
        <StatCard label="Open tickets" value={openTicketCount()} hint={`${usersCount()} client users`} href="/admin/tickets" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card title={`Customers (${tenants.length})`} padded={false}>
          <TableShell head={["Organization", "Plan", "Status", "Site", "Joined", ""]} minWidth={720}>
            {tenants.map((tenant) => {
              const website = websiteByTenant(tenant.id);
              return (
                <tr key={tenant.id} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2.5">
                    <Link href={`/admin/customers/${tenant.id}`} className="text-[12.5px] font-medium text-chalk hover:text-volt">{tenant.name}</Link>
                    <p className="text-[10px] text-moss">{tenant.sport} · {tenant.timezone.replace("_", " ")}</p>
                  </td>
                  <td className="px-3 py-2 text-[11px] capitalize text-moss">{tenant.planKey}</td>
                  <td className="px-3 py-2"><Badge tone={tenant.status === "active" ? "live" : tenant.status === "suspended" ? "danger" : "neutral"}>{tenant.status}</Badge></td>
                  <td className="px-3 py-2 text-[11px] text-moss">{website ? <a className="hover:text-volt" href={`/s/${website.subdomain}`} target="_blank" rel="noreferrer">/s/{website.subdomain}</a> : "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-moss">{formatShortDate(tenant.createdAt)}</td>
                  <td className="px-3 py-2 text-right">
                    <form action={quickTenantAction}>
                      <input type="hidden" name="tenantId" value={tenant.id} />
                      <input type="hidden" name="op" value={tenant.status === "active" ? "suspend" : "activate"} />
                      <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">{tenant.status === "active" ? "Suspend" : "Activate"}</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </TableShell>
        </Card>

        <div className="space-y-4">
          <Card title="Support queue" actions={<Link href="/admin/tickets" className="text-[10px] font-semibold text-volt">Open inbox</Link>} padded={false}>
            {tickets.length === 0 ? (
              <p className="px-4 py-6 text-[12px] text-moss">No open tickets.</p>
            ) : (
              <ul className="divide-y divide-edge/70">
                {tickets.map((ticket) => (
                  <li key={ticket.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[12px] font-medium text-chalk">{ticket.subject}</p>
                      <Badge tone={ticket.priority === "urgent" ? "danger" : "neutral"}>{ticket.priority}</Badge>
                    </div>
                    <p className="text-[10.5px] text-moss">{relativeTime(ticket.createdAt)} · {ticket.status}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Recent activity" actions={<Link href="/admin/audit" className="text-[10px] font-semibold text-volt">Audit log</Link>} padded={false}>
            <ul className="divide-y divide-edge/70">
              {logs.map((log) => (
                <li key={log.id} className="px-4 py-2">
                  <p className="text-[11.5px] text-chalk"><span className="font-mono text-[10px] text-volt">{log.action}</span> · {log.target}</p>
                  <p className="text-[10px] text-moss">{log.actorEmail} · {relativeTime(log.createdAt)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

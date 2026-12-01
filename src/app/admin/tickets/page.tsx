import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { tenantById, ticketThread, ticketsFor } from "@/lib/db/repo";
import { ticketAdminAction } from "@/app/actions/admin";
import { relativeTime } from "@/lib/format";
import { Badge, Card, PageHeader, StatCard } from "@/components/ui";

export default async function AdminTickets({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; status?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const tickets = ticketsFor();
  const filter = query.status ?? "open";
  const visible = filter === "all" ? tickets : tickets.filter((ticket) => ticket.status === filter);
  const open = tickets.filter((ticket) => ticket.status === "open").length;
  const pending = tickets.filter((ticket) => ticket.status === "pending").length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Customers"         title="Support tickets" description="Every reply is stored in the ticket thread, notifies the customer in their dashboard and is emailed when a mail provider is connected." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Ticket updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Open" value={open} tone={open ? "danger" : "neutral"} />
        <StatCard label="Awaiting customer" value={pending} />
        <StatCard label="All tickets" value={tickets.length} />
      </div>

      <div className="flex gap-1.5">
        {["open", "pending", "resolved", "all"].map((status) => (
          <Link key={status} href={`/admin/tickets?status=${status}`} className={`rounded border px-2.5 py-1 text-[11px] capitalize ${filter === status ? "border-volt/60 bg-volt/10 text-volt" : "border-edge text-moss hover:text-chalk"}`}>
            {status}
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <Card><p className="py-8 text-center text-[12px] text-moss">No tickets in this view.</p></Card>
      ) : (
        <div className="space-y-3">
          {visible.map((ticket) => {
            const tenant = tenantById(ticket.tenantId);
            return (
              <Card
                key={ticket.id}
                title={ticket.subject}
                subtitle={`${tenant?.name ?? "Unknown customer"} · opened ${relativeTime(ticket.createdAt)}`}
                actions={
                  <>
                    <Badge tone={ticket.priority === "urgent" || ticket.priority === "high" ? "danger" : "neutral"}>{ticket.priority}</Badge>
                    <Badge tone={ticket.status === "open" ? "warn" : ticket.status === "resolved" ? "live" : "info"}>{ticket.status}</Badge>
                  </>
                }
              >
                <div className="space-y-2">
                  {ticketThread(ticket).map((message) => (
                    <div
                      key={message.id}
                      className={`rounded-lg border px-3 py-2 text-[12px] leading-relaxed ${
                        message.authorRole === "support" ? "border-mint/30 bg-mint/[0.07] text-mint" : "border-edge bg-panel/30 text-moss"
                      }`}
                    >
                      <p className="mb-1 flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.12em] opacity-75">
                        <span>{message.authorRole === "support" ? `Support · ${message.authorName || "Clubline"}` : `Customer · ${message.authorName || "customer"}`}</span>
                        <span className="font-normal normal-case tracking-normal">{relativeTime(message.createdAt)}</span>
                      </p>
                      <p className="whitespace-pre-line">{message.body}</p>
                    </div>
                  ))}
                </div>
                <form action={ticketAdminAction} className="mt-3 grid gap-2 sm:grid-cols-[1fr_150px_auto]">
                  <input type="hidden" name="op" value="reply" />
                  <input type="hidden" name="id" value={ticket.id} />
                  <input name="reply" placeholder="Write a reply…" className="rounded-md border border-edge bg-ink px-3 py-1.5 text-[12px] text-chalk placeholder:text-moss/50" />
                  <select name="status" defaultValue={ticket.status === "resolved" ? "resolved" : "pending"} className="rounded-md border border-edge bg-ink px-2 py-1.5 text-[11px] text-moss">
                    <option value="pending">In progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="open">Back to open</option>
                  </select>
                  <button className="rounded-md bg-volt px-3 py-1.5 text-[11px] font-bold text-ink">Send reply</button>
                </form>
                <div className="mt-2 flex gap-1.5">
                  {["open", "pending", "resolved"].filter((status) => status !== ticket.status).map((status) => (
                    <form key={status} action={ticketAdminAction}>
                      <input type="hidden" name="op" value="status" />
                      <input type="hidden" name="id" value={ticket.id} />
                      <input type="hidden" name="status" value={status} />
                      <button className="rounded border border-edge px-2 py-1 text-[10px] capitalize text-moss hover:text-chalk">Mark {status}</button>
                    </form>
                  ))}
                  {tenant ? <Link href={`/admin/customers/${tenant.id}`} className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-volt">View customer</Link> : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { requireTenant } from "@/lib/auth/guards";
import { platformSettings, ticketThread, ticketsFor } from "@/lib/db/repo";
import { createTicketAction, ticketReplyAction, ticketStatusAction } from "@/app/actions/site";
import { relativeTime } from "@/lib/format";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, StatCard } from "@/components/ui";

export const metadata = { title: "Support — Clubline" };

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ ticket?: string; error?: string }>;
}) {
  const context = await requireTenant();
  const query = await searchParams;
  const tickets = ticketsFor(context.tenantId);
  const settings = platformSettings();
  const supportEmail = String(settings.supportEmail ?? "support@clubline.app");
  const open = tickets.filter((ticket) => ticket.status !== "resolved").length;
  const resolved = tickets.filter((ticket) => ticket.status === "resolved").length;
  const selected = query.ticket ? tickets.find((ticket) => ticket.id === query.ticket) : tickets[0];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Growth"
        title="Support desk"
        description="Open a ticket with the Clubline team, follow the conversation and close it when you are happy. Replies also land in your notifications."
      />
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Open" value={open} tone={open ? "warn" : "neutral"} hint="Waiting on Clubline or you" />
        <StatCard label="Resolved" value={resolved} tone="live" hint="Closed conversations" />
        <StatCard label="All tickets" value={tickets.length} hint={supportEmail} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <Card><p className="py-10 text-center text-[12px] text-moss">No tickets yet. Open one and the platform team will reply here.</p></Card>
          ) : (
            tickets.map((ticket) => {
              const thread = ticketThread(ticket);
              const active = selected?.id === ticket.id;
              return (
                <Card
                  key={ticket.id}
                  title={ticket.subject}
                  subtitle={`Opened ${relativeTime(ticket.createdAt)} · ${thread.length} message${thread.length === 1 ? "" : "s"}`}
                  actions={
                    <>
                      <Badge tone={ticket.priority === "urgent" || ticket.priority === "high" ? "danger" : "neutral"}>{ticket.priority}</Badge>
                      <Badge tone={ticket.status === "resolved" ? "live" : ticket.status === "pending" ? "info" : "warn"}>{ticket.status}</Badge>
                    </>
                  }
                >
                  <div className={`space-y-2 ${active ? "" : "max-h-[132px] overflow-hidden"}`}>
                    {thread.map((message) => (
                      <div
                        key={message.id}
                        className={`rounded-lg border px-3 py-2 text-[12px] leading-relaxed ${
                          message.authorRole === "support"
                            ? "border-mint/30 bg-mint/[0.07] text-mint"
                            : "border-edge bg-panel/30 text-moss"
                        }`}
                      >
                        <p className="mb-1 flex items-center justify-between gap-2 text-[9.5px] font-bold uppercase tracking-[0.12em] opacity-80">
                          <span>{message.authorRole === "support" ? `Clubline · ${message.authorName || "support"}` : message.authorName || "You"}</span>
                          <span className="font-normal normal-case tracking-normal">{relativeTime(message.createdAt)}</span>
                        </p>
                        <p className="whitespace-pre-line">{message.body}</p>
                      </div>
                    ))}
                  </div>

                  {active ? (
                    <form action={ticketReplyAction} className="mt-3 space-y-2">
                      <input type="hidden" name="ticketId" value={ticket.id} />
                      <textarea name="body" rows={3} required placeholder="Add a reply…" className={`${inputClass} resize-y text-[12px]`} />
                      <div className="flex flex-wrap items-center gap-2">
                        <button className="rounded-md bg-volt px-3 py-1.5 text-[11px] font-bold text-ink">Send reply</button>
                        {ticket.status === "resolved" ? (
                          <button formAction={ticketStatusAction} name="status" value="open" className="rounded border border-edge px-2.5 py-1.5 text-[10.5px] text-moss hover:text-chalk">
                            Reopen ticket
                          </button>
                        ) : (
                          <button formAction={ticketStatusAction} name="status" value="resolved" className="rounded border border-edge px-2.5 py-1.5 text-[10.5px] text-moss hover:text-chalk">
                            Mark resolved
                          </button>
                        )}
                      </div>
                    </form>
                  ) : (
                    <a href={`/dashboard/support?ticket=${ticket.id}`} className="mt-2 inline-block text-[10.5px] font-semibold text-volt">
                      Open conversation →
                    </a>
                  )}
                </Card>
              );
            })
          )}
        </div>

        <div className="space-y-4">
          <Card title="New ticket" subtitle="We reply inside the dashboard and by email.">
            <form action={createTicketAction} className="space-y-2.5">
              <Field label="Subject"><input name="subject" required className={inputClass} /></Field>
              <Field label="Priority">
                <select name="priority" defaultValue="normal" className={inputClass}>
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent — site is down</option>
                </select>
              </Field>
              <Field label="What is happening?"><textarea name="message" rows={5} required className={`${inputClass} resize-y`} /></Field>
              <button className={`${buttonPrimary} w-full`}>Open ticket</button>
            </form>
          </Card>

          <Card title="Direct contact">
            <p className="text-[12px] leading-relaxed text-moss">Email the platform team at <span className="font-mono text-chalk">{supportEmail}</span>. Tickets are answered within one business day on paid plans.</p>
            <p className="mt-2 text-[10.5px] text-moss/70">Signed in as {context.user.email} · {context.tenant.name}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

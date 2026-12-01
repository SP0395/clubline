import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { listMembershipsForTenant, notificationsFor, ticketsFor, userById, websiteByTenant } from "@/lib/db/repo";
import { saveTenantProfileAction } from "@/app/actions/auth";
import { markNotificationsReadAction, saveAnalyticsAction, saveIntegrationsAction, teamAccessAction } from "@/app/actions/site";
import { planOf } from "@/lib/plans";
import { relativeTime } from "@/lib/format";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, TableShell } from "@/components/ui";
import { Confirm } from "@/components/Confirm";

export const metadata = { title: "Settings — Clubline" };

const TIMEZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Phoenix", "America/Anchorage", "Pacific/Honolulu", "Europe/London", "Europe/Madrid", "Australia/Sydney"];
const SPORTS = ["Soccer", "Basketball", "American Football", "Baseball", "Hockey", "Tennis", "Volleyball", "Multi-sport"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; ticket?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const members = listMembershipsForTenant(context.tenantId).map((membership) => ({ ...membership, user: userById(membership.userId) }));
  const tickets = ticketsFor(context.tenantId);
  const notifications = notificationsFor(context.tenantId);
  const plan = planOf(context.tenant.planKey);
  const analytics = website.settings.analytics;
  const integrations = website.settings.integrations ?? { metaPixel: "", searchConsole: "" };
  const canManage = context.user.role === "super_admin" || context.membership?.role === "owner";

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Growth" title="Settings" description="Organization profile, team access, site integrations, support and account notifications." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Changes saved.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}
      {query.ticket ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Support ticket created. Our team will reply by email.</p> : null}
      {!canManage ? (
        <p className="rounded-md border border-amber/40 bg-amber/10 px-3 py-2 text-[12px] text-amber">
          You have editor access. Only the workspace owner can change the organization profile, team access, billing or domains.
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card title="Organization profile" subtitle="Used across your website, emails and invoices.">
          <form action={saveTenantProfileAction} className="space-y-2.5">
            <Field label="Organization name"><input name="name" defaultValue={context.tenant.name} required minLength={2} className={inputClass} /></Field>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Primary sport">
                <select name="sport" defaultValue={context.tenant.sport} className={inputClass}>
                  {SPORTS.map((sport) => <option key={sport} value={sport}>{sport}</option>)}
                </select>
              </Field>
              <Field label="Season"><input name="season" defaultValue={context.tenant.season} className={inputClass} /></Field>
            </div>
            <Field label="Timezone" hint="All US dates and times on your site use this timezone.">
              <select name="timezone" defaultValue={context.tenant.timezone} className={inputClass}>
                {TIMEZONES.map((zone) => <option key={zone} value={zone}>{zone.replace("_", " ")}</option>)}
              </select>
            </Field>
            <div className="rounded-md border border-edge bg-panel/30 px-3 py-2 text-[11px] text-moss">
              <p className="flex justify-between"><span>Plan</span><span className="text-chalk">{plan.name}</span></p>
              <p className="mt-1 flex justify-between"><span>Website</span><span className="font-mono text-chalk">/s/{website.subdomain}</span></p>
              <p className="mt-1 flex justify-between"><span>Signed in as</span><span className="text-chalk">{context.user.email}</span></p>
            </div>
            <button className={`${buttonPrimary} w-full`}>Save organization</button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card title="Team access" subtitle="Members can edit the website. Owner access cannot be removed here." padded={false}>
            <TableShell head={["Member", "Role", ""]} minWidth={340}>
              {members.map((member) => (
                <tr key={member.id} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2">
                    <p className="text-[12px] text-chalk">{member.user?.name ?? "Unknown"}</p>
                    <p className="text-[10.5px] text-moss">{member.user?.email}</p>
                  </td>
                  <td className="px-3 py-2"><Badge tone={member.role === "owner" ? "info" : "neutral"}>{member.role}</Badge></td>
                  <td className="px-3 py-2 text-right">
                    {canManage && member.userId !== context.user.id && member.role !== "owner" ? (
                      <form action={teamAccessAction}>
                        <input type="hidden" name="op" value="remove" />
                        <input type="hidden" name="membershipId" value={member.id} />
                        <Confirm message="Remove this member's access?" className="rounded border border-rose/40 px-2 py-1 text-[10px] text-rose">Remove</Confirm>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </TableShell>
            {canManage ? (
              <>
                <form action={teamAccessAction} className="grid gap-1.5 border-t border-edge p-3 sm:grid-cols-[1fr_110px_auto]">
                  <input type="hidden" name="op" value="invite" />
                  <input name="email" type="email" required placeholder="teammate@club.com" className={`${inputClass} py-1.5 text-[11.5px]`} />
                  <select name="role" className={`${inputClass} py-1.5 text-[11px]`}>
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button className="rounded-md bg-volt px-2.5 py-1.5 text-[11px] font-bold text-ink">Add</button>
                </form>
                <p className="px-3 pb-3 text-[10px] text-moss">The person needs an existing Clubline account. Access is granted instantly. Seats depend on your plan.</p>
              </>
            ) : (
              <p className="border-t border-edge px-3 py-2.5 text-[10.5px] text-moss">Only the workspace owner can invite or remove members.</p>
            )}
          </Card>

          <Card title="Notifications" actions={notifications.some((item) => !item.read) ? <form action={markNotificationsReadAction}><button className="text-[10px] font-semibold text-volt">Mark all read</button></form> : null} padded={false}>
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-[12px] text-moss">No notifications.</p>
            ) : (
              <ul className="divide-y divide-edge/70">
                {notifications.slice(0, 6).map((item) => (
                  <li key={item.id} className="px-4 py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12px] font-medium text-chalk">{item.title}</p>
                      {!item.read ? <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-volt" /> : null}
                    </div>
                    <p className="text-[10.5px] text-moss">{item.body} · {relativeTime(item.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Site analytics" subtitle="Google Analytics 4 or Plausible. Only a saved ID is added to your published pages.">
          <form action={saveAnalyticsAction} className="space-y-2.5">
            <input type="hidden" name="returnTo" value="settings" />
            <Field label="Provider">
              <select name="provider" defaultValue={analytics.provider} className={inputClass}>
                <option value="">None</option>
                <option value="ga4">Google Analytics 4</option>
                <option value="plausible">Plausible</option>
              </select>
            </Field>
            <Field label="Measurement ID / domain" hint="GA4 looks like G-XXXXXXX; Plausible wants your site domain.">
              <input name="id" defaultValue={analytics.id} placeholder="G-XXXXXXX or club.com" className={inputClass} />
            </Field>
            <button className={buttonPrimary}>Save analytics</button>
          </form>
          <p className="mt-2 text-[10.5px] leading-relaxed text-moss">
            Your own page-view numbers live in <Link href="/dashboard/analytics" className="text-volt">Analytics</Link>.
          </p>
        </Card>

        <Card title="Marketing tags" subtitle="Pixel and verification tags are added only to your published pages.">
          <form action={saveIntegrationsAction} className="space-y-2.5">
            <Field label="Meta Pixel ID" hint="15–16 digit ID from Meta Events Manager.">
              <input name="metaPixel" defaultValue={integrations.metaPixel} placeholder="123456789012345" className={inputClass} />
            </Field>
            <Field label="Google Search Console verification" hint="The content value of the HTML verification tag.">
              <input name="searchConsole" defaultValue={integrations.searchConsole} placeholder="abc123..." className={inputClass} />
            </Field>
            <button className={buttonPrimary}>Save tags</button>
          </form>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Card title={`Support tickets (${tickets.length})`} actions={<Link href="/dashboard/support" className="text-[10px] font-semibold text-volt">Open support desk</Link>} padded={false}>
          {tickets.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12px] text-moss">No tickets yet. Open one if something is not working.</p>
          ) : (
            <ul className="divide-y divide-edge/70">
              {tickets.map((ticket) => (
                <li key={ticket.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-semibold text-chalk">{ticket.subject}</p>
                    <div className="flex items-center gap-1.5">
                      <Badge tone={ticket.priority === "urgent" || ticket.priority === "high" ? "danger" : "neutral"}>{ticket.priority}</Badge>
                      <Badge tone={ticket.status === "open" ? "warn" : ticket.status === "resolved" ? "live" : "neutral"}>{ticket.status}</Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-moss">{ticket.message}</p>
                  {ticket.reply ? <p className="mt-1.5 rounded border border-mint/30 bg-mint/10 px-2 py-1.5 text-[11px] text-mint">Support: {ticket.reply}</p> : null}
                  <p className="mt-1 text-[10px] text-moss/70">Opened {relativeTime(ticket.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Contact support" subtitle="Tickets are reviewed by the Clubline team.">
          <p className="text-[12px] leading-relaxed text-moss">
            Open the support desk to start a conversation, follow replies and close resolved tickets. Ticket replies also appear in your notifications.
          </p>
          <Link href="/dashboard/support" className={`${buttonPrimary} mt-3 w-full justify-center`}>Open the support desk</Link>
        </Card>
      </div>
    </div>
  );
}

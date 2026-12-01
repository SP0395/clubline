import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { auditLogs, domainsForTenant, invoicesFor, listMembershipsForTenant, subscriptionFor, tenantById, userById, websiteByTenant, pagesByWebsite } from "@/lib/db/repo";
import { updateCustomerAction } from "@/app/actions/admin";
import { impersonateAction } from "@/app/actions/auth";
import { PLAN_ORDER, formatPrice } from "@/lib/plans";
import { planCatalog } from "@/lib/plan-catalog";
import { formatShortDate, money, relativeTime } from "@/lib/format";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, StatCard, TableShell } from "@/components/ui";

export default async function CustomerDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; created?: string; error?: string }> }) {
  await requireSuperAdmin();
  const { id } = await params;
  const query = await searchParams;
  const tenant = tenantById(id);
  if (!tenant) notFound();
  const website = websiteByTenant(tenant.id);
  const subscription = subscriptionFor(tenant.id);
  const invoices = invoicesFor(tenant.id);
  const members = listMembershipsForTenant(tenant.id).map((membership) => ({ ...membership, user: userById(membership.userId) }));
  const domains = domainsForTenant(tenant.id);
  const pages = website ? pagesByWebsite(website.id) : [];
  const logs = auditLogs(10, tenant.id);
  const catalog = planCatalog();
  const plan = catalog[tenant.planKey] ?? catalog.starter;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Customers / ${tenant.slug}`}
        title={tenant.name}
        description={`${tenant.sport} · ${tenant.timezone.replace("_", " ")} · ${plan.name} plan`}
        actions={
          <>
            <Link href="/admin/customers" className="rounded-md border border-edge px-3 py-2 text-[12px] text-moss hover:text-chalk">← All customers</Link>
            <form action={impersonateAction}>
              <input type="hidden" name="tenantId" value={tenant.id} />
              <button className={buttonPrimary}>Sign in as customer</button>
            </form>
          </>
        }
      />

      {query.created ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Customer created. Share the owner email and temporary password you set.</p> : null}
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Customer updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Status" value={tenant.status} tone={tenant.status === "active" ? "live" : "danger"} hint={`Joined ${formatShortDate(tenant.createdAt)}`} />
        <StatCard label="Website" value={website?.status === "live" ? "Live" : "Draft"} hint={website ? `/s/${website.subdomain}` : "No site"} />
        <StatCard label="Pages" value={pages.length} hint={`${pages.filter((page) => page.status === "published").length} published`} />
        <StatCard label="Subscription" value={subscription?.status ?? "none"} hint={subscription ? `${formatPrice(plan.priceCents)} / mo` : "No subscription"} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <Card title="Organization">
            <form action={updateCustomerAction} className="space-y-2.5">
              <input type="hidden" name="tenantId" value={tenant.id} />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Field label="Name"><input name="name" defaultValue={tenant.name} className={inputClass} /></Field>
                <Field label="Season"><input name="season" defaultValue={tenant.season} className={inputClass} /></Field>
                <Field label="Sport"><input name="sport" defaultValue={tenant.sport} className={inputClass} /></Field>
                <Field label="Timezone"><input name="timezone" defaultValue={tenant.timezone} className={inputClass} /></Field>
                <Field label="Status">
                  <select name="status" defaultValue={tenant.status} className={inputClass}>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended — sites offline</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </Field>
                <Field label="Plan" hint="Changing the plan records an invoice and updates limits.">
                  <select name="planKey" defaultValue={tenant.planKey} className={inputClass}>
                    {PLAN_ORDER.map((key) => <option key={key} value={key}>{catalog[key].name} · {formatPrice(catalog[key].priceCents)}</option>)}
                  </select>
                </Field>
              </div>
              <button className={buttonPrimary}>Save customer</button>
            </form>
          </Card>

          <Card title="People" padded={false}>
            <TableShell head={["Name", "Email", "Role", "Last login"]} minWidth={520}>
              {members.map((member) => (
                <tr key={member.id} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2 text-[12px] text-chalk">{member.user?.name ?? "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-moss">{member.user?.email}</td>
                  <td className="px-3 py-2"><Badge tone={member.role === "owner" ? "info" : "neutral"}>{member.role}</Badge></td>
                  <td className="px-3 py-2 text-[11px] text-moss">{member.user?.lastLoginAt ? relativeTime(member.user.lastLoginAt) : "Never"}</td>
                </tr>
              ))}
            </TableShell>
          </Card>

          <Card title="Website pages" actions={website ? <a href={`/s/${website.subdomain}`} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-volt">Open site ↗</a> : null} padded={false}>
            {pages.length === 0 ? (
              <p className="px-4 py-6 text-[12px] text-moss">No pages yet.</p>
            ) : (
              <TableShell head={["Page", "Slug", "Status", "Updated"]} minWidth={520}>
                {pages.map((page) => (
                  <tr key={page.id} className="border-b border-edge/60 last:border-0">
                    <td className="px-3 py-2 text-[12px] text-chalk">{page.title}{page.isHome ? " · home" : ""}</td>
                    <td className="px-3 py-2 font-mono text-[10.5px] text-moss">/{page.slug}</td>
                    <td className="px-3 py-2"><Badge tone={page.status === "published" ? "live" : "neutral"}>{page.status}</Badge></td>
                    <td className="px-3 py-2 text-[10.5px] text-moss">{formatShortDate(page.updatedAt)}</td>
                  </tr>
                ))}
              </TableShell>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Subscription" actions={subscription ? <Badge tone={subscription.status === "active" ? "live" : subscription.status === "past_due" ? "danger" : "warn"}>{subscription.status}</Badge> : null}>
            {subscription ? (
              <ul className="space-y-1.5 text-[11.5px] text-moss">
                <li className="flex justify-between"><span>Plan</span><span className="text-chalk">{catalog[subscription.planKey].name}</span></li>
                <li className="flex justify-between"><span>Page limit</span><span className="text-chalk">{subscription.pageLimit}</span></li>
                <li className="flex justify-between"><span>Storage</span><span className="text-chalk">{Math.round(subscription.storageLimitMb / 1024)} GB</span></li>
                <li className="flex justify-between"><span>Renews</span><span className="text-chalk">{formatShortDate(subscription.currentPeriodEnd)}</span></li>
                <li className="flex justify-between"><span>Cancels at period end</span><span className="text-chalk">{subscription.cancelAtPeriodEnd ? "Yes" : "No"}</span></li>
                <li className="flex justify-between"><span>Stripe customer</span><span className="font-mono text-[10px] text-chalk">{subscription.stripeCustomerId ?? "not linked"}</span></li>
              </ul>
            ) : (
              <p className="text-[12px] text-moss">No subscription record.</p>
            )}
          </Card>

          <Card title="Invoices" padded={false}>
            {invoices.length === 0 ? (
              <p className="px-4 py-6 text-[12px] text-moss">No invoices.</p>
            ) : (
              <ul className="divide-y divide-edge/70">
                {invoices.slice(0, 6).map((invoice) => (
                  <li key={invoice.id} className="flex items-center justify-between gap-2 px-4 py-2">
                    <div>
                      <p className="font-mono text-[11px] text-chalk">{invoice.number}</p>
                      <p className="text-[10px] text-moss">{formatShortDate(invoice.issuedAt)} · {money(invoice.amountCents)}</p>
                    </div>
                    <Badge tone={invoice.status === "paid" ? "live" : invoice.status === "failed" ? "danger" : "warn"}>{invoice.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Domains" padded={false}>
            {domains.length === 0 ? (
              <p className="px-4 py-6 text-[12px] text-moss">No custom domains.</p>
            ) : (
              <ul className="divide-y divide-edge/70">
                {domains.map((domain) => (
                  <li key={domain.id} className="flex items-center justify-between gap-2 px-4 py-2">
                    <span className="font-mono text-[11px] text-chalk">{domain.domain}</span>
                    <Badge tone={domain.status === "verified" ? "live" : domain.status === "failed" ? "danger" : "warn"}>{domain.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Recent activity" padded={false}>
            <ul className="divide-y divide-edge/70">
              {logs.length === 0 ? <li className="px-4 py-4 text-[12px] text-moss">No activity.</li> : null}
              {logs.map((log) => (
                <li key={log.id} className="px-4 py-2">
                  <p className="text-[11px] text-chalk">{log.action} · {log.target}</p>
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

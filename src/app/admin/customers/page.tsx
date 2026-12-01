import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { listMembershipsForTenant, listTenants, listUsers, pagesByWebsite, subscriptionFor, userById, websiteByTenant } from "@/lib/db/repo";
import { createCustomerAction } from "@/app/actions/admin";
import { impersonateAction } from "@/app/actions/auth";
import { PLANS, PLAN_ORDER } from "@/lib/plans";
import { formatShortDate } from "@/lib/format";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, TableShell } from "@/components/ui";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const search = (query.q ?? "").toLowerCase();
  const status = query.status ?? "all";
  const tenants = listTenants().filter((tenant) => {
    const matches = !search || tenant.name.toLowerCase().includes(search) || tenant.slug.includes(search);
    return matches && (status === "all" || tenant.status === status);
  });
  const totalUsers = listUsers("client").length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Customers" title="Customer management" description={`${listTenants().length} organizations · ${totalUsers} client accounts. Create a tenant and its owner login in one step.`} />
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Card title="Filter" padded={false}>
            <form className="flex flex-wrap items-end gap-2 p-3">
              <Field label="Search" className="min-w-[180px] flex-1"><input name="q" defaultValue={query.q} placeholder="Name or slug" className={`${inputClass} py-1.5 text-[12px]`} /></Field>
              <Field label="Status">
                <select name="status" defaultValue={status} className={`${inputClass} py-1.5 text-[12px]`}>
                  <option value="all">All</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="deactivated">Deactivated</option>
                </select>
              </Field>
              <button className="rounded-md bg-volt px-3 py-1.5 text-[11px] font-bold text-ink">Apply</button>
            </form>
          </Card>

          <Card title={`Customers (${tenants.length})`} padded={false}>
            <TableShell head={["Organization", "Owner", "Plan", "Pages", "Status", ""]} minWidth={760}>
              {tenants.map((tenant) => {
                const website = websiteByTenant(tenant.id);
                const subscription = subscriptionFor(tenant.id);
                const owner = listMembershipsForTenant(tenant.id).map((membership) => userById(membership.userId)).find(Boolean);
                return (
                  <tr key={tenant.id} className="border-b border-edge/60 last:border-0">
                    <td className="px-3 py-2.5">
                      <Link href={`/admin/customers/${tenant.id}`} className="text-[12.5px] font-medium text-chalk hover:text-volt">{tenant.name}</Link>
                      <p className="text-[10px] text-moss">{tenant.sport} · joined {formatShortDate(tenant.createdAt)}</p>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-moss">{owner?.email ?? "—"}</td>
                    <td className="px-3 py-2 text-[11px] capitalize text-moss">{tenant.planKey}<span className="block text-[9.5px]">{subscription?.status ?? "no sub"}</span></td>
                    <td className="px-3 py-2 text-[11px] text-moss">{website ? pagesByWebsite(website.id).length : 0}</td>
                    <td className="px-3 py-2"><Badge tone={tenant.status === "active" ? "live" : tenant.status === "suspended" ? "danger" : "neutral"}>{tenant.status}</Badge></td>
                    <td className="px-3 py-2 text-right">
                      <form action={impersonateAction}>
                        <input type="hidden" name="tenantId" value={tenant.id} />
                        <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Sign in as customer</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </TableShell>
          </Card>
        </div>

        <Card title="New customer" subtitle="Creates the organization, website, starter page, trial subscription and owner login.">
          <form action={createCustomerAction} className="space-y-2.5">
            <Field label="Organization name"><input name="name" required placeholder="Riverside Rowing Club" className={inputClass} /></Field>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Primary sport">
                <select name="sport" defaultValue="Soccer" className={inputClass}>
                  {["Soccer", "Basketball", "American Football", "Baseball", "Hockey", "Tennis", "Volleyball", "Multi-sport"].map((sport) => <option key={sport}>{sport}</option>)}
                </select>
              </Field>
              <Field label="Plan">
                <select name="planKey" defaultValue="starter" className={inputClass}>
                  {PLAN_ORDER.map((key) => <option key={key} value={key}>{PLANS[key].name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Timezone">
              <select name="timezone" defaultValue="America/Chicago" className={inputClass}>
                {["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Phoenix", "Pacific/Honolulu"].map((zone) => <option key={zone}>{zone}</option>)}
              </select>
            </Field>
            <div className="border-t border-edge pt-2.5">
              <Field label="Owner name"><input name="ownerName" placeholder="Jordan Ellis" className={inputClass} /></Field>
              <Field label="Owner email" className="mt-2.5"><input type="email" name="email" required placeholder="owner@club.com" className={inputClass} /></Field>
              <Field label="Temporary password" hint="Share this with the owner; they can change it after signing in." className="mt-2.5">
                <input name="password" required minLength={8} className={inputClass} />
              </Field>
            </div>
            <button className={`${buttonPrimary} w-full`}>Create customer</button>
          </form>
        </Card>
      </div>
    </div>
  );
}

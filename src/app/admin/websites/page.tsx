import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { listWebsites, pagesByWebsite, tenantById } from "@/lib/db/repo";
import { websiteAdminAction } from "@/app/actions/admin";
import { formatShortDate } from "@/lib/format";
import { Badge, buttonPrimary, Card, PageHeader, StatCard, TableShell } from "@/components/ui";

export default async function AdminWebsites({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const websites = listWebsites();
  const live = websites.filter((website) => website.status === "live").length;
  const custom = websites.filter((website) => website.customDomain).length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Customers" title="Website management" description="Every Clubline site, its subdomain and publishing state. Pausing a site takes published pages offline without deleting them." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Website updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Websites" value={websites.length} />
        <StatCard label="Live" value={live} tone="live" />
        <StatCard label="Custom domains" value={custom} />
      </div>

      <Card title="All websites" padded={false}>
        <TableShell head={["Website", "Customer", "Subdomain", "Pages", "Domain", "Status", "Actions"]} minWidth={920}>
          {websites.map((website) => {
            const tenant = tenantById(website.tenantId);
            const pages = pagesByWebsite(website.id);
            return (
              <tr key={website.id} className="border-b border-edge/60 align-top last:border-0">
                <td className="px-3 py-2.5">
                  <p className="text-[12.5px] font-medium text-chalk">{website.name}</p>
                  <p className="text-[10px] text-moss">Updated {formatShortDate(website.updatedAt)}</p>
                </td>
                <td className="px-3 py-2.5 text-[11px] text-moss">{tenant ? <Link href={`/admin/customers/${tenant.id}`} className="hover:text-volt">{tenant.name}</Link> : "—"}</td>
                <td className="px-3 py-2.5">
                  <a href={`/s/${website.subdomain}`} target="_blank" rel="noreferrer" className="font-mono text-[10.5px] text-moss hover:text-volt">/s/{website.subdomain}</a>
                </td>
                <td className="px-3 py-2.5 text-[11px] text-moss">{pages.filter((page) => page.status === "published").length}/{pages.length}</td>
                <td className="px-3 py-2.5 text-[10.5px] text-moss">{website.customDomain ?? "—"}<span className="block text-[9.5px]">{website.domainStatus}</span></td>
                <td className="px-3 py-2.5"><Badge tone={website.status === "live" ? "live" : "neutral"}>{website.status}</Badge></td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1">
                    <form action={websiteAdminAction}>
                      <input type="hidden" name="tenantId" value={website.tenantId} />
                      <input type="hidden" name="op" value={website.status === "live" ? "pause" : "publish"} />
                      <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">{website.status === "live" ? "Pause" : "Publish home"}</button>
                    </form>
                    <form action={websiteAdminAction} className="flex items-center gap-1">
                      <input type="hidden" name="tenantId" value={website.tenantId} />
                      <input type="hidden" name="op" value="subdomain" />
                      <input name="subdomain" defaultValue={website.subdomain} className="w-24 rounded border border-edge bg-ink px-1.5 py-1 font-mono text-[10px] text-moss" />
                      <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Update</button>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })}
        </TableShell>
      </Card>

      <Card title="Publishing model">
        <p className="text-[11.5px] leading-relaxed text-moss">
          Public pages render the newest <span className="font-mono text-chalk">published</span> version snapshot, never live editor state. Pausing unpublishes pages but keeps the snapshots, so a customer can republish from their dashboard.
        </p>
      </Card>
    </div>
  );
}

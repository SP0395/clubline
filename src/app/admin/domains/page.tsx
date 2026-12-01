import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { all } from "@/lib/db";
import { tenantById } from "@/lib/db/repo";
import { adminDomainAction } from "@/app/actions/admin";
import { formatShortDate } from "@/lib/format";
import type { DomainRow } from "@/lib/types";
import { Badge, Card, PageHeader, StatCard, TableShell } from "@/components/ui";
import { Confirm } from "@/components/Confirm";

export default async function AdminDomains({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const rows = all<Record<string, unknown>>("SELECT * FROM domains ORDER BY created_at DESC").map((row) => ({
    id: String(row.id),
    tenantId: String(row.tenant_id),
    domain: String(row.domain),
    status: String(row.status) as DomainRow["status"],
    verificationToken: String(row.verification_token),
    createdAt: String(row.created_at),
    verifiedAt: row.verified_at ? String(row.verified_at) : null,
  }));
  const verified = rows.filter((row) => row.status === "verified").length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Commerce" title="Domain management" description="Custom domains across every customer. Verification performs a live DNS TXT lookup on the server." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Domain verified.</p> : null}
      {query.deleted ? <p className="rounded-md border border-edge bg-panel px-3 py-2 text-[12px] text-moss">Domain removed.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Domains" value={rows.length} />
        <StatCard label="Verified" value={verified} tone="live" />
        <StatCard label="Pending / failed" value={rows.length - verified} />
      </div>

      <Card title="All domains" padded={false}>
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-[12px] text-moss">No custom domains yet. Customers add them from their dashboard.</p>
        ) : (
          <TableShell head={["Domain", "Customer", "TXT record", "Added", "Status", ""]} minWidth={900}>
            {rows.map((row) => {
              const tenant = tenantById(row.tenantId);
              return (
                <tr key={row.id} className="border-b border-edge/60 align-top last:border-0">
                  <td className="px-3 py-2.5 font-mono text-[11px] text-chalk">{row.domain}</td>
                  <td className="px-3 py-2.5 text-[11px] text-moss">{tenant ? <Link href={`/admin/customers/${tenant.id}`} className="hover:text-volt">{tenant.name}</Link> : "—"}</td>
                  <td className="px-3 py-2.5 font-mono text-[9.5px] text-moss">clubline-verify={row.verificationToken}</td>
                  <td className="px-3 py-2.5 text-[10.5px] text-moss">{formatShortDate(row.createdAt)}{row.verifiedAt ? <span className="block">verified {formatShortDate(row.verifiedAt)}</span> : null}</td>
                  <td className="px-3 py-2.5"><Badge tone={row.status === "verified" ? "live" : row.status === "failed" ? "danger" : "warn"}>{row.status}</Badge></td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      {row.status !== "verified" ? (
                        <form action={adminDomainAction}>
                          <input type="hidden" name="tenantId" value={row.tenantId} />
                          <input type="hidden" name="domainId" value={row.id} />
                          <input type="hidden" name="op" value="verify" />
                          <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-volt">Check DNS</button>
                        </form>
                      ) : null}
                      <form action={adminDomainAction}>
                        <input type="hidden" name="tenantId" value={row.tenantId} />
                        <input type="hidden" name="domainId" value={row.id} />
                        <input type="hidden" name="op" value="remove" />
                        <Confirm message={`Remove ${row.domain}?`} className="rounded border border-rose/40 px-2 py-1 text-[10px] text-rose">Remove</Confirm>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </TableShell>
        )}
      </Card>
    </div>
  );
}

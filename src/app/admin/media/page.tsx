import { requireSuperAdmin } from "@/lib/auth/guards";
import { all } from "@/lib/db";
import { tenantById } from "@/lib/db/repo";
import { mediaAdminAction } from "@/app/actions/admin";
import { formatShortDate } from "@/lib/format";
import { Badge, Card, PageHeader, StatCard, TableShell } from "@/components/ui";
import { Confirm } from "@/components/Confirm";

export default async function AdminMedia({ searchParams }: { searchParams: Promise<{ deleted?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const rows = all<Record<string, unknown>>("SELECT * FROM media ORDER BY created_at DESC LIMIT 300").map((row) => ({
    id: String(row.id),
    tenantId: String(row.tenant_id),
    name: String(row.name),
    url: String(row.url),
    mime: String(row.mime),
    size: Number(row.size ?? 0),
    createdAt: String(row.created_at),
  }));
  const totalMb = rows.reduce((sum, row) => sum + row.size, 0) / 1024 / 1024;
  const tenants = new Set(rows.map((row) => row.tenantId)).size;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Commerce" title="Media storage" description="Files uploaded by customers. Every file lives under an organization-specific folder and is only referenced by that tenant's pages." />
      {query.deleted ? <p className="rounded-md border border-edge bg-panel px-3 py-2 text-[12px] text-moss">File deleted.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Files" value={rows.length} hint="Most recent 300" />
        <StatCard label="Storage used" value={`${totalMb.toFixed(1)} MB`} />
        <StatCard label="Organizations" value={tenants} hint="With uploaded media" />
      </div>

      <Card title="Uploaded files" padded={false}>
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-[12px] text-moss">No uploads yet.</p>
        ) : (
          <TableShell head={["Preview", "File", "Customer", "Type", "Size", "Uploaded", ""]} minWidth={920}>
            {rows.map((row) => {
              const tenant = tenantById(row.tenantId);
              return (
                <tr key={row.id} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2">
                    {row.mime.startsWith("image/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={row.url} alt={row.name} className="h-9 w-9 rounded border border-edge object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 items-center justify-center rounded border border-edge bg-panel text-[9px] text-moss">VID</span>
                    )}
                  </td>
                  <td className="max-w-[240px] px-3 py-2">
                    <p className="truncate text-[11.5px] text-chalk">{row.name}</p>
                    <p className="truncate font-mono text-[9.5px] text-moss">{row.url}</p>
                  </td>
                  <td className="px-3 py-2 text-[11px] text-moss">{tenant?.name ?? "—"}</td>
                  <td className="px-3 py-2"><Badge tone="muted">{row.mime}</Badge></td>
                  <td className="px-3 py-2 text-[11px] text-moss">{Math.max(1, Math.round(row.size / 1024))} KB</td>
                  <td className="px-3 py-2 text-[10.5px] text-moss">{formatShortDate(row.createdAt)}</td>
                  <td className="px-3 py-2 text-right">
                    <form action={mediaAdminAction}>
                      <input type="hidden" name="tenantId" value={row.tenantId} />
                      <input type="hidden" name="id" value={row.id} />
                      <Confirm message={`Delete ${row.name}? The file is removed from disk.`} className="rounded border border-rose/40 px-2 py-1 text-[10px] text-rose">Delete</Confirm>
                    </form>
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

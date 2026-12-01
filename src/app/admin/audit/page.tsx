import { requireSuperAdmin } from "@/lib/auth/guards";
import { auditLogs, tenantById } from "@/lib/db/repo";
import { formatDateTime } from "@/lib/format";
import { Badge, Card, Field, inputClass, PageHeader, StatCard, TableShell } from "@/components/ui";

export default async function AdminAudit({ searchParams }: { searchParams: Promise<{ q?: string; action?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const search = (query.q ?? "").toLowerCase();
  const action = query.action ?? "all";
  const logs = auditLogs(200);
  const actions = Array.from(new Set(logs.map((log) => log.action.split(".")[0]))).sort();
  const visible = logs.filter((log) => {
    const matchesSearch = !search || log.actorEmail.toLowerCase().includes(search) || log.target.toLowerCase().includes(search) || log.detail.toLowerCase().includes(search);
    return matchesSearch && (action === "all" || log.action.startsWith(action));
  });

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Governance" title="Audit logs" description="Append-only record of sign-ins, publishing, billing, impersonation and destructive actions." />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Events (latest 200)" value={logs.length} />
        <StatCard label="Visible" value={visible.length} />
        <StatCard label="Action types" value={actions.length} />
      </div>

      <Card title="Filter" padded={false}>
        <form className="flex flex-wrap items-end gap-2 p-3">
          <Field label="Search actor, target or detail" className="min-w-[220px] flex-1"><input name="q" defaultValue={query.q} className={`${inputClass} py-1.5 text-[12px]`} /></Field>
          <Field label="Action family">
            <select name="action" defaultValue={action} className={`${inputClass} py-1.5 text-[12px]`}>
              <option value="all">All actions</option>
              {actions.map((family) => <option key={family} value={family}>{family}</option>)}
            </select>
          </Field>
          <button className="rounded-md bg-volt px-3 py-1.5 text-[11px] font-bold text-ink">Apply</button>
        </form>
      </Card>

      <Card title="Events" padded={false}>
        <TableShell head={["When", "Actor", "Action", "Target", "Customer", "Detail"]} minWidth={1000}>
          {visible.map((log) => {
            const tenant = log.tenantId ? tenantById(log.tenantId) : null;
            return (
              <tr key={log.id} className="border-b border-edge/60 align-top last:border-0">
                <td className="whitespace-nowrap px-3 py-2 text-[10.5px] text-moss">{formatDateTime(log.createdAt)}</td>
                <td className="px-3 py-2 text-[10.5px] text-chalk">{log.actorEmail}</td>
                <td className="px-3 py-2"><Badge tone={log.action.includes("delete") || log.action.includes("suspend") ? "danger" : log.action.includes("publish") ? "live" : "muted"}>{log.action}</Badge></td>
                <td className="max-w-[200px] px-3 py-2 text-[11px] text-chalk">{log.target || "—"}</td>
                <td className="px-3 py-2 text-[10.5px] text-moss">{tenant?.name ?? "Platform"}</td>
                <td className="max-w-[260px] px-3 py-2 text-[10.5px] text-moss">{log.detail || "—"}<span className="block font-mono text-[9px] text-moss/50">{log.ip}</span></td>
              </tr>
            );
          })}
        </TableShell>
      </Card>
    </div>
  );
}

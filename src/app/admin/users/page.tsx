import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { listMembershipsForUser, listUsers, tenantById } from "@/lib/db/repo";
import { userAdminAction } from "@/app/actions/admin";
import { formatShortDate, relativeTime } from "@/lib/format";
import { Badge, Card, PageHeader, StatCard, TableShell } from "@/components/ui";
import { Confirm } from "@/components/Confirm";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const users = listUsers();
  const admins = users.filter((user) => user.role === "super_admin").length;
  const disabled = users.filter((user) => user.status === "disabled").length;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Customers" title="User management" description="Platform admins and customer accounts. Disabling a user destroys their sessions immediately." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">User updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Users" value={users.length} />
        <StatCard label="Platform admins" value={admins} tone="live" />
        <StatCard label="Disabled" value={disabled} tone={disabled ? "danger" : "neutral"} />
      </div>

      <Card title="All users" padded={false}>
        <TableShell head={["User", "Organization", "Role", "Status", "Last login", "Actions"]} minWidth={980}>
          {users.map((user) => {
            const membership = listMembershipsForUser(user.id)[0];
            const tenant = membership ? tenantById(membership.tenantId) : null;
            return (
              <tr key={user.id} className="border-b border-edge/60 align-top last:border-0">
                <td className="px-3 py-2.5">
                  <p className="text-[12px] font-medium text-chalk">{user.name}</p>
                  <p className="text-[10.5px] text-moss">{user.email}</p>
                  <p className="text-[9.5px] text-moss/70">joined {formatShortDate(user.createdAt)}</p>
                </td>
                <td className="px-3 py-2.5 text-[11px] text-moss">{tenant ? <Link href={`/admin/customers/${tenant.id}`} className="hover:text-volt">{tenant.name}</Link> : "—"}</td>
                <td className="px-3 py-2.5">
                  <form action={userAdminAction} className="flex items-center gap-1">
                    <input type="hidden" name="op" value="role" />
                    <input type="hidden" name="userId" value={user.id} />
                    <select name="role" defaultValue={user.role} className="rounded border border-edge bg-ink px-1 py-0.5 text-[10px] text-moss">
                      <option value="client">client</option>
                      <option value="super_admin">super admin</option>
                    </select>
                    <button className="rounded border border-edge px-1.5 py-0.5 text-[9.5px] text-moss hover:text-chalk">Set</button>
                  </form>
                </td>
                <td className="px-3 py-2.5"><Badge tone={user.status === "active" ? "live" : "danger"}>{user.status}</Badge></td>
                <td className="px-3 py-2.5 text-[10.5px] text-moss">{user.lastLoginAt ? relativeTime(user.lastLoginAt) : "Never"}</td>
                <td className="px-3 py-2.5">
                  <details>
                    <summary className="cursor-pointer text-[10px] font-semibold text-volt">Manage</summary>
                    <div className="mt-1 space-y-1.5">
                      <form action={userAdminAction}>
                        <input type="hidden" name="op" value="status" />
                        <input type="hidden" name="userId" value={user.id} />
                        <input type="hidden" name="status" value={user.status === "active" ? "disabled" : "active"} />
                        <Confirm message={user.status === "active" ? `Disable ${user.email}? They are signed out immediately.` : `Re-enable ${user.email}?`} className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">
                          {user.status === "active" ? "Disable account" : "Enable account"}
                        </Confirm>
                      </form>
                      <form action={userAdminAction} className="flex items-center gap-1">
                        <input type="hidden" name="op" value="password" />
                        <input type="hidden" name="userId" value={user.id} />
                        <input name="password" placeholder="new password" minLength={8} className="w-28 rounded border border-edge bg-ink px-1.5 py-1 text-[10px] text-moss" />
                        <button className="rounded border border-edge px-1.5 py-1 text-[9.5px] text-moss hover:text-amber">Reset</button>
                      </form>
                    </div>
                  </details>
                </td>
              </tr>
            );
          })}
        </TableShell>
      </Card>
    </div>
  );
}

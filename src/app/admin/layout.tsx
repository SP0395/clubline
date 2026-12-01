import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { notificationsFor, openTicketCount } from "@/lib/db/repo";
import { AdminShell } from "@/components/shells/AdminShell";

export const metadata: Metadata = { title: "Platform admin — Clubline" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const context = await requireSuperAdmin();
  const notifications = notificationsFor(null);
  return (
    <AdminShell
      userName={context.user.name}
      userEmail={context.user.email}
      unread={notifications.filter((item) => !item.read).length}
      openTickets={openTicketCount()}
    >
      {children}
    </AdminShell>
  );
}

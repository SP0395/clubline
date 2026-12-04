"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ADMIN_NAV, navGroups } from "@/lib/navigation";
import { signOutAction } from "@/app/actions/auth";

export function AdminShell({
  children,
  userName,
  userEmail,
  unread,
  openTickets,
}: {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  unread: number;
  openTickets: number;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const groups = navGroups(ADMIN_NAV);
  const active = [...ADMIN_NAV].sort((a, b) => b.href.length - a.href.length).find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const initials = userName.split(" ").map((part) => part[0]).slice(0, 2).join("");

  return (
    <div className="min-h-screen bg-ink text-chalk">
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-ink/70 lg:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[258px] flex-col border-r border-edge bg-ink-2 transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-edge px-4">
          <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
            <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
            <span>
              <span className="font-display block text-[15px] leading-none">Clubline</span>
              <span className="mt-1 block text-[9px] uppercase tracking-[0.2em] text-moss">Platform admin</span>
            </span>
          </Link>
          <button type="button" onClick={() => setMobileOpen(false)} className="text-moss lg:hidden" aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>

        <nav className="thin-scroll flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.section} className="mb-5">
              <p className="mb-2 px-2 text-[9px] font-bold uppercase tracking-[0.2em] text-moss/60">{group.section}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = active?.href === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[12.5px] transition ${
                          isActive ? "bg-panel text-chalk shadow-[inset_2px_0_0_0_#c6ff3d]" : "text-moss hover:bg-panel/60 hover:text-chalk"
                        }`}
                      >
                        <Icon name={item.icon} size={15} className={isActive ? "text-volt" : ""} />
                        <span className="truncate">{item.label}</span>
                        {item.href === "/admin/tickets" && openTickets > 0 ? (
                          <span className="ml-auto rounded-full bg-amber/15 px-1.5 py-0.5 text-[9px] font-bold text-amber">{openTickets}</span>
                        ) : null}
                        {item.href === "/admin/notifications" && unread > 0 ? (
                          <span className="ml-auto rounded-full bg-volt/15 px-1.5 py-0.5 text-[9px] font-bold text-volt">{unread}</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-edge p-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-edge bg-panel/40 p-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-volt/15 text-[11px] font-bold text-volt">{initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold">{userName}</p>
              <p className="truncate text-[10px] text-moss">{userEmail}</p>
            </div>
            <form action={signOutAction}>
              <button type="submit" title="Sign out" className="rounded p-1.5 text-moss transition hover:bg-ink hover:text-rose">
                <Icon name="logout" size={15} />
              </button>
            </form>
          </div>
          <Link href="/dashboard" className="mt-2 flex items-center justify-center gap-1.5 rounded-md border border-edge px-2 py-1.5 text-[11px] text-moss transition hover:text-chalk">
            <Icon name="monitor" size={13} /> Open client dashboard
          </Link>
        </div>
      </aside>

      <div className="lg:pl-[258px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-edge bg-ink/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="text-moss lg:hidden" aria-label="Open menu">
              <Icon name="menu" size={18} />
            </button>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-moss/70">Super admin</p>
              <p className="font-display truncate text-[15px] leading-tight text-chalk">{active?.label ?? "Overview"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="hidden items-center gap-1.5 rounded-full border border-mint/30 bg-mint/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-mint sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" /> All systems live
            </span>
            <Link href="/admin/notifications" className="relative rounded-md border border-edge p-2 text-moss transition hover:text-chalk" aria-label="Notifications">
              <Icon name="bell" size={15} />
              {unread > 0 ? <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-volt px-1 text-[8px] font-bold text-ink">{unread}</span> : null}
            </Link>
            <Link href="/admin/settings" className="rounded-md border border-edge p-2 text-moss transition hover:text-chalk" aria-label="Platform settings">
              <Icon name="settings" size={15} />
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

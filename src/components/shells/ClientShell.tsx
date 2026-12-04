"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CLIENT_NAV, navGroups } from "@/lib/navigation";
import { signOutAction, stopImpersonationAction } from "@/app/actions/auth";

export function ClientShell({
  children,
  userName,
  userEmail,
  tenantName,
  planName,
  siteLive,
  previewHref,
  homePageId,
  unread,
  impersonating,
}: {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  tenantName: string;
  planName: string;
  siteLive: boolean;
  previewHref: string;
  homePageId: string | null;
  unread: number;
  impersonating: boolean;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const groups = navGroups(CLIENT_NAV);
  const active = [...CLIENT_NAV].sort((a, b) => b.href.length - a.href.length).find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const initials = userName.split(" ").map((part) => part[0]).slice(0, 2).join("");
  // `/edit` resolves the home page in the request that serves it, so the button
  // works even when page ids differ between serverless instances.
  const editorHref = homePageId ? "/edit" : "/dashboard/pages";

  return (
    <div className="min-h-screen bg-ink text-chalk">
      {impersonating ? (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-amber px-4 py-2 text-center text-[12px] font-semibold text-ink">
          <Icon name="eye" size={14} />
          Viewing {tenantName} as platform support. This session is being audited.
          <form action={stopImpersonationAction}>
            <button type="submit" className="rounded bg-ink/90 px-2.5 py-1 text-[11px] font-bold text-chalk">
              Exit impersonation
            </button>
          </form>
        </div>
      ) : null}

      {mobileOpen ? (
        <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-ink/70 lg:hidden" />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[262px] flex-col border-r border-edge bg-ink-2 transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ top: impersonating ? 33 : 0 }}
      >
        <div className="flex h-16 items-center justify-between border-b border-edge px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
            <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-volt text-sm text-ink">C</span>
            <span className="min-w-0">
              <span className="font-display block truncate text-[14px] leading-none">{tenantName}</span>
              <span className="mt-1 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.16em] text-moss">
                {planName} plan
              </span>
            </span>
          </Link>
          <button type="button" onClick={() => setMobileOpen(false)} className="text-moss lg:hidden" aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>

        <div className="border-b border-edge px-3 py-2.5">
          <Link
            href={editorHref}
            className="flex items-center justify-center gap-1.5 rounded-md bg-volt px-3 py-2 text-[12px] font-bold text-ink transition hover:brightness-105"
          >
            <Icon name="monitor" size={14} /> Edit my website
          </Link>
        </div>

        <nav className="thin-scroll flex-1 overflow-y-auto px-3 py-3">
          {groups.map((group) => (
            <div key={group.section} className="mb-4">
              <p className="mb-1.5 px-2 text-[9px] font-bold uppercase tracking-[0.2em] text-moss/60">{group.section}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = active?.href === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-[6.5px] text-[12.5px] transition ${
                          isActive ? "bg-panel text-chalk shadow-[inset_2px_0_0_0_#c6ff3d]" : "text-moss hover:bg-panel/60 hover:text-chalk"
                        }`}
                      >
                        <Icon name={item.icon} size={14} className={isActive ? "text-volt" : ""} />
                        <span className="truncate">{item.label}</span>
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
        </div>
      </aside>

      <div className="lg:pl-[262px]" style={{ paddingTop: impersonating ? 33 : 0 }}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-edge bg-ink/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="text-moss lg:hidden" aria-label="Open menu">
              <Icon name="menu" size={18} />
            </button>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-moss/70">Website console</p>
              <p className="font-display truncate text-[15px] leading-tight text-chalk">{active?.label ?? "Overview"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] sm:flex ${
                siteLive ? "border-mint/30 bg-mint/10 text-mint" : "border-edge bg-panel/60 text-moss"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${siteLive ? "bg-mint" : "bg-moss"}`} /> {siteLive ? "Live" : "Draft"}
            </span>
            <a
              href={previewHref}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-md border border-edge px-2.5 py-1.5 text-[11px] font-semibold text-moss transition hover:text-chalk sm:flex"
            >
              <Icon name="external" size={13} /> View site
            </a>
            {/* The sidebar link is off-canvas below lg, so the editor needs a
                top-bar entry point that works at every width. */}
            <Link
              href={editorHref}
              className="inline-flex items-center gap-1.5 rounded-md bg-volt px-2.5 py-1.5 text-[11px] font-bold text-ink transition hover:brightness-105"
              aria-label="Edit my website"
            >
              <Icon name="monitor" size={13} />
              <span className="hidden sm:inline">Edit website</span>
            </Link>
            <Link href="/dashboard/settings" className="relative rounded-md border border-edge p-2 text-moss transition hover:text-chalk" aria-label="Notifications">
              <Icon name="bell" size={15} />
              {unread > 0 ? <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-volt px-1 text-[8px] font-bold text-ink">{unread}</span> : null}
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-[1300px] px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

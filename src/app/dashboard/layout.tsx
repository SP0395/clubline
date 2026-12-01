import type { Metadata } from "next";
import Link from "next/link";
import { requireTenant } from "@/lib/auth/guards";
import { homePage, notificationsFor, websiteByTenant } from "@/lib/db/repo";
import { ClientShell } from "@/components/shells/ClientShell";
import { planOf } from "@/lib/plans";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Website console — Clubline" };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const context = await requireTenant();
  const { tenant } = context;

  if (tenant.status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink px-5">
        <div className="max-w-[460px] rounded-2xl border border-edge bg-ink-2 p-8 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose/10 text-rose">
            <Icon name="lock" size={20} />
          </span>
          <h1 className="mt-4 text-lg font-semibold">This workspace is suspended</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-moss">
            {tenant.name} is currently {tenant.status}. Your website is offline until platform support restores access.
          </p>
          <Link href="/login" className="mt-5 inline-flex rounded-md bg-volt px-4 py-2 text-[12px] font-bold text-ink">
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  const website = websiteByTenant(tenant.id);
  const home = website ? homePage(website.id) : undefined;
  const notifications = notificationsFor(tenant.id);
  // Until the home page is published the public URL 404s, so the shell links to the draft preview.
  const siteHref = home && home.status !== "published" ? `/preview/${home.id}` : `/s/${website?.subdomain ?? tenant.slug}`;

  return (
    <ClientShell
      userName={context.user.name}
      userEmail={context.user.email}
      tenantName={tenant.name}
      planName={planOf(tenant.planKey).name}
      siteLive={website?.status === "live"}
      previewHref={siteHref}
      homePageId={home?.id ?? null}
      unread={notifications.filter((item) => !item.read).length}
      impersonating={context.impersonating}
    >
      {children}
    </ClientShell>
  );
}

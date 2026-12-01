import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { listMembershipsForTenant, mediaForTenant, notificationsFor, pagesByWebsite, sportsData, submissionsForTenant, subscriptionFor, websiteByTenant } from "@/lib/db/repo";
import { viewsForTenant } from "@/lib/services/analytics";
import { formatPrice } from "@/lib/plans";
import { catalogPlan } from "@/lib/plan-catalog";
import { formatShortDate, relativeTime } from "@/lib/format";
import { pageLimitFor } from "@/lib/services/site";
import { Bar, Badge, buttonGhost, buttonPrimary, Card, PageHeader, StatCard } from "@/components/ui";
import { Icon } from "@/components/Icon";

const QUICK = [
  { href: "/dashboard/editor", label: "Visual editor", icon: "monitor" as const, hint: "Drag, drop and publish" },
  { href: "/dashboard/news", label: "Post news", icon: "news" as const, hint: "Share a club update" },
  { href: "/dashboard/schedule", label: "Add a game", icon: "calendar" as const, hint: "Fixtures and results" },
  { href: "/dashboard/gallery", label: "Upload photos", icon: "image" as const, hint: "Build the gallery" },
];

export default async function DashboardOverview() {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");

  const pages = pagesByWebsite(website.id);
  const views = viewsForTenant(context.tenantId);
  const data = sportsData(context.tenantId);
  const submissions = submissionsForTenant(context.tenantId);
  const newSubmissions = submissions.filter((item) => item.status === "new");
  const plan = catalogPlan(context.tenant.planKey);
  const subscription = subscriptionFor(context.tenantId);
  const limit = pageLimitFor(context.tenantId, context.tenant.planKey);
  const upcoming = data.games
    .filter((game) => game.status !== "final" && new Date(game.startsAt).getTime() >= Date.now())
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 4);
  const media = mediaForTenant(context.tenantId);
  const seats = listMembershipsForTenant(context.tenantId).length;
  const storageMb = Math.round(media.reduce((sum, item) => sum + item.size, 0) / 1024 / 1024);
  const notifications = notificationsFor(context.tenantId).slice(0, 4);

  const homePage = pages.find((page) => page.isHome) ?? pages[0];
  const homePublished = homePage?.status === "published";
  const publicHref = homePage && !homePublished ? `/preview/${homePage.id}` : `/s/${website.subdomain}`;

  const checklist = [
    { done: pages.some((page) => page.status === "published"), label: "Publish your first page", href: "/dashboard/pages" },
    { done: data.teams.length > 0, label: "Add your teams", href: "/dashboard/teams" },
    { done: data.games.length > 0, label: "Add the schedule", href: "/dashboard/schedule" },
    { done: Boolean(website.settings.branding.email), label: "Add contact details", href: "/dashboard/navigation" },
    { done: Boolean(website.customDomain), label: "Connect a custom domain", href: "/dashboard/domains" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${plan.name} plan · ${context.tenant.sport}`}
        title={`Welcome back, ${context.user.name.split(" ")[0]}`}
        description={`${context.tenant.name} is on the ${website.subdomain} address. ${website.status === "live" ? "Your published pages are live." : "Publish a page to go live."}`}
        actions={
          <>
            <a href={publicHref} target="_blank" rel="noreferrer" className={buttonGhost}>
              {homePublished ? "View website ↗" : "View website draft ↗"}
            </a>
            <Link href={pages[0] ? `/editor/${pages[0].id}` : "/dashboard/pages"} className={buttonPrimary}>
              Edit website
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Page views · 30 days" value={views.last30.toLocaleString("en-US")} hint={`${views.last7.toLocaleString("en-US")} in the last 7 days`} tone="live" href="/dashboard/analytics" />
        <StatCard label="Published pages" value={`${pages.filter((page) => page.status === "published").length}/${pages.length}`} hint={`${limit} page limit on ${plan.name}`} href="/dashboard/pages" />
        <StatCard label="New registrations" value={newSubmissions.length} hint={`${submissions.length} submissions all-time`} href="/dashboard/forms" />
        <StatCard label="On the calendar" value={upcoming.length} hint="Upcoming fixtures" href="/dashboard/schedule" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK.map((item) => (
              <Link key={item.href} href={item.href} className="group rounded-xl border border-edge bg-ink-2 p-3 transition hover:border-volt/40">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-panel text-volt">
                  <Icon name={item.icon} size={15} />
                </span>
                <p className="mt-3 text-[12px] font-semibold text-chalk">{item.label}</p>
                <p className="mt-0.5 text-[10.5px] text-moss">{item.hint}</p>
              </Link>
            ))}
          </div>

          <Card title="Next up" subtitle="Fixtures pulled straight from your schedule module." padded={false}>
            {upcoming.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12px] text-moss">No games scheduled yet. Add one from the Schedules page.</p>
            ) : (
              <ul className="divide-y divide-edge/70">
                {upcoming.map((game) => (
                  <li key={game.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-chalk">
                        {game.home ? "vs" : "at"} {game.opponent}
                      </p>
                      <p className="mt-0.5 text-[11px] text-moss">
                        {formatShortDate(game.startsAt, context.tenant.timezone)} · {game.competition || "Friendly"} · {data.teams.find((team) => team.id === game.teamId)?.name ?? "Squad"}
                      </p>
                    </div>
                    <Badge tone={game.home ? "live" : "neutral"}>{game.home ? "Home" : "Away"}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Latest registrations" actions={<Link href="/dashboard/forms" className="text-[11px] font-semibold text-volt">Open inbox</Link>} padded={false}>
            {submissions.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12px] text-moss">Registration submissions will land here.</p>
            ) : (
              <ul className="divide-y divide-edge/70">
                {submissions.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-chalk">{item.name} · {item.email}</p>
                      <p className="truncate text-[11px] text-moss">{item.message || "No message"} · {relativeTime(item.createdAt)}</p>
                    </div>
                    <Badge tone={item.status === "new" ? "warn" : "neutral"}>{item.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Plan usage" subtitle={`${formatPrice(plan.priceCents)} ${plan.cadence}`}>
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-moss">Pages</span><span className="text-chalk">{pages.length}/{limit}</span></div>
                <Bar value={pages.length} max={limit} />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-moss">Storage</span><span className="text-chalk">{storageMb} MB / {Math.round(plan.storageMb)} MB</span></div>
                <Bar value={storageMb} max={plan.storageMb} tone="sky" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-moss">Seats</span><span className="text-chalk">{seats}/{plan.seats}</span></div>
                <Bar value={seats} max={plan.seats} tone="mint" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-edge pt-3 text-[11px]">
              <span className="text-moss">Renews {subscription ? formatShortDate(subscription.currentPeriodEnd, context.tenant.timezone) : "—"}</span>
              <Link href="/dashboard/subscription" className="font-semibold text-volt">Manage</Link>
            </div>
          </Card>

          <Card title="Finish your setup" subtitle="The essentials for a launch-ready site.">
            <ul className="space-y-2">
              {checklist.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="flex items-center gap-2 text-[12px] text-moss transition hover:text-chalk">
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${item.done ? "border-mint bg-mint/20 text-mint" : "border-edge text-transparent"}`}>
                      <Icon name="check" size={9} />
                    </span>
                    <span className={item.done ? "line-through decoration-moss/40" : ""}>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Notifications" padded={false}>
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-[12px] text-moss">You are all caught up.</p>
            ) : (
              <ul className="divide-y divide-edge/70">
                {notifications.map((item) => (
                  <li key={item.id} className="px-4 py-2.5">
                    <p className="text-[12px] font-medium text-chalk">{item.title}</p>
                    <p className="text-[10.5px] text-moss">{item.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

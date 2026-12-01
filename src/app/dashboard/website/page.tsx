import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { mediaForTenant, pagesByWebsite, sectionsByPage, sportsData, submissionsForTenant, websiteByTenant } from "@/lib/db/repo";
import { pageLimitFor } from "@/lib/services/site";
import { planOf } from "@/lib/plans";
import { formatShortDate } from "@/lib/format";
import { Badge, buttonGhost, buttonPrimary, Card, PageHeader, SectionRow, StatCard, TableShell } from "@/components/ui";
import { UploadForm } from "@/components/dashboard/UploadForm";
import { DeleteMediaForm } from "@/components/dashboard/DeleteMediaForm";

export default async function WebsitePage({ searchParams }: { searchParams: Promise<{ uploaded?: string; deleted?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const pages = pagesByWebsite(website.id);
  const media = mediaForTenant(context.tenantId);
  const data = sportsData(context.tenantId);
  const submissions = submissionsForTenant(context.tenantId);
  const plan = planOf(context.tenant.planKey);
  const sections = pages.reduce((sum, page) => sum + sectionsByPage(page.id).length, 0);
  const storageMb = (media.reduce((sum, item) => sum + item.size, 0) / 1024 / 1024).toFixed(1);
  const homePage = pages.find((page) => page.isHome) ?? pages[0];
  const homePublished = homePage?.status === "published";
  const publicHref = homePage && !homePublished ? `/preview/${homePage.id}` : `/s/${website.subdomain}`;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="My website"
        title={website.name}
        description="Everything connected to your public site: the address, publishing state, pages and files."
        actions={
          <>
            <a href={publicHref} target="_blank" rel="noreferrer" className={buttonGhost}>{homePublished ? "Open public site ↗" : "Open site draft ↗"}</a>
            <Link href={`/preview/${pages[0]?.id ?? ""}`} className={buttonGhost}>Preview draft</Link>
            <Link href="/dashboard/pages" className={buttonPrimary}>Manage pages</Link>
          </>
        }
      />

      {query.uploaded ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">File uploaded to your media library.</p> : null}
      {query.deleted ? <p className="rounded-md border border-edge bg-panel px-3 py-2 text-[12px] text-moss">File deleted.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Status" value={website.status === "live" ? "Live" : "Draft"} hint={website.publishedAt ? `First published ${formatShortDate(website.publishedAt, context.tenant.timezone)}` : "Not published yet"} tone={website.status === "live" ? "live" : "neutral"} />
        <StatCard label="Pages" value={`${pages.length}/${pageLimitFor(context.tenantId, context.tenant.planKey)}`} hint={`${pages.filter((page) => page.status === "published").length} published`} />
        <StatCard label="Sections" value={sections} hint="Across every page" />
        <StatCard label="Media" value={media.length} hint={`${storageMb} MB of ${Math.round(plan.storageMb)} MB`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card title="Addresses">
          <div className="space-y-2.5 text-[12px]">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-edge bg-panel/30 px-3 py-2">
              <div className="min-w-0">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss">Clubline subdomain</p>
                <p className="mt-0.5 truncate font-mono text-[12px] text-chalk">/s/{website.subdomain}</p>
              </div>
              <Badge tone="live">Live</Badge>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-edge bg-panel/30 px-3 py-2">
              <div className="min-w-0">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss">Custom domain</p>
                <p className="mt-0.5 truncate font-mono text-[12px] text-chalk">{website.customDomain ?? "Not connected"}</p>
              </div>
              <Badge tone={website.domainStatus === "verified" ? "live" : website.domainStatus === "failed" ? "danger" : "warn"}>{website.domainStatus}</Badge>
            </div>
            <p className="text-[11px] text-moss">
              Connect a domain from the <Link href="/dashboard/domains" className="font-semibold text-volt">Domains</Link> page. DNS changes can take a few hours to verify.
            </p>
          </div>
        </Card>

        <Card title="Website content" subtitle="Live counts from your sports modules.">
          <div className="grid grid-cols-2 gap-2 text-[12px]">
            {[
              { label: "Teams", value: data.teams.length, href: "/dashboard/teams" },
              { label: "Players", value: data.players.length, href: "/dashboard/players" },
              { label: "Games", value: data.games.length, href: "/dashboard/schedule" },
              { label: "News stories", value: data.news.length, href: "/dashboard/news" },
              { label: "Events", value: data.events.length, href: "/dashboard/events" },
              { label: "Sponsors", value: data.sponsors.length, href: "/dashboard/sponsors" },
              { label: "Gallery photos", value: data.gallery.length, href: "/dashboard/gallery" },
              { label: "Form submissions", value: submissions.length, href: "/dashboard/forms" },
            ].map((item) => (
              <Link key={item.label} href={item.href} className="rounded-lg border border-edge bg-panel/30 px-3 py-2.5 transition hover:border-volt/40">
                <p className="text-[10px] uppercase tracking-[0.1em] text-moss">{item.label}</p>
                <p className="font-display mt-1 text-lg text-chalk">{item.value}</p>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <UploadForm returnTo="/dashboard/website" />

      <Card title={`Media library (${media.length})`} subtitle="Files are scoped to your organization and served from your own uploads folder." padded={false}>
        {media.length === 0 ? (
          <p className="px-4 py-8 text-center text-[12px] text-moss">No files yet. Upload a logo or photos to get started.</p>
        ) : (
          <TableShell head={["File", "Type", "Size", "Uploaded", ""]} minWidth={680}>
            {media.map((item) => (
              <tr key={item.id} className="border-b border-edge/60 last:border-0">
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    {item.mime.startsWith("image/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.url} alt={item.name} className="h-9 w-9 rounded border border-edge object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 items-center justify-center rounded border border-edge bg-panel text-[9px] text-moss">MP4</span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[12px] text-chalk">{item.name}</p>
                      <p className="truncate font-mono text-[10px] text-moss">{item.url}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2 text-[11px] text-moss">{item.mime}</td>
                <td className="px-3 py-2 text-[11px] text-moss">{Math.max(1, Math.round(item.size / 1024))} KB</td>
                <td className="px-3 py-2 text-[11px] text-moss">{formatShortDate(item.createdAt, context.tenant.timezone)}</td>
                <td className="px-3 py-2 text-right"><DeleteMediaForm id={item.id} name={item.name} /></td>
              </tr>
            ))}
          </TableShell>
        )}
      </Card>

      <Card title="Pages" padded={false}>
        {pages.map((page) => (
          <div key={page.id} className="px-4">
            <SectionRow title={page.title} meta={`/${page.slug} · ${page.isHome ? "Home page" : "Standard page"}`}>
              <Badge tone={page.status === "published" ? "live" : "neutral"}>{page.status}</Badge>
              <Link href={`/editor/${page.id}`} className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Edit</Link>
            </SectionRow>
          </div>
        ))}
      </Card>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { listTemplates, pagesByWebsite, websiteByTenant } from "@/lib/db/repo";
import { pageLimitFor } from "@/lib/services/site";
import { pageAction } from "@/app/actions/site";
import { Badge, buttonGhost, buttonPrimary, Card, Field, inputClass, PageHeader, Badge as Tag } from "@/components/ui";
import { Confirm } from "@/components/Confirm";
import { formatShortDate } from "@/lib/format";

export default async function PagesPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const pages = pagesByWebsite(website.id);
  const limit = pageLimitFor(context.tenantId, context.tenant.planKey);
  const templates = listTemplates();
  const canAdd = pages.length < limit;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Build"
        title="Pages"
        description={`Your site has ${pages.length} of ${limit} pages allowed on the ${context.tenant.planKey} plan. Published pages are frozen into a version snapshot you can roll back.`}
        actions={<Link href="/dashboard/editor" className={buttonPrimary}>Open editor</Link>}
      />

      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Page updated.</p> : null}
      {query.deleted ? <p className="rounded-md border border-edge bg-panel px-3 py-2 text-[12px] text-moss">Page deleted.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card title={`All pages (${pages.length})`} padded={false}>
          <ul className="divide-y divide-edge/70">
            {pages.map((page, index) => (
              <li key={page.id} className="px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[13px] font-semibold text-chalk">{page.title}</p>
                      {page.isHome ? <Tag tone="info">Home</Tag> : null}
                      <Badge tone={page.status === "published" ? "live" : page.status === "private" ? "warn" : "neutral"}>{page.status}</Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-[10.5px] text-moss">/{page.slug} · {page.navLabel} · {page.showInNav ? "in nav" : "hidden from nav"}</p>
                    <p className="mt-0.5 text-[10.5px] text-moss">
                      {page.publishedAt ? `Published ${formatShortDate(page.publishedAt, context.tenant.timezone)}` : "Never published"} · edited {formatShortDate(page.updatedAt, context.tenant.timezone)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Link href={`/editor/${page.id}`} className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Edit</Link>
                    <Link href={`/preview/${page.id}`} className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Preview</Link>
                    {page.status === "published" ? (
                      <form action={pageAction}>
                        <input type="hidden" name="op" value="unpublish" />
                        <input type="hidden" name="pageId" value={page.id} />
                        <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-amber">Unpublish</button>
                      </form>
                    ) : (
                      <form action={pageAction}>
                        <input type="hidden" name="op" value="publish" />
                        <input type="hidden" name="pageId" value={page.id} />
                        <button className="rounded bg-volt px-2 py-1 text-[10px] font-bold text-ink">Publish</button>
                      </form>
                    )}
                    <form action={pageAction}>
                      <input type="hidden" name="op" value="move" />
                      <input type="hidden" name="pageId" value={page.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button disabled={index === 0} className="rounded border border-edge px-1.5 py-1 text-[10px] text-moss disabled:opacity-30" title="Move up">↑</button>
                    </form>
                    <form action={pageAction}>
                      <input type="hidden" name="op" value="move" />
                      <input type="hidden" name="pageId" value={page.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button disabled={index === pages.length - 1} className="rounded border border-edge px-1.5 py-1 text-[10px] text-moss disabled:opacity-30" title="Move down">↓</button>
                    </form>
                  </div>
                </div>

                <details className="mt-2">
                  <summary className="cursor-pointer text-[10.5px] font-semibold text-volt">Page settings, SEO and actions</summary>
                  <div className="mt-2 rounded-lg border border-edge bg-ink p-3">
                    <form action={pageAction} className="grid gap-2 sm:grid-cols-2">
                      <input type="hidden" name="op" value="meta" />
                      <input type="hidden" name="pageId" value={page.id} />
                      <Field label="Title"><input name="title" defaultValue={page.title} required className={inputClass} /></Field>
                      <Field label="Slug" hint={`${website.subdomain}.clubline.app/${page.slug}`}><input name="slug" defaultValue={page.slug} className={inputClass} /></Field>
                      <Field label="Nav label"><input name="navLabel" defaultValue={page.navLabel} className={inputClass} /></Field>
                      <Field label="Status">
                        <select name="status" defaultValue={page.status} className={inputClass}>
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                          <option value="private">Private (needs login)</option>
                        </select>
                      </Field>
                      <Field label="Parent page" hint="Nested pages become dropdown items in the header.">
                        <select name="parentId" defaultValue={page.parentId ?? ""} className={inputClass}>
                          <option value="">No parent</option>
                          {pages.filter((item) => item.id !== page.id && !item.parentId).map((item) => (
                            <option key={item.id} value={item.id}>{item.title}</option>
                          ))}
                        </select>
                      </Field>
                      <label className="flex items-end gap-2 pb-2 text-[12px] text-moss">
                        <input type="checkbox" name="showInNav" defaultChecked={page.showInNav} className="accent-volt" /> Show in navigation
                      </label>
                      <div className="sm:col-span-2"><button className={buttonPrimary}>Save page settings</button></div>
                    </form>
                    <div className="mt-2 flex flex-wrap gap-2 border-t border-edge pt-2">
                      <form action={pageAction}>
                        <input type="hidden" name="op" value="home" />
                        <input type="hidden" name="pageId" value={page.id} />
                        <button disabled={page.isHome} className="rounded border border-edge px-2 py-1 text-[10px] text-moss disabled:opacity-40">Make home page</button>
                      </form>
                      <form action={pageAction}>
                        <input type="hidden" name="op" value="duplicate" />
                        <input type="hidden" name="pageId" value={page.id} />
                        <button disabled={!canAdd} className="rounded border border-edge px-2 py-1 text-[10px] text-moss disabled:opacity-40">Duplicate</button>
                      </form>
                      <form action={pageAction}>
                        <input type="hidden" name="op" value="delete" />
                        <input type="hidden" name="pageId" value={page.id} />
                        <Confirm message={`Delete "${page.title}" and all of its sections?`} className="rounded border border-rose/40 px-2 py-1 text-[10px] text-rose">Delete page</Confirm>
                      </form>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card title="Add a page" subtitle={canAdd ? "Start blank or from a template page." : `You have reached the ${limit}-page limit. Upgrade to add more.`}>
            <form action={pageAction} className="space-y-2.5">
              <input type="hidden" name="op" value="create" />
              <Field label="Page title"><input name="title" required placeholder="About the club" className={inputClass} /></Field>
              <Field label="Slug (optional)"><input name="slug" placeholder="about" className={inputClass} /></Field>
              <Field label="Starting point">
                <select name="templateKey" className={inputClass}>
                  <option value="blank">Blank page with starter sections</option>
                  {templates.map((template) => <option key={template.key} value={template.key}>{template.name}</option>)}
                </select>
              </Field>
              <button disabled={!canAdd} className={`${buttonPrimary} w-full`}>Create page</button>
            </form>
          </Card>

          <Card title="Addresses">
            <p className="text-[12px] text-moss">Published pages render at:</p>
            <p className="mt-1 break-all font-mono text-[11px] text-chalk">/s/{website.subdomain}/&lt;slug&gt;</p>
            <p className="mt-2 text-[11px] text-moss">The home page is served at the site root.</p>
            <Link href="/dashboard/domains" className={`${buttonGhost} mt-3 w-full`}>Connect a custom domain</Link>
          </Card>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { listAllTemplates, templatesCount } from "@/lib/db/repo";
import { templateAdminAction } from "@/app/actions/admin";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader, StatCard } from "@/components/ui";
import { Confirm } from "@/components/Confirm";
import { formatShortDate } from "@/lib/format";

export default async function AdminTemplates({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const templates = listAllTemplates();
  const published = listAllTemplates().filter((template) => template.status === "published");

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Content" title="Template management" description="Templates ship with their own section composition, theme tokens and page structure. Publishing a new version makes it installable." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Template library updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Templates" value={templates.length} />
        <StatCard label="Published" value={published.length} tone="live" />
        <StatCard label="Total installs" value={templates.reduce((sum, template) => sum + template.installs, 0)} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          {templates.map((template) => (
            <Card
              key={template.id}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {template.name}
                  <Badge tone={template.status === "published" ? "live" : "neutral"}>{template.status}</Badge>
                  {template.tier === "premium" ? <Badge tone="warn">premium</Badge> : null}
                  {template.featured ? <Badge tone="info">featured</Badge> : null}
                </span>
              }
              subtitle={`${template.sport} · ${template.category} · v${template.version} · ${template.installs} installs · ${template.pages.length} pages · updated ${formatShortDate(template.updatedAt)}`}
              actions={
                <span className="flex items-center gap-2">
                  <span className="flex gap-0.5">
                    {[template.theme.primary, template.theme.accent, template.theme.bg].map((color, index) => (
                      <span key={index} className="h-4 w-4 rounded-full border border-black/20" style={{ background: color }} />
                    ))}
                  </span>
                  <Link href={`/admin/templates/${template.key}`} className="rounded border border-edge px-2 py-1 text-[10px] font-semibold text-chalk transition hover:border-volt/60">
                    Preview
                  </Link>
                </span>
              }
            >
              <details>
                <summary className="cursor-pointer text-[10.5px] font-semibold text-volt">Edit template</summary>
                <form action={templateAdminAction} className="mt-2 grid gap-2 sm:grid-cols-2">
                  <input type="hidden" name="op" value="update" />
                  <input type="hidden" name="id" value={template.id} />
                  <Field label="Name"><input name="name" defaultValue={template.name} className={inputClass} /></Field>
                  <Field label="Category"><input name="category" defaultValue={template.category} className={inputClass} /></Field>
                  <Field label="Sport"><input name="sport" defaultValue={template.sport} className={inputClass} /></Field>
                  <Field label="Tier">
                    <select name="tier" defaultValue={template.tier} className={inputClass}>
                      <option value="free">Free</option>
                      <option value="premium">Premium</option>
                    </select>
                  </Field>
                  <Field label="Status">
                    <select name="status" defaultValue={template.status} className={inputClass}>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </Field>
                  <label className="flex items-end gap-2 pb-2 text-[11.5px] text-moss"><input type="checkbox" name="featured" defaultChecked={template.featured} className="accent-volt" /> Featured</label>
                  <Field label="Description" className="sm:col-span-2"><textarea name="description" rows={2} defaultValue={template.description} className={`${inputClass} resize-y`} /></Field>
                  <div className="flex gap-1.5 sm:col-span-2">
                    <button className={buttonPrimary}>Save & bump version</button>
                  </div>
                </form>
                <div className="mt-2 flex gap-1.5 border-t border-edge pt-2">
                  <form action={templateAdminAction}>
                    <input type="hidden" name="op" value="duplicate" />
                    <input type="hidden" name="id" value={template.id} />
                    <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Duplicate</button>
                  </form>
                  <form action={templateAdminAction}>
                    <input type="hidden" name="op" value="delete" />
                    <input type="hidden" name="id" value={template.id} />
                    <Confirm message={`Delete ${template.name}? Customers already using it keep their pages.`} className="rounded border border-rose/40 px-2 py-1 text-[10px] text-rose">Delete</Confirm>
                  </form>
                  <span className="ml-auto font-mono text-[10px] text-moss/60">{template.key}</span>
                </div>
              </details>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card title="Create template" subtitle="Starts from an existing template's structure and theme.">
            <form action={templateAdminAction} className="space-y-2.5">
              <input type="hidden" name="op" value="create" />
              <Field label="Name"><input name="name" required placeholder="Riverside Rowing" className={inputClass} /></Field>
              <Field label="Based on">
                <select name="basedOn" className={inputClass}>
                  {templates.filter((template) => template.status === "published").map((template) => <option key={template.key} value={template.key}>{template.name}</option>)}
                </select>
              </Field>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Field label="Sport"><input name="sport" defaultValue="Soccer" className={inputClass} /></Field>
                <Field label="Category"><input name="category" defaultValue="Club" className={inputClass} /></Field>
                <Field label="Tier">
                  <select name="tier" defaultValue="free" className={inputClass}>
                    <option value="free">Free</option>
                    <option value="premium">Premium</option>
                  </select>
                </Field>
              </div>
              <Field label="Description"><textarea name="description" rows={2} className={`${inputClass} resize-y`} /></Field>
              <button className={`${buttonPrimary} w-full`}>Create template</button>
            </form>
          </Card>
          <Card title="Template count" subtitle="Published templates appear in customer markets and onboarding.">
            <p className="text-[11.5px] text-moss">Library: <span className="text-chalk">{templatesCount()}</span> templates. New templates start as drafts and only appear for customers once published.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

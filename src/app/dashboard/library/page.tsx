import Link from "next/link";
import { requireTenant } from "@/lib/auth/guards";
import { listReusableSections } from "@/lib/db/repo";
import { SECTION_MAP } from "@/lib/sections/catalog";
import { reusableSectionAction } from "@/app/actions/site";
import { Badge, buttonPrimary, Card, inputClass, PageHeader } from "@/components/ui";
import { Confirm } from "@/components/Confirm";

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const context = await requireTenant();
  const query = await searchParams;
  const reusable = listReusableSections(context.tenantId);
  const labels = SECTION_MAP as Record<string, { label: string }>;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Section library"
        title="Saved blocks"
        description="Reusable sections you can drop onto any page from the editor's Sections tab. Changes here never touch pages that already use a copy."
        actions={<Link href="/dashboard/editor" className={buttonPrimary}>Open editor</Link>}
      />

      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Library updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      {reusable.length === 0 ? (
        <Card title="No saved blocks yet">
          <p className="text-[12px] leading-relaxed text-moss">
            Open the editor, select a section, and choose <span className="font-semibold text-chalk">Save as reusable block</span> in the inspector. Saved blocks appear in the
            editor&apos;s <span className="font-semibold text-chalk">Sections</span> tab and on this page.
          </p>
          <Link href="/dashboard/editor" className={`${buttonPrimary} mt-3`}>Go to the editor</Link>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {reusable.map((section) => (
            <Card key={section.id} title={section.name} actions={<Badge tone="info">{labels[section.type]?.label ?? section.type}</Badge>}>
              <p className="line-clamp-3 text-[11.5px] leading-relaxed text-moss">
                {String(section.content.heading ?? section.content.title ?? section.content.text ?? "Reusable section")}
              </p>
              <p className="mt-2 font-mono text-[10px] text-moss/60">{section.content.__count ? "" : ""}{section.type} · {Object.keys(section.content).length} fields</p>
              <div className="mt-3 space-y-2">
                <form action={reusableSectionAction} className="flex gap-1.5">
                  <input type="hidden" name="id" value={section.id} />
                  <input type="hidden" name="op" value="rename" />
                  <input name="name" defaultValue={section.name} className={`${inputClass} py-1.5 text-[11px]`} />
                  <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Rename</button>
                </form>
                <form action={reusableSectionAction}>
                  <input type="hidden" name="id" value={section.id} />
                  <input type="hidden" name="op" value="delete" />
                  <Confirm message={`Delete the "${section.name}" block? Pages already using it keep their copy.`} className="rounded border border-rose/40 px-2 py-1 text-[10px] text-rose">
                    Delete block
                  </Confirm>
                </form>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

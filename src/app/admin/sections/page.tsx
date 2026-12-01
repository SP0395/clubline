import { requireSuperAdmin } from "@/lib/auth/guards";
import { platformSettings } from "@/lib/db/repo";
import { SECTION_CATEGORIES, SECTION_DEFS } from "@/lib/sections/catalog";
import { PLAN_KEYS, PLAN_LABEL, planRank, sectionPlanMap } from "@/lib/features";
import { sectionAdminAction, sectionPlanAction } from "@/app/actions/admin";
import { Badge, Card, PageHeader, StatCard } from "@/components/ui";

export default async function AdminSections({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const settings = platformSettings();
  const disabled = new Set<string>((settings.disabledSections as string[]) ?? []);
  const plans = sectionPlanMap(settings);
  const tierCount = (plan: string) => SECTION_DEFS.filter((def) => plans[def.type] === plan).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Content"
        title="Section library"
        description="Every section and widget available in the editor. Disable a section to hide it platform-wide, or set the minimum plan that unlocks it — the editor and the save API both enforce the tier."
      />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Section availability updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Sections" value={SECTION_DEFS.length} />
        <StatCard label="Enabled" value={SECTION_DEFS.length - disabled.size} tone="live" />
        <StatCard label="Starter only" value={tierCount("starter")} />
        <StatCard label="Growth and above" value={SECTION_DEFS.length - tierCount("starter")} />
      </div>

      {SECTION_CATEGORIES.map((category) => {
        const defs = SECTION_DEFS.filter((def) => def.category === category);
        if (defs.length === 0) return null;
        return (
          <Card key={category} title={`${category} (${defs.length})`} padded={false}>
            <ul className="divide-y divide-edge/70">
              {defs.map((def) => {
                const isDisabled = disabled.has(def.type);
                const minPlan = plans[def.type] ?? "starter";
                return (
                  <li key={def.type} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-edge bg-panel text-[13px] text-volt">{def.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[12.5px] font-medium text-chalk">
                        {def.label}
                        <Badge tone={isDisabled ? "danger" : "live"}>{isDisabled ? "disabled" : "enabled"}</Badge>
                        <Badge tone={planRank(minPlan) === 0 ? "muted" : "warn"}>{PLAN_LABEL[minPlan]}+</Badge>
                      </p>
                      <p className="text-[10.5px] text-moss"><span className="font-mono">{def.type}</span> · {def.summary}</p>
                    </div>
                    <span className="text-[10px] text-moss/60">{def.fields.length} fields</span>
                    <form action={sectionPlanAction} className="flex items-center gap-1">
                      <input type="hidden" name="type" value={def.type} />
                      <input type="hidden" name="returnTo" value="/admin/sections" />
                      <select name="minPlan" defaultValue={minPlan} className="rounded border border-edge bg-ink px-1.5 py-1 text-[10px] text-chalk" aria-label={`Minimum plan for ${def.label}`}>
                        {PLAN_KEYS.map((plan) => (
                          <option key={plan} value={plan}>{PLAN_LABEL[plan]}</option>
                        ))}
                      </select>
                      <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Save plan</button>
                    </form>
                    <form action={sectionAdminAction}>
                      <input type="hidden" name="type" value={def.type} />
                      <input type="hidden" name="returnTo" value="/admin/sections" />
                      <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">{isDisabled ? "Enable" : "Disable"}</button>
                    </form>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}

      <Card title="How plan gating works" subtitle="One place to control what each tier can build with.">
        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-moss">
          <li>· A section set to <span className="text-chalk">Growth</span> or above is hidden from the add-section dialog for lower plans, and the palette shows it with a lock and the required tier.</li>
          <li>· The save API rejects brand-new sections above the tenant&apos;s plan, so the gate cannot be bypassed from the browser.</li>
          <li>· Pages that already contain a section keep rendering it after a plan change — nothing is deleted from published sites.</li>
          <li>· Plan-level feature switches (premium templates, analytics, AI, white label) live in <span className="text-chalk">Plans &amp; Features</span>.</li>
        </ul>
      </Card>
    </div>
  );
}

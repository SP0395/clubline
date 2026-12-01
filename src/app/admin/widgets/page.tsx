import { requireSuperAdmin } from "@/lib/auth/guards";
import { platformSettings } from "@/lib/db/repo";
import { SECTION_MAP } from "@/lib/sections/catalog";
import { sectionAdminAction, sectionPlanAction } from "@/app/actions/admin";
import { PLAN_KEYS, PLAN_LABEL, planRank, sectionPlanMap } from "@/lib/features";
import { Badge, Card, PageHeader } from "@/components/ui";
import type { SectionType } from "@/lib/types";

const WIDGETS: { type: SectionType; data: string; note: string }[] = [
  { type: "scoreboard", data: "games", note: "Next fixture, last result and a live indicator only when a game is marked In progress." },
  { type: "countdown", data: "games", note: "Live countdown to the next fixture, recalculated in the browser every second." },
  { type: "ticker", data: "games", note: "Scrolling strip of recent results and upcoming kickoff times." },
  { type: "schedule", data: "games", note: "Fixtures filtered by squad, with US date and timezone formatting." },
  { type: "results", data: "games", note: "Completed games with scorelines." },
  { type: "standings", data: "standings", note: "Division tables sorted by points then goal difference." },
  { type: "bracket", data: "games", note: "Knockout bracket built from the round field on each game." },
  { type: "teams", data: "teams", note: "Squad directory with age group and coach." },
  { type: "players", data: "players", note: "Roster cards from player records." },
  { type: "coaches", data: "coaches", note: "Staff profiles with licenses and bios." },
  { type: "events", data: "events", note: "Upcoming events with dates, venues and pricing." },
  { type: "news", data: "news", note: "Published stories only — drafts never appear." },
  { type: "gallery", data: "gallery", note: "Photo grid from gallery records." },
  { type: "sponsors", data: "sponsors", note: "Partner wall grouped by tier." },
  { type: "pricing", data: "programs", note: "Program and membership pricing." },
  { type: "registration", data: "forms", note: "Submits to the tenant's own submissions inbox." },
];

export default async function AdminWidgets({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const settings = platformSettings();
  const disabled = new Set<string>((settings.disabledSections as string[]) ?? []);
  const plans = sectionPlanMap(settings);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Content" title="Widget management" description="Data-driven sports widgets are served from each customer's own records — no third-party score feed is claimed unless one is configured." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Widget availability updated.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <Card title={`Sports widgets (${WIDGETS.length})`} subtitle="Disabling a widget removes it from the editor palette platform-wide." padded={false}>
        <ul className="divide-y divide-edge/70">
          {WIDGETS.map((widget) => {
            const def = SECTION_MAP[widget.type];
            const isDisabled = disabled.has(widget.type);
            return (
              <li key={widget.type} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-edge bg-panel text-[13px] text-volt">{def?.icon ?? "•"}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-chalk">
                    {def?.label ?? widget.type}
                    <Badge tone="muted">{widget.data}</Badge>
                    <Badge tone={isDisabled ? "danger" : "live"}>{isDisabled ? "disabled" : "enabled"}</Badge>
                    <Badge tone={planRank(plans[widget.type] ?? "starter") === 0 ? "muted" : "warn"}>{PLAN_LABEL[plans[widget.type] ?? "starter"]}+</Badge>
                  </p>
                  <p className="text-[10.5px] leading-relaxed text-moss">{widget.note}</p>
                </div>
                <form action={sectionPlanAction} className="flex items-center gap-1">
                  <input type="hidden" name="type" value={widget.type} />
                  <input type="hidden" name="returnTo" value="/admin/widgets" />
                  <select name="minPlan" defaultValue={plans[widget.type] ?? "starter"} className="rounded border border-edge bg-ink px-1.5 py-1 text-[10px] text-chalk" aria-label={`Minimum plan for ${def?.label ?? widget.type}`}>
                    {PLAN_KEYS.map((plan) => (
                      <option key={plan} value={plan}>{PLAN_LABEL[plan]}</option>
                    ))}
                  </select>
                  <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Save plan</button>
                </form>
                <form action={sectionAdminAction}>
                  <input type="hidden" name="type" value={widget.type} />
                  <input type="hidden" name="returnTo" value="/admin/widgets" />
                  <button className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">{isDisabled ? "Enable" : "Disable"}</button>
                </form>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Data sources">
        <p className="text-[11.5px] leading-relaxed text-moss">
          Widgets read the tenant&apos;s own teams, players, games, standings, events, news, gallery, sponsors and programs tables. Live scores are not synced from any provider in this deployment — a game marked
          <span className="font-mono text-chalk"> live</span> is a manual status the customer sets.
        </p>
      </Card>
    </div>
  );
}

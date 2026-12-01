import { requireTenant } from "@/lib/auth/guards";
import { sportsData } from "@/lib/db/repo";
import { ENTITIES } from "@/lib/entities";
import { EntityScreen } from "@/components/dashboard/EntityScreen";
import { RecordsPanel } from "@/components/dashboard/RecordsPanel";

export const metadata = { title: "Schedules — Clubline" };

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const context = await requireTenant();
  const data = sportsData(context.tenantId);
  const config = ENTITIES.programs;
  return (
    <EntityScreen entity="games" searchParams={searchParams} title="Schedules and games" description="Fixtures, venues and results. Set a game to Final and add the score to publish it to the results and standings sections.">
      <RecordsPanel
        config={config}
        rows={data.programs as unknown as Record<string, unknown>[]}
        teams={data.teams.map((team) => ({ id: team.id, name: team.name }))}
        timezone={context.tenant.timezone}
      />
    </EntityScreen>
  );
}

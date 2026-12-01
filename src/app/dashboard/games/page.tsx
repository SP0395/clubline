import Link from "next/link";
import { requireTenant } from "@/lib/auth/guards";
import { sportsData } from "@/lib/db/repo";
import { formatShortDate, formatTime, scoreline } from "@/lib/format";
import { Badge, buttonGhost, Card, PageHeader, StatCard, TableShell } from "@/components/ui";

export const metadata = { title: "Games and results — Clubline" };

export default async function GamesPage() {
  const context = await requireTenant();
  const data = sportsData(context.tenantId);
  const teamName = (id: string) => data.teams.find((team) => team.id === id)?.name ?? "—";
  const finals = data.games
    .filter((game) => game.status === "final")
    .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
  const wins = finals.filter((game) => (game.scoreFor ?? 0) > (game.scoreAgainst ?? 0)).length;
  const draws = finals.filter((game) => (game.scoreFor ?? 0) === (game.scoreAgainst ?? 0)).length;
  const losses = finals.length - wins - draws;
  const scored = finals.reduce((sum, game) => sum + (game.scoreFor ?? 0), 0);
  const conceded = finals.reduce((sum, game) => sum + (game.scoreAgainst ?? 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Sports"
        title="Games and results"
        description="Results come from the schedule module — edit any game there to set the final score. These reads feed the scoreboard, results and standings sections."
        actions={<Link href="/dashboard/schedule" className={buttonGhost}>Manage schedule</Link>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Record" value={`${wins}–${draws}–${losses}`} hint={`${finals.length} completed games`} tone="live" />
        <StatCard label="Goals / points for" value={scored} hint={`${conceded} against`} />
        <StatCard label="Upcoming" value={data.games.filter((game) => game.status === "scheduled").length} hint="Scheduled fixtures" />
        <StatCard label="Squads" value={data.teams.length} hint="Across all age groups" href="/dashboard/teams" />
      </div>

      <Card title={`Results (${finals.length})`} padded={false}>
        {finals.length === 0 ? (
          <p className="px-4 py-10 text-center text-[12px] text-moss">No final games yet. Add a score in Schedules and set the status to Final.</p>
        ) : (
          <TableShell head={["Date", "Squad", "Opponent", "Venue", "Result"]} minWidth={620}>
            {finals.map((game) => {
              const result = (game.scoreFor ?? 0) > (game.scoreAgainst ?? 0) ? "W" : (game.scoreFor ?? 0) === (game.scoreAgainst ?? 0) ? "D" : "L";
              return (
                <tr key={game.id} className="border-b border-edge/60 last:border-0">
                  <td className="px-3 py-2 text-[11.5px] text-moss">{formatShortDate(game.startsAt, context.tenant.timezone)}<span className="block text-[10px] text-moss/70">{formatTime(game.startsAt, context.tenant.timezone)}</span></td>
                  <td className="px-3 py-2 text-[12px] text-chalk">{teamName(game.teamId)}</td>
                  <td className="px-3 py-2 text-[12px] text-chalk">{game.home ? "vs" : "at"} {game.opponent}</td>
                  <td className="px-3 py-2 text-[11px] text-moss">{game.venue || game.competition || "—"}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] text-chalk">{scoreline(game.scoreFor, game.scoreAgainst)}</span>
                      <Badge tone={result === "W" ? "live" : result === "L" ? "danger" : "neutral"}>{result}</Badge>
                    </div>
                  </td>
                </tr>
              );
            })}
          </TableShell>
        )}
      </Card>

      <Card title="Standings snapshot" subtitle="Live table rows from the standings module." actions={<Link href="/dashboard/standings" className="text-[11px] font-semibold text-volt">Edit table</Link>} padded={false}>
        {data.standings.length === 0 ? (
          <p className="px-4 py-8 text-center text-[12px] text-moss">No standings yet.</p>
        ) : (
          <TableShell head={["Team", "Division", "P", "W", "D", "L", "Pts"]} minWidth={560}>
            {data.standings.map((row) => (
              <tr key={row.id} className="border-b border-edge/60 last:border-0">
                <td className="px-3 py-2 text-[12px] text-chalk">{row.team}</td>
                <td className="px-3 py-2 text-[11px] text-moss">{row.division || "—"}</td>
                <td className="px-3 py-2 text-[11px] text-moss">{row.played}</td>
                <td className="px-3 py-2 text-[11px] text-moss">{row.won}</td>
                <td className="px-3 py-2 text-[11px] text-moss">{row.drawn}</td>
                <td className="px-3 py-2 text-[11px] text-moss">{row.lost}</td>
                <td className="px-3 py-2 font-mono text-[12px] text-chalk">{row.points}</td>
              </tr>
            ))}
          </TableShell>
        )}
      </Card>
    </div>
  );
}

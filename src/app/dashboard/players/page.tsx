import { EntityScreen } from "@/components/dashboard/EntityScreen";

export const metadata = { title: "Players — Clubline" };

export default async function PlayersPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  return <EntityScreen entity="players" searchParams={searchParams} description="Roster cards, jersey numbers and season stats used by the players and team sections." />;
}

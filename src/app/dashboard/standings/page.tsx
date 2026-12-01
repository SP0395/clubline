import { EntityScreen } from "@/components/dashboard/EntityScreen";

export const metadata = { title: "Standings — Clubline" };

export default async function StandingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  return <EntityScreen entity="standings" searchParams={searchParams} />;
}

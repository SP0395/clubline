import { EntityScreen } from "@/components/dashboard/EntityScreen";

export const metadata = { title: "Teams — Clubline" };

export default async function TeamsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  return <EntityScreen entity="teams" searchParams={searchParams} />;
}

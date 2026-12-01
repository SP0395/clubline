import { EntityScreen } from "@/components/dashboard/EntityScreen";

export const metadata = { title: "Coaches — Clubline" };

export default async function CoachesPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  return <EntityScreen entity="coaches" searchParams={searchParams} />;
}

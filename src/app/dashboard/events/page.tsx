import { EntityScreen } from "@/components/dashboard/EntityScreen";

export const metadata = { title: "Events — Clubline" };

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  return <EntityScreen entity="events" searchParams={searchParams} />;
}

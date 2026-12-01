import { EntityScreen } from "@/components/dashboard/EntityScreen";

export const metadata = { title: "Sponsors — Clubline" };

export default async function SponsorsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  return <EntityScreen entity="sponsors" searchParams={searchParams} />;
}

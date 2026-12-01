import Link from "next/link";
import { requireTenant } from "@/lib/auth/guards";
import { sportsData, websiteByTenant } from "@/lib/db/repo";
import { ENTITIES, type EntityKey } from "@/lib/entities";
import { RecordsPanel } from "@/components/dashboard/RecordsPanel";
import { PageHeader } from "@/components/ui";

export async function EntityScreen({
  entity,
  searchParams,
  title,
  description,
  children,
}: {
  entity: EntityKey;
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
  title?: string;
  description?: string;
  children?: React.ReactNode;
}) {
  const context = await requireTenant();
  const query = await searchParams;
  const config = ENTITIES[entity];
  const data = sportsData(context.tenantId);
  const rows = (data[entity as keyof typeof data] ?? []) as unknown as Record<string, unknown>[];
  const website = websiteByTenant(context.tenantId);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Sports content"
        title={title ?? config.label}
        description={description ?? config.description}
        actions={
          <>
            <Link href="/dashboard/editor" className="rounded-md bg-volt px-3.5 py-2 text-[12px] font-bold text-ink">
              Open editor
            </Link>
            <a href={`/s/${website?.subdomain ?? ""}`} target="_blank" rel="noreferrer" className="rounded-md border border-edge px-3.5 py-2 text-[12px] font-semibold text-moss transition hover:text-chalk">
              View website ↗
            </a>
          </>
        }
      />
      <RecordsPanel
        config={config}
        rows={rows}
        teams={data.teams.map((team) => ({ id: team.id, name: team.name }))}
        timezone={context.tenant.timezone}
        saved={query.saved === "1"}
        deleted={query.deleted === "1"}
        error={query.error}
      >
        {children}
      </RecordsPanel>
    </div>
  );
}

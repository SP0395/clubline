import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { pagesByWebsite, websiteByTenant } from "@/lib/db/repo";
import { EditorApp } from "@/components/editor/EditorApp";
import { buildEditorBootstrap } from "@/lib/editor/bootstrap";

export const metadata: Metadata = { title: "Visual editor — Clubline" };

/**
 * Stable, id-free entry point to the visual editor. It resolves the tenant's
 * home page in the same request, so no page id has to survive between requests
 * (serverless hosts re-seed their database per instance).
 */
export default async function EditEntry() {
  const context = await requireTenant("/edit");
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const pages = pagesByWebsite(website.id);
  const home = pages.find((page) => page.isHome) ?? pages[0];
  if (!home) redirect("/dashboard/pages");

  const bootstrap = buildEditorBootstrap(context.tenant, home);
  if (!bootstrap) redirect("/onboarding");

  return <EditorApp bootstrap={bootstrap} />;
}

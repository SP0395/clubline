import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { pageById, pagesByWebsite, websiteByTenant } from "@/lib/db/repo";
import { EditorApp } from "@/components/editor/EditorApp";
import { buildEditorBootstrap } from "@/lib/editor/bootstrap";

export const metadata: Metadata = { title: "Visual editor — Clubline" };

export default async function EditorPage({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params;
  const context = await requireTenant(`/editor/${pageId}`);

  // Serverless hosts restart with an empty database, so a page id handed out by
  // an earlier request may not exist here. Open the tenant's home page in that
  // case rather than a 404: the editor is scoped to the tenant either way.
  const requested = pageById(pageId);
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const pages = pagesByWebsite(website.id);
  const page = requested && requested.tenantId === context.tenantId ? requested : pages.find((item) => item.isHome) ?? pages[0];
  if (!page) redirect("/dashboard/pages");

  const bootstrap = buildEditorBootstrap(context.tenant, page);
  if (!bootstrap) notFound();

  return <EditorApp bootstrap={bootstrap} />;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { pagesByWebsite, websiteByTenant } from "@/lib/db/repo";

export default async function EditorEntry() {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const pages = pagesByWebsite(website.id);
  const home = pages.find((page) => page.isHome) ?? pages[0];
  if (!home) redirect("/dashboard/pages");
  redirect(`/editor/${home.id}`);
}

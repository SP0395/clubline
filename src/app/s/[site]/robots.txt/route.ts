import { loadSiteBySubdomain } from "@/lib/site/data";

export async function GET(request: Request, { params }: { params: Promise<{ site: string }> }) {
  const { site } = await params;
  const context = loadSiteBySubdomain(site);
  if (!context) return new Response("User-agent: *\nDisallow: /\n", { status: 404, headers: { "Content-Type": "text/plain" } });
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  const body = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/

Sitemap: ${origin}/s/${context.website.subdomain}/sitemap.xml
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

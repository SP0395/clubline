import { loadSiteBySubdomain } from "@/lib/site/data";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function GET(request: Request, { params }: { params: Promise<{ site: string }> }) {
  const { site } = await params;
  const context = loadSiteBySubdomain(site);
  if (!context) return new Response("Not found", { status: 404 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  const base = `${origin}/s/${context.website.subdomain}`;
  const pages = context.pages.filter((page) => page.status === "published");

  const urls = [
    ...pages.map((page) => ({
      loc: page.isHome ? base : `${base}/${page.slug}`,
      lastmod: (page.publishedAt ?? page.updatedAt).slice(0, 10),
      priority: page.isHome ? "1.0" : "0.7",
    })),
    ...context.data.news
      .filter((item) => item.status === "published")
      .map((item) => ({ loc: `${base}/news/${item.slug}`, lastmod: item.publishedAt.slice(0, 10), priority: "0.5" })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>
    <lastmod>${url.lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${url.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;

  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}

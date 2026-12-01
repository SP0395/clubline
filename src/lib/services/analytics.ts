import { all, nowIso, one, run } from "@/lib/db";
import { insertRecord, pagesByWebsite, websiteByTenant } from "@/lib/db/repo";

export interface ViewSummary {
  total: number;
  last7: number;
  last30: number;
  perDay: { date: string; views: number }[];
  topPages: { path: string; views: number }[];
  referrers: { source: string; views: number }[];
  conversions: number;
}

export function trackView(tenantId: string, pageId: string, path: string, referrer = ""): void {
  let source = "Direct";
  try {
    if (referrer) source = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    source = referrer || "Direct";
  }
  insertRecord("site_views", {
    tenantId,
    pageId,
    path: path.slice(0, 200),
    referrer: source.slice(0, 120),
    createdAt: nowIso(),
  });

  // Occasional retention sweep so the table cannot grow forever.
  if (Math.random() < 0.02) {
    run("DELETE FROM site_views WHERE created_at < ?", [new Date(Date.now() - 180 * 864e5).toISOString()]);
  }
}

export function viewsForTenant(tenantId: string, days = 30): ViewSummary {
  const now = Date.now();
  const since = (ms: number) => new Date(now - ms).toISOString();
  const counts = one<{ total: number; last7: number; last30: number }>(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS last7,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS last30
     FROM site_views WHERE tenant_id = ?`,
    [since(7 * 864e5), since(30 * 864e5), tenantId],
  );
  const total = Number(counts?.total ?? 0);
  const last7 = Number(counts?.last7 ?? 0);
  const last30 = Number(counts?.last30 ?? 0);

  const buckets = new Map<string, number>();
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(now - index * 864e5).toISOString().slice(0, 10);
    buckets.set(date, 0);
  }
  const daily = all<{ date: string; views: number }>(
    "SELECT substr(created_at,1,10) AS date, COUNT(*) AS views FROM site_views WHERE tenant_id = ? AND created_at >= ? GROUP BY date",
    [tenantId, since(days * 864e5)],
  );
  for (const row of daily) {
    if (buckets.has(row.date)) buckets.set(row.date, Number(row.views));
  }

  const topPages = all<{ path: string; views: number }>(
    "SELECT path, COUNT(*) AS views FROM site_views WHERE tenant_id = ? GROUP BY path ORDER BY views DESC LIMIT 8",
    [tenantId],
  );
  const referrers = all<{ source: string; views: number }>(
    "SELECT CASE WHEN referrer = '' THEN 'Direct' ELSE referrer END AS source, COUNT(*) AS views FROM site_views WHERE tenant_id = ? GROUP BY source ORDER BY views DESC LIMIT 6",
    [tenantId],
  );
  const conversions = all<{ n: number }>("SELECT COUNT(*) AS n FROM submissions WHERE tenant_id = ?", [tenantId])[0]?.n ?? 0;

  return {
    total,
    last7,
    last30,
    perDay: Array.from(buckets, ([date, views]) => ({ date, views })),
    topPages: topPages.map((row) => ({ path: row.path, views: Number(row.views) })),
    referrers: referrers.map((row) => ({ source: row.source, views: Number(row.views) })),
    conversions,
  };
}

export function platformViews(days = 14) {
  const rows = all<{ date: string; views: number }>(
    "SELECT substr(created_at,1,10) AS date, COUNT(*) AS views FROM site_views WHERE created_at >= ? GROUP BY date ORDER BY date",
    [new Date(Date.now() - days * 864e5).toISOString()],
  );
  const map = new Map(rows.map((row) => [row.date, Number(row.views)]));
  const output: { date: string; views: number }[] = [];
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(Date.now() - index * 864e5).toISOString().slice(0, 10);
    output.push({ date, views: map.get(date) ?? 0 });
  }
  return output;
}

export function tenantPageList(tenantId: string) {
  const website = websiteByTenant(tenantId);
  return website ? pagesByWebsite(website.id) : [];
}

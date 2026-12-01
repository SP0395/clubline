import Link from "next/link";
import { requireTenant } from "@/lib/auth/guards";
import { sportsData, websiteByTenant } from "@/lib/db/repo";
import { formatShortDate } from "@/lib/format";
import { EntityScreen } from "@/components/dashboard/EntityScreen";
import { Badge, Card } from "@/components/ui";

export const metadata = { title: "News — Clubline" };

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  const news = sportsData(context.tenantId).news;
  return (
    <EntityScreen entity="news" searchParams={searchParams} title="News and blog" description="Long-form stories get their own article page, social image and SEO metadata.">
      <Card title="Article URLs" subtitle="Published stories are publicly readable at these addresses." padded={false}>
        {news.length === 0 ? (
          <p className="px-4 py-6 text-[12px] text-moss">No stories yet.</p>
        ) : (
          <ul className="divide-y divide-edge/70">
            {news.map((story) => (
              <li key={story.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[12px] text-chalk">{story.title}</p>
                  <p className="truncate font-mono text-[10px] text-moss">/s/{website?.subdomain}/news/{story.slug} · {formatShortDate(story.publishedAt, context.tenant.timezone)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={story.status === "published" ? "live" : "neutral"}>{story.status}</Badge>
                  {story.status === "published" ? (
                    <Link href={`/s/${website?.subdomain}/news/${story.slug}`} target="_blank" className="text-[10px] font-semibold text-volt">Open ↗</Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </EntityScreen>
  );
}

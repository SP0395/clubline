import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { domainsForTenant, websiteByTenant } from "@/lib/db/repo";
import { domainAction } from "@/app/actions/site";
import { planOf } from "@/lib/plans";
import { formatShortDate } from "@/lib/format";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader } from "@/components/ui";
import { Confirm } from "@/components/Confirm";

export const metadata = { title: "Domains — Clubline" };

export default async function DomainsPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const domains = domainsForTenant(context.tenantId);
  const plan = planOf(context.tenant.planKey);
  const allowed = context.tenant.planKey !== "starter";

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Design" title="Domains" description="Point a domain you own at your Clubline site. Verification uses a real DNS TXT lookup — nothing is marked verified until the record resolves." />

      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Domain verified and connected.</p> : null}
      {query.deleted ? <p className="rounded-md border border-edge bg-panel px-3 py-2 text-[12px] text-moss">Domain removed.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Clubline address">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-edge bg-panel/30 px-3 py-2.5">
            <div>
              <p className="font-mono text-[12px] text-chalk">/s/{website.subdomain}</p>
              <p className="mt-0.5 text-[10.5px] text-moss">Always available, even before a custom domain verifies.</p>
            </div>
            <Badge tone="live">Active</Badge>
          </div>

          <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-moss">Connected domains ({domains.length}/3)</h3>
          <div className="mt-2 space-y-2">
            {domains.length === 0 ? (
              <p className="rounded-lg border border-dashed border-edge px-3 py-6 text-center text-[12px] text-moss">No custom domains yet.</p>
            ) : (
              domains.map((domain) => (
                <div key={domain.id} className="rounded-lg border border-edge bg-panel/20 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[12px] text-chalk">{domain.domain}</p>
                      <p className="mt-0.5 text-[10.5px] text-moss">Added {formatShortDate(domain.createdAt, context.tenant.timezone)}{domain.verifiedAt ? ` · verified ${formatShortDate(domain.verifiedAt, context.tenant.timezone)}` : ""}</p>
                    </div>
                    <Badge tone={domain.status === "verified" ? "live" : domain.status === "failed" ? "danger" : "warn"}>{domain.status}</Badge>
                  </div>
                  {domain.status !== "verified" ? (
                    <div className="mt-2 rounded border border-edge bg-ink p-2.5 text-[11px] text-moss">
                      <p className="font-semibold text-chalk">DNS setup</p>
                      <p className="mt-1">1. Add a <span className="font-mono text-chalk">TXT</span> record on <span className="font-mono text-chalk">@</span> with value:</p>
                      <p className="mt-1 break-all rounded bg-panel px-2 py-1 font-mono text-[10.5px] text-volt">clubline-verify={domain.verificationToken}</p>
                      <p className="mt-1.5">2. Point an <span className="font-mono text-chalk">A</span> or <span className="font-mono text-chalk">CNAME</span> record at your host once verification succeeds.</p>
                    </div>
                  ) : null}
                  <div className="mt-2 flex gap-1.5">
                    {domain.status !== "verified" ? (
                      <form action={domainAction}>
                        <input type="hidden" name="op" value="verify" />
                        <input type="hidden" name="domainId" value={domain.id} />
                        <button className="rounded border border-edge px-2 py-1 text-[10px] font-semibold text-volt">Check DNS now</button>
                      </form>
                    ) : null}
                    <form action={domainAction}>
                      <input type="hidden" name="op" value="remove" />
                      <input type="hidden" name="domainId" value={domain.id} />
                      <Confirm message={`Remove ${domain.domain}?`} className="rounded border border-rose/40 px-2 py-1 text-[10px] text-rose">Remove</Confirm>
                    </form>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Add a domain" subtitle={allowed ? `${plan.name} plan includes custom domains.` : "Custom domains require the Growth plan or above."}>
            <form action={domainAction} className="space-y-2.5">
              <input type="hidden" name="op" value="add" />
              <Field label="Domain" hint="Use the bare domain, without https:// or www.">
                <input name="domain" required placeholder="lakesideunited.com" disabled={!allowed} className={inputClass} />
              </Field>
              <button disabled={!allowed} className={`${buttonPrimary} w-full`}>{allowed ? "Add domain" : "Upgrade required"}</button>
            </form>
          </Card>
          <Card title="How verification works">
            <ol className="space-y-2 text-[11.5px] leading-relaxed text-moss">
              <li>1. We generate a unique TXT token for the domain.</li>
              <li>2. You add it to your DNS provider.</li>
              <li>3. &ldquo;Check DNS now&rdquo; performs a live TXT lookup. Success connects the domain and updates routing.</li>
              <li>4. DNS caches can delay propagation; re-check after a few hours.</li>
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

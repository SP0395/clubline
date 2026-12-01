import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { platformSettings } from "@/lib/db/repo";
import { FEATURE_FLAGS, FEATURE_DEFAULTS, PLAN_KEYS, PLAN_LABEL, featureMatrix, sectionPlanMap } from "@/lib/features";
import { SECTION_DEFS } from "@/lib/sections/catalog";
import { featureMatrixAction } from "@/app/actions/admin";
import { buttonPrimary, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Plans & features — Clubline admin" };

export default async function AdminFeatures({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const settings = platformSettings();
  const matrix = featureMatrix(settings);
  const plans = sectionPlanMap(settings);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Commerce"
        title="Plans & feature gating"
        description="Choose which plan unlocks each platform feature. These switches are enforced by the server: templates, the editor toolbar, the analytics workspace and the AI assistant all read this matrix."
      />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Plan features updated.</p> : null}

      <form action={featureMatrixAction}>
        <Card title="Feature matrix" subtitle="Tick a box to include the feature in that plan." padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-edge text-left">
                  <th className="px-4 py-2.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-moss">Feature</th>
                  {PLAN_KEYS.map((plan) => (
                    <th key={plan} className="px-4 py-2.5 text-center text-[9.5px] font-bold uppercase tracking-[0.14em] text-moss">{PLAN_LABEL[plan]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_FLAGS.map((flag) => (
                  <tr key={flag.key} className="border-b border-edge/60 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-medium text-chalk">{flag.label}</p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-moss">{flag.hint}</p>
                    </td>
                    {PLAN_KEYS.map((plan) => (
                      <td key={plan} className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          name={`flag:${flag.key}:${plan}`}
                          defaultChecked={matrix[plan][flag.key]}
                          className="h-4 w-4 accent-volt"
                          aria-label={`${flag.label} on ${PLAN_LABEL[plan]}`}
                        />
                        {FEATURE_DEFAULTS[flag.key][plan] !== matrix[plan][flag.key] ? (
                          <p className="mt-1 text-[8.5px] uppercase tracking-[0.1em] text-amber">changed</p>
                        ) : null}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-edge px-4 py-3">
            <button className={buttonPrimary}>Save feature matrix</button>
          </div>
        </Card>
      </form>

      <Card
        title="Section tiers"
        subtitle="Which plan unlocks each section and widget in the visual editor."
        actions={<Link href="/admin/sections" className="text-[11px] font-semibold text-volt">Change in Section library</Link>}
        padded={false}
      >
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLAN_KEYS.map((plan) => {
            const list = SECTION_DEFS.filter((def) => plans[def.type] === plan);
            return (
              <div key={plan} className="rounded-md border border-edge bg-ink p-3">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-moss">{PLAN_LABEL[plan]}+ unlocks</p>
                <p className="mt-1 text-[18px] font-semibold text-chalk">{list.length} sections</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-moss">{list.slice(0, 6).map((def) => def.label).join(", ")}{list.length > 6 ? "…" : ""}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Enforcement points">
        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-moss">
          <li>· <span className="text-chalk">Premium templates</span> — template installs are rejected server-side when the plan does not include them.</li>
          <li>· <span className="text-chalk">Advanced sections &amp; widgets</span> — locks every section tiered above Starter, regardless of the per-section tier.</li>
          <li>· <span className="text-chalk">Site analytics</span> — the analytics workspace shows an upgrade prompt when the plan does not include it.</li>
          <li>· <span className="text-chalk">AI copy assistant</span> — the editor hides the AI tool and <span className="font-mono">/api/ai</span> returns 403 for excluded plans.</li>
          <li>· <span className="text-chalk">White label</span> — removes the Clubline credit in the public footer.</li>
        </ul>
      </Card>
    </div>
  );
}

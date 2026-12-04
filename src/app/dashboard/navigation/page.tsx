import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { pagesByWebsite, websiteByTenant } from "@/lib/db/repo";
import { saveNavigationAction } from "@/app/actions/site";
import { Badge, buttonPrimary, Card, Field, inputClass, PageHeader } from "@/components/ui";
import { ImageField } from "@/components/ImageField";

export default async function NavigationPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const pages = pagesByWebsite(website.id);
  const branding = website.settings.branding;
  const social = [...branding.social, { platform: "", url: "" }, { platform: "", url: "" }, { platform: "", url: "" }].slice(0, Math.max(3, branding.social.length + 1));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Design"
        title="Header and footer"
        description="Control the navigation menu, logo, contact details, social links and footer copy used across every published page."
      />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Header and footer saved.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <form action={saveNavigationAction} className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <div className="space-y-4">
          <Card title="Navigation menu" subtitle="Only published pages appear publicly. Nested pages become dropdown items.">
            <div className="space-y-2">
              {pages.map((page) => (
                <div key={page.id} className="grid gap-2 rounded-lg border border-edge bg-panel/20 p-2.5 sm:grid-cols-[auto_1fr_150px]">
                  <label className="flex items-center gap-2 pt-1 text-[10px] text-moss">
                    <input type="checkbox" name="navPage" value={page.id} defaultChecked={page.showInNav} className="accent-volt" />
                    Show
                  </label>
                  <div className="min-w-0">
                    <input name={`label_${page.id}`} defaultValue={page.navLabel} placeholder={page.title} className={`${inputClass} py-1.5 text-[11.5px]`} />
                    <p className="mt-1 flex items-center gap-1.5 text-[10px] text-moss">
                      /{page.slug}
                      <Badge tone={page.status === "published" ? "live" : "neutral"}>{page.status}</Badge>
                    </p>
                  </div>
                  <select name={`parent_${page.id}`} defaultValue={page.parentId ?? ""} className={`${inputClass} py-1.5 text-[11px]`}>
                    <option value="">Top level</option>
                    {pages.filter((item) => item.id !== page.id).map((item) => (
                      <option key={item.id} value={item.id}>Under {item.title}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Footer">
            <div className="space-y-2.5">
              <Field label="About the club" hint="Shown in the footer brand column.">
                <textarea name="footerAbout" rows={3} defaultValue={website.settings.footer.about} className={`${inputClass} resize-y`} />
              </Field>
              <Field label="Copyright line">
                <input name="copyright" defaultValue={website.settings.footer.copyright} className={inputClass} />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Brand">
            <div className="space-y-2.5">
              <Field label="Logo text" hint="Used when no logo image is set."><input name="logoText" defaultValue={branding.logoText} className={inputClass} /></Field>
              <Field label="Logo image" hint="Upload a PNG, JPG, WebP, GIF or SVG-sized image, or paste a URL."><ImageField name="logoUrl" defaultValue={branding.logoUrl} /></Field>
              <Field label="Favicon" hint="Square image works best (512×512)."><ImageField name="faviconUrl" defaultValue={branding.faviconUrl} /></Field>
              <Field label="Tagline"><input name="tagline" defaultValue={branding.tagline} className={inputClass} /></Field>
            </div>
          </Card>

          <Card title="Contact">
            <div className="space-y-2.5">
              <Field label="Email"><input type="email" name="email" defaultValue={branding.email} className={inputClass} /></Field>
              <Field label="Phone"><input name="phone" defaultValue={branding.phone} className={inputClass} /></Field>
              <Field label="Address"><input name="address" defaultValue={branding.address} className={inputClass} /></Field>
            </div>
          </Card>

          <Card title="Header call to action">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Button label"><input name="ctaLabel" defaultValue={branding.primaryCta.label} className={inputClass} /></Field>
              <Field label="Button link" hint="A page path such as /registration, an anchor such as #schedule, or any full https:// link.">
                <input name="ctaHref" defaultValue={branding.primaryCta.href} className={inputClass} placeholder="/registration" />
              </Field>
            </div>
          </Card>

          <Card title="Social links" subtitle="Platform name and full URL, one per row.">
            <div className="space-y-2">
              {social.map((item, index) => (
                <div key={index} className="grid grid-cols-[110px_1fr] gap-1.5">
                  <input name="socialPlatform" defaultValue={item.platform} placeholder="Instagram" className={`${inputClass} py-1.5 text-[11px]`} />
                  <input name="socialUrl" defaultValue={item.url} placeholder="https://instagram.com/club" className={`${inputClass} py-1.5 text-[11px]`} />
                </div>
              ))}
            </div>
          </Card>

          <button className={`${buttonPrimary} w-full`}>Save header and footer</button>
        </div>
      </form>
    </div>
  );
}

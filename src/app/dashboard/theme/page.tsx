import { redirect } from "next/navigation";
import { requireTenant } from "@/lib/auth/guards";
import { websiteByTenant } from "@/lib/db/repo";
import { saveThemeAction } from "@/app/actions/site";
import { buttonPrimary, Card, Field, inputClass, PageHeader } from "@/components/ui";
import type { ThemeFont } from "@/lib/types";

export const metadata = { title: "Theme — Clubline" };

const FONTS: { value: ThemeFont; label: string }[] = [
  { value: "display", label: "Display (tight, editorial)" },
  { value: "sans", label: "Sans (clean, modern)" },
  { value: "serif", label: "Serif (classic club)" },
  { value: "condensed", label: "Condensed (sports pack)" },
  { value: "mono", label: "Mono (technical)" },
];

const COLORS: { name: keyof ReturnType<typeof themeShape>; label: string; hint: string }[] = [
  { name: "primary", label: "Primary", hint: "Links, buttons, accents" },
  { name: "accent", label: "Accent", hint: "Highlights and badges" },
  { name: "bg", label: "Page background", hint: "Behind every section" },
  { name: "surface", label: "Surface", hint: "Cards and panels" },
  { name: "text", label: "Text", hint: "Headings and body" },
  { name: "muted", label: "Muted text", hint: "Secondary copy" },
  { name: "line", label: "Lines", hint: "Borders and dividers" },
];

function themeShape() {
  return { primary: "", accent: "", bg: "", surface: "", text: "", muted: "", line: "" };
}

export default async function ThemePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const context = await requireTenant();
  const website = websiteByTenant(context.tenantId);
  if (!website) redirect("/onboarding");
  const query = await searchParams;
  const theme = website.settings.theme;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Design" title="Theme and branding" description="Colours, fonts and shape tokens apply across every page and template section. Changes go live on the next publish." />
      {query.saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">Theme saved.</p> : null}
      {query.error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{query.error}</p> : null}

      <form action={saveThemeAction} className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <Card title="Colour palette">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {COLORS.map((color) => (
                <Field key={color.name} label={color.label} hint={color.hint}>
                  <div className="flex items-center gap-2">
                    <input type="color" name={color.name} defaultValue={theme[color.name]} className="h-9 w-11 cursor-pointer rounded border border-edge bg-ink p-0.5" />
                    <input defaultValue={theme[color.name]} readOnly className={`${inputClass} font-mono text-[11px]`} />
                  </div>
                </Field>
              ))}
            </div>
            <p className="mt-2 text-[10.5px] text-moss">The read-only swatch shows the current value. Pick a colour to change it — hex values are validated on save.</p>
          </Card>

          <Card title="Typography and shape">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Body font">
                <select name="font" defaultValue={theme.font} className={inputClass}>
                  {FONTS.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}
                </select>
              </Field>
              <Field label="Heading font">
                <select name="headingFont" defaultValue={theme.headingFont} className={inputClass}>
                  {FONTS.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}
                </select>
              </Field>
              <Field label="Corner radius" hint="0 = square, 40 = pill shapes.">
                <input type="number" name="radius" min={0} max={40} defaultValue={theme.radius} className={inputClass} />
              </Field>
              <Field label="Section spacing" hint="0.8 compact to 1.5 airy.">
                <input type="number" name="spacing" min={0.8} max={1.5} step={0.05} defaultValue={theme.spacing} className={inputClass} />
              </Field>
              <label className="flex items-center gap-2 rounded-md border border-edge bg-panel/30 px-3 py-2 text-[12px] text-moss sm:col-span-2">
                <input type="checkbox" name="uppercaseHeadings" defaultChecked={theme.uppercaseHeadings} className="accent-volt" />
                Uppercase headings
              </label>
            </div>
          </Card>
          <button className={`${buttonPrimary} w-full`}>Save theme</button>
        </div>

        <Card title="Live preview" subtitle="A miniature of your site's look.">
          <div className="overflow-hidden rounded-lg border" style={{ borderColor: theme.line, background: theme.bg }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${theme.line}` }}>
              <span className="text-[12px] font-bold" style={{ color: theme.text }}>{website.settings.branding.logoText || website.name}</span>
              <span className="rounded px-2 py-1 text-[9px] font-bold" style={{ background: theme.primary, color: theme.bg }}>{website.settings.branding.primaryCta.label}</span>
            </div>
            <div className="px-4 py-6">
              <p className="text-[8px] font-bold uppercase tracking-[0.2em]" style={{ color: theme.accent }}>{context.tenant.sport} · {context.tenant.season}</p>
              <p className="font-display mt-1 text-[22px] leading-tight" style={{ color: theme.text, textTransform: theme.uppercaseHeadings ? "uppercase" : "none" }}>
                Built for the way your club plays.
              </p>
              <p className="mt-2 text-[10.5px]" style={{ color: theme.muted }}>Schedules, rosters, results and registration — all in one place.</p>
              <div className="mt-3 flex gap-1.5">
                <span className="rounded px-2 py-1 text-[9px] font-semibold" style={{ background: theme.primary, color: theme.bg, borderRadius: theme.radius / 2 }}>Join the club</span>
                <span className="rounded border px-2 py-1 text-[9px]" style={{ borderColor: theme.line, color: theme.text, borderRadius: theme.radius / 2 }}>View schedule</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 px-4 pb-5">
              {[theme.surface, theme.surface, theme.surface].map((bg, index) => (
                <div key={index} className="rounded p-2" style={{ background: bg, border: `1px solid ${theme.line}` }}>
                  <div className="h-1.5 w-8 rounded" style={{ background: theme.accent }} />
                  <div className="mt-1.5 h-1 w-full rounded" style={{ background: theme.muted, opacity: 0.5 }} />
                  <div className="mt-1 h-1 w-2/3 rounded" style={{ background: theme.muted, opacity: 0.3 }} />
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[10.5px] text-moss">Palette also applies to headings, cards and buttons inside the visual editor.</p>
        </Card>
      </form>
    </div>
  );
}

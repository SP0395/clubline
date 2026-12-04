import { themeVars } from "@/lib/theme";
import type { Branding, NavItem, Theme } from "@/lib/types";
import type { SectionSnapshot } from "@/lib/services/site";
import { SectionView, type SiteCtx } from "@/components/site/Sections";
import { ThemeToggle } from "@/components/ThemeToggle";

export function resolveHref(href: string, basePath: string): string {
  if (!href) return basePath || "/";
  if (href.startsWith("#") || /^(https?:|mailto:|tel:)/i.test(href)) return href;
  if (basePath) return `${basePath}${href.startsWith("/") ? href : `/${href}`}`;
  return href.startsWith("/") ? href : `/${href}`;
}

/**
 * The header call to action accepts a custom link: an absolute URL, an anchor,
 * or a path to one of this site's pages. A path pointing at a page the site
 * does not have falls back to the site home instead of a 404.
 */
export function resolveCtaHref(href: string, nav: NavItem[], basePath: string): string {
  const raw = (href || "").trim();
  if (!raw) return resolveHref("", basePath);
  if (/^(https?:|mailto:|tel:)/i.test(raw) || raw.startsWith("#")) return raw;

  const path = raw.startsWith("/") ? raw : `/${raw}`;
  const normalise = (value: string) => (value && value !== "/" ? value.replace(/\/+$/, "") : "/");
  const known = nav.some(
    (item) => normalise(item.href ?? "") === normalise(path) || (item.children ?? []).some((child) => normalise(child.href) === normalise(path)),
  );
  return known ? resolveHref(path, basePath) : resolveHref("", basePath);
}

export function SiteHeader({
  ctx,
  nav,
  basePath,
  planKey,
}: {
  ctx: SiteCtx;
  nav: NavItem[];
  basePath: string;
  planKey?: string;
}) {
  const { branding } = ctx;
  return (
    <header className="sticky top-0 z-30 border-b backdrop-blur-md" style={{ borderColor: "var(--line)", background: "color-mix(in srgb, var(--bg) 88%, transparent)" }}>
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-5 px-5">
        <a href={basePath || "/"} className="flex min-w-0 items-center gap-2.5">
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt={branding.logoText} className="h-8 w-auto object-contain" />
          ) : (
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[13px] font-black"
              style={{ background: "var(--primary)", color: "var(--on-primary)", fontFamily: "var(--site-heading-font)" }}
            >
              {(branding.logoText || ctx.tenantName).slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="truncate text-[0.95rem] font-bold" style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)" }}>
            {branding.logoText || ctx.tenantName}
          </span>
        </a>

        <nav className="hidden items-center gap-5 lg:flex">
          {nav.map((item) => (
            <div key={item.id} className="group relative">
              <a href={resolveHref(item.href, basePath)} className="flex items-center gap-1 text-[0.8rem] font-semibold transition hover:opacity-70" style={{ color: "var(--text)" }}>
                {item.label}
                {item.children?.length ? <span className="text-[0.55rem] opacity-60">▼</span> : null}
              </a>
              {item.children?.length ? (
                <div className="invisible absolute left-0 top-full z-40 w-48 pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="overflow-hidden rounded-[var(--radius-sm)] border p-1.5" style={{ borderColor: "var(--line)", background: "var(--surface)", boxShadow: "0 24px 48px -24px rgba(0,0,0,0.5)" }}>
                    {item.children.map((child) => (
                      <a key={child.id} href={resolveHref(child.href, basePath)} className="block rounded px-3 py-2 text-[0.78rem] transition hover:opacity-70" style={{ color: "var(--muted)" }}>
                        {child.label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle scope="site" />
          {/* Wrapper, not the anchor: `.site-btn` sets its own display, so a
              `hidden` utility on the anchor itself would be overridden. */}
          <span className="hidden sm:inline-flex">
            <a href={resolveCtaHref(branding.primaryCta.href, nav, basePath)} className="site-btn !px-4 !py-2 !text-[0.75rem]">
              {branding.primaryCta.label || "Register"}
            </a>
          </span>
          <details className="relative lg:hidden">
            <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded border" style={{ borderColor: "var(--line)" }} aria-label="Open menu">
              <span className="text-[0.9rem]">☰</span>
            </summary>
            <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-[var(--radius-sm)] border p-2" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
              {nav.map((item) => (
                <a key={item.id} href={resolveHref(item.href, basePath)} className="block rounded px-3 py-2 text-[0.82rem]" style={{ color: "var(--muted)" }}>
                  {item.label}
                </a>
              ))}
              <a href={resolveCtaHref(branding.primaryCta.href, nav, basePath)} className="site-btn mt-1 w-full justify-center !py-2 !text-[0.75rem]">
                {branding.primaryCta.label || "Register"}
              </a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({
  ctx,
  nav,
  basePath,
  footer,
  whiteLabel,
}: {
  ctx: SiteCtx;
  nav: NavItem[];
  basePath: string;
  footer: { about: string; copyright: string };
  whiteLabel: boolean;
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
      <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="text-[1rem] font-bold" style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)" }}>
            {ctx.branding.logoText || ctx.tenantName}
          </p>
          <p className="mt-2 max-w-[380px] text-[0.82rem] leading-relaxed" style={{ color: "var(--muted)" }}>
            {footer.about || ctx.branding.tagline}
          </p>
          <div className="mt-3 flex flex-wrap gap-3 text-[0.78rem]">
            {ctx.branding.social.map((item) => (
              <a key={item.platform} href={item.url} target="_blank" rel="noreferrer" style={{ color: "var(--primary)" }}>
                {item.platform}
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>Explore</p>
          <ul className="mt-3 space-y-1.5">
            {nav.slice(0, 6).map((item) => (
              <li key={item.id}>
                <a href={resolveHref(item.href, basePath)} className="text-[0.8rem]" style={{ color: "var(--muted)" }}>{item.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>Contact</p>
          <ul className="mt-3 space-y-1.5 text-[0.8rem]" style={{ color: "var(--muted)" }}>
            {ctx.branding.email ? <li><a href={`mailto:${ctx.branding.email}`}>{ctx.branding.email}</a></li> : null}
            {ctx.branding.phone ? <li><a href={`tel:${ctx.branding.phone.replace(/[^0-9+]/g, "")}`}>{ctx.branding.phone}</a></li> : null}
            {ctx.branding.address ? <li>{ctx.branding.address}</li> : null}
          </ul>
        </div>
      </div>
      <div className="border-t px-5 py-4" style={{ borderColor: "var(--line)" }}>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 text-[0.68rem]" style={{ color: "var(--muted)" }}>
          <p>{footer.copyright || `© ${year} ${ctx.tenantName}. All rights reserved.`}</p>
          {whiteLabel ? null : (
            <a href="https://clubline.app" className="transition hover:opacity-70">
              Built with Clubline
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}

export function SitePage({
  ctx,
  sections,
  nav,
  theme,
  footer,
  basePath,
  planKey,
  banner,
}: {
  ctx: SiteCtx;
  sections: SectionSnapshot[];
  nav: NavItem[];
  theme: Theme;
  footer: { about: string; copyright: string };
  basePath: string;
  planKey: string;
  banner?: string | null;
}) {
  const counts = new Map<string, number>();
  const whiteLabel = planKey === "enterprise";
  return (
    <div className="site min-h-screen" style={themeVars(theme)}>
      {banner ? (
        <div className="border-b px-5 py-2.5 text-center text-[0.8rem] font-semibold" style={{ borderColor: "var(--line)", background: "var(--primary)", color: "var(--on-primary)" }}>
          {banner}
        </div>
      ) : null}
      <SiteHeader ctx={ctx} nav={nav} basePath={basePath} planKey={planKey} />
      <main>
        {sections.map((section, index) => {
          const occurrence = counts.get(section.type) ?? 0;
          counts.set(section.type, occurrence + 1);
          return <SectionView key={section.id} section={section} ctx={ctx} occurrence={occurrence} top={index === 0} />;
        })}
      </main>
      <SiteFooter ctx={ctx} nav={nav} basePath={basePath} footer={footer} whiteLabel={whiteLabel} />
    </div>
  );
}

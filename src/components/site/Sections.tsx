import type { CSSProperties, ReactNode } from "react";
import type { SectionSnapshot } from "@/lib/services/site";
import type { SiteSportsData } from "@/lib/site/data";
import type { Branding, SectionDesign, Theme } from "@/lib/types";
import { formatDate, formatShortDate, formatTime, formatWeekday, scoreline } from "@/lib/format";
import { safeImageUrl } from "@/lib/sanitize";
import { sportBannerImage } from "@/lib/site/sport-images";
import { CountdownTimer } from "@/components/site/Countdown";

export interface SiteCtx {
  tenantName: string;
  sport: string;
  timezone: string;
  data: SiteSportsData;
  branding: Branding;
  theme: Theme;
  subdomain: string;
  /** Base path for the site's own routes; defaults to `/s/<subdomain>`. */
  siteBase?: string;
  editable?: boolean;
  selectedId?: string | null;
  onSelectSection?: (id: string) => void;
  onText?: (sectionId: string, key: string, value: string) => void;
}

const str = (section: SectionSnapshot, key: string, fallback = ""): string => {
  const value = section.content[key];
  return value === undefined || value === null ? fallback : String(value);
};
const num = (section: SectionSnapshot, key: string, fallback = 0): number => {
  const value = Number(section.content[key]);
  return Number.isFinite(value) ? value : fallback;
};
const bool = (section: SectionSnapshot, key: string): boolean => section.content[key] === true || section.content[key] === "true";

function lines(value: string): string[] {
  return String(value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function anchorFor(section: SectionSnapshot): string {
  return section.type;
}

/* ------------------------------- primitives ------------------------------- */

type TextTag = "span" | "p" | "div" | "h1" | "h2" | "h3" | "blockquote";

function EditableText({
  ctx,
  value,
  onCommit,
  as = "span",
  className = "",
  style,
  placeholder = "Add text",
}: {
  ctx: SiteCtx;
  value: string;
  onCommit: (next: string) => void;
  as?: TextTag;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
}) {
  const Tag = as;
  if (!ctx.editable || !ctx.onText) {
    return (
      <Tag className={className} style={style}>
        {value}
      </Tag>
    );
  }
  return (
    <Tag
      className={className}
      style={style}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      tabIndex={0}
      data-placeholder={placeholder}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") (event.currentTarget as HTMLElement).blur();
      }}
      onBlur={(event) => {
        const next = event.currentTarget.innerText.replace(/\n{3,}/g, "\n\n").trim();
        if (next !== value) onCommit(next);
      }}
    >
      {value || " "}
    </Tag>
  );
}

export function Txt({
  ctx,
  section,
  field,
  as = "span",
  className = "",
  style,
  placeholder = "Add text",
}: {
  ctx: SiteCtx;
  section: SectionSnapshot;
  field: string;
  as?: TextTag;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
}) {
  return (
    <EditableText
      ctx={ctx}
      value={str(section, field)}
      as={as}
      className={className}
      style={style}
      placeholder={placeholder}
      onCommit={(next) => ctx.onText?.(section.id, field, next)}
    />
  );
}

/**
 * One cell of a multi-line "items" field ("a|b|c" per line). Editing a cell writes the
 * whole field back, so every list section (stats, FAQ, steps, hours, timeline…) is
 * click-to-edit on the canvas instead of only through the inspector.
 */
function EditCell({
  ctx,
  section,
  field,
  index,
  part = 0,
  separator = "|",
  toEnd = false,
  subSeparator = ";",
  subIndex,
  fallback,
  as = "span",
  className = "",
  style,
  placeholder = "Add text",
}: {
  ctx: SiteCtx;
  section: SectionSnapshot;
  field: string;
  index: number;
  part?: number;
  separator?: string;
  /** Join everything from `part` on, so a cell may contain the separator (e.g. an FAQ answer). */
  toEnd?: boolean;
  /** Split the cell once more (plan points are stored as "a;b;c"). */
  subSeparator?: string;
  subIndex?: number;
  /** Shown while the stored cell is empty, so a default `Choose <plan>` label stays visible. */
  fallback?: string;
  as?: TextTag;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
}) {
  const raw = str(section, field);
  const rows = lines(raw).map((line) => line.split(separator));
  const row = rows[index] ?? [];
  const cell = row[part] ?? "";
  const stored = subIndex === undefined ? (toEnd ? row.slice(part).join(separator) : cell) : cell.split(subSeparator)[subIndex] ?? "";
  const value = stored.trim() || (fallback ?? "");
  return (
    <EditableText
      ctx={ctx}
      value={value}
      as={as}
      className={className}
      style={style}
      placeholder={placeholder}
      onCommit={(next) => {
        const nextRows = lines(raw).map((line) => line.split(separator));
        while (nextRows.length <= index) nextRows.push([]);
        const target = nextRows[index];
        while (target.length < part) target.push("");
        if (subIndex === undefined) {
          if (toEnd) target.splice(part, Math.max(1, target.length - part), ...next.split(separator));
          else target.splice(part, target.length <= part ? 0 : 1, next);
        } else {
          const points = (target[part] ?? "").split(subSeparator);
          while (points.length <= subIndex) points.push("");
          points[subIndex] = next;
          target[part] = points.join(subSeparator);
        }
        ctx.onText?.(section.id, field, nextRows.map((cells) => cells.join(separator)).join("\n"));
      }}
    />
  );
}

function EyebrowField({
  ctx,
  section,
  field = "eyebrow",
  color,
  fallback,
}: {
  ctx: SiteCtx;
  section: SectionSnapshot;
  field?: string;
  color?: string;
  fallback?: string;
}) {
  if (!str(section, field, fallback)) return null;
  return (
    <Eyebrow color={color}>
      <Txt ctx={ctx} section={section} field={field} placeholder={fallback ?? "Add text"} />
    </Eyebrow>
  );
}

function Eyebrow({ children, color }: { children: ReactNode; color?: string }) {
  if (!children) return null;
  return (
    <p className="site-eyebrow" style={color ? { color } : undefined}>
      {children}
    </p>
  );
}

function SectionHead({ section, ctx, align = "left" }: { section: SectionSnapshot; ctx: SiteCtx; align?: "left" | "center" }) {
  const title = str(section, "title");
  const sub = str(section, "sub");
  if (!title && !sub) return null;
  return (
    <div className={`mb-8 ${align === "center" ? "mx-auto max-w-[680px] text-center" : "max-w-[720px]"}`}>
      {title ? (
        <Txt ctx={ctx} section={section} field="title" as="h2" className="site-heading" style={{ fontSize: "clamp(1.7rem,3.1vw,2.6rem)" }} />
      ) : null}
      {sub ? <Txt ctx={ctx} section={section} field="sub" as="p" className="site-sub mt-3 text-[0.95rem]" /> : null}
    </div>
  );
}

function Btn({ href, label, ghost = false }: { href: string; label: string; ghost?: boolean }) {
  if (!label) return null;
  const external = /^https?:/i.test(href);
  return (
    <a href={href || "#"} className={ghost ? "site-btn-ghost" : "site-btn"} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
      {label}
    </a>
  );
}

function Img({ src, alt, className = "", style }: { src: string; alt: string; className?: string; style?: CSSProperties }) {
  const safe = safeImageUrl(src);
  if (!safe) return <div className={`${className} bg-current/5`} style={{ ...style, background: "linear-gradient(135deg, rgba(127,127,127,0.18), rgba(127,127,127,0.05))" }} aria-hidden />;
  return <img src={safe} alt={alt} className={className} style={style} loading="lazy" />;
}

/* --------------------------------- section -------------------------------- */

export function sectionSurface(design: SectionDesign, theme: Theme): { style: CSSProperties; light: boolean } {
  const base = design ?? ({} as SectionDesign);
  const image = safeImageUrl(base.bgImage ?? "");
  let style: CSSProperties = {};
  let light = false;
  switch (base.background) {
    // Theme colours are read through the CSS variables so a section follows the
    // active light/dark mode instead of pinning the template's dark palette.
    case "surface":
      style = { background: "var(--surface)", color: "var(--text)" };
      break;
    case "primary":
      style = { background: "var(--primary)", color: "var(--on-primary)" };
      break;
    case "accent":
      style = { background: "var(--accent)", color: "var(--on-accent)" };
      break;
    case "dark":
      style = { background: "#080a0d", color: "#f4f6f2" };
      break;
    case "light":
      style = { background: "#f7f5ee", color: "#14181a" };
      light = true;
      break;
    case "image": {
      const overlay = Math.min(0.9, Math.max(0, base.overlay ?? 0.55));
      style = image
        ? {
            backgroundImage: `linear-gradient(90deg, rgba(4,8,10,${overlay}) 0%, rgba(4,8,10,${(overlay * 0.75).toFixed(2)}) 58%, rgba(4,8,10,${(overlay * 0.3).toFixed(2)}) 100%), url(${image})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            color: "#f6f8f4",
          }
        : { background: "var(--bg)", color: "var(--text)" };
      break;
    }
    default:
      style = { background: "var(--bg)", color: "var(--text)" };
  }
  if (base.textColor) style.color = base.textColor;
  if (base.border) style.borderTop = "1px solid var(--line)";
  if (base.shadow && base.shadow !== "none") {
    style.boxShadow = base.shadow === "lg" ? "0 24px 60px -30px rgba(0,0,0,0.6)" : base.shadow === "md" ? "0 16px 40px -28px rgba(0,0,0,0.5)" : "0 8px 24px -18px rgba(0,0,0,0.45)";
  }
  if (base.radius) style.borderRadius = `${base.radius}px`;
  return { style, light };
}

export function SectionView({
  section,
  ctx,
  occurrence = 0,
  top = false,
}: {
  section: SectionSnapshot;
  ctx: SiteCtx;
  occurrence?: number;
  /** The first section of a page: a hero here is the site's banner. */
  top?: boolean;
}) {
  const authoredImage = safeImageUrl(String(section.content.image ?? ""));
  // The generic stadium shot is the catalog's placeholder, so a top banner prefers
  // the site's own sport artwork; a real uploaded photo is never overridden.
  const bannerImage =
    top && section.type === "hero"
      ? authoredImage && authoredImage !== "/images/hero-stadium.jpg"
        ? authoredImage
        : sportBannerImage(ctx.sport)
      : "";
  const design: SectionDesign = bannerImage
    ? { ...section.design, background: "image", bgImage: bannerImage, overlay: section.design.overlay || 0.55 }
    : { ...section.design };

  const { style, light } = sectionSurface(design, ctx.theme);
  const responsive = section.responsive ?? { hideDesktop: false, hideTablet: false, hideMobile: false };
  const visibility = `${responsive.hideMobile ? "max-md:hidden " : ""}${responsive.hideTablet ? "md:max-lg:hidden " : ""}${responsive.hideDesktop ? "lg:hidden" : ""}`;

  return (
    <section
      id={occurrence === 0 ? anchorFor(section) : `${anchorFor(section)}-${occurrence}`}
      data-section-id={section.id}
      data-section-type={section.type}
      data-banner={bannerImage ? "true" : undefined}
      className={`site-section ${visibility}`}
      style={{
        ...style,
        ...(bannerImage ? { minHeight: 440, display: "flex", alignItems: "center" } : {}),
        paddingTop: design.padTop,
        paddingBottom: design.padBottom,
        paddingLeft: design.padX,
        paddingRight: design.padX,
        fontSize: `${design.fontScale}em`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        className="mx-auto w-full"
        style={{ maxWidth: design.maxWidth, textAlign: design.align === "center" ? "center" : "left" }}
      >
        <SectionBody section={section} ctx={ctx} design={design} light={light} />
      </div>
    </section>
  );
}

function SectionBody({ section, ctx, design, light }: { section: SectionSnapshot; ctx: SiteCtx; design: SectionDesign; light: boolean }) {
  const { data } = ctx;
  const columns = Math.min(4, Math.max(1, Number(design.columns) || 3));

  switch (section.type) {
    case "hero": {
      const layout = str(section, "layout", "split");
      // Templates ship a banner image, but a hero that has none (older installs,
      // a cleared field) still falls back to artwork for the site's sport.
      const image = str(section, "image") || sportBannerImage(ctx.sport);
      const badge = str(section, "badge");
      // The page's top hero always uses the photo as a background banner.
      const onImage = design.background === "image" && Boolean(safeImageUrl(image));
      if (onImage) {
        return (
          <div className="max-w-[780px]">
            {/* Phones show the banner photo uncropped above the copy; from sm up it
                stays behind the copy as the full-bleed banner. */}
            {safeImageUrl(image) ? (
              <div className="mb-6 overflow-hidden rounded-[var(--radius)] sm:hidden" style={{ border: "1px solid var(--line)" }}>
                <Img src={image} alt={`${ctx.tenantName} ${ctx.sport}`} className="aspect-[3/2] w-full object-cover object-center" />
              </div>
            ) : null}
            <div className="text-[color:var(--text)] sm:text-[#f7faf4]">
            {badge ? (
              <span className="site-badge mb-4" style={{ borderColor: "currentColor" }}><Txt ctx={ctx} section={section} field="badge" /></span>
            ) : null}
            <EyebrowField ctx={ctx} section={section} color="var(--primary)" />
            <Txt
              ctx={ctx}
              section={section}
              field="headline"
              as="h1"
              className="mt-3 font-black leading-[0.9]"
              style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)", fontSize: "clamp(2.4rem, 6vw, 4.6rem)", letterSpacing: "-0.03em" }}
            />
            <Txt ctx={ctx} section={section} field="sub" as="p" className="mt-4 max-w-[600px]" style={{ fontSize: "clamp(1rem, 1.4vw, 1.16rem)", lineHeight: 1.6, opacity: 0.88 }} />
            <div className="mt-7 flex flex-wrap gap-3">
              <Btn href={str(section, "ctaHref", "#")} label={str(section, "ctaLabel")} />
              <Btn href={str(section, "secondaryHref", "#")} label={str(section, "secondaryLabel")} ghost />
            </div>
            </div>
          </div>
        );
      }
      const copy = (
        <div className={layout === "center" ? "mx-auto max-w-[760px]" : "max-w-[620px]"}>
          {badge ? (
            <span className="site-badge mb-4" style={{ color: "var(--primary)", borderColor: "currentColor" }}>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: "currentColor", display: "inline-block" }} />
              <Txt ctx={ctx} section={section} field="badge" />
            </span>
          ) : null}
          <EyebrowField ctx={ctx} section={section} />
          <Txt
            ctx={ctx}
            section={section}
            field="headline"
            as="h1"
            className="mt-3 font-black leading-[0.92]"
            style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)", fontSize: "clamp(2.6rem, 6.4vw, 5rem)", letterSpacing: "-0.03em" }}
          />
          <Txt ctx={ctx} section={section} field="sub" as="p" className="site-sub mt-5" style={{ fontSize: "clamp(1rem, 1.4vw, 1.18rem)", maxWidth: 560, marginInline: layout === "center" ? "auto" : undefined }} />
          <div className={`mt-7 flex flex-wrap gap-3 ${layout === "center" ? "justify-center" : ""}`}>
            <Btn href={str(section, "ctaHref", "#")} label={str(section, "ctaLabel")} />
            <Btn href={str(section, "secondaryHref", "#")} label={str(section, "secondaryLabel")} ghost />
          </div>
        </div>
      );

      if (layout === "poster" && !onImage && safeImageUrl(image)) {
        return (
          <div
            className="-mx-6 -my-10 flex min-h-[360px] items-end rounded-[inherit] px-6 py-10 sm:-mx-10 sm:min-h-[480px] sm:px-10"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(4,7,9,0.92) 0%, rgba(4,7,9,0.55) 55%, rgba(4,7,9,0.2) 100%), url(${safeImageUrl(image)})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <div className="max-w-[640px]" style={{ color: "#f7faf4" }}>
              {badge ? (
                <span className="site-badge mb-4" style={{ color: "#fff", borderColor: "rgba(255,255,255,0.4)" }}><Txt ctx={ctx} section={section} field="badge" /></span>
              ) : null}
              <EyebrowField ctx={ctx} section={section} color="var(--primary)" />
              <Txt ctx={ctx} section={section} field="headline" as="h1" className="mt-3 font-black leading-[0.88]" style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)", fontSize: "clamp(2.8rem, 8vw, 6.2rem)", letterSpacing: "-0.035em" }} />
              <Txt ctx={ctx} section={section} field="sub" as="p" className="mt-5 max-w-[540px]" style={{ fontSize: "1.05rem", lineHeight: 1.6, opacity: 0.85 }} />
              <div className="mt-7 flex flex-wrap gap-3">
                <Btn href={str(section, "ctaHref", "#")} label={str(section, "ctaLabel")} />
                <Btn href={str(section, "secondaryHref", "#")} label={str(section, "secondaryLabel")} ghost />
              </div>
            </div>
          </div>
        );
      }

      if (layout === "banner") {
        const media = safeImageUrl(image);
        return (
          <div className={media ? "grid items-center gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10" : "flex flex-wrap items-center justify-between gap-6"}>
            <div>
              <EyebrowField ctx={ctx} section={section} />
              <Txt ctx={ctx} section={section} field="headline" as="h1" className="mt-2 font-black leading-[0.94]" style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)", fontSize: "clamp(2rem, 4.4vw, 3.2rem)" }} />
              <Txt ctx={ctx} section={section} field="sub" as="p" className="site-sub mt-3 max-w-[620px]" />
              <div className="mt-5 flex flex-wrap gap-2">
                <Btn href={str(section, "ctaHref", "#")} label={str(section, "ctaLabel")} />
                <Btn href={str(section, "secondaryHref", "#")} label={str(section, "secondaryLabel")} ghost />
              </div>
            </div>
            {media ? (
              <div className="site-card overflow-hidden" style={{ boxShadow: "0 40px 80px -50px rgba(0,0,0,0.7)" }}>
                <Img src={image} alt={`${ctx.tenantName} ${ctx.sport} banner`} className="aspect-[16/9] w-full object-cover object-center sm:aspect-[16/10]" />
              </div>
            ) : null}
          </div>
        );
      }

      if (layout === "center") {
        return (
          <div className="text-center">
            {copy}
            {safeImageUrl(image) ? (
              <div className="site-card mx-auto mt-10 overflow-hidden">
                <Img src={image} alt={`${ctx.tenantName} ${ctx.sport}`} className="aspect-[16/10] w-full object-cover object-center sm:aspect-[16/9]" />
              </div>
            ) : null}
          </div>
        );
      }

      return (
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          {copy}
          {safeImageUrl(image) ? (
            <div className="site-card relative overflow-hidden" style={{ boxShadow: "0 40px 80px -50px rgba(0,0,0,0.7)" }}>
              <Img src={image} alt={`${ctx.tenantName}`} className="aspect-[4/3] w-full object-cover object-center lg:aspect-[5/4]" />
              {badge ? (
                <div className="absolute bottom-3 left-3 rounded-md px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em]" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>
                  {badge}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      );
    }

    case "ticker": {
      const custom = lines(str(section, "items"));
      const results = data.games.filter((game) => game.status === "final").slice(-6).reverse();
      const items = custom.length
        ? custom
        : results.map((game) => `${game.home ? "vs" : "@"} ${game.opponent}  ${scoreline(game.scoreFor, game.scoreAgainst)}`);
      const content = items.length ? items : ["Season schedule coming soon"];
      const row = (key: string) => (
        <span key={key} className="flex">
          {content.map((item, index) => (
            <span key={`${key}-${index}`} className="mx-5 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.14em]">
              <span style={{ opacity: 0.55 }}>
                <Txt ctx={ctx} section={section} field="label" placeholder="Latest" />
              </span>
              {custom.length ? <EditCell ctx={ctx} section={section} field="items" index={index} toEnd /> : item}
              <span style={{ opacity: 0.4 }}>◆</span>
            </span>
          ))}
        </span>
      );
      return (
        <div className="marquee -my-1" style={{ animationDuration: `${Math.max(12, num(section, "speed", 40))}s` }}>
          {row("a")}
          {row("b")}
        </div>
      );
    }

    case "scoreboard": {
      const next = data.games.filter((game) => game.status === "scheduled").sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))[0];
      const last = data.games.filter((game) => game.status === "final").slice(-1)[0];
      return (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <EyebrowField ctx={ctx} section={section} field="title" fallback="Matchday" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--radius)] border p-5" style={{ borderColor: "var(--line)", background: "var(--bg)" }}>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>Next up</p>
                {next ? (
                  <>
                    <p className="mt-3 text-[0.8rem]" style={{ color: "var(--muted)" }}>{next.home ? "Home vs" : "Away at"}</p>
                    <p className="mt-1 text-[1.45rem] font-black leading-tight" style={{ fontFamily: "var(--site-heading-font)", textTransform: "var(--heading-transform)" }}>{next.opponent}</p>
                    <p className="mt-3 text-[0.85rem] font-semibold">{formatWeekday(next.startsAt, ctx.timezone)}</p>
                    <p className="text-[0.8rem]" style={{ color: "var(--muted)" }}>
                      {bool(section, "showCountdown") ? `${formatTime(next.startsAt, ctx.timezone)} · ` : ""}{next.venue}
                    </p>
                    <p className="mt-3 text-[10px] uppercase tracking-[0.14em]" style={{ color: "var(--primary)" }}>{next.competition}</p>
                  </>
                ) : (
                  <p className="mt-3 text-[0.85rem]" style={{ color: "var(--muted)" }}>No upcoming games on the schedule.</p>
                )}
              </div>
              <div className="rounded-[var(--radius)] border p-5" style={{ borderColor: "var(--line)", background: "var(--bg)" }}>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--muted)" }}>Last result</p>
                {last ? (
                  <>
                    <p className="mt-3 text-[0.8rem]" style={{ color: "var(--muted)" }}>{last.home ? "vs" : "at"} {last.opponent}</p>
                    <p className="mt-1 text-[2.4rem] font-black leading-none" style={{ fontFamily: "var(--site-heading-font)" }}>
                      {last.scoreFor ?? 0}<span style={{ color: "var(--muted)", fontSize: "0.55em", margin: "0 0.25em" }}>–</span>{last.scoreAgainst ?? 0}
                    </p>
                    <p className="mt-2 text-[0.8rem]" style={{ color: "var(--muted)" }}>{formatShortDate(last.startsAt, ctx.timezone)} · {last.competition}</p>
                    <span className="mt-3 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]" style={{ background: (last.scoreFor ?? 0) >= (last.scoreAgainst ?? 0) ? "var(--primary)" : "var(--line)", color: (last.scoreFor ?? 0) >= (last.scoreAgainst ?? 0) ? "var(--on-primary)" : "var(--muted)" }}>
                      {(last.scoreFor ?? 0) > (last.scoreAgainst ?? 0) ? "Win" : (last.scoreFor ?? 0) < (last.scoreAgainst ?? 0) ? "Loss" : "Draw"}
                    </span>
                  </>
                ) : (
                  <p className="mt-3 text-[0.85rem]" style={{ color: "var(--muted)" }}>No results recorded yet.</p>
                )}
              </div>
            </div>
          </div>
          {safeImageUrl(str(section, "image")) ? (
            <div className="site-card overflow-hidden">
              <Img src={str(section, "image")} alt="Matchday" className="h-[300px] w-full object-cover" />
            </div>
          ) : null}
        </div>
      );
    }

    case "stats": {
      const items = lines(str(section, "items")).map((line) => {
        const [value, ...rest] = line.split("|");
        return { value: value.trim(), label: rest.join("|").trim() };
      });
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-px overflow-hidden" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(150px, 1fr))`, background: "var(--line)", border: "1px solid var(--line)", borderRadius: "var(--radius)" }}>
            {items.map((item, index) => (
              <div key={`${item.label}-${index}`} className="px-5 py-6" style={{ background: light ? "#fff" : "var(--bg)" }}>
                <EditCell ctx={ctx} section={section} field="items" index={index} as="p" className="font-black leading-none" style={{ fontFamily: "var(--site-heading-font)", fontSize: "clamp(1.8rem,3.4vw,2.8rem)" }} />
                <EditCell ctx={ctx} section={section} field="items" index={index} part={1} toEnd as="p" className="mt-2 text-[0.72rem] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }} />
              </div>
            ))}
          </div>
          {str(section, "note") ? <Txt ctx={ctx} section={section} field="note" as="p" className="mt-3 text-[0.75rem]" style={{ color: "var(--muted)" }} /> : null}
        </div>
      );
    }

    case "about": {
      const layout = str(section, "layout", "image-right");
      const media = safeImageUrl(str(section, "image"));
      const bullets = lines(str(section, "bullets"));
      const copy = (
        <div>
          <EyebrowField ctx={ctx} section={section} />
          <Txt ctx={ctx} section={section} field="heading" as="h2" className="site-heading mt-3" style={{ fontSize: "clamp(1.8rem,3.4vw,2.9rem)" }} />
          <div className="site-prose mt-4 text-[0.95rem]" dangerouslySetInnerHTML={{ __html: str(section, "body") }} />
          {bullets.length ? (
            <ul className="mt-4 space-y-2">
              {bullets.map((bullet, index) => (
                <li key={index} className="flex items-start gap-2.5 text-[0.9rem]" style={{ color: "var(--muted)" }}>
                  <span className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px]" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>✓</span>
                  <EditCell ctx={ctx} section={section} field="bullets" index={index} toEnd />
                </li>
              ))}
            </ul>
          ) : null}
          {str(section, "quote") ? (
            <p className="mt-5 border-l-2 pl-4 text-[0.95rem] italic" style={{ borderColor: "var(--primary)", color: "var(--muted)" }}>
              “<Txt ctx={ctx} section={section} field="quote" />”
            </p>
          ) : null}
        </div>
      );
      return (
        <div className={`grid gap-8 lg:items-center ${layout === "stacked" ? "" : "lg:grid-cols-2 lg:gap-12"}`}>
          {layout === "image-left" && media ? <div className="site-card overflow-hidden lg:order-first"><Img src={media} alt={ctx.tenantName} className="h-[320px] w-full object-cover" /></div> : null}
          {copy}
          {layout !== "image-left" && media ? (
            <div className={`site-card overflow-hidden ${layout === "stacked" ? "mt-2" : ""}`}>
              <Img src={media} alt={ctx.tenantName} className={layout === "stacked" ? "h-[360px] w-full object-cover" : "h-[320px] w-full object-cover"} />
            </div>
          ) : null}
        </div>
      );
    }

    case "programs": {
      const limit = num(section, "limit", 6);
      const programs = data.programs.slice(0, limit);
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${columns >= 3 ? 240 : 280}px, 1fr))` }}>
            {programs.map((program) => (
              <article key={program.id} className="site-card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[1.05rem] font-bold leading-tight">{program.name}</h3>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>{program.price || "Open"}</span>
                </div>
                <p className="mt-1.5 text-[0.72rem] uppercase tracking-[0.12em]" style={{ color: "var(--muted)" }}>{program.ages} · {program.season}</p>
                <p className="mt-3 flex-1 text-[0.86rem] leading-relaxed" style={{ color: "var(--muted)" }}>{program.description}</p>
                <p className="mt-3 border-t pt-3 text-[0.72rem] font-semibold" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>{program.schedule}</p>
              </article>
            ))}
            {programs.length === 0 ? <p className="site-sub text-[0.9rem]">Programs will appear here once they are added in the dashboard.</p> : null}
          </div>
        </div>
      );
    }

    case "teams": {
      const teams = data.teams.slice(0, 12);
      const cols = num(section, "columns", 3) || columns;
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${cols >= 4 ? 170 : 230}px, 1fr))` }}>
            {teams.map((team) => (
              <article key={team.id} className="site-card group relative overflow-hidden p-5">
                <span className="absolute right-0 top-0 h-16 w-16 translate-x-6 -translate-y-6 rounded-full opacity-20" style={{ background: "var(--primary)" }} />
                <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--primary)" }}>{team.ageGroup || ctx.sport}</p>
                <h3 className="mt-2 text-[1.1rem] font-bold leading-tight">{team.name}</h3>
                <p className="mt-3 text-[0.78rem]" style={{ color: "var(--muted)" }}>{team.gender ? `${team.gender} · ` : ""}Coach {team.coach || "TBD"}</p>
                <p className="mt-3 text-[0.72rem] font-semibold" style={{ color: "var(--muted)" }}>
                  {data.players.filter((player) => player.teamId === team.id).length} players
                </p>
              </article>
            ))}
            {teams.length === 0 ? <p className="site-sub text-[0.9rem]">Teams will appear here once added.</p> : null}
          </div>
        </div>
      );
    }

    case "players": {
      const teamFilter = str(section, "teamId", "all");
      const limit = num(section, "limit", 8);
      let players = data.players.filter((player) => teamFilter === "all" || player.teamId === teamFilter).slice(0, limit);
      if (!players.length) players = data.players.slice(0, limit);
      const layout = str(section, "layout", "cards");
      const teamName = (id: string) => data.teams.find((team) => team.id === id)?.name ?? "";
      if (layout === "list") {
        return (
          <div>
            <SectionHead section={section} ctx={ctx} align={design.align} />
            <div className="site-card overflow-hidden">
              <table className="site-table">
                <thead><tr><th>#</th><th>Player</th><th>Squad</th><th>Position</th><th>Stats</th></tr></thead>
                <tbody>
                  {players.map((player) => (
                    <tr key={player.id}>
                      <td style={{ color: "var(--primary)", fontWeight: 800 }}>{player.number}</td>
                      <td style={{ fontWeight: 600 }}>{player.name}</td>
                      <td style={{ color: "var(--muted)" }}>{teamName(player.teamId)}</td>
                      <td style={{ color: "var(--muted)" }}>{player.position}</td>
                      <td style={{ color: "var(--muted)" }}>{player.stats}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${columns >= 4 ? 180 : 220}px, 1fr))` }}>
            {players.map((player) => (
              <article key={player.id} className="site-card relative overflow-hidden p-5">
                <span className="font-black leading-none" style={{ fontFamily: "var(--site-heading-font)", fontSize: "3rem", color: "var(--primary)", opacity: 0.9 }}>{player.number}</span>
                <h3 className="mt-2 text-[1.02rem] font-bold leading-tight">{player.name}</h3>
                <p className="mt-1 text-[0.72rem] uppercase tracking-[0.12em]" style={{ color: "var(--muted)" }}>{player.position}</p>
                <p className="mt-3 text-[0.76rem]" style={{ color: "var(--muted)" }}>{player.stats}</p>
                <p className="mt-1 text-[0.7rem]" style={{ color: "var(--muted)", opacity: 0.75 }}>{teamName(player.teamId)}</p>
              </article>
            ))}
            {players.length === 0 ? <p className="site-sub text-[0.9rem]">Player profiles will appear here once added.</p> : null}
          </div>
        </div>
      );
    }

    case "coaches": {
      const limit = num(section, "limit", 6);
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
            {data.coaches.slice(0, limit).map((coach) => (
              <article key={coach.id} className="site-card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full text-[0.85rem] font-black" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>
                    {coach.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
                  </span>
                  <div>
                    <h3 className="text-[0.98rem] font-bold leading-tight">{coach.name}</h3>
                    <p className="text-[0.72rem]" style={{ color: "var(--muted)" }}>{coach.role}</p>
                  </div>
                </div>
                <p className="mt-3 text-[0.8rem] leading-relaxed" style={{ color: "var(--muted)" }}>{coach.bio}</p>
                <p className="mt-3 text-[0.68rem] font-bold uppercase tracking-[0.1em]" style={{ color: "var(--primary)" }}>{coach.license}</p>
              </article>
            ))}
            {data.coaches.length === 0 ? <p className="site-sub text-[0.9rem]">Coach profiles will appear here once added.</p> : null}
          </div>
        </div>
      );
    }

    case "schedule": {
      const teamFilter = str(section, "teamId", "all");
      let games = data.games.filter((game) => game.status === "scheduled");
      if (teamFilter !== "all") games = games.filter((game) => game.teamId === teamFilter);
      games = games.slice(0, num(section, "limit", 6));
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="site-card overflow-hidden">
            {games.length ? (
              <table className="site-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Match</th>
                    <th>Competition</th>
                    {bool(section, "showVenue") ? <th>Venue</th> : null}
                    <th style={{ textAlign: "right" }}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {games.map((game) => (
                    <tr key={game.id}>
                      <td style={{ whiteSpace: "nowrap", color: "var(--muted)" }}>{formatWeekday(game.startsAt, ctx.timezone)}</td>
                      <td style={{ fontWeight: 600 }}>{game.home ? "vs" : "at"} {game.opponent}</td>
                      <td style={{ color: "var(--muted)" }}>{game.competition}</td>
                      {bool(section, "showVenue") ? <td style={{ color: "var(--muted)" }}>{game.venue}</td> : null}
                      <td style={{ textAlign: "right", whiteSpace: "nowrap", fontWeight: 700 }}>{formatTime(game.startsAt, ctx.timezone)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="p-5 text-[0.9rem]" style={{ color: "var(--muted)" }}>No upcoming games are scheduled yet.</p>
            )}
          </div>
        </div>
      );
    }

    case "results": {
      const teamFilter = str(section, "teamId", "all");
      let games = data.games.filter((game) => game.status === "final").reverse();
      if (teamFilter !== "all") games = games.filter((game) => game.teamId === teamFilter);
      games = games.slice(0, num(section, "limit", 6));
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-2">
            {games.map((game) => {
              const won = (game.scoreFor ?? 0) > (game.scoreAgainst ?? 0);
              const drew = (game.scoreFor ?? 0) === (game.scoreAgainst ?? 0);
              return (
                <div key={game.id} className="flex flex-wrap items-center gap-3 px-4 py-3" style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "var(--radius-sm)" }}>
                  <span className="w-[66px] shrink-0 text-[0.7rem] font-bold uppercase tracking-[0.1em]" style={{ color: won ? "var(--primary)" : drew ? "var(--muted)" : "#ff7a7a" }}>
                    {won ? "Win" : drew ? "Draw" : "Loss"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9rem] font-semibold">{game.home ? "vs" : "at"} {game.opponent}</p>
                    <p className="text-[0.7rem]" style={{ color: "var(--muted)" }}>{formatShortDate(game.startsAt, ctx.timezone)} · {game.competition}</p>
                  </div>
                  <span className="font-black" style={{ fontFamily: "var(--site-heading-font)", fontSize: "1.15rem" }}>{scoreline(game.scoreFor, game.scoreAgainst)}</span>
                </div>
              );
            })}
            {games.length === 0 ? <p className="site-sub text-[0.9rem]">Results will appear here after games are played.</p> : null}
          </div>
        </div>
      );
    }

    case "standings": {
      const division = str(section, "division", "all");
      let rows = data.standings;
      if (division !== "all") rows = rows.filter((row) => row.division === division);
      const own = ctx.tenantName.split(" ")[0].toLowerCase();
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="site-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="site-table" style={{ minWidth: 520 }}>
                <thead>
                  <tr><th style={{ width: 34 }}>#</th><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th style={{ textAlign: "right" }}>Pts</th></tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const highlight = row.team.toLowerCase().includes(own);
                    return (
                      <tr key={row.id} style={highlight ? { background: "color-mix(in srgb, var(--primary) 10%, transparent)" } : undefined}>
                        <td style={{ color: "var(--muted)" }}>{index + 1}</td>
                        <td style={{ fontWeight: highlight ? 800 : 500 }}>{row.team}</td>
                        <td style={{ color: "var(--muted)" }}>{row.played}</td>
                        <td style={{ color: "var(--muted)" }}>{row.won}</td>
                        <td style={{ color: "var(--muted)" }}>{row.drawn}</td>
                        <td style={{ color: "var(--muted)" }}>{row.lost}</td>
                        <td style={{ textAlign: "right", fontWeight: 800, color: highlight ? "var(--primary)" : undefined }}>{row.points}</td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 ? <tr><td colSpan={7} style={{ color: "var(--muted)" }}>No standings published yet.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </div>
          {str(section, "note") ? <p className="mt-2 text-[0.72rem]" style={{ color: "var(--muted)" }}>{str(section, "note")}</p> : null}
        </div>
      );
    }

    case "bracket": {
      const competition = str(section, "competition", "all");
      const playoff = data.games.filter((game) => game.round && !/^group/i.test(game.round) && (competition === "all" || game.competition === competition));
      const order = ["Round of 32", "Round of 16", "Quarterfinal", "Semifinal", "Final"];
      const rounds = Array.from(new Set(playoff.map((game) => game.round))).sort((a, b) => {
        const ai = order.findIndex((value) => value.toLowerCase() === a.toLowerCase());
        const bi = order.findIndex((value) => value.toLowerCase() === b.toLowerCase());
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      });
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          {rounds.length ? (
            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(rounds.length, 3)}, minmax(0, 1fr))` }}>
              {rounds.map((round) => (
                <div key={round}>
                  <p className="mb-2 text-[0.68rem] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--primary)" }}>{round}</p>
                  <div className="space-y-2">
                    {playoff.filter((game) => game.round === round).map((game) => (
                      <div key={game.id} className="site-card p-3">
                        <BracketRow name={ctx.branding.logoText || ctx.tenantName} score={game.scoreFor} winner={(game.scoreFor ?? 0) > (game.scoreAgainst ?? 0)} />
                        <div className="my-1.5 h-px" style={{ background: "var(--line)" }} />
                        <BracketRow name={game.opponent} score={game.scoreAgainst} winner={(game.scoreAgainst ?? 0) > (game.scoreFor ?? 0)} />
                        <p className="mt-2 text-[0.62rem]" style={{ color: "var(--muted)" }}>{game.status === "scheduled" ? `${formatWeekday(game.startsAt, ctx.timezone)} · ${formatTime(game.startsAt, ctx.timezone)}` : "Final"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="site-sub text-[0.9rem]">Playoff games with a round name will appear here as a bracket.</p>
          )}
        </div>
      );
    }

    case "events": {
      const events = data.events.slice(0, num(section, "limit", 3));
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
            {events.map((event) => (
              <article key={event.id} className="site-card overflow-hidden">
                {safeImageUrl(event.imageUrl) ? <Img src={event.imageUrl} alt={event.title} className="h-[130px] w-full object-cover" /> : null}
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-md px-2 py-1 text-center" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>
                      <p className="text-[0.62rem] font-bold uppercase">{formatShortDate(event.startsAt, ctx.timezone).split(" ")[0]}</p>
                      <p className="text-[0.95rem] font-black leading-none">{new Date(event.startsAt).toLocaleDateString("en-US", { timeZone: ctx.timezone, day: "numeric" })}</p>
                    </div>
                    <h3 className="text-[0.98rem] font-bold leading-tight">{event.title}</h3>
                  </div>
                  <p className="mt-3 text-[0.8rem] leading-relaxed" style={{ color: "var(--muted)" }}>{event.description}</p>
                  <p className="mt-3 text-[0.7rem] font-semibold" style={{ color: "var(--muted)" }}>{formatTime(event.startsAt, ctx.timezone)} · {event.location}{event.price ? ` · ${event.price}` : ""}</p>
                </div>
              </article>
            ))}
            {events.length === 0 ? <p className="site-sub text-[0.9rem]">Events will appear here once scheduled.</p> : null}
          </div>
        </div>
      );
    }

    case "news": {
      const items = data.news.filter((item) => item.status === "published").slice(0, num(section, "limit", 3));
      const feature = str(section, "layout", "grid") === "feature";
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className={`grid gap-3 ${feature && items[0] ? "lg:grid-cols-3" : ""}`} style={feature ? undefined : { gridTemplateColumns: `repeat(auto-fit, minmax(260px, 1fr))` }}>
            {items.map((item, index) => {
              const href = `${ctx.siteBase ?? `/s/${ctx.subdomain}`}/news/${item.slug}`;
              return (
                <a key={item.id} href={href} className={`site-card group block overflow-hidden ${feature && index === 0 ? "lg:col-span-2 lg:row-span-2" : ""}`}>
                  {safeImageUrl(item.imageUrl) ? <Img src={item.imageUrl} alt={item.title} className={`w-full object-cover transition duration-500 group-hover:scale-[1.02] ${feature && index === 0 ? "h-[260px]" : "h-[150px]"}`} /> : null}
                  <div className="p-4">
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--primary)" }}>{item.category}</p>
                    <h3 className={`mt-1.5 font-bold leading-snug ${feature && index === 0 ? "text-[1.35rem]" : "text-[0.98rem]"}`}>{item.title}</h3>
                    <p className="mt-2 line-clamp-3 text-[0.8rem] leading-relaxed" style={{ color: "var(--muted)" }}>{item.excerpt}</p>
                    <p className="mt-3 text-[0.66rem]" style={{ color: "var(--muted)", opacity: 0.8 }}>{formatDate(item.publishedAt, ctx.timezone)}</p>
                  </div>
                </a>
              );
            })}
            {items.length === 0 ? <p className="site-sub text-[0.9rem]">Stories will appear here once published.</p> : null}
          </div>
        </div>
      );
    }

    case "gallery": {
      const images = data.gallery.slice(0, num(section, "limit", 6));
      const cols = num(section, "columns", 3) || columns;
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${cols >= 4 ? 160 : 220}px, 1fr))` }}>
            {images.map((image, index) => (
              <figure key={image.id} className={`group relative overflow-hidden ${index === 0 ? "sm:col-span-2 sm:row-span-2" : ""}`} style={{ borderRadius: "var(--radius-sm)" }}>
                <Img src={image.url} alt={image.title} className={`w-full object-cover transition duration-500 group-hover:scale-[1.03] ${index === 0 ? "h-[240px] sm:h-[100%] sm:min-h-[280px]" : "h-[150px]"}`} />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 text-[0.72rem] font-medium text-white">
                  {image.title}
                </figcaption>
              </figure>
            ))}
            {images.length === 0 ? <p className="site-sub text-[0.9rem]">Photos will appear here once uploaded.</p> : null}
          </div>
        </div>
      );
    }

    case "video": {
      const url = str(section, "videoUrl");
      const id = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i)?.[1];
      const vimeo = url.match(/vimeo\.com\/(\d+)/)?.[1];
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="site-card overflow-hidden">
            {id ? (
              <div className="relative aspect-video">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${id}`}
                  title={str(section, "title", "Video highlights")}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                />
              </div>
            ) : vimeo ? (
              <div className="relative aspect-video">
                <iframe src={`https://player.vimeo.com/video/${vimeo}`} title={str(section, "title", "Video")} className="absolute inset-0 h-full w-full" allowFullScreen loading="lazy" />
              </div>
            ) : (
              <div className="relative">
                <Img src={str(section, "poster")} alt="Video poster" className="h-[320px] w-full object-cover" />
                <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/80 to-transparent p-5">
                  <p className="max-w-[420px] text-[0.8rem] leading-relaxed text-white/90">
                    Add a YouTube or Vimeo link in the editor to publish a highlight reel here.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    case "sponsors": {
      const tier = str(section, "tier", "all");
      const sponsors = data.sponsors.filter((sponsor) => tier === "all" || sponsor.tier === tier);
      const marquee = str(section, "style", "grid") === "marquee";
      const chunk = (key: string) => (
        <span key={key} className="flex items-center gap-3">
          {sponsors.map((sponsor) => (
            <span key={`${key}-${sponsor.id}`} className="mx-3 flex h-[62px] min-w-[150px] items-center justify-center rounded-[var(--radius-sm)] border px-4" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
              {safeImageUrl(sponsor.logoUrl) ? <Img src={sponsor.logoUrl} alt={sponsor.name} className="max-h-8" /> : <span className="text-[0.8rem] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--muted)" }}>{sponsor.name}</span>}
            </span>
          ))}
        </span>
      );
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          {marquee ? (
            <div className="marquee" style={{ animationDuration: "40s" }}>{chunk("a")}{chunk("b")}</div>
          ) : (
            <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
              {sponsors.map((sponsor) => (
                <div key={sponsor.id} className="flex flex-col items-center justify-center rounded-[var(--radius-sm)] border px-4 py-5 text-center" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
                  {safeImageUrl(sponsor.logoUrl) ? <Img src={sponsor.logoUrl} alt={sponsor.name} className="max-h-9" /> : <p className="text-[0.85rem] font-bold uppercase tracking-[0.06em]">{sponsor.name}</p>}
                  <p className="mt-1 text-[0.62rem] uppercase tracking-[0.12em]" style={{ color: "var(--muted)" }}>{sponsor.tier}</p>
                </div>
              ))}
              {sponsors.length === 0 ? <p className="site-sub text-[0.9rem]">Sponsor logos will appear here once added.</p> : null}
            </div>
          )}
        </div>
      );
    }

    case "pricing": {
      const highlight = str(section, "highlight");
      // Plans authored on the section — name|price|details|description|points;label;link per line —
      // take over from the Programs in the dashboard, so every card is editable text.
      const custom = lines(str(section, "items")).map((line) => {
        const [name, price, details, description, points, ctaLabel, ctaHref] = line.split("|");
        return {
          name: (name ?? "").trim(),
          price: (price ?? "").trim(),
          details: (details ?? "").trim(),
          description: (description ?? "").trim(),
          points: (points ?? "").split(";").map((point) => point.trim()),
          ctaLabel: (ctaLabel ?? "").trim(),
          ctaHref: (ctaHref ?? "").trim(),
        };
      });
      const plans = custom.length
        ? custom.map((plan, index) => ({ ...plan, id: `plan-${index}` }))
        : data.programs.slice(0, 3).map((plan) => ({
            id: plan.id,
            name: plan.name,
            price: plan.price || "Contact us",
            details: [plan.ages, plan.schedule].filter(Boolean).join(" · "),
            description: plan.description,
            points: [] as string[],
            ctaLabel: "",
            ctaHref: "",
          }));
      const ctaPrefix = str(section, "ctaLabel", "Choose");
      const buttonDefault = str(section, "ctaHref", "#registration") || "#registration";
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))" }}>
            {plans.map((plan, index) => {
              const featured = highlight && plan.name.toLowerCase().includes(highlight.toLowerCase());
              const points = custom.length ? (plan.points.length ? plan.points : [""]) : plan.points;
              const buttonClass = featured ? "site-btn mt-5" : "site-btn-ghost mt-5";
              const cell = (
                part: number,
                body: ReactNode,
                props: { as: TextTag; className: string; style?: CSSProperties; toEnd?: boolean },
              ) =>
                custom.length ? (
                  <EditCell
                    ctx={ctx}
                    section={section}
                    field="items"
                    index={index}
                    part={part}
                    as={props.as}
                    className={props.className}
                    style={props.style}
                    toEnd={props.toEnd}
                  />
                ) : (
                  body
                );
              return (
                <article key={plan.id} className="site-card flex flex-col p-6" style={featured ? { borderColor: "var(--primary)", boxShadow: "0 24px 60px -40px var(--primary)" } : undefined}>
                  {featured ? <span className="mb-3 w-fit rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em]" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>Most popular</span> : null}
                  {cell(0, <h3 className="text-[1.05rem] font-bold">{plan.name}</h3>, { as: "h3", className: "text-[1.05rem] font-bold" })}
                  {cell(1, <p className="mt-2 font-black" style={{ fontFamily: "var(--site-heading-font)", fontSize: "2rem" }}>{plan.price}</p>, { as: "p", className: "mt-2 font-black", style: { fontFamily: "var(--site-heading-font)", fontSize: "2rem" } })}
                  {cell(2, plan.details ? <p className="mt-1 text-[0.7rem]" style={{ color: "var(--muted)" }}>{plan.details}</p> : null, { as: "p", className: "mt-1 text-[0.7rem]", style: { color: "var(--muted)" } })}
                  {cell(3, <p className="mt-4 text-[0.85rem] leading-relaxed" style={{ color: "var(--muted)" }}>{plan.description}</p>, { as: "p", className: "mt-4 text-[0.85rem] leading-relaxed", style: { color: "var(--muted)" } })}
                  {points.length ? (
                    <ul className="mt-3 space-y-1.5">
                      {points.map((point, pointIndex) => (
                        <li key={`${point}-${pointIndex}`} className="flex items-start gap-2 text-[0.8rem]" style={{ color: "var(--muted)" }}>
                          <span className="mt-[3px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[8px]" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>✓</span>
                          {custom.length ? (
                            <EditCell ctx={ctx} section={section} field="items" index={index} part={4} subIndex={pointIndex} />
                          ) : (
                            <span>{point}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {ctx.editable ? (
                    <EditCell
                      ctx={ctx}
                      section={section}
                      field="items"
                      index={index}
                      part={5}
                      fallback={`${ctaPrefix} ${plan.name}`}
                      className={buttonClass}
                    />
                  ) : (
                    <a href={plan.ctaHref || buttonDefault} className={buttonClass}>
                      {plan.ctaLabel || `${ctaPrefix} ${plan.name}`}
                    </a>
                  )}
                </article>
              );
            })}
            {plans.length === 0 ? <p className="site-sub text-[0.9rem]">Membership plans will appear here once programs are added.</p> : null}
          </div>
        </div>
      );
    }

    case "testimonial": {
      return (
        <figure className="mx-auto max-w-[840px] text-center">
          <p className="text-[2rem] leading-none" style={{ color: "var(--primary)" }}>❝</p>
          <blockquote className="mt-3 text-[1.2rem] font-medium leading-relaxed sm:text-[1.45rem]">“<Txt ctx={ctx} section={section} field="quote" as="span" />”</blockquote>
          <figcaption className="mt-5 flex items-center justify-center gap-3">
            {safeImageUrl(str(section, "image")) ? <Img src={str(section, "image")} alt={str(section, "name")} className="h-9 w-9 rounded-full object-cover" /> : null}
            <div className="text-left">
              <Txt ctx={ctx} section={section} field="name" as="p" className="text-[0.85rem] font-bold" />
              <Txt ctx={ctx} section={section} field="role" as="p" className="text-[0.7rem]" style={{ color: "var(--muted)" }} />
            </div>
          </figcaption>
        </figure>
      );
    }

    case "registration": {
      const form = data.forms[0];
      if (ctx.editable) {
        return (
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <Txt ctx={ctx} section={section} field="title" as="h2" className="site-heading" />
              <Txt ctx={ctx} section={section} field="sub" as="p" className="site-sub mt-3 text-[0.9rem]" />
              <p className="mt-3 text-[0.72rem]" style={{ color: "var(--muted)" }}><Txt ctx={ctx} section={section} field="note" /></p>
            </div>
            <div className="site-card p-5">
              <p className="text-[0.75rem]" style={{ color: "var(--muted)" }}>Form preview — publish to collect registrations.</p>
              <div className="mt-4 grid gap-2">
                {["Full name", "Email", "Phone"].map((label) => (
                  <div key={label} className="rounded-md border px-3 py-2 text-[0.8rem]" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>{label}</div>
                ))}
                <div className="rounded-md border px-3 py-2 text-[0.8rem]" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>Message</div>
                <span className="site-btn mt-1 justify-center"><Txt ctx={ctx} section={section} field="cta" placeholder="Request a spot" /></span>
              </div>
            </div>
          </div>
        );
      }
      return (
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Eyebrow>{ctx.branding.tagline}</Eyebrow>
            <h2 className="site-heading mt-3">{str(section, "title", "Join the club")}</h2>
            <p className="site-sub mt-3 text-[0.92rem]">{str(section, "sub")}</p>
            {str(section, "note") ? <p className="mt-4 text-[0.72rem]" style={{ color: "var(--muted)" }}>{str(section, "note")}</p> : null}
            <div className="mt-5 space-y-1 text-[0.8rem]" style={{ color: "var(--muted)" }}>
              {ctx.branding.email ? <p>{ctx.branding.email}</p> : null}
              {ctx.branding.phone ? <p>{ctx.branding.phone}</p> : null}
            </div>
          </div>
          <form action="/api/registrations" method="post" className="site-card p-5">
            <input type="hidden" name="site" value={ctx.subdomain} />
            <input type="hidden" name="formId" value={form?.id ?? ""} />
            <input type="hidden" name="returnTo" value={`/s/${ctx.subdomain}?registered=1`} />
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.1em]" style={{ color: "var(--muted)" }}>Full name</span>
                <input name="name" required maxLength={120} className="mt-1 w-full rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.1em]" style={{ color: "var(--muted)" }}>Email</span>
                <input name="email" type="email" required maxLength={160} className="mt-1 w-full rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.1em]" style={{ color: "var(--muted)" }}>Phone</span>
                <input name="phone" maxLength={40} className="mt-1 w-full rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
              </label>
              <label className="block">
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.1em]" style={{ color: "var(--muted)" }}>Player age group</span>
                <input name="ageGroup" maxLength={60} className="mt-1 w-full rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
              </label>
            </div>
            <label className="mt-3 block">
              <span className="text-[0.68rem] font-bold uppercase tracking-[0.1em]" style={{ color: "var(--muted)" }}>Anything we should know?</span>
              <textarea name="message" rows={3} maxLength={2000} className="mt-1 w-full resize-none rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
            </label>
            <button type="submit" className="site-btn mt-4 w-full justify-center">{str(section, "cta", "Request a spot")}</button>
            <p className="mt-2 text-center text-[0.65rem]" style={{ color: "var(--muted)" }}>We reply within two business days.</p>
          </form>
        </div>
      );
    }

    case "faq": {
      const items = lines(str(section, "items")).map((line) => {
        const [question, ...rest] = line.split("|");
        return { question, answer: rest.join("|") };
      });
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="mx-auto max-w-[800px] divide-y" style={{ borderColor: "var(--line)" }}>
            {items.map((item, index) => (
              <details key={index} className="group py-4" style={{ borderColor: "var(--line)" }}>
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-[0.95rem] font-semibold marker:content-none">
                  <EditCell ctx={ctx} section={section} field="items" index={index} />
                  <span className="text-[1.1rem] transition group-open:rotate-45" style={{ color: "var(--primary)" }}>+</span>
                </summary>
                <EditCell ctx={ctx} section={section} field="items" index={index} part={1} toEnd as="p" className="mt-2 text-[0.86rem] leading-relaxed" style={{ color: "var(--muted)" }} />
              </details>
            ))}
          </div>
        </div>
      );
    }

    case "contact": {
      const address = ctx.branding.address;
      return (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Txt ctx={ctx} section={section} field="title" as="h2" className="site-heading" />
            <Txt ctx={ctx} section={section} field="sub" as="p" className="site-sub mt-3 text-[0.9rem]" />
            <div className="mt-5 space-y-3 text-[0.9rem]">
              {ctx.branding.email ? (
                <p><span className="block text-[0.65rem] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--muted)" }}>Email</span><a href={`mailto:${ctx.branding.email}`} style={{ color: "var(--primary)" }}>{ctx.branding.email}</a></p>
              ) : null}
              {ctx.branding.phone ? (
                <p><span className="block text-[0.65rem] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--muted)" }}>Phone</span><a href={`tel:${ctx.branding.phone.replace(/[^0-9+]/g, "")}`}>{ctx.branding.phone}</a></p>
              ) : null}
              {address ? (
                <p><span className="block text-[0.65rem] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--muted)" }}>Address</span>{address}</p>
              ) : null}
            </div>
          </div>
          {bool(section, "showMap") ? (
            <div className="site-card overflow-hidden">
              <iframe
                title="Map"
                src={`https://www.google.com/maps?q=${encodeURIComponent(address || ctx.tenantName)}&output=embed`}
                className="h-[320px] w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          ) : (
            <form action="/api/registrations" method="post" className="site-card p-5">
              <input type="hidden" name="site" value={ctx.subdomain} />
              <input type="hidden" name="returnTo" value={`/s/${ctx.subdomain}?message=sent`} />
              <p className="text-[0.95rem] font-semibold">Send a message</p>
              <div className="mt-3 grid gap-2">
                <input name="name" required placeholder="Your name" className="rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
                <input name="email" type="email" required placeholder="Email" className="rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
                <textarea name="message" rows={4} required placeholder="How can we help?" className="resize-none rounded-md border bg-transparent px-3 py-2 text-[0.85rem]" style={{ borderColor: "var(--line)" }} />
              </div>
              <button type="submit" className="site-btn mt-3 w-full justify-center">Send message</button>
            </form>
          )}
        </div>
      );
    }

    case "cta": {
      const image = safeImageUrl(str(section, "image"));
      return (
        <div className="relative overflow-hidden rounded-[var(--radius)] px-6 py-10 text-center sm:px-10" style={image ? { backgroundImage: `linear-gradient(rgba(6,9,11,0.72), rgba(6,9,11,0.72)), url(${image})`, backgroundSize: "cover", backgroundPosition: "center" } : { border: "1px solid var(--line)" }}>
          <Txt ctx={ctx} section={section} field="headline" as="h2" className="site-heading mx-auto max-w-[720px]" style={{ color: image ? "#fff" : undefined }} />
          <Txt ctx={ctx} section={section} field="sub" as="p" className="mx-auto mt-3 max-w-[520px] text-[0.92rem]" style={{ color: image ? "rgba(255,255,255,0.8)" : "var(--muted)" }} />
          <div className="mt-5 flex justify-center">
            <Btn href={str(section, "ctaHref", "#registration")} label={str(section, "ctaLabel", "Get started")} />
          </div>
        </div>
      );
    }

    case "features": {
      const items = lines(str(section, "items")).map((line) => {
        const [icon, title, ...rest] = line.split("|");
        return { icon: icon.trim(), title: title?.trim() ?? "", text: rest.join("|").trim() };
      });
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            {items.map((item, index) => (
              <article key={`${item.title}-${index}`} className="rounded-[var(--radius)] border p-5" style={{ borderColor: "var(--line)", background: light ? "#fff" : "var(--surface)" }}>
                <span className="text-[1.3rem] leading-none" aria-hidden>{item.icon || "◆"}</span>
                <EditCell ctx={ctx} section={section} field="items" index={index} part={1} toEnd as="h3" className="mt-2.5 text-[1rem] font-bold" />
                <EditCell ctx={ctx} section={section} field="items" index={index} part={2} toEnd as="p" className="mt-1.5 text-[0.85rem] leading-relaxed" style={{ color: "var(--muted)" }} />
              </article>
            ))}
          </div>
        </div>
      );
    }

    case "timeline": {
      const items = lines(str(section, "items")).map((line) => {
        const [year, title, ...rest] = line.split("|");
        return { year: year.trim(), title: title?.trim() ?? "", text: rest.join("|").trim() };
      });
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <ol className="relative ml-1 space-y-6 border-l pl-6" style={{ borderColor: "var(--line)" }}>
            {items.map((item, index) => (
              <li key={`${item.year}-${index}`} className="relative">
                <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2" style={{ borderColor: "var(--primary)", background: "var(--bg)" }} aria-hidden />
                <EditCell ctx={ctx} section={section} field="items" index={index} as="p" className="text-[0.7rem] font-black uppercase tracking-[0.16em]" style={{ color: "var(--primary)" }} />
                <EditCell ctx={ctx} section={section} field="items" index={index} part={1} toEnd as="p" className="mt-1 text-[1rem] font-bold" />
                {item.text ? <EditCell ctx={ctx} section={section} field="items" index={index} part={2} toEnd as="p" className="mt-1 text-[0.86rem] leading-relaxed" style={{ color: "var(--muted)" }} /> : null}
              </li>
            ))}
          </ol>
        </div>
      );
    }

    case "comparison": {
      const headers = str(section, "columns", "Metric").split(",").map((cell) => cell.trim()).filter(Boolean);
      const rows = lines(str(section, "items")).map((line) => line.split("|").map((cell) => cell.trim()));
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="overflow-x-auto rounded-[var(--radius)] border" style={{ borderColor: "var(--line)" }}>
            <table className="w-full border-collapse text-[0.88rem]">
              <thead>
                <tr style={{ background: light ? "#fff" : "var(--surface)" }}>
                  {headers.map((cell, index) => (
                    <th key={index} className="px-4 py-2.5 text-left text-[0.7rem] font-bold uppercase tracking-[0.12em]" style={{ color: index === 0 ? "inherit" : "var(--muted)" }}>
                      <EditCell ctx={ctx} section={section} field="columns" index={0} part={index} separator="," />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-t" style={{ borderColor: "var(--line)" }}>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="px-4 py-2.5" style={{ fontWeight: cellIndex === 0 ? 600 : 800 }}>
                        <EditCell ctx={ctx} section={section} field="items" index={rowIndex} part={cellIndex} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    case "countdown": {
      const teamId = str(section, "teamId", "all");
      const now = Date.now();
      const next = data.games
        .filter((game) => game.status !== "final" && new Date(game.startsAt).getTime() > now && (teamId === "all" || game.teamId === teamId))
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0];
      return (
        <div className="text-center">
          <SectionHead section={section} ctx={ctx} align="center" />
          {next ? (
            <>
              <p className="site-sub text-[0.9rem]">
                {next.home ? "vs" : "at"} {next.opponent} · {formatShortDate(next.startsAt, ctx.timezone)} · {formatTime(next.startsAt, ctx.timezone)}
                {next.venue ? ` · ${next.venue}` : ""}
              </p>
              <CountdownTimer target={next.startsAt} />
            </>
          ) : (
            <p className="site-sub text-[0.9rem]">The next fixture appears here as soon as it is added to the schedule.</p>
          )}
        </div>
      );
    }

    case "announcement": {
      const tone = str(section, "tone", "accent");
      const bar =
        tone === "primary"
          ? { background: "var(--primary)", color: "var(--on-primary)" }
          : tone === "dark"
            ? { background: "#0b0f12", color: "#f4f6f2" }
            : { background: "var(--accent)", color: "var(--on-accent)" };
      const href = str(section, "ctaHref");
      return (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-[var(--radius)] px-4 py-3 text-center" style={bar}>
          <Txt ctx={ctx} section={section} field="text" as="p" className="text-[0.85rem] font-semibold" />
          {href && str(section, "ctaLabel") ? (
            <a href={href} className="rounded border px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.12em]" style={{ borderColor: "currentColor" }}>
              {str(section, "ctaLabel")}
            </a>
          ) : null}
        </div>
      );
    }

    case "map": {
      const address = str(section, "address") || ctx.branding.address;
      const query = encodeURIComponent(address || ctx.tenantName);
      const height = Math.min(640, Math.max(180, num(section, "height", 320)));
      return (
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Txt ctx={ctx} section={section} field="title" as="h2" className="site-heading" />
            <Txt ctx={ctx} section={section} field="sub" as="p" className="site-sub mt-3 text-[0.9rem]" />
            {address ? <p className="mt-4 text-[0.9rem] font-semibold">{address}</p> : null}
            <a href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noreferrer" className="site-btn mt-4">Open in Maps</a>
          </div>
          <iframe
            title={`Map to ${address || ctx.tenantName}`}
            src={`https://www.google.com/maps?q=${query}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full rounded-[var(--radius)] border"
            style={{ height, borderColor: "var(--line)" }}
          />
        </div>
      );
    }

    case "steps": {
      const steps = lines(str(section, "items")).map((line) => {
        const [label, ...rest] = line.split("|");
        return { label: label.trim(), text: rest.join("|").trim() };
      });
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <ol className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${columns >= 3 ? 220 : 260}px, 1fr))` }}>
            {steps.map((item, index) => (
              <li key={`${item.label}-${index}`} className="site-card p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full text-[0.8rem] font-black" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>{index + 1}</span>
                <EditCell ctx={ctx} section={section} field="items" index={index} as="p" className="mt-3 text-[1rem] font-bold" />
                {item.text ? <EditCell ctx={ctx} section={section} field="items" index={index} part={1} toEnd as="p" className="mt-1.5 text-[0.86rem] leading-relaxed" style={{ color: "var(--muted)" }} /> : null}
              </li>
            ))}
            {steps.length === 0 ? <p className="site-sub text-[0.9rem]">Add the steps in the editor to show them here.</p> : null}
          </ol>
          {str(section, "note") ? <Txt ctx={ctx} section={section} field="note" as="p" className="mt-3 text-[0.75rem]" style={{ color: "var(--muted)" }} /> : null}
        </div>
      );
    }

    case "hours": {
      const rows = lines(str(section, "items")).map((line) => {
        const [day, ...rest] = line.split("|");
        return { day: day.trim(), time: rest.join("|").trim() };
      });
      return (
        <div>
          <SectionHead section={section} ctx={ctx} align={design.align} />
          <div className="site-card overflow-hidden">
            <table className="site-table">
              <tbody>
                {rows.map((row, index) => (
                  <tr key={`${row.day}-${index}`}>
                    <td style={{ fontWeight: 600 }}><EditCell ctx={ctx} section={section} field="items" index={index} /></td>
                    <td style={{ textAlign: "right", color: "var(--muted)" }}><EditCell ctx={ctx} section={section} field="items" index={index} part={1} toEnd /></td>
                  </tr>
                ))}
                {rows.length === 0 ? <tr><td style={{ color: "var(--muted)" }}>Add opening hours in the editor.</td></tr> : null}
              </tbody>
            </table>
          </div>
          {str(section, "note") ? <Txt ctx={ctx} section={section} field="note" as="p" className="mt-2 text-[0.72rem]" style={{ color: "var(--muted)" }} /> : null}
        </div>
      );
    }

    default:
      return null;
  }
}

function BracketRow({ name, score, winner }: { name: string; score: number | null; winner: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[0.8rem]">
      <span style={{ fontWeight: winner ? 800 : 500, color: winner ? "var(--primary)" : undefined }}>{name}</span>
      <span style={{ fontWeight: 800 }}>{score ?? "–"}</span>
    </div>
  );
}

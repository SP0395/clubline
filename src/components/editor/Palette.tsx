"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Icon, type IconName } from "@/components/Icon";
import { SECTION_CATEGORIES, SECTION_DEFS } from "@/lib/sections/catalog";
import type { SectionType, Theme } from "@/lib/types";
import type { EditorMedia, EditorTemplate, ReusableSection } from "@/components/editor/types";

export type PaletteTab = "elements" | "sections" | "widgets" | "pages" | "templates" | "global" | "media";

const TABS: { key: PaletteTab; label: string; icon: IconName }[] = [
  { key: "elements", label: "Elements", icon: "puzzle" },
  { key: "sections", label: "Sections", icon: "layers" },
  { key: "widgets", label: "Widgets", icon: "bolt" },
  { key: "pages", label: "Pages", icon: "layout" },
  { key: "templates", label: "Templates", icon: "grid" },
  { key: "global", label: "Global", icon: "globe" },
  { key: "media", label: "Media", icon: "image" },
];

const ELEMENT_TYPES: SectionType[] = ["hero", "about", "features", "stats", "gallery", "video", "faq", "cta", "testimonial", "announcement"];

function DraggableBlock({
  type,
  icon,
  label,
  summary,
  lockedLabel,
  onAdd,
  onLocked,
}: {
  type: SectionType;
  icon: string;
  label: string;
  summary: string;
  lockedLabel?: string;
  onAdd: (type: SectionType) => void;
  onLocked?: (label: string, plan: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { kind: "palette", type },
    disabled: Boolean(lockedLabel),
  });
  const locked = Boolean(lockedLabel);
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...(locked ? {} : listeners)}
      {...attributes}
      onClick={() => (locked ? onLocked?.(label, lockedLabel!) : onAdd(type))}
      title={locked ? `${label} is available on the ${lockedLabel} plan` : `Add ${label}`}
      className={`group flex w-full items-start gap-2.5 rounded-md border border-edge bg-ink px-2 py-2 text-left transition ${
        locked ? "cursor-not-allowed opacity-60 hover:border-amber/40" : "cursor-grab hover:border-volt/50 hover:bg-volt/[0.04]"
      } ${isDragging ? "opacity-50" : ""}`}
    >
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border border-edge bg-panel text-[11px] ${locked ? "text-moss" : "text-volt"}`}>{locked ? "🔒" : icon}</span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[11.5px] font-semibold text-chalk">{label}</span>
          {locked ? <span className="shrink-0 rounded-full border border-amber/40 px-1 text-[8px] font-bold uppercase text-amber">{lockedLabel}</span> : null}
        </span>
        <span className="mt-0.5 block text-[9.5px] leading-snug text-moss">{summary}</span>
      </span>
    </button>
  );
}

function SectionGroup({
  title,
  types,
  lockedSections,
  onAdd,
  onLocked,
}: {
  title: string;
  types: SectionType[];
  lockedSections: Record<string, string>;
  onAdd: (type: SectionType) => void;
  onLocked: (label: string, plan: string) => void;
}) {
  return (
    <div className="mb-4">
      <p className="mb-1.5 px-1 text-[9px] font-bold uppercase tracking-[0.16em] text-moss/60">{title}</p>
      <div className="space-y-1">
        {types.map((type) => {
          const def = SECTION_DEFS.find((item) => item.type === type);
          if (!def) return null;
          return (
            <DraggableBlock
              key={type}
              type={type}
              icon={def.icon}
              label={def.label}
              summary={def.summary}
              lockedLabel={lockedSections[type]}
              onAdd={onAdd}
              onLocked={onLocked}
            />
          );
        })}
      </div>
    </div>
  );
}

export function Palette({
  tab,
  onTabChange,
  onAdd,
  onLocked,
  lockedSections,
  onInsertReusable,
  onApplyTemplate,
  pages,
  currentPageId,
  media: initialMedia,
  reusable,
  templates,
  uploadReturnTo,
  theme,
}: {
  tab: PaletteTab;
  onTabChange: (tab: PaletteTab) => void;
  onAdd: (type: SectionType) => void;
  onLocked: (label: string, plan: string) => void;
  lockedSections: Record<string, string>;
  onInsertReusable: (id: string) => void;
  onApplyTemplate: (key: string) => void;
  pages: { id: string; title: string; isHome: boolean; status: string }[];
  currentPageId: string;
  media: EditorMedia[];
  reusable: ReusableSection[];
  templates: EditorTemplate[];
  uploadReturnTo: string;
  theme: Theme;
}) {
  const router = useRouter();
  const [media, setMedia] = useState(initialMedia);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [armedTemplate, setArmedTemplate] = useState<string | null>(null);

  async function upload(file: File) {
    setUploading(true);
    setNotice("");
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/upload", { method: "POST", body, headers: { Accept: "application/json" } });
      const payload = (await response.json()) as { url?: string; error?: string; id?: string; name?: string; mime?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error ?? "Upload failed");
      setMedia((current) => [{ id: payload.id ?? payload.url!, name: payload.name ?? file.name, url: payload.url!, mime: payload.mime ?? file.type }, ...current]);
      setNotice("Uploaded. Copy the URL into an image field in the inspector.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col border-r border-edge bg-ink-2">
      <div className="thin-scroll flex shrink-0 gap-0.5 overflow-x-auto border-b border-edge px-1.5 py-1.5">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onTabChange(item.key)}
            title={item.label}
            aria-label={item.label}
            aria-pressed={tab === item.key}
            className={`flex shrink-0 flex-col items-center gap-0.5 rounded-md px-1.5 py-1 text-[8px] font-semibold transition ${
              tab === item.key ? "bg-panel text-volt" : "text-moss hover:text-chalk"
            }`}
          >
            <Icon name={item.icon} size={14} />
            {item.label}
          </button>
        ))}
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto p-2">
        {tab === "elements" ? (
          <>
            <p className="mb-2 px-1 text-[10px] leading-relaxed text-moss">Click or drag onto the page. Elements are full designed blocks, not raw HTML.</p>
            <SectionGroup title="Content blocks" types={ELEMENT_TYPES} lockedSections={lockedSections} onAdd={onAdd} onLocked={onLocked} />
          </>
        ) : null}

        {tab === "sections" ? (
          <>
            <p className="mb-2 px-1 text-[10px] leading-relaxed text-moss">{SECTION_DEFS.length} sections in the library. Locked blocks need a higher plan.</p>
            {SECTION_CATEGORIES.map((category) => (
              <SectionGroup
                key={category}
                title={category}
                types={SECTION_DEFS.filter((def) => def.category === category).map((def) => def.type)}
                lockedSections={lockedSections}
                onAdd={onAdd}
                onLocked={onLocked}
              />
            ))}
          </>
        ) : null}

        {tab === "widgets" ? (
          <>
            <div className="mb-3 rounded-md border border-volt/25 bg-volt/[0.05] p-2.5">
              <p className="flex items-center gap-1 text-[10.5px] font-bold text-volt"><Icon name="bolt" size={12} /> Live sports data</p>
              <p className="mt-1 text-[9.5px] leading-relaxed text-moss">
                These sections read from your dashboard data. Update a result once and every widget updates.
              </p>
            </div>
            <SectionGroup title="Sports data" types={SECTION_DEFS.filter((def) => def.category === "Sports data").map((def) => def.type)} lockedSections={lockedSections} onAdd={onAdd} onLocked={onLocked} />
            <SectionGroup title="Conversion" types={SECTION_DEFS.filter((def) => def.category === "Conversion").map((def) => def.type)} lockedSections={lockedSections} onAdd={onAdd} onLocked={onLocked} />
          </>
        ) : null}

        {tab === "pages" ? (
          <>
            <div className="flex items-center justify-between px-1">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-moss/60">Website pages</p>
              <Link href="/dashboard/pages" className="text-[10px] font-semibold text-volt">Manage</Link>
            </div>
            <div className="mt-2 space-y-1">
              {pages.map((page) => (
                <Link
                  key={page.id}
                  href={`/editor/${page.id}`}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2 py-2 text-[11.5px] transition ${
                    page.id === currentPageId ? "border-volt/40 bg-volt/[0.06] text-chalk" : "border-edge bg-ink text-moss hover:text-chalk"
                  }`}
                >
                  <span className="truncate">{page.title}{page.isHome ? " · Home" : ""}</span>
                  <span className={`text-[8px] uppercase ${page.status === "published" ? "text-mint" : "text-moss/60"}`}>{page.status}</span>
                </Link>
              ))}
            </div>
            <Link href="/dashboard/pages" className="mt-2 flex items-center justify-center gap-1 rounded-md border border-dashed border-edge px-2 py-2 text-[11px] text-moss hover:text-chalk">
              <Icon name="plus" size={12} /> Add a page
            </Link>
          </>
        ) : null}

        {tab === "templates" ? (
          <>
            <p className="mb-2 px-1 text-[10px] leading-relaxed text-moss">Applying a template replaces every section on this page and switches the site theme.</p>
            <div className="space-y-1.5">
              {templates.map((template) => (
                <div key={template.key} className="rounded-md border border-edge bg-ink p-2">
                  <div className="flex items-center gap-2">
                    <span className="h-7 w-7 shrink-0 rounded" style={{ background: `linear-gradient(135deg, ${template.theme.primary}, ${template.theme.bg} 60%, ${template.theme.accent})` }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-chalk">{template.name}</p>
                      <p className="text-[9px] text-moss">{template.sport} · {template.pages} pages</p>
                    </div>
                    {template.tier === "premium" ? <span className="rounded-full border border-amber/40 px-1.5 text-[8px] uppercase text-amber">Pro</span> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (armedTemplate === template.key) {
                        setArmedTemplate(null);
                        onApplyTemplate(template.key);
                      } else {
                        setArmedTemplate(template.key);
                      }
                    }}
                    title={`Replace this page's sections with the ${template.name} template?`}
                    className={`mt-2 w-full rounded border px-2 py-1 text-[10px] font-semibold transition ${
                      armedTemplate === template.key
                        ? "border-rose/50 text-rose"
                        : "border-edge text-moss hover:border-volt/40 hover:text-volt"
                    }`}
                  >
                    {armedTemplate === template.key ? "Click again to replace this page" : "Apply to this page"}
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {tab === "global" ? (
          <>
            <p className="px-1 text-[9px] font-bold uppercase tracking-[0.16em] text-moss/60">Global components</p>
            <div className="mt-2 space-y-1">
              {[
                { href: "/dashboard/navigation", label: "Header, footer & menu", icon: "menu" as IconName },
                { href: "/dashboard/theme", label: "Theme & branding", icon: "palette" as IconName },
                { href: "/dashboard/seo", label: "SEO defaults", icon: "search" as IconName },
              ].map((item) => (
                <Link key={item.href} href={item.href} className="flex items-center gap-2 rounded-md border border-edge bg-ink px-2 py-2 text-[11px] text-moss hover:text-chalk">
                  <Icon name={item.icon} size={12} /> {item.label}
                  <Icon name="external" size={10} className="ml-auto" />
                </Link>
              ))}
            </div>

            <p className="mt-4 px-1 text-[9px] font-bold uppercase tracking-[0.16em] text-moss/60">Reusable sections</p>
            <div className="mt-2 space-y-1">
              {reusable.length === 0 ? (
                <p className="rounded border border-dashed border-edge px-2 py-3 text-[10px] leading-relaxed text-moss">
                  Select a section, then choose <span className="text-chalk">Save as reusable</span> in the Advanced tab to build your library.
                </p>
              ) : (
                reusable.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onInsertReusable(item.id)}
                    className="flex w-full items-center gap-2 rounded-md border border-edge bg-ink px-2 py-1.5 text-left text-[11px] text-moss transition hover:border-volt/40 hover:text-chalk"
                  >
                    <span className="text-volt">{SECTION_DEFS.find((def) => def.type === item.type)?.icon ?? "◆"}</span>
                    <span className="min-w-0 flex-1 truncate">{item.name}</span>
                    <Icon name="plus" size={11} />
                  </button>
                ))
              )}
            </div>
          </>
        ) : null}

        {tab === "media" ? (
          <>
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-edge px-2 py-3 text-[11px] font-semibold text-moss transition hover:border-volt/40 hover:text-chalk">
              <Icon name="plus" size={13} /> {uploading ? "Uploading…" : "Upload image or video"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                  event.target.value = "";
                }}
              />
            </label>
            {notice ? <p className="mt-1.5 px-1 text-[9.5px] leading-relaxed text-moss">{notice}</p> : null}
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {media.map((item) => (
                <div key={item.id} className="overflow-hidden rounded border border-edge bg-ink">
                  {item.mime.startsWith("video") ? (
                    <div className="flex h-16 items-center justify-center bg-panel text-[9px] text-moss">Video</div>
                  ) : (
                    <img src={item.url} alt={item.name} className="h-16 w-full object-cover" loading="lazy" />
                  )}
                  <div className="p-1">
                    <p className="truncate text-[8.5px] text-moss" title={item.name}>{item.name}</p>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(item.url);
                          setNotice("URL copied.");
                        } catch {
                          setNotice(item.url);
                        }
                      }}
                      className="mt-0.5 w-full rounded bg-panel py-0.5 text-[8.5px] font-semibold text-chalk"
                    >
                      Copy URL
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => router.refresh()} className="mt-2 w-full rounded border border-edge py-1 text-[10px] text-moss hover:text-chalk">
              Refresh library
            </button>
            <p className="mt-2 px-1 text-[9px] leading-relaxed text-moss/70">Uploads stay inside your organization&apos;s storage and are served from {uploadReturnTo ? "this site" : "the platform"}.</p>
          </>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-edge px-2.5 py-2">
        <div className="flex items-center gap-1.5">
          {[theme.primary, theme.accent, theme.surface, theme.text].map((color) => (
            <span key={color} className="h-3 w-3 rounded-full border border-white/15" style={{ background: color }} />
          ))}
          <span className="ml-auto text-[9px] text-moss">Theme</span>
        </div>
      </div>
    </div>
  );
}

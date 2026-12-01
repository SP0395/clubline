"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { SECTION_MAP } from "@/lib/sections/catalog";
import type { SectionDesign, SectionResponsive, Theme } from "@/lib/types";
import type { SectionSnapshot } from "@/lib/services/site";
import type { EditorMedia } from "@/components/editor/types";
import { inputClass } from "@/components/ui";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { PlansEditor } from "@/components/editor/PlansEditor";

type Tab = "content" | "style" | "advanced";

const label = "text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss";
const control = "mt-1 w-full rounded-md border border-edge bg-ink px-2 py-1.5 text-[11.5px] text-chalk outline-none transition focus:border-volt/50";

export function Inspector({
  section,
  theme,
  media,
  dynamicOptions,
  canUseAi,
  onChange,
  onDelete,
  onDuplicate,
  onMove,
  onSaveReusable,
  onAddAfter,
  onAi,
}: {
  section: SectionSnapshot | null;
  theme: Theme;
  media: EditorMedia[];
  dynamicOptions: Record<string, { value: string; label: string }[]>;
  canUseAi: boolean;
  onChange: (patch: { content?: Record<string, unknown>; design?: Partial<SectionDesign>; responsive?: Partial<SectionResponsive>; name?: string; visible?: boolean }) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMove: (direction: "up" | "down") => void;
  onSaveReusable: () => void;
  onAddAfter: () => void;
  onAi: (field: string, fieldLabel: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("content");
  const [richField, setRichField] = useState<string | null>(null);
  const [pickerField, setPickerField] = useState<string | null>(null);

  if (!section) {
    return (
      <aside className="flex h-full min-h-0 w-[300px] shrink-0 flex-col border-l border-edge bg-ink-2">
        <div className="border-b border-edge px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">Settings</p>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-edge bg-panel text-moss">
            <Icon name="layers" size={18} />
          </span>
          <p className="text-[12px] font-semibold text-chalk">Nothing selected</p>
          <p className="text-[10.5px] leading-relaxed text-moss">Click a section on the canvas to edit its content, typography, colours, spacing and visibility.</p>
          <p className="text-[10px] text-moss/60">Tip: press ⌘/Ctrl + Z to undo and S to save.</p>
        </div>
      </aside>
    );
  }

  const def = SECTION_MAP[section.type];
  const design: SectionDesign = { ...section.design };
  const responsive: SectionResponsive = { ...section.responsive };

  const setContent = (key: string, value: unknown) => onChange({ content: { [key]: value } });
  const setDesign = (patch: Partial<SectionDesign>) => onChange({ design: patch });

  // Anything stored on the section but missing from its catalog fields stays editable,
  // so old/imported/converted blocks never end up with text nobody can change.
  const knownFields = new Set((def?.fields ?? []).map((field) => field.key));
  const extraFields = Object.keys(section.content ?? {}).filter((key) => {
    if (knownFields.has(key)) return false;
    const value = section.content[key];
    return typeof value === "string" || typeof value === "number";
  });

  async function uploadImage(file: File, field: string) {
    const body = new FormData();
    body.set("file", file);
    try {
      const response = await fetch("/api/upload", { method: "POST", body, headers: { Accept: "application/json" } });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (response.ok && payload.url) setContent(field, payload.url);
    } catch {
      // The inspector is not the place to block editing on a failed upload.
    }
  }

  return (
    <aside className="flex h-full min-h-0 w-[300px] shrink-0 flex-col border-l border-edge bg-ink-2">
      <div className="shrink-0 border-b border-edge px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[11.5px] font-semibold text-chalk">{def?.label ?? section.type}</p>
          <span className="rounded border border-edge px-1.5 py-0.5 text-[8px] uppercase tracking-[0.08em] text-moss">{section.visible ? "Visible" : "Hidden"}</span>
        </div>
        <div className="mt-2 flex gap-0.5 rounded-md bg-ink p-0.5">
          {(["content", "style", "advanced"] as Tab[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              aria-pressed={tab === item}
              className={`flex-1 rounded px-2 py-1 text-[10px] font-semibold capitalize transition ${tab === item ? "bg-panel text-volt" : "text-moss hover:text-chalk"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="thin-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {tab === "content" ? (
          <>
            {def?.fields.map((field) => {
              const value = section.content[field.key];
              if (section.type === "pricing" && field.key === "items") {
                return (
                  <div key={field.key}>
                    <span className={label}>{field.label}</span>
                    <PlansEditor value={String(value ?? "")} onChange={(next) => setContent("items", next)} />
                    {field.hint ? <span className="mt-0.5 block text-[9px] text-moss/70">{field.hint}</span> : null}
                  </div>
                );
              }
              if (field.type === "select") {
                const merged = Array.from(
                  new Map([
                    ...(field.options ?? []).map((option) => [option, { value: option, label: option === "all" ? "All" : option }] as const),
                    ...(dynamicOptions[field.key] ?? []).map((option) => [option.value, option] as const),
                  ]).values(),
                );
                return (
                  <label key={field.key} className="block">
                    <span className={label}>{field.label}</span>
                    <select className={control} value={String(value ?? "")} onChange={(event) => setContent(field.key, event.target.value)}>
                      {merged.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              }
              if (field.type === "boolean") {
                return (
                  <label key={field.key} className="flex items-center justify-between gap-2 rounded-md border border-edge bg-ink px-2 py-1.5">
                    <span className="text-[11px] text-chalk">{field.label}</span>
                    <input type="checkbox" checked={value === true || value === "true"} onChange={(event) => setContent(field.key, event.target.checked)} className="accent-volt" />
                  </label>
                );
              }
              if (field.type === "number") {
                return (
                  <label key={field.key} className="block">
                    <span className={label}>{field.label}</span>
                    <input type="number" className={control} value={Number(value ?? 0)} onChange={(event) => setContent(field.key, Number(event.target.value))} />
                  </label>
                );
              }
              if (field.type === "textarea") {
                return (
                  <label key={field.key} className="block">
                    <span className={label}>{field.label}</span>
                    <textarea rows={3} className={`${control} resize-y`} value={String(value ?? "")} onChange={(event) => setContent(field.key, event.target.value)} />
                    {field.hint ? <span className="mt-0.5 block text-[9px] text-moss/70">{field.hint}</span> : null}
                    {canUseAi ? (
                      <button type="button" onClick={() => onAi(field.key, field.label)} className="mt-1 inline-flex items-center gap-1 text-[9.5px] font-semibold text-volt">
                        <Icon name="spark" size={10} /> AI writing help
                      </button>
                    ) : null}
                  </label>
                );
              }
              if (field.type === "richtext") {
                return (
                  <div key={field.key}>
                    <span className={label}>{field.label}</span>
                    <button
                      type="button"
                      onClick={() => setRichField(field.key)}
                      className="mt-1 flex w-full items-center justify-between rounded-md border border-edge bg-ink px-2 py-2 text-left text-[11px] text-chalk"
                    >
                      <span className="line-clamp-2 text-moss">{String(value ?? "").replace(/<[^>]*>/g, " ").slice(0, 90) || "Add rich text…"}</span>
                      <Icon name="arrow" size={11} className="text-volt" />
                    </button>
                  </div>
                );
              }
              if (field.type === "color") {
                return (
                  <label key={field.key} className="block">
                    <span className={label}>{field.label}</span>
                    <div className="mt-1 flex gap-1.5">
                      <input type="color" value={String(value ?? "#c6ff3d")} onChange={(event) => setContent(field.key, event.target.value)} className="h-8 w-10 rounded border border-edge" />
                      <input className={control} value={String(value ?? "")} onChange={(event) => setContent(field.key, event.target.value)} />
                    </div>
                  </label>
                );
              }
              if (field.type === "image") {
                return (
                  <div key={field.key}>
                    <span className={label}>{field.label}</span>
                    <div className="mt-1 flex gap-1">
                      <input className={control} value={String(value ?? "")} onChange={(event) => setContent(field.key, event.target.value)} placeholder="/images/… or https://" />
                      <button type="button" onClick={() => setPickerField(pickerField === field.key ? null : field.key)} className="shrink-0 rounded border border-edge px-2 text-[10px] text-moss hover:text-chalk" aria-label="Choose from media">
                        <Icon name="image" size={12} />
                      </button>
                    </div>
                    {pickerField === field.key ? (
                      <div className="mt-1.5 rounded-md border border-edge bg-ink p-1.5">
                        <div className="grid grid-cols-3 gap-1">
                          {media.slice(0, 12).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setContent(field.key, item.url);
                                setPickerField(null);
                              }}
                              className="overflow-hidden rounded border border-edge hover:border-volt"
                            >
                              <img src={item.url} alt={item.name} className="h-12 w-full object-cover" />
                            </button>
                          ))}
                        </div>
                        <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-1 rounded border border-dashed border-edge py-1 text-[9.5px] text-moss hover:text-chalk">
                          <Icon name="plus" size={10} /> Upload new
                          <input type="file" accept="image/*" className="sr-only" onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void uploadImage(file, field.key);
                            event.target.value = "";
                          }} />
                        </label>
                      </div>
                    ) : null}
                  </div>
                );
              }
              return (
                <label key={field.key} className="block">
                  <span className={label}>{field.label}</span>
                  <input className={control} value={String(value ?? "")} onChange={(event) => setContent(field.key, event.target.value)} />
                  {field.hint ? <span className="mt-0.5 block text-[9px] text-moss/70">{field.hint}</span> : null}
                  {canUseAi ? (
                    <button type="button" onClick={() => onAi(field.key, field.label)} className="mt-1 inline-flex items-center gap-1 text-[9.5px] font-semibold text-volt">
                      <Icon name="spark" size={10} /> AI writing help
                    </button>
                  ) : null}
                </label>
              );
            })}
            {extraFields.length ? (
              <div className="rounded-md border border-dashed border-edge p-2">
                <p className={label}>Other content</p>
                {extraFields.map((key) => (
                  <label key={key} className="mt-1.5 block">
                    <span className="text-[9.5px] text-moss">{key}</span>
                    <input className={control} value={String(section.content[key] ?? "")} onChange={(event) => setContent(key, event.target.value)} />
                  </label>
                ))}
              </div>
            ) : null}
            {!def?.fields.length && !extraFields.length ? <p className="text-[11px] text-moss">This section has no editable content.</p> : null}
          </>
        ) : null}

        {tab === "style" ? (
          <>
            <label className="block">
              <span className={label}>Background</span>
              <select className={control} value={design.background} onChange={(event) => setDesign({ background: event.target.value as SectionDesign["background"] })}>
                <option value="theme">Website background</option>
                <option value="surface">Card surface</option>
                <option value="primary">Primary colour</option>
                <option value="accent">Accent colour</option>
                <option value="image">Image</option>
                <option value="dark">Dark band</option>
                <option value="light">Light band</option>
              </select>
            </label>
            {design.background === "image" ? (
              <>
                <label className="block">
                  <span className={label}>Background image</span>
                  <input className={control} value={design.bgImage} onChange={(event) => setDesign({ bgImage: event.target.value })} placeholder="/images/…" />
                </label>
                <label className="block">
                  <span className={label}>Overlay darkness · {Math.round(design.overlay * 100)}%</span>
                  <input type="range" min={0} max={0.9} step={0.05} value={design.overlay} onChange={(event) => setDesign({ overlay: Number(event.target.value) })} className="mt-1 w-full accent-volt" />
                </label>
              </>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={label}>Text colour</span>
                <div className="mt-1 flex gap-1">
                  <input type="color" value={design.textColor || theme.text} onChange={(event) => setDesign({ textColor: event.target.value })} className="h-7 w-8 rounded border border-edge" />
                  <button type="button" onClick={() => setDesign({ textColor: "" })} className="rounded border border-edge px-1 text-[9px] text-moss">Auto</button>
                </div>
              </label>
              <label className="block">
                <span className={label}>Align</span>
                <select className={control} value={design.align} onChange={(event) => setDesign({ align: event.target.value as "left" | "center" })}>
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {([
                ["padTop", "Top"],
                ["padBottom", "Bottom"],
                ["padX", "Sides"],
              ] as const).map(([key, name]) => (
                <label key={key} className="block">
                  <span className={label}>{name}</span>
                  <input type="number" min={0} max={240} className={control} value={design[key]} onChange={(event) => setDesign({ [key]: Number(event.target.value) } as Partial<SectionDesign>)} />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={label}>Max width</span>
                <input type="number" min={480} max={1600} step={40} className={control} value={design.maxWidth} onChange={(event) => setDesign({ maxWidth: Number(event.target.value) })} />
              </label>
              <label className="block">
                <span className={label}>Radius</span>
                <input type="number" min={0} max={40} className={control} value={design.radius} onChange={(event) => setDesign({ radius: Number(event.target.value) })} />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={label}>Columns</span>
                <select className={control} value={design.columns} onChange={(event) => setDesign({ columns: Number(event.target.value) })}>
                  {[1, 2, 3, 4].map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
              <label className="block">
                <span className={label}>Scale · {design.fontScale.toFixed(2)}</span>
                <input type="range" min={0.8} max={1.4} step={0.05} value={design.fontScale} onChange={(event) => setDesign({ fontScale: Number(event.target.value) })} className="mt-2 w-full accent-volt" />
              </label>
            </div>

            <label className="block">
              <span className={label}>Shadow</span>
              <select className={control} value={design.shadow} onChange={(event) => setDesign({ shadow: event.target.value as SectionDesign["shadow"] })}>
                <option value="none">None</option>
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
              </select>
            </label>
            <label className="flex items-center justify-between rounded-md border border-edge bg-ink px-2 py-1.5">
              <span className="text-[11px] text-chalk">Top border</span>
              <input type="checkbox" checked={design.border} onChange={(event) => setDesign({ border: event.target.checked })} className="accent-volt" />
            </label>

            <div className="rounded-md border border-edge bg-ink px-2 py-1.5">
              <p className={label}>Theme typography</p>
              <p className="mt-1 text-[10.5px] text-moss">Heading font and site colours live in the theme. Section scale is above.</p>
              <a href="/dashboard/theme" className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-volt">Edit theme <Icon name="external" size={10} /></a>
            </div>
          </>
        ) : null}

        {tab === "advanced" ? (
          <>
            <label className="block">
              <span className={label}>Section name (internal)</span>
              <input className={control} value={section.name} onChange={(event) => onChange({ name: event.target.value })} />
            </label>
            <label className="flex items-center justify-between rounded-md border border-edge bg-ink px-2 py-1.5">
              <span className="text-[11px] text-chalk">Visible on site</span>
              <input type="checkbox" checked={section.visible} onChange={(event) => onChange({ visible: event.target.checked })} className="accent-volt" />
            </label>

            <div className="rounded-md border border-edge bg-ink px-2 py-2">
              <p className={label}>Responsive visibility</p>
              {([
                ["hideDesktop", "Hide on desktop"],
                ["hideTablet", "Hide on tablet"],
                ["hideMobile", "Hide on mobile"],
              ] as const).map(([key, name]) => (
                <label key={key} className="mt-1.5 flex items-center justify-between">
                  <span className="text-[10.5px] text-moss">{name}</span>
                  <input type="checkbox" checked={responsive[key]} onChange={(event) => onChange({ responsive: { [key]: event.target.checked } })} className="accent-volt" />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => onMove("up")} className="flex items-center justify-center gap-1 rounded border border-edge py-1.5 text-[10px] text-moss hover:text-chalk"><Icon name="up" size={11} /> Move up</button>
              <button type="button" onClick={() => onMove("down")} className="flex items-center justify-center gap-1 rounded border border-edge py-1.5 text-[10px] text-moss hover:text-chalk"><Icon name="down" size={11} /> Move down</button>
              <button type="button" onClick={onDuplicate} className="flex items-center justify-center gap-1 rounded border border-edge py-1.5 text-[10px] text-moss hover:text-chalk"><Icon name="copy" size={11} /> Duplicate</button>
              <button type="button" onClick={onAddAfter} className="flex items-center justify-center gap-1 rounded border border-edge py-1.5 text-[10px] text-moss hover:text-chalk"><Icon name="plus" size={11} /> Add after</button>
            </div>
            <button type="button" onClick={onSaveReusable} className="flex w-full items-center justify-center gap-1 rounded border border-volt/40 bg-volt/10 py-1.5 text-[10px] font-semibold text-volt">
              <Icon name="star" size={11} /> Save as reusable section
            </button>
            <button type="button" onClick={onDelete} className="flex w-full items-center justify-center gap-1 rounded border border-rose/40 py-1.5 text-[10px] font-semibold text-rose hover:bg-rose/10">
              <Icon name="trash" size={11} /> Delete section
            </button>
            <p className="text-[9px] leading-relaxed text-moss/60">Section id: {section.id.slice(0, 18)}… · anchor #{section.type}</p>
          </>
        ) : null}
      </div>

      {richField ? (
        <RichTextEditor
          title={`${def?.fields.find((field) => field.key === richField)?.label ?? "Rich text"}`}
          initialHtml={String(section.content[richField] ?? "")}
          onCancel={() => setRichField(null)}
          onSave={(html) => {
            setContent(richField, html);
            setRichField(null);
          }}
        />
      ) : null}
    </aside>
  );
}

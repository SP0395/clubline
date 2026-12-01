"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Icon } from "@/components/Icon";
import { AddSectionDialog } from "@/components/editor/AddSectionDialog";
import { Inspector } from "@/components/editor/Inspector";
import { Palette, type PaletteTab } from "@/components/editor/Palette";
import { SiteFooter, SiteHeader } from "@/components/site/SiteRenderer";
import { SectionView, type SiteCtx } from "@/components/site/Sections";
import { SECTION_DEFS, SECTION_MAP, sectionDefaults } from "@/lib/sections/catalog";
import { PLAN_LABEL, canUseSection, sectionMinPlan, type SectionPlanMap } from "@/lib/features";
import { themeVars } from "@/lib/theme";
import { formatDate } from "@/lib/format";
import type { AiPagePlan } from "@/lib/services/ai";
import type { SectionSnapshot } from "@/lib/services/site";
import type { SectionContent, SectionDesign, SectionResponsive, SectionType } from "@/lib/types";
import type { Device, EditorBootstrap } from "@/components/editor/types";
import { buttonGhost, buttonPrimary, inputClass } from "@/components/ui";

type SaveState = "idle" | "saving" | "saved" | "error";

const DEVICES: { key: Device; label: string; icon: "desktop" | "tablet" | "mobile"; width: number }[] = [
  { key: "desktop", label: "Desktop", icon: "desktop", width: 1240 },
  { key: "tablet", label: "Tablet", icon: "tablet", width: 834 },
  { key: "mobile", label: "Mobile", icon: "mobile", width: 390 },
];

function newSection(type: SectionType, index: number): SectionSnapshot {
  const defaults = sectionDefaults(type);
  return {
    id: `sec_${crypto.randomUUID()}`,
    type,
    name: SECTION_MAP[type].label,
    content: defaults.content as SectionContent,
    design: defaults.design,
    responsive: { hideDesktop: false, hideTablet: false, hideMobile: false },
    visible: true,
    sortOrder: index,
  };
}

function DropZone({ index, dragging }: { index: number; dragging: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `zone-${index}` });
  return (
    <div ref={setNodeRef} className={`relative transition-all ${dragging ? "h-7" : "h-2"}`}>
      {dragging ? (
        <div
          className={`absolute inset-x-2 inset-y-0.5 flex items-center justify-center rounded border border-dashed text-[9px] font-semibold ${
            isOver ? "border-volt bg-volt/15 text-volt" : "border-edge text-moss/70"
          }`}
        >
          {isOver ? "Drop section here" : ""}
        </div>
      ) : null}
    </div>
  );
}

function SortableSection({
  section,
  index,
  selected,
  dragging,
  ctx,
  onSelect,
  onPatch,
  onDuplicate,
  onDelete,
  onMove,
  onAddAfter,
  onSaveReusable,
  onOpenInspector,
}: {
  section: SectionSnapshot;
  index: number;
  selected: boolean;
  dragging: boolean;
  ctx: SiteCtx;
  onSelect: () => void;
  onPatch: (patch: { content?: Record<string, unknown>; design?: Partial<SectionDesign>; responsive?: Partial<SectionResponsive>; name?: string; visible?: boolean }, coalesceKey?: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (direction: "up" | "down") => void;
  onAddAfter: () => void;
  onSaveReusable: () => void;
  onOpenInspector: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    data: { kind: "section", index },
  });

  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };

  return (
    <div ref={setNodeRef} style={style} className="relative">
      <div
        role="button"
        tabIndex={0}
        aria-label={`${SECTION_MAP[section.type]?.label ?? section.type} section — click to edit`}
        onClick={onSelect}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect();
          }
        }}
        className={`group relative transition ${
          selected ? "outline outline-2 -outline-offset-2 outline-volt" : "outline outline-1 -outline-offset-1 outline-transparent hover:outline-volt/40"
        } ${section.visible ? "" : "opacity-50"}`}
      >
        <div className={`absolute right-2 top-2 z-20 flex items-center gap-0.5 rounded-md border border-edge bg-ink/95 p-0.5 shadow-lg transition ${selected || dragging ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
          <span className="px-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-moss">{SECTION_MAP[section.type]?.label ?? section.type}</span>
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(event) => event.stopPropagation()}
            className="cursor-grab rounded p-1 text-moss hover:bg-panel hover:text-chalk"
            title="Drag to reorder"
            aria-label="Drag to reorder section"
          >
            <Icon name="drag" size={12} />
          </button>
          <button type="button" onClick={(event) => { event.stopPropagation(); onMove("up"); }} className="rounded p-1 text-moss hover:bg-panel hover:text-chalk" title="Move up" aria-label="Move section up">
            <Icon name="up" size={12} />
          </button>
          <button type="button" onClick={(event) => { event.stopPropagation(); onMove("down"); }} className="rounded p-1 text-moss hover:bg-panel hover:text-chalk" title="Move down" aria-label="Move section down">
            <Icon name="down" size={12} />
          </button>
          <button type="button" onClick={(event) => { event.stopPropagation(); onDuplicate(); }} className="rounded p-1 text-moss hover:bg-panel hover:text-chalk" title="Duplicate" aria-label="Duplicate section">
            <Icon name="copy" size={12} />
          </button>
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); onPatch({ visible: !section.visible }); }}
            className="rounded p-1 text-moss hover:bg-panel hover:text-chalk"
            title={section.visible ? "Hide section" : "Show section"}
            aria-label={section.visible ? "Hide section" : "Show section"}
          >
            <Icon name={section.visible ? "eye" : "lock"} size={12} />
          </button>
          <button type="button" onClick={(event) => { event.stopPropagation(); onOpenInspector(); }} className="rounded p-1 text-volt hover:bg-panel" title="Settings" aria-label="Open section settings">
            <Icon name="settings" size={12} />
          </button>
          <button type="button" onClick={(event) => { event.stopPropagation(); onDelete(); }} className="rounded p-1 text-rose hover:bg-panel" title="Delete" aria-label="Delete section">
            <Icon name="trash" size={12} />
          </button>
        </div>

        {!section.visible ? (
          <div className="absolute left-2 top-2 z-20 rounded bg-ink/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-amber">Hidden</div>
        ) : null}

        <SectionView section={section} ctx={ctx} occurrence={index} top={index === 0} />

        <button
          type="button"
          onClick={(event) => { event.stopPropagation(); onAddAfter(); }}
          className="absolute inset-x-0 -bottom-1 z-10 mx-auto hidden w-fit items-center gap-1 rounded-full border border-volt/40 bg-ink px-2.5 py-0.5 text-[9px] font-bold text-volt shadow group-hover:flex"
        >
          <Icon name="plus" size={10} /> Add section here
        </button>
      </div>
    </div>
  );
}

export function EditorApp({ bootstrap }: { bootstrap: EditorBootstrap }) {
  const router = useRouter();
  const [page, setPage] = useState(bootstrap.page);
  const [sections, setSections] = useState<SectionSnapshot[]>(bootstrap.sections);
  const [selectedId, setSelectedId] = useState<string | null>(bootstrap.sections[0]?.id ?? null);
  const [device, setDevice] = useState<Device>("desktop");
  const [paletteTab, setPaletteTab] = useState<PaletteTab>("sections");
  const [addAt, setAddAt] = useState<{ index?: number } | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<string | null>(bootstrap.page.updatedAt);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const disabledSections = bootstrap.disabledSections ?? [];
  const sectionPlans = useMemo(() => (bootstrap.sectionPlans ?? {}) as SectionPlanMap, [bootstrap.sectionPlans]);
  const lockedSections = useMemo(() => {
    const locked: Record<string, string> = {};
    for (const def of SECTION_DEFS) {
      if (!canUseSection(sectionPlans, bootstrap.tenant.planKey, def.type)) {
        locked[def.type] = PLAN_LABEL[sectionMinPlan(sectionPlans, def.type)];
      }
    }
    return locked;
  }, [sectionPlans, bootstrap.tenant.planKey]);
  const [draggingType, setDraggingType] = useState<SectionType | null>(null);
  const [revisions, setRevisions] = useState<{ id: string; kind: string; label: string; createdAt: string; sectionCount: number }[] | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState<{ field: string | null; label: string } | null>(null);
  const [aiBrief, setAiBrief] = useState("");
  const [aiKind, setAiKind] = useState("hero");
  const [aiResult, setAiResult] = useState<{ kind: string; provider: string; note: string; suggestions: string[]; plan: AiPagePlan | null } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const history = useRef<{ past: SectionSnapshot[][]; future: SectionSnapshot[][] }>({ past: [], future: [] });
  const lastCoalesce = useRef<{ key: string; time: number } | null>(null);
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const selected = useMemo(() => sections.find((section) => section.id === selectedId) ?? null, [sections, selectedId]);

  const ctx: SiteCtx = useMemo(
    () => ({
      tenantName: bootstrap.tenant.name,
      sport: bootstrap.tenant.sport,
      timezone: bootstrap.tenant.timezone,
      data: bootstrap.data,
      branding: bootstrap.branding,
      theme: bootstrap.theme,
      subdomain: bootstrap.tenant.subdomain,
      editable: true,
      selectedId,
      onSelectSection: setSelectedId,
      onText: (sectionId, key, value) => {
        const current = sectionsRef.current.find((section) => section.id === sectionId);
        if (!current || String(current.content[key] ?? "") === value) return;
        patchSection(sectionId, { content: { [key]: value } }, `${sectionId}:${key}`);
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bootstrap, selectedId],
  );

  const commit = useCallback((next: SectionSnapshot[], coalesceKey?: string) => {
    const now = Date.now();
    const canCoalesce = Boolean(coalesceKey && lastCoalesce.current?.key === coalesceKey && now - lastCoalesce.current.time < 700);
    if (!canCoalesce) {
      history.current.past.push(sectionsRef.current);
      if (history.current.past.length > 60) history.current.past.shift();
      history.current.future = [];
    }
    lastCoalesce.current = coalesceKey ? { key: coalesceKey, time: now } : null;
    setSections(next);
    setDirty(true);
    setSaveState("idle");
  }, []);

  const patchSection = useCallback(
    (
      id: string,
      patch: { content?: Record<string, unknown>; design?: Partial<SectionDesign>; responsive?: Partial<SectionResponsive>; name?: string; visible?: boolean },
      coalesceKey?: string,
    ) => {
      const next = sectionsRef.current.map((section) =>
        section.id === id
          ? {
              ...section,
              ...(patch.name !== undefined ? { name: patch.name } : {}),
              ...(patch.visible !== undefined ? { visible: patch.visible } : {}),
              content: patch.content ? ({ ...section.content, ...patch.content } as SectionSnapshot["content"]) : section.content,
              design: patch.design ? { ...section.design, ...patch.design } : section.design,
              responsive: patch.responsive ? { ...section.responsive, ...patch.responsive } : section.responsive,
            }
          : section,
      );
      commit(next, coalesceKey);
    },
    [commit],
  );

  const addSection = useCallback(
    (type: SectionType, atIndex?: number) => {
      if (lockedSections[type]) {
        setToast(`${SECTION_MAP[type].label} is available on the ${lockedSections[type]} plan`);
        return null;
      }
      const current = sectionsRef.current;
      const index = atIndex === undefined || atIndex < 0 ? current.length : Math.min(atIndex, current.length);
      const created = newSection(type, index);
      const next = [...current.slice(0, index), created, ...current.slice(index)].map((section, order) => ({ ...section, sortOrder: order }));
      commit(next);
      setSelectedId(created.id);
      setToast(`${SECTION_MAP[type].label} added`);
      return created;
    },
    [commit, lockedSections],
  );

  const removeSection = useCallback(
    (id: string) => {
      const current = sectionsRef.current;
      const index = current.findIndex((section) => section.id === id);
      const next = current.filter((section) => section.id !== id).map((section, order) => ({ ...section, sortOrder: order }));
      commit(next);
      const neighbour = next[Math.min(index, next.length - 1)];
      setSelectedId(neighbour?.id ?? null);
      setToast("Section deleted");
    },
    [commit],
  );

  const duplicateSection = useCallback(
    (id: string) => {
      const current = sectionsRef.current;
      const index = current.findIndex((section) => section.id === id);
      if (index === -1) return;
      const source = current[index];
      const copy: SectionSnapshot = {
        ...source,
        id: `sec_${crypto.randomUUID()}`,
        name: `${source.name} (copy)`,
        content: { ...source.content },
        design: { ...source.design },
        responsive: { ...source.responsive },
      };
      const next = [...current.slice(0, index + 1), copy, ...current.slice(index + 1)].map((section, order) => ({ ...section, sortOrder: order }));
      commit(next);
      setSelectedId(copy.id);
      setToast("Section duplicated");
    },
    [commit],
  );

  const moveSection = useCallback(
    (id: string, direction: "up" | "down") => {
      const current = sectionsRef.current;
      const index = current.findIndex((section) => section.id === id);
      const target = direction === "up" ? index - 1 : index + 1;
      if (index < 0 || target < 0 || target >= current.length) return;
      const next = arrayMove(current, index, target).map((section, order) => ({ ...section, sortOrder: order }));
      commit(next);
    },
    [commit],
  );

  const undo = useCallback(() => {
    const previous = history.current.past.pop();
    if (!previous) return;
    history.current.future.push(sectionsRef.current);
    setSections(previous);
    setDirty(true);
    setSaveState("idle");
    lastCoalesce.current = null;
  }, []);

  const redo = useCallback(() => {
    const next = history.current.future.pop();
    if (!next) return;
    history.current.past.push(sectionsRef.current);
    setSections(next);
    setDirty(true);
    setSaveState("idle");
    lastCoalesce.current = null;
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    const payload = JSON.stringify({
      sections: sectionsRef.current.map((section, index) => ({
        id: section.id,
        type: section.type,
        name: section.name,
        content: section.content,
        design: section.design,
        responsive: section.responsive,
        visible: section.visible,
        sortOrder: index,
      })),
      title: page.title,
      seo: page.seo,
    });
    setSaveState("saving");
    setError("");
    try {
      const response = await fetch(`/api/pages/${page.id}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      const data = (await response.json()) as { ok?: boolean; savedAt?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save");
      setSavedAt(data.savedAt ?? new Date().toISOString());
      setSaveState("saved");
      const stillSame = JSON.stringify({
        sections: sectionsRef.current.map((section, index) => ({
          id: section.id,
          type: section.type,
          name: section.name,
          content: section.content,
          design: section.design,
          responsive: section.responsive,
          visible: section.visible,
          sortOrder: index,
        })),
        title: page.title,
        seo: page.seo,
      }) === payload;
      if (stillSame) setDirty(false);
      return true;
    } catch (caught) {
      setSaveState("error");
      setError(caught instanceof Error ? caught.message : "Could not save");
      return false;
    }
  }, [page.id, page.seo, page.title]);

  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {
      void save();
    }, 1400);
    return () => clearTimeout(timer);
  }, [sections, page.title, page.seo, dirty, save]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const publish = useCallback(async () => {
    const saved = await save();
    if (!saved) return;
    try {
      const response = await fetch(`/api/pages/${page.id}/publish`, { method: "POST" });
      const data = (await response.json()) as { ok?: boolean; publishedAt?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Publish failed");
      setPage((current) => ({ ...current, status: "published", publishedAt: data.publishedAt ?? new Date().toISOString() }));
      setToast("Website published");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Publish failed");
    }
  }, [page.id, save]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "");
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
        return;
      }
      if (meta && event.key.toLowerCase() === "z" && !typing) {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if ((event.key === "Delete" || event.key === "Backspace") && !typing && selectedId) {
        event.preventDefault();
        removeSection(selectedId);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, removeSection, save, selectedId, undo]);

  function onDragStart(event: DragStartEvent) {
    const data = event.active.data.current as { kind?: string; type?: SectionType } | undefined;
    if (data?.kind === "palette" && data.type) setDraggingType(data.type);
  }

  function onDragEnd(event: DragEndEvent) {
    setDraggingType(null);
    const { active, over } = event;
    if (!over) return;
    const activeData = active.data.current as { kind?: string; type?: SectionType } | undefined;
    const overId = String(over.id);

    if (activeData?.kind === "palette" && activeData.type) {
      let index = sectionsRef.current.length;
      if (overId.startsWith("zone-")) index = Number(overId.slice(5));
      else {
        const overIndex = sectionsRef.current.findIndex((section) => section.id === overId);
        if (overIndex !== -1) index = overIndex;
      }
      addSection(activeData.type, index);
      return;
    }

    const from = sectionsRef.current.findIndex((section) => section.id === active.id);
    if (from === -1) return;
    let to = from;
    if (overId.startsWith("zone-")) to = Math.min(Number(overId.slice(5)), sectionsRef.current.length - 1);
    else to = sectionsRef.current.findIndex((section) => section.id === overId);
    if (to === -1 || to === from) return;
    const next = arrayMove(sectionsRef.current, from, to).map((section, order) => ({ ...section, sortOrder: order }));
    commit(next);
  }

  async function loadRevisions() {
    setRevisions([]);
    try {
      const response = await fetch(`/api/pages/${page.id}/revisions`);
      const data = (await response.json()) as { versions?: { id: string; kind: string; label: string; createdAt: string; sectionCount: number }[] };
      setRevisions(data.versions ?? []);
    } catch {
      setRevisions([]);
    }
  }

  async function restoreVersion(versionId: string) {
    if (!window.confirm("Restore this revision? Current unsaved changes will be replaced.")) return;
    await save();
    const response = await fetch(`/api/pages/${page.id}/revisions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore", versionId }),
    });
    if (response.ok) window.location.reload();
    else setError("Could not restore that revision");
  }

  async function saveRevision() {
    const label = window.prompt("Name this revision", `Revision ${new Date().toLocaleString("en-US")}`);
    if (label === null) return;
    const saved = await save();
    if (!saved) return;
    const response = await fetch(`/api/pages/${page.id}/revisions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revision", label }),
    });
    if (response.ok) {
      setToast("Revision saved");
      void loadRevisions();
    }
  }

  async function applyTemplate(key: string) {
    const response = await fetch(`/api/pages/${page.id}/template`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateKey: key }),
    });
    const data = (await response.json()) as { ok?: boolean; error?: string };
    if (response.ok) window.location.reload();
    else setError(data.error ?? "Could not apply template");
  }

  async function insertReusable(id: string) {
    const source = bootstrap.reusable.find((item) => item.id === id);
    if (!source) return;
    const current = sectionsRef.current;
    const created: SectionSnapshot = {
      id: `sec_${crypto.randomUUID()}`,
      type: source.type,
      name: source.name,
      content: source.content,
      design: { ...source.design } as SectionDesign,
      responsive: { hideDesktop: false, hideTablet: false, hideMobile: false, ...source.responsive },
      visible: true,
      sortOrder: current.length,
    };
    commit([...current, created]);
    setSelectedId(created.id);
    setToast("Reusable section inserted");
  }

  async function saveAsReusable() {
    if (!selected) return;
    await save();
    const response = await fetch(`/api/sections/${selected.id}/reusable`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: selected.name }),
    });
    const data = (await response.json()) as { ok?: boolean; error?: string };
    if (response.ok) {
      setToast("Saved to your section library");
      router.refresh();
    } else setError(data.error ?? "Could not save reusable section");
  }

  async function runAi() {
    if (!aiOpen) return;
    setAiBusy(true);
    setAiResult(null);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: aiKind,
          brief: aiBrief || selected?.name || "",
          field: aiOpen.field ?? undefined,
          fieldLabel: aiOpen.label || undefined,
          current: aiOpen.field ? String(selected?.content[aiOpen.field] ?? "") : undefined,
          existing: sectionsRef.current.map((section) => section.type),
        }),
      });
      const data = (await response.json()) as {
        suggestions?: string[];
        provider?: string;
        note?: string;
        plan?: AiPagePlan | null;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "AI request failed");
      setAiResult({
        kind: aiKind,
        suggestions: data.suggestions ?? [],
        provider: data.provider ?? "local",
        note: data.note ?? "",
        plan: data.plan ?? null,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "AI request failed");
    } finally {
      setAiBusy(false);
    }
  }

  function applyText(value: string) {
    if (!selected || !aiOpen?.field) {
      setToast("Pick a content field in the inspector first");
      return;
    }
    patchSection(selected.id, { content: { [aiOpen.field]: value } });
    setAiOpen(null);
    setAiResult(null);
    setToast("Suggestion applied — review it on the canvas");
  }

  function applySeo(value: string) {
    const lines = value.split(/\n+/).map((line) => line.trim()).filter(Boolean);
    const title = (lines[0] ?? value).slice(0, 70);
    const description = (lines.slice(1).join(" ") || value).slice(0, 180);
    setPage((current) => ({ ...current, seo: { ...current.seo, title, description } }));
    setDirty(true);
    setAiOpen(null);
    setAiResult(null);
    setToast("SEO title and description updated");
  }

  function sectionFromText(value: string) {
    const lower = value.toLowerCase();
    let best: { type: SectionType; at: number } | null = null;
    for (const def of SECTION_DEFS) {
      for (const candidate of [def.label.toLowerCase().split(" / ")[0], def.type]) {
        const at = lower.indexOf(candidate);
        if (at === -1) continue;
        if (!best || at < best.at) best = { type: def.type, at };
        break;
      }
    }
    return best?.type ?? null;
  }

  function applySectionIdea(value: string) {
    const type = sectionFromText(value);
    if (!type) {
      setToast("No matching section — add one from the palette");
      return;
    }
    if (lockedSections[type]) {
      setToast(`${SECTION_MAP[type].label} is available on the ${lockedSections[type]} plan`);
      return;
    }
    addSection(type);
    setAiOpen(null);
    setAiResult(null);
  }

  function insertPlan(plan: AiPagePlan) {
    const current = sectionsRef.current;
    const created: SectionSnapshot[] = [];
    for (const draft of plan.sections) {
      const type = draft.type as SectionType;
      if (!SECTION_MAP[type] || lockedSections[type] || disabledSections.includes(type)) continue;
      const base = newSection(type, current.length + created.length);
      const known = new Set(SECTION_MAP[type].fields.map((field) => field.key));
      const content = Object.fromEntries(
        Object.entries(draft.content ?? {}).filter(([key, value]) => known.has(key) && typeof value === "string" && value.trim()),
      );
      created.push({ ...base, content: { ...base.content, ...content } });
    }
    if (!created.length) {
      setToast("The AI draft only used sections outside your plan");
      return;
    }
    commit([...current, ...created].map((section, order) => ({ ...section, sortOrder: order })));
    setSelectedId(created[0].id);
    if (plan.seoTitle || plan.seoDescription) {
      setPage((currentPage) => ({
        ...currentPage,
        seo: {
          ...currentPage.seo,
          title: plan.seoTitle || currentPage.seo.title,
          description: plan.seoDescription || currentPage.seo.description,
        },
      }));
      setDirty(true);
    }
    setAiOpen(null);
    setAiResult(null);
    setToast(`${created.length} AI sections added — undo with Ctrl+Z`);
  }

  function applySuggestion(value: string) {
    const kind = aiResult?.kind ?? aiKind;
    if (kind === "seo") applySeo(value);
    else if (kind === "section-ideas") applySectionIdea(value);
    else applyText(value);
  }

  const deviceWidth = DEVICES.find((item) => item.key === device)?.width ?? 1240;
  const canUndo = history.current.past.length > 0;
  const canRedo = history.current.future.length > 0;

  const dynamicOptions = useMemo(() => {
    const teams = bootstrap.data.teams.map((team) => ({ value: team.id, label: team.name }));
    const divisions = Array.from(new Set(bootstrap.data.standings.map((row) => row.division))).filter(Boolean).map((division) => ({ value: division, label: division }));
    const competitions = Array.from(new Set(bootstrap.data.games.map((game) => game.competition))).filter(Boolean).map((competition) => ({ value: competition, label: competition }));
    return { teamId: [{ value: "all", label: "All" }, ...teams], division: [{ value: "all", label: "All" }, ...divisions], competition: [{ value: "all", label: "All" }, ...competitions], tier: [] as { value: string; label: string }[] };
  }, [bootstrap.data]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-ink text-chalk">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-edge bg-ink-2 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/dashboard" className="rounded p-1.5 text-moss transition hover:text-chalk" aria-label="Back to dashboard">
            <Icon name="arrow" size={15} className="rotate-180" />
          </Link>
          <span className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded bg-volt text-[11px] text-ink">C</span>
          <div className="min-w-0">
            <select
              value={page.id}
              onChange={(event) => {
                if (dirty && !window.confirm("You have unsaved changes. Leave this page?")) return;
                router.push(`/editor/${event.target.value}`);
              }}
              aria-label="Switch page"
              className="max-w-[210px] truncate rounded border border-transparent bg-transparent py-0.5 text-[12.5px] font-semibold text-chalk hover:border-edge focus:border-volt/50 focus:outline-none"
            >
              {bootstrap.pages.map((item) => (
                <option key={item.id} value={item.id} className="bg-ink">
                  {item.title}{item.isHome ? " (home)" : ""}
                </option>
              ))}
            </select>
            <p className="flex items-center gap-1.5 text-[9px] text-moss">
              <span className={`h-1.5 w-1.5 rounded-full ${page.status === "published" ? "bg-mint" : "bg-amber"}`} />
              {page.status === "published" ? `Published ${page.publishedAt ? formatDate(page.publishedAt, bootstrap.tenant.timezone) : ""}` : "Draft"} · {bootstrap.tenant.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-edge bg-ink p-0.5">
          {DEVICES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setDevice(item.key)}
              title={item.label}
              aria-label={`${item.label} preview`}
              aria-pressed={device === item.key}
              className={`rounded p-1.5 transition ${device === item.key ? "bg-panel text-volt" : "text-moss hover:text-chalk"}`}
            >
              <Icon name={item.icon} size={14} />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={undo} disabled={!canUndo} title="Undo (⌘Z)" aria-label="Undo" className="rounded border border-edge p-1.5 text-moss transition hover:text-chalk disabled:opacity-30">
            <Icon name="undo" size={13} />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} title="Redo (⇧⌘Z)" aria-label="Redo" className="rounded border border-edge p-1.5 text-moss transition hover:text-chalk disabled:opacity-30">
            <Icon name="redo" size={13} />
          </button>

          <span className={`hidden items-center gap-1 text-[10px] sm:flex ${saveState === "error" ? "text-rose" : saveState === "saving" ? "text-amber" : dirty ? "text-moss" : "text-mint"}`}>
            {saveState === "saving" ? "Saving…" : saveState === "error" ? "Save failed" : dirty ? "Unsaved" : `Saved ${savedAt ? new Date(savedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : ""}`}
          </span>

          {bootstrap.tenant.canUseAi ? (
            <button
              type="button"
              onClick={() => {
                setAiKind("page-plan");
                setAiBrief("");
                setAiResult(null);
                setAiOpen({ field: null, label: "" });
              }}
              className={`${buttonGhost} !px-2 !py-1.5 !text-[11px]`}
              title="AI assistant"
            >
              <Icon name="spark" size={12} /> <span className="hidden md:inline">AI</span>
            </button>
          ) : null}
          <button type="button" onClick={() => setSettingsOpen(true)} className={`${buttonGhost} !px-2 !py-1.5 !text-[11px]`} title="Page settings">
            <Icon name="settings" size={12} />
          </button>
          <button
            type="button"
            onClick={() => {
              setRevisions(null);
              void loadRevisions();
            }}
            className={`${buttonGhost} !px-2 !py-1.5 !text-[11px]`}
            title="Revisions"
          >
            <Icon name="history" size={12} /> <span className="hidden md:inline">Revisions</span>
          </button>
          <a href={`/preview/${page.id}`} target="_blank" rel="noreferrer" className={`${buttonGhost} !px-2 !py-1.5 !text-[11px]`} title="Preview in a new tab">
            <Icon name="eye" size={12} /> <span className="hidden md:inline">Preview</span>
          </a>
          <button type="button" onClick={() => void publish()} className={`${buttonPrimary} !px-3 !py-1.5 !text-[11px]`}>
            <Icon name="publish" size={12} /> {page.status === "published" ? "Update" : "Publish"}
          </button>
        </div>
      </header>

      {error ? (
        <div className="flex items-center justify-between gap-3 border-b border-rose/30 bg-rose/10 px-3 py-1.5 text-[11px] text-rose">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} className="font-semibold">Dismiss</button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <div className="hidden h-full w-[226px] shrink-0 sm:block">
          <Palette
            tab={paletteTab}
            onTabChange={setPaletteTab}
            onAdd={(type) => {
              if (disabledSections.includes(type)) {
                setToast("This section is disabled by the platform");
                return;
              }
              if (lockedSections[type]) {
                setToast(`${SECTION_MAP[type].label} is available on the ${lockedSections[type]} plan`);
                return;
              }
              addSection(type);
            }}
            onLocked={(label, plan) => setToast(`${label} is available on the ${plan} plan — upgrade to add it`)}
            lockedSections={lockedSections}
            onInsertReusable={(id) => void insertReusable(id)}
            onApplyTemplate={(key) => void applyTemplate(key)}
            pages={bootstrap.pages}
            currentPageId={page.id}
            media={bootstrap.media}
            reusable={bootstrap.reusable}
            templates={bootstrap.templates}
            uploadReturnTo={`/editor/${page.id}`}
            theme={bootstrap.theme}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col bg-[#05070a]">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDraggingType(null)}>
            <div className="thin-scroll min-h-0 flex-1 overflow-auto p-3">
              <div className="mx-auto transition-[width] duration-200" style={{ width: `${deviceWidth}px`, maxWidth: "100%" }}>
                <div className="overflow-hidden rounded-lg border border-edge shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
                  <div
                    className="site"
                    style={{ ...themeVars(bootstrap.theme), pointerEvents: "auto" }}
                    onClickCapture={(event) => {
                      const anchor = (event.target as HTMLElement).closest("a");
                      if (anchor) event.preventDefault();
                    }}
                  >
                    <SiteHeader ctx={ctx} nav={bootstrap.nav} basePath="" planKey={bootstrap.tenant.planKey} />
                    <div className="editor-canvas">
                      <SortableContext items={sections.map((section) => section.id)} strategy={verticalListSortingStrategy}>
                        <DropZone index={0} dragging={Boolean(draggingType)} />
                        {sections.map((section, index) => (
                          <div key={section.id}>
                            <SortableSection
                              section={section}
                              index={index}
                              selected={section.id === selectedId}
                              dragging={Boolean(draggingType)}
                              ctx={ctx}
                              onSelect={() => setSelectedId(section.id)}
                              onPatch={(patch, coalesceKey) => patchSection(section.id, patch, coalesceKey)}
                              onDuplicate={() => duplicateSection(section.id)}
                              onDelete={() => removeSection(section.id)}
                              onMove={(direction) => moveSection(section.id, direction)}
                              onAddAfter={() => setAddAt({ index: index + 1 })}
                              onSaveReusable={() => {
                                setSelectedId(section.id);
                                void saveAsReusable();
                              }}
                              onOpenInspector={() => setSelectedId(section.id)}
                            />
                            <DropZone index={index + 1} dragging={Boolean(draggingType)} />
                          </div>
                        ))}
                      </SortableContext>
                    </div>
                    <SiteFooter ctx={ctx} nav={bootstrap.nav} basePath="" footer={{ about: bootstrap.branding.tagline, copyright: "" }} whiteLabel />
                  </div>
                </div>

                <div className="mx-auto mt-3 flex w-full max-w-[520px] items-center justify-between gap-2 rounded-lg border border-dashed border-edge bg-ink-2 px-3 py-2">
                  <span className="text-[10px] text-moss">{sections.length} sections · {sections.filter((section) => !section.visible).length} hidden</span>
                  <button type="button" onClick={() => setAddAt({})} className="flex items-center gap-1 rounded bg-volt px-2.5 py-1 text-[10px] font-bold text-ink">
                    <Icon name="plus" size={11} /> Add section
                  </button>
                </div>
              </div>
            </div>

            <DragOverlay dropAnimation={null}>
              {draggingType ? (
                <div className="flex items-center gap-2 rounded-md border border-volt/60 bg-ink px-3 py-2 text-[11px] font-semibold text-volt shadow-xl">
                  <Icon name="drag" size={12} /> {SECTION_MAP[draggingType].label}
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>

        <div className="hidden h-full lg:block">
          <Inspector
            section={selected}
            theme={bootstrap.theme}
            media={bootstrap.media}
            dynamicOptions={dynamicOptions}
            canUseAi={bootstrap.tenant.canUseAi}
            onChange={(patch) => selected && patchSection(selected.id, patch, patch.content ? `${selected.id}:${Object.keys(patch.content)[0]}` : undefined)}
            onDelete={() => selected && removeSection(selected.id)}
            onDuplicate={() => selected && duplicateSection(selected.id)}
            onMove={(direction) => selected && moveSection(selected.id, direction)}
            onSaveReusable={() => void saveAsReusable()}
            onAddAfter={() => {
              if (!selected) return;
              const index = sections.findIndex((section) => section.id === selected.id);
              setAddAt({ index: index + 1 });
            }}
            onAi={(field, fieldLabel) => {
              setAiKind("rewrite");
              setAiBrief("");
              setAiResult(null);
              setAiOpen({ field, label: fieldLabel });
            }}
          />
        </div>
      </div>

      {addAt ? (
        <AddSectionDialog
          onClose={() => setAddAt(null)}
          locked={lockedSections}
          onLocked={(label, plan) => {
            setToast(`${label} is available on the ${plan} plan — upgrade to add it`);
          }}
          allowed={disabledSections.length ? (SECTION_DEFS.filter((def) => !disabledSections.includes(def.type)).map((def) => def.type)) : undefined}
          onPick={(type) => {
            if (disabledSections.includes(type)) {
              setToast("This section is disabled by the platform");
              setAddAt(null);
              return;
            }
            if (lockedSections[type]) {
              setToast(`${SECTION_MAP[type].label} is available on the ${lockedSections[type]} plan`);
              setAddAt(null);
              return;
            }
            addSection(type, addAt.index);
            setAddAt(null);
          }}
        />
      ) : null}

      {toast ? (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[90] -translate-x-1/2 rounded-md border border-volt/40 bg-ink px-3 py-1.5 text-[11px] font-semibold text-volt shadow-xl">
          {toast}
        </div>
      ) : null}

      {settingsOpen ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="Page settings">
          <div className="w-full max-w-[460px] rounded-xl border border-edge bg-ink-2 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold">Page settings</h2>
              <button type="button" onClick={() => setSettingsOpen(false)} className="text-[11px] text-moss hover:text-chalk">Close</button>
            </div>
            <label className="mt-3 block">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss">Page title</span>
              <input className={`${inputClass} mt-1`} value={page.title} onChange={(event) => { setPage((current) => ({ ...current, title: event.target.value })); setDirty(true); }} />
            </label>
            <label className="mt-3 block">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss">SEO title</span>
              <input
                className={`${inputClass} mt-1`}
                value={page.seo.title}
                onChange={(event) => { setPage((current) => ({ ...current, seo: { ...current.seo, title: event.target.value } })); setDirty(true); }}
              />
            </label>
            <label className="mt-3 block">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss">Meta description</span>
              <textarea
                rows={3}
                className={`${inputClass} mt-1 resize-none`}
                value={page.seo.description}
                onChange={(event) => { setPage((current) => ({ ...current, seo: { ...current.seo, description: event.target.value } })); setDirty(true); }}
              />
            </label>
            <label className="mt-3 flex items-center justify-between rounded-md border border-edge px-3 py-2">
              <span className="text-[11.5px]">Hide from search engines</span>
              <input type="checkbox" checked={page.seo.noindex} onChange={(event) => { setPage((current) => ({ ...current, seo: { ...current.seo, noindex: event.target.checked } })); setDirty(true); }} className="accent-volt" />
            </label>
            <div className="mt-4 flex items-center justify-between text-[10px] text-moss">
              <span>Slug: /{page.slug}</span>
              <Link href="/dashboard/pages" className="font-semibold text-volt">Manage pages & URL</Link>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className={buttonGhost} onClick={() => setSettingsOpen(false)}>Done</button>
              <button type="button" className={buttonPrimary} onClick={async () => { setSettingsOpen(false); await save(); setToast("Page settings saved"); }}>
                Save settings
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {revisions ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="Revisions">
          <div className="w-full max-w-[560px] rounded-xl border border-edge bg-ink-2 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[13px] font-semibold">Revisions</h2>
                <p className="text-[10px] text-moss">Autosave keeps drafts; named revisions and publish snapshots live here.</p>
              </div>
              <button type="button" onClick={() => setRevisions(null)} className="text-[11px] text-moss hover:text-chalk">Close</button>
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" className={buttonPrimary} onClick={() => void saveRevision()}>Save current as revision</button>
            </div>
            <div className="thin-scroll mt-3 max-h-[46vh] space-y-1.5 overflow-y-auto">
              {revisions.length === 0 ? <p className="py-6 text-center text-[11px] text-moss">No revisions yet.</p> : null}
              {revisions.map((version) => (
                <div key={version.id} className="flex items-center justify-between gap-2 rounded-md border border-edge bg-ink px-2.5 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-medium text-chalk">{version.label || "Revision"}</p>
                    <p className="text-[9.5px] text-moss">{version.kind} · {formatDate(version.createdAt, bootstrap.tenant.timezone)} · {version.sectionCount} sections</p>
                  </div>
                  <button type="button" onClick={() => void restoreVersion(version.id)} className="shrink-0 rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Restore</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {aiOpen ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="AI assistant">
          <div className="w-full max-w-[620px] rounded-xl border border-edge bg-ink-2 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-1.5 text-[13px] font-semibold"><Icon name="spark" size={14} className="text-volt" /> AI assistant</h2>
                <p className="text-[10px] text-moss">
                  {aiOpen.field ? (
                    <>Drafting <span className="font-semibold text-chalk">{aiOpen.label || aiOpen.field}</span> on the selected section.</>
                  ) : (
                    "Drafting for the whole page. Nothing changes until you apply it."
                  )}
                </p>
              </div>
              <button type="button" onClick={() => { setAiOpen(null); setAiResult(null); }} className="text-[11px] text-moss hover:text-chalk">Close</button>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-[150px_1fr]">
              <select className={`${inputClass} !py-2`} value={aiKind} onChange={(event) => setAiKind(event.target.value)} aria-label="AI task">
                <option value="page-plan">Whole page draft</option>
                <option value="hero">Hero headline</option>
                <option value="copy">Section copy</option>
                <option value="seo">SEO title & description</option>
                <option value="faq">FAQ content</option>
                <option value="rewrite">Rewrite text</option>
                <option value="section-ideas">Section suggestions</option>
              </select>
              <input
                className={inputClass}
                value={aiBrief}
                onChange={(event) => setAiBrief(event.target.value)}
                placeholder={aiKind === "page-plan" ? "Brief: who the club serves, tone, what to emphasise" : "Brief: audience, tone, what to say"}
              />
            </div>
            {!aiOpen.field && aiKind !== "page-plan" && aiKind !== "seo" && aiKind !== "section-ideas" ? (
              <p className="mt-1.5 rounded border border-amber/40 bg-amber/10 px-2 py-1 text-[9.5px] text-amber">
                Pick a content field in the inspector to apply text, or use SEO or a whole page draft.
              </p>
            ) : null}
            <button type="button" onClick={() => void runAi()} disabled={aiBusy} className={`${buttonPrimary} mt-2`}>
              {aiBusy ? "Generating…" : aiKind === "page-plan" ? "Draft the page" : "Generate three options"}
            </button>
            {aiResult ? (
              <div className="mt-3 space-y-2">
                <p className="text-[9.5px] text-moss">{aiResult.note}</p>
                {aiResult.plan ? (
                  <div className="rounded-md border border-edge bg-ink p-2.5">
                    <p className="text-[11.5px] font-semibold text-chalk">{aiResult.plan.title || "Draft page"}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-moss">{aiResult.plan.seoDescription}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {aiResult.plan.sections.map((draft) => (
                        <span key={draft.type} className="rounded border border-volt/40 bg-volt/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-volt">
                          {SECTION_MAP[draft.type]?.label ?? draft.type}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (aiResult.plan) insertPlan(aiResult.plan);
                      }}
                      className="mt-2 rounded bg-volt px-2 py-1 text-[10px] font-bold text-ink"
                    >
                      Add {aiResult.plan.sections.length} sections to this page
                    </button>
                    <p className="mt-1 text-[9px] text-moss">Appended below your current sections. Undo with Ctrl+Z.</p>
                  </div>
                ) : (
                  aiResult.suggestions.map((suggestion, index) => (
                    <div key={index} className="rounded-md border border-edge bg-ink p-2.5">
                      <p className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-chalk">{suggestion}</p>
                      <button type="button" onClick={() => applySuggestion(suggestion)} className="mt-2 rounded bg-volt px-2 py-1 text-[10px] font-bold text-ink">
                        {aiResult.kind === "seo" ? "Use as SEO" : aiResult.kind === "section-ideas" ? "Add this section" : "Use this"}
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

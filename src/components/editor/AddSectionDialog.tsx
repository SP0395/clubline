"use client";

import { useMemo, useState } from "react";
import { SECTION_CATEGORIES, SECTION_DEFS } from "@/lib/sections/catalog";
import type { SectionType } from "@/lib/types";
import { Icon } from "@/components/Icon";

export function AddSectionDialog({
  onClose,
  onPick,
  onLocked,
  allowed,
  locked = {},
}: {
  onClose: () => void;
  onPick: (type: SectionType) => void;
  onLocked?: (label: string, plan: string) => void;
  allowed?: SectionType[];
  locked?: Record<string, string>;
}) {
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const defs = useMemo(() => {
    const list = allowed?.length ? SECTION_DEFS.filter((def) => allowed.includes(def.type)) : SECTION_DEFS;
    return list.filter((def) => {
      const inCategory = category === "All" || def.category === category;
      const matches = !query || `${def.label} ${def.summary} ${def.type}`.toLowerCase().includes(query.toLowerCase());
      return inCategory && matches;
    });
  }, [category, query, allowed]);

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-ink/80 p-4 py-10" role="dialog" aria-modal="true" aria-label="Add section">
      <div className="w-full max-w-[880px] rounded-xl border border-edge bg-ink-2 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge px-4 py-3">
          <div>
            <h2 className="text-[13px] font-semibold text-chalk">Add a section</h2>
            <p className="text-[11px] text-moss">Pick a layout to insert into this page.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded border border-edge px-2 py-1 text-[11px] text-moss hover:text-chalk">
            Close
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-edge px-4 py-2.5">
          {["All", ...SECTION_CATEGORIES].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                category === item ? "border-volt/50 bg-volt/10 text-volt" : "border-edge text-moss hover:text-chalk"
              }`}
            >
              {item}
            </button>
          ))}
          <div className="relative ml-auto">
            <Icon name="search" size={13} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-moss" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search sections"
              className="w-[190px] rounded-md border border-edge bg-ink py-1.5 pl-7 pr-2 text-[12px] text-chalk outline-none focus:border-volt/50"
            />
          </div>
        </div>

        <div className="grid max-h-[62vh] gap-2 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-3">
          {defs.map((def) => {
            const lockedPlan = locked[def.type];
            return (
              <button
                key={def.type}
                type="button"
                onClick={() => (lockedPlan ? onLocked?.(def.label, lockedPlan) : onPick(def.type))}
                title={lockedPlan ? `${def.label} is available on the ${lockedPlan} plan` : `Add ${def.label}`}
                className={`group flex items-start gap-3 rounded-lg border border-edge bg-ink p-3 text-left transition ${
                  lockedPlan ? "opacity-70 hover:border-amber/50" : "hover:border-volt/50 hover:bg-volt/[0.04]"
                }`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-edge bg-panel text-[15px] ${lockedPlan ? "text-moss" : "text-volt"}`}>{lockedPlan ? "🔒" : def.icon}</span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-semibold text-chalk">{def.label}</span>
                    {lockedPlan ? <span className="rounded-full border border-amber/40 px-1.5 text-[8.5px] font-bold uppercase text-amber">{lockedPlan}+</span> : null}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-relaxed text-moss">{def.summary}</span>
                  <span className="mt-1.5 block text-[9px] uppercase tracking-[0.1em] text-moss/60">{def.category}</span>
                </span>
                <Icon name={lockedPlan ? "lock" : "plus"} size={14} className="ml-auto shrink-0 text-moss transition group-hover:text-volt" />
              </button>
            );
          })}
          {defs.length === 0 ? <p className="col-span-full py-6 text-center text-[12px] text-moss">No sections match that search.</p> : null}
        </div>
      </div>
    </div>
  );
}

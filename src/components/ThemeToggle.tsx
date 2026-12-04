"use client";

import { useEffect, useState } from "react";

type Mode = "dark" | "light";

/**
 * Two-option colour switch.
 *
 * `scope="app"` flips the platform chrome (landing, admin, dashboard) by setting
 * `data-theme` on <html>; `scope="site"` flips a rendered template preview by
 * setting `data-site-mode`. Both persist the choice in localStorage.
 */
const STORAGE: Record<string, string> = { app: "clubline-theme", site: "clubline-site-theme" };
const DATASET: Record<string, "theme" | "siteMode"> = { app: "theme", site: "siteMode" };

const OPTIONS: { mode: Mode; label: string; glyph: string }[] = [
  { mode: "light", label: "Light", glyph: "☀" },
  { mode: "dark", label: "Dark", glyph: "☾" },
];

export function ThemeToggle({ scope = "app", className = "" }: { scope?: "app" | "site"; className?: string }) {
  const [mode, setMode] = useState<Mode>("dark");
  const key = DATASET[scope];

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE[scope]);
    } catch {
      stored = null;
    }
    const current = document.documentElement.dataset[key];
    const next: Mode = stored === "light" || stored === "dark" ? stored : current === "light" ? "light" : "dark";
    setMode(next);
    document.documentElement.dataset[key] = next;
  }, [key, scope]);

  // A site preview theme must not leak into other pages once it unmounts.
  useEffect(() => {
    if (scope !== "site") return;
    return () => {
      delete document.documentElement.dataset.siteMode;
    };
  }, [scope]);

  function apply(next: Mode) {
    setMode(next);
    document.documentElement.dataset[key] = next;
    try {
      localStorage.setItem(STORAGE[scope], next);
    } catch {
      // Private mode / blocked storage: the choice still applies for this page.
    }
  }

  return (
    <div
      role="group"
      aria-label={scope === "site" ? "Template colour theme" : "Colour theme"}
      className={`inline-flex items-center rounded-full border border-edge bg-panel/40 p-0.5 ${className}`}
    >
      {OPTIONS.map((option) => {
        const active = mode === option.mode;
        return (
          <button
            key={option.mode}
            type="button"
            onClick={() => apply(option.mode)}
            aria-pressed={active}
            title={`${option.label} theme`}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] transition ${
              active ? "bg-volt text-ink" : "text-moss hover:text-chalk"
            }`}
          >
            <span aria-hidden className="text-[11px] leading-none">{option.glyph}</span>
            <span className="hidden sm:inline">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

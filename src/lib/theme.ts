import type { CSSProperties } from "react";
import type { Theme, ThemeFont } from "@/lib/types";

export const FONT_STACKS: Record<ThemeFont, string> = {
  display: '"Arial Black", "Archivo Black", "Helvetica Neue", Impact, sans-serif',
  condensed: '"Oswald", "Arial Narrow", "Helvetica Neue", Impact, sans-serif',
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", "Iowan Old Style", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
};

function channel(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function luminance(hex: string): number {
  const [r, g, b] = channel(hex).map((value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

export function onColor(hex: string): string {
  return contrastRatio(hex, "#ffffff") >= contrastRatio(hex, "#0b0d0c") ? "#ffffff" : "#0b0d0c";
}

export function mix(hex: string, target: string, amount: number): string {
  const a = channel(hex);
  const b = channel(target);
  const out = a.map((value, index) => Math.round(value + (b[index] - value) * amount));
  return `#${out.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * A light counterpart to any template theme, derived automatically so a
 * template never has to ship two palettes. Text, muted text and the button
 * (primary) colour are re-derived with contrast checks, which is what makes
 * labels and buttons readable after the switch.
 */
export function lightPalette(theme: Theme) {
  const bg = mix(theme.bg, "#ffffff", 0.95);
  const surface = mix(theme.bg, "#ffffff", 0.99);
  const text = mix(theme.text, "#0a0d09", 0.9);
  const muted = mix(text, bg, 0.38);
  const line = mix(bg, text, 0.16);
  const primary = contrastRatio(theme.primary, "#ffffff") < 3 ? mix(theme.primary, "#000000", 0.45) : theme.primary;
  const accent = contrastRatio(theme.accent, "#ffffff") < 3 ? mix(theme.accent, "#000000", 0.4) : theme.accent;
  return {
    bg,
    surface,
    text,
    muted,
    line,
    primary,
    accent,
    onPrimary: onColor(primary),
    onAccent: onColor(accent),
  };
}

export function themeVars(theme: Theme): CSSProperties {
  const light = lightPalette(theme);
  return {
    // Light-mode counterparts, switched on by `data-site-mode="light"` in globals.css.
    "--light-bg": light.bg,
    "--light-surface": light.surface,
    "--light-text": light.text,
    "--light-muted": light.muted,
    "--light-line": light.line,
    "--light-primary": light.primary,
    "--light-accent": light.accent,
    "--light-on-primary": light.onPrimary,
    "--light-on-accent": light.onAccent,
    "--primary": theme.primary,
    "--accent": theme.accent,
    "--bg": theme.bg,
    "--surface": theme.surface,
    "--text": theme.text,
    "--muted": theme.muted,
    "--line": theme.line,
    "--radius": `${theme.radius}px`,
    "--radius-sm": `${Math.max(2, Math.round(theme.radius * 0.5))}px`,
    "--space": String(theme.spacing),
    "--on-primary": onColor(theme.primary),
    "--on-accent": onColor(theme.accent),
    "--site-font": FONT_STACKS[theme.font] ?? FONT_STACKS.sans,
    "--site-heading-font": FONT_STACKS[theme.headingFont] ?? FONT_STACKS.display,
    "--heading-transform": theme.uppercaseHeadings ? "uppercase" : "none",
  } as CSSProperties;
}

export function readableText(theme: Theme, background: Theme["bg"]): string {
  return contrastRatio(theme.text, background) > 3 ? theme.text : onColor(background);
}

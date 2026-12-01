import Link from "next/link";
import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-md border border-edge bg-ink px-3 py-2 text-[13px] text-chalk placeholder:text-moss/50 outline-none transition focus:border-volt/60 disabled:opacity-50";

export const buttonPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-volt px-3.5 py-2 text-[13px] font-bold text-ink transition hover:brightness-105 disabled:opacity-50";
export const buttonGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-edge bg-panel/40 px-3.5 py-2 text-[13px] font-semibold text-moss transition hover:border-moss/60 hover:text-chalk";
export const buttonDanger =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-rose/40 px-3 py-2 text-[12px] font-semibold text-rose transition hover:bg-rose/10";

export function Card({
  title,
  subtitle,
  actions,
  children,
  className = "",
  padded = true,
}: {
  title?: ReactNode;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={`rounded-xl border border-edge bg-ink-2 ${className}`}>
      {title || actions ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-edge px-4 py-3">
          <div>
            <h2 className="text-[13px] font-semibold text-chalk">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[11px] text-moss">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={padded ? "p-4" : ""}>{children}</div>
    </section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="eyebrow text-volt">{eyebrow}</p> : null}
        <h1 className="font-display mt-1.5 text-2xl leading-none text-chalk sm:text-[30px]">{title}</h1>
        {description ? <p className="mt-2 max-w-[680px] text-[13px] leading-relaxed text-moss">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

type Tone = "neutral" | "live" | "warn" | "danger" | "info" | "muted";

const tones: Record<Tone, string> = {
  neutral: "border-edge bg-panel/60 text-moss",
  live: "border-mint/40 bg-mint/10 text-mint",
  warn: "border-amber/40 bg-amber/10 text-amber",
  danger: "border-rose/40 bg-rose/10 text-rose",
  info: "border-sky/40 bg-sky/10 text-sky",
  muted: "border-edge-soft bg-ink text-moss/70",
};

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: Tone;
  href?: string;
}) {
  const body = (
    <div className="rounded-xl border border-edge bg-ink-2 p-4 transition hover:border-moss/40">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">{label}</p>
      <p className={`font-display mt-2 text-[26px] leading-none ${tone === "live" ? "text-volt" : tone === "danger" ? "text-rose" : "text-chalk"}`}>
        {value}
      </p>
      {hint ? <p className="mt-2 text-[11px] text-moss">{hint}</p> : null}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-edge bg-panel/20 px-6 py-10 text-center">
      {icon ? <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-edge bg-ink text-moss">{icon}</div> : null}
      <h3 className="text-sm font-semibold text-chalk">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-[420px] text-[12px] leading-relaxed text-moss">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-moss">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? <span className="mt-1 block text-[10px] leading-relaxed text-moss/70">{hint}</span> : null}
    </label>
  );
}

export function SectionRow({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge/70 py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-chalk">{title}</p>
        {meta ? <p className="mt-0.5 text-[11px] text-moss">{meta}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">{children}</div>
    </div>
  );
}

export function TableShell({ head, children, minWidth = 640 }: { head: string[]; children: ReactNode; minWidth?: number }) {
  return (
    <div className="thin-scroll overflow-x-auto">
      <table className="w-full border-collapse" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-edge">
            {head.map((cell) => (
              <th key={cell} className="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-moss">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Bar({ value, max = 100, tone = "volt" }: { value: number; max?: number; tone?: "volt" | "mint" | "rose" | "sky" }) {
  const width = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  const colors = { volt: "bg-volt", mint: "bg-mint", rose: "bg-rose", sky: "bg-sky" };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-edge">
      <div className={`h-full rounded-full ${colors[tone]}`} style={{ width: `${width}%` }} />
    </div>
  );
}

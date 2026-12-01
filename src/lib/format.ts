const DEFAULT_TZ = "America/Chicago";

export function formatDate(iso: string, timeZone = DEFAULT_TZ): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { timeZone, month: "long", day: "numeric", year: "numeric" });
}

export function formatShortDate(iso: string, timeZone = DEFAULT_TZ): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { timeZone, month: "short", day: "numeric" });
}

export function formatWeekday(iso: string, timeZone = DEFAULT_TZ): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { timeZone, weekday: "short", month: "short", day: "numeric" });
}

export function formatTime(iso: string, timeZone = DEFAULT_TZ): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
}

export function formatDateTime(iso: string, timeZone = DEFAULT_TZ): string {
  if (!iso) return "";
  return `${formatWeekday(iso, timeZone)} · ${formatTime(iso, timeZone)}`;
}

export function toDateTimeInput(iso: string | null | undefined, timeZone = DEFAULT_TZ): string {
  if (!iso) return "";
  const date = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour") === "24" ? "00" : get("hour")}:${get("minute")}`;
}

export function fromDateTimeInput(value: string): string {
  if (!value) return new Date().toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatShortDate(iso);
}

export function money(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function scoreline(scoreFor: number | null, scoreAgainst: number | null): string {
  return `${scoreFor ?? 0}–${scoreAgainst ?? 0}`;
}

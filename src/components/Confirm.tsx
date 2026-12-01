"use client";

import { useState } from "react";

export function Confirm({
  message,
  className,
  children,
  title,
  confirmLabel = "Confirm",
}: {
  message: string;
  className?: string;
  children: React.ReactNode;
  title?: string;
  confirmLabel?: string;
}) {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <button type="button" title={title ?? message} className={className} onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  }

  return (
    <span role="group" aria-label={message} className="inline-flex flex-wrap items-center gap-1">
      <button type="submit" title={message} className={className}>
        {confirmLabel}
      </button>
      <button
        type="button"
        className="rounded border border-edge px-2 py-1 text-[10px] text-moss transition hover:text-chalk"
        onClick={() => setArmed(false)}
      >
        Cancel
      </button>
    </span>
  );
}

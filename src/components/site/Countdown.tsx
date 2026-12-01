"use client";

import { useEffect, useState } from "react";

/** Live countdown used by the kickoff widget. Renders placeholders until mounted so SSR stays stable. */
export function CountdownTimer({ target }: { target: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const at = new Date(target).getTime();
    if (!Number.isFinite(at)) return;
    const tick = () => setRemaining(Math.max(0, at - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  if (remaining === null) {
    return (
      <div className="mx-auto mt-5 flex max-w-[520px] justify-center gap-2" aria-hidden>
        {["--", "--", "--", "--"].map((value, index) => (
          <div key={index} className="min-w-[64px] rounded-[var(--radius)] border px-3 py-2" style={{ borderColor: "var(--line)" }}>
            <p className="text-[1.4rem] font-black leading-none" style={{ fontFamily: "var(--site-heading-font)" }}>{value}</p>
          </div>
        ))}
      </div>
    );
  }

  const seconds = Math.floor(remaining / 1000);
  const parts = [
    { value: Math.floor(seconds / 86400), label: "days" },
    { value: Math.floor((seconds % 86400) / 3600), label: "hours" },
    { value: Math.floor((seconds % 3600) / 60), label: "min" },
    { value: seconds % 60, label: "sec" },
  ];

  if (remaining === 0) {
    return <p className="mt-4 text-[1rem] font-bold" style={{ color: "var(--primary)" }}>Matchday is here.</p>;
  }

  return (
    <div className="mx-auto mt-5 flex max-w-[520px] justify-center gap-2" role="timer" aria-live="off">
      {parts.map((part) => (
        <div key={part.label} className="min-w-[64px] rounded-[var(--radius)] border px-3 py-2" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
          <p className="text-[1.4rem] font-black leading-none" style={{ fontFamily: "var(--site-heading-font)" }}>{String(part.value).padStart(2, "0")}</p>
          <p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--muted)" }}>{part.label}</p>
        </div>
      ))}
    </div>
  );
}

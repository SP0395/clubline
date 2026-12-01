"use client";

import { useEffect } from "react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-ink px-5">
      <div className="max-w-[440px] rounded-2xl border border-edge bg-ink-2 p-7 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-rose">Something broke</p>
        <h1 className="mt-2 text-lg font-semibold text-chalk">That page could not be loaded</h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-moss">
          The error was logged. Try again — if it keeps happening, open a support ticket and include the reference below.
        </p>
        {error.digest ? <p className="mt-2 font-mono text-[10.5px] text-moss/70">ref {error.digest}</p> : null}
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" onClick={reset} className="rounded-md bg-volt px-4 py-2 text-[12px] font-bold text-ink">
            Try again
          </button>
          <a href="/dashboard" className="rounded-md border border-edge px-4 py-2 text-[12px] font-semibold text-moss hover:text-chalk">
            Back to dashboard
          </a>
        </div>
      </div>
    </div>
  );
}

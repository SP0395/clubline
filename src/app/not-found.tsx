import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5">
      <div className="max-w-[440px] rounded-2xl border border-edge bg-ink-2 p-7 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-moss">404</p>
        <h1 className="mt-2 text-lg font-semibold text-chalk">We could not find that page</h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-moss">
          The link may be out of date, or the page has not been published yet.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/" className="rounded-md bg-volt px-4 py-2 text-[12px] font-bold text-ink">
            Go home
          </Link>
          <Link href="/dashboard" className="rounded-md border border-edge px-4 py-2 text-[12px] font-semibold text-moss hover:text-chalk">
            Open dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

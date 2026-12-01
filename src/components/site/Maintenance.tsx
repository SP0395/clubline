export function Maintenance({ name, message }: { name: string; message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0d0c] px-6 text-center">
      <div className="max-w-[520px]">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#c6ff3d]">{name}</p>
        <h1 className="mt-3 font-display text-3xl text-white">Scheduled maintenance</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#9aa59c]">{message}</p>
        <p className="mt-6 text-[11px] text-[#6f7a70]">This site will be back online shortly.</p>
      </div>
    </main>
  );
}

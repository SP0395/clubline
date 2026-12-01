import { Card } from "@/components/ui";

export function UploadForm({ returnTo, title = "Media library", hint }: { returnTo: string; title?: string; hint?: string }) {
  return (
    <Card title={title} subtitle={hint ?? "JPG, PNG, WebP, GIF, AVIF, MP4 or WebM up to 20 MB. Files are private to your organization."}>
      <form action="/api/upload" method="post" encType="multipart/form-data" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="returnTo" value={returnTo} />
        <label className="min-w-0 flex-1">
          <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss">File</span>
          <input
            type="file"
            name="file"
            required
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm"
            className="mt-1 w-full rounded-md border border-edge bg-ink px-2 py-1.5 text-[11px] text-moss file:mr-2 file:rounded file:border-0 file:bg-panel file:px-2 file:py-1 file:text-[10px] file:text-chalk"
          />
        </label>
        <button type="submit" className="rounded-md bg-volt px-3 py-2 text-[11px] font-bold text-ink">Upload</button>
      </form>
    </Card>
  );
}

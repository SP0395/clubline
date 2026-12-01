"use client";

import { useRef, useState } from "react";
import { inputClass } from "@/components/ui";

/**
 * Image URL input with a file picker. The uploaded file goes to /api/upload and the
 * returned URL is written straight into the field, so nobody has to copy a URL around.
 */
export function ImageField({
  name,
  defaultValue = "",
  placeholder = "/uploads/… or https://",
  required,
  className = inputClass,
  onChange,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  onChange?: (url: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function update(next: string) {
    setValue(next);
    onChange?.(next);
  }

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/upload", {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
      });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        setError(data.error ?? "Upload failed. Try a JPG, PNG, WebP or GIF under 20 MB.");
      } else {
        update(data.url);
      }
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const preview = value.startsWith("/") || /^https?:\/\//i.test(value);

  return (
    <div>
      <div className="flex gap-1.5">
        <input
          name={name}
          value={value}
          onChange={(event) => update(event.target.value)}
          placeholder={placeholder}
          required={required}
          className={className}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="shrink-0 rounded-md border border-edge bg-panel/40 px-2.5 py-2 text-[11px] font-semibold text-moss transition hover:border-volt/40 hover:text-chalk disabled:opacity-50"
        >
          {busy ? "Uploading…" : "Upload"}
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {error ? <p role="alert" className="mt-1 text-[10.5px] text-rose">{error}</p> : null}
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="mt-1.5 h-12 w-auto max-w-[160px] rounded border border-edge bg-ink object-contain" />
      ) : null}
    </div>
  );
}

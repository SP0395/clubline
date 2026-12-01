import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  mp4: "video/mp4",
  webm: "video/webm",
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const relative = segments.join("/");
  // Prevent path traversal
  if (relative.includes("..") || relative.startsWith("/")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const isVercel = !!process.env.VERCEL;
  const baseDir = isVercel ? "/tmp/uploads" : path.join(process.cwd(), "public", "uploads");
  const filePath = path.join(baseDir, relative);

  try {
    const data = await fs.readFile(filePath);
    const ext = relative.split(".").pop()?.toLowerCase() ?? "";
    const contentType = MIME[ext] ?? "application/octet-stream";
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}

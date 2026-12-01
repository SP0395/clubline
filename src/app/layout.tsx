import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Clubline — sports websites that run themselves",
    template: "%s | Clubline",
  },
  description:
    "The multi-tenant website platform for sports clubs, academies, leagues and tournaments. Drag-and-drop editor, live schedules and results, templates and a full platform admin console.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07090c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

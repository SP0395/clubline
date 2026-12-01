import { EntityScreen } from "@/components/dashboard/EntityScreen";
import { UploadForm } from "@/components/dashboard/UploadForm";

export const metadata = { title: "Gallery — Clubline" };

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string; error?: string; uploaded?: string }> }) {
  return (
    <EntityScreen entity="gallery" searchParams={searchParams}>
      <UploadForm returnTo="/dashboard/gallery" title="Upload a photo" hint="Upload first, then paste the file URL into the photo form (or copy it from My Website)." />
    </EntityScreen>
  );
}

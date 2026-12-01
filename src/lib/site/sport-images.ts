/**
 * Sport-based banner artwork. Used when a hero section has no image of its own,
 * so every template (and every new site) opens with art that matches the sport
 * instead of an empty banner.
 */

const IMAGES: { match: string[]; image: string }[] = [
  { match: ["swim", "pool", "aquatic"], image: "/images/hero-swimming.jpg" },
  { match: ["golf", "pga"], image: "/images/hero-golf.jpg" },
  { match: ["track", "field", "athletics", "running", "cross country"], image: "/images/hero-track.jpg" },
  { match: ["basketball", "hoops"], image: "/images/hero-basketball.jpg" },
  { match: ["football", "gridiron"], image: "/images/hero-football.jpg" },
  { match: ["baseball", "softball", "little league"], image: "/images/hero-baseball.jpg" },
  { match: ["hockey", "ice", "skating"], image: "/images/hero-hockey.jpg" },
  { match: ["tennis", "pickleball", "racket", "racquet"], image: "/images/hero-tennis.jpg" },
  { match: ["volleyball"], image: "/images/hero-volleyball.jpg" },
  { match: ["training", "performance", "fitness", "strength", "gym"], image: "/images/hero-training.jpg" },
  { match: ["soccer", "futbol", "association football"], image: "/images/hero-action.jpg" },
];

const FALLBACK = "/images/hero-stadium.jpg";

export function sportBannerImage(sport: string | undefined | null): string {
  const value = String(sport ?? "").toLowerCase();
  if (!value) return FALLBACK;
  for (const entry of IMAGES) {
    if (entry.match.some((needle) => value.includes(needle))) return entry.image;
  }
  return FALLBACK;
}

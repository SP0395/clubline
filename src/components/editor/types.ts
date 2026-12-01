import type { SectionSnapshot } from "@/lib/services/site";
import type { Branding, NavItem, SectionType, Theme } from "@/lib/types";
import type { SiteSportsData } from "@/lib/site/data";
import type { SectionDesign, SectionResponsive } from "@/lib/types";

export interface EditorPageInfo {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "private";
  isHome: boolean;
  seo: { title: string; description: string; ogImage: string; noindex: boolean };
  updatedAt: string;
  publishedAt: string | null;
}

export interface EditorMedia {
  id: string;
  name: string;
  url: string;
  mime: string;
}

export interface ReusableSection {
  id: string;
  name: string;
  type: SectionType;
  content: Record<string, string | number | boolean>;
  design: Partial<SectionDesign>;
  responsive?: Partial<SectionResponsive>;
}

export interface EditorTemplate {
  key: string;
  name: string;
  sport: string;
  tier: "free" | "premium";
  category: string;
  pages: number;
  theme: Theme;
}

export interface EditorBootstrap {
  disabledSections?: string[];
  /** Minimum plan required per section type, resolved from platform settings. */
  sectionPlans?: Record<string, string>;
  page: EditorPageInfo;
  sections: SectionSnapshot[];
  theme: Theme;
  branding: Branding;
  nav: NavItem[];
  data: SiteSportsData;
  pages: { id: string; title: string; isHome: boolean; status: string }[];
  media: EditorMedia[];
  reusable: ReusableSection[];
  templates: EditorTemplate[];
  tenant: {
    name: string;
    sport: string;
    timezone: string;
    planKey: string;
    planName: string;
    canUseAi: boolean;
    subdomain: string;
    customDomain: string | null;
    siteStatus: string;
  };
}

export type Device = "desktop" | "tablet" | "mobile";

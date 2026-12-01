// Shared domain types for Clubline — a multi-tenant sports website platform.

export type UserRole = "super_admin" | "client";
export type TenantRole = "owner" | "admin" | "editor";
export type TenantStatus = "active" | "suspended" | "deactivated";
export type PageStatus = "draft" | "published" | "private";
export type DomainStatus = "pending" | "verified" | "failed";
export type PlanKey = "starter" | "growth" | "pro" | "enterprise";

export type ThemeFont = "display" | "sans" | "serif" | "condensed" | "mono";

export interface Theme {
  primary: string;
  accent: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  line: string;
  font: ThemeFont;
  headingFont: ThemeFont;
  radius: number;
  spacing: number;
  uppercaseHeadings: boolean;
}

export type SectionType =
  | "hero"
  | "ticker"
  | "scoreboard"
  | "stats"
  | "about"
  | "programs"
  | "teams"
  | "players"
  | "coaches"
  | "schedule"
  | "results"
  | "standings"
  | "bracket"
  | "events"
  | "news"
  | "gallery"
  | "video"
  | "sponsors"
  | "pricing"
  | "testimonial"
  | "registration"
  | "faq"
  | "contact"
  | "cta"
  | "features"
  | "timeline"
  | "comparison"
  | "steps"
  | "hours"
  | "countdown"
  | "announcement"
  | "map";

export type SectionContent = Record<string, string | number | boolean>;

export interface SectionDesign {
  background: "theme" | "surface" | "primary" | "accent" | "image" | "dark" | "light";
  bgImage: string;
  overlay: number;
  padTop: number;
  padBottom: number;
  padX: number;
  maxWidth: number;
  align: "left" | "center";
  radius: number;
  shadow: "none" | "sm" | "md" | "lg";
  border: boolean;
  variant: string;
  columns: number;
  fontScale: number;
  textColor: string;
}

export interface SectionResponsive {
  hideDesktop: boolean;
  hideTablet: boolean;
  hideMobile: boolean;
}

export interface Section {
  id: string;
  pageId: string;
  tenantId: string;
  type: SectionType;
  name: string;
  content: SectionContent;
  design: SectionDesign;
  responsive: SectionResponsive;
  visible: boolean;
  sortOrder: number;
  reusable: boolean;
}

export interface Seo {
  title: string;
  description: string;
  ogImage: string;
  noindex: boolean;
}

export interface PageRow {
  id: string;
  websiteId: string;
  tenantId: string;
  title: string;
  slug: string;
  status: PageStatus;
  isHome: boolean;
  sortOrder: number;
  seo: Seo;
  parentId: string | null;
  navLabel: string;
  showInNav: boolean;
  templateKey: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  children?: { id: string; label: string; href: string }[];
}

export interface Branding {
  logoText: string;
  logoUrl: string;
  faviconUrl: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  social: { platform: string; url: string }[];
  primaryCta: { label: string; href: string };
}

export interface WebsiteSettings {
  theme: Theme;
  nav: NavItem[];
  footer: { about: string; copyright: string };
  branding: Branding;
  analytics: { provider: string; id: string };
  integrations?: { metaPixel: string; searchConsole: string };
}

export interface TenantRow {
  id: string;
  name: string;
  slug: string;
  sport: string;
  status: TenantStatus;
  planKey: PlanKey;
  timezone: string;
  season: string;
  createdAt: string;
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  status: "active" | "disabled";
  createdAt: string;
  lastLoginAt: string | null;
}

export interface MembershipRow {
  id: string;
  tenantId: string;
  userId: string;
  role: TenantRole;
  createdAt: string;
}

export interface WebsiteRow {
  id: string;
  tenantId: string;
  name: string;
  subdomain: string;
  customDomain: string | null;
  domainStatus: DomainStatus;
  settings: WebsiteSettings;
  status: "draft" | "live";
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeamRow {
  id: string;
  tenantId: string;
  name: string;
  ageGroup: string;
  gender: string;
  coach: string;
  logoUrl: string;
  sortOrder: number;
}

export interface PlayerRow {
  id: string;
  tenantId: string;
  teamId: string;
  name: string;
  position: string;
  number: number;
  height: string;
  hometown: string;
  bio: string;
  photoUrl: string;
  stats: string;
}

export interface CoachRow {
  id: string;
  tenantId: string;
  name: string;
  role: string;
  license: string;
  email: string;
  bio: string;
  photoUrl: string;
}

export interface GameRow {
  id: string;
  tenantId: string;
  teamId: string;
  opponent: string;
  competition: string;
  venue: string;
  home: boolean;
  startsAt: string;
  status: "scheduled" | "final" | "live";
  scoreFor: number | null;
  scoreAgainst: number | null;
  notes: string;
  round: string;
}

export interface StandingRow {
  id: string;
  tenantId: string;
  team: string;
  division: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  pointsFor: number;
  pointsAgainst: number;
  points: number;
}

export interface EventRow {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  startsAt: string;
  location: string;
  price: string;
  imageUrl: string;
}

export interface NewsRow {
  id: string;
  tenantId: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  author: string;
  publishedAt: string;
  imageUrl: string;
  status: "draft" | "published";
}

export interface SponsorRow {
  id: string;
  tenantId: string;
  name: string;
  tier: string;
  url: string;
  logoUrl: string;
}

export interface ProgramRow {
  id: string;
  tenantId: string;
  name: string;
  ages: string;
  season: string;
  price: string;
  description: string;
  schedule: string;
}

export interface GalleryRow {
  id: string;
  tenantId: string;
  title: string;
  url: string;
  caption: string;
  sortOrder: number;
}

export interface FormRow {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  fields: string;
  active: boolean;
  submissions: number;
}

export interface SubmissionRow {
  id: string;
  tenantId: string;
  formId: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  createdAt: string;
  status: "new" | "contacted" | "archived";
}

export interface MediaRow {
  id: string;
  tenantId: string;
  name: string;
  url: string;
  mime: string;
  size: number;
  width: number;
  height: number;
  createdAt: string;
}

export interface TemplateRow {
  id: string;
  key: string;
  name: string;
  sport: string;
  category: string;
  tier: "free" | "premium";
  featured: boolean;
  description: string;
  theme: Theme;
  pages: TemplatePage[];
  version: number;
  installs: number;
  status: "draft" | "published";
  tenantId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TemplatePage {
  title: string;
  slug: string;
  isHome: boolean;
  seo: Seo;
  sections: { type: SectionType; name?: string; content?: SectionContent; design?: Partial<SectionDesign> }[];
}

export interface DomainRow {
  id: string;
  tenantId: string;
  websiteId: string;
  domain: string;
  status: DomainStatus;
  verificationToken: string;
  createdAt: string;
  verifiedAt: string | null;
}

export interface SubscriptionRow {
  id: string;
  tenantId: string;
  planKey: PlanKey;
  status: "trialing" | "active" | "past_due" | "canceled";
  seats: number;
  storageLimitMb: number;
  pageLimit: number;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  stripeCustomerId: string | null;
  paymentBrand: string;
  paymentLast4: string;
  createdAt: string;
}

export interface InvoiceRow {
  id: string;
  tenantId: string;
  number: string;
  amountCents: number;
  status: "paid" | "open" | "failed" | "void";
  planKey: PlanKey;
  description: string;
  issuedAt: string;
  paidAt: string | null;
}

export interface AuditRow {
  id: string;
  tenantId: string | null;
  actorId: string | null;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  ip: string;
  createdAt: string;
}

export interface TicketRow {
  id: string;
  tenantId: string;
  userId: string | null;
  subject: string;
  message: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "pending" | "resolved";
  reply: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessageRow {
  id: string;
  ticketId: string;
  tenantId: string;
  authorRole: "client" | "support";
  authorName: string;
  body: string;
  createdAt: string;
}

export interface NotificationRow {
  id: string;
  tenantId: string | null;
  title: string;
  body: string;
  kind: string;
  read: boolean;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

import { all, one, run } from "@/lib/db";
import { rid } from "@/lib/ids";
import type {
  AuditRow,
  CoachRow,
  DomainRow,
  EventRow,
  FormRow,
  GalleryRow,
  GameRow,
  InvoiceRow,
  MediaRow,
  MembershipRow,
  NewsRow,
  NotificationRow,
  PageRow,
  PlayerRow,
  ProgramRow,
  Section,
  SponsorRow,
  TicketMessageRow,
  StandingRow,
  SubmissionRow,
  SubscriptionRow,
  TeamRow,
  TemplateRow,
  TenantRow,
  TicketRow,
  UserRow,
  WebsiteRow,
} from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Generic table mapping with an explicit column allowlist             */
/* ------------------------------------------------------------------ */

interface TableMeta {
  cols: Record<string, string>;
  json?: string[];
  bool?: string[];
}

const TABLES = {
  tenants: {
    cols: { name: "name", slug: "slug", sport: "sport", status: "status", planKey: "plan_key", timezone: "timezone", season: "season", createdAt: "created_at" },
  },
  users: {
    cols: { email: "email", name: "name", passwordHash: "password_hash", role: "role", status: "status", createdAt: "created_at", lastLoginAt: "last_login_at" },
  },
  memberships: { cols: { tenantId: "tenant_id", userId: "user_id", role: "role", createdAt: "created_at" } },
  websites: {
    cols: {
      tenantId: "tenant_id",
      name: "name",
      subdomain: "subdomain",
      customDomain: "custom_domain",
      domainStatus: "domain_status",
      settings: "settings",
      status: "status",
      publishedAt: "published_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    json: ["settings"],
  },
  pages: {
    cols: {
      websiteId: "website_id",
      tenantId: "tenant_id",
      title: "title",
      slug: "slug",
      status: "status",
      isHome: "is_home",
      sortOrder: "sort_order",
      seo: "seo",
      parentId: "parent_id",
      navLabel: "nav_label",
      showInNav: "show_in_nav",
      templateKey: "template_key",
      createdAt: "created_at",
      updatedAt: "updated_at",
      publishedAt: "published_at",
    },
    json: ["seo"],
    bool: ["isHome", "showInNav"],
  },
  page_versions: {
    cols: {
      pageId: "page_id",
      tenantId: "tenant_id",
      kind: "kind",
      label: "label",
      snapshot: "snapshot",
      createdBy: "created_by",
      createdAt: "created_at",
    },
    json: ["snapshot"],
  },
  sections: {
    cols: {
      pageId: "page_id",
      tenantId: "tenant_id",
      type: "type",
      name: "name",
      content: "content",
      design: "design",
      responsive: "responsive",
      visible: "visible",
      sortOrder: "sort_order",
      reusable: "reusable",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    json: ["content", "design", "responsive"],
    bool: ["visible", "reusable"],
  },
  templates: {
    cols: {
      key: "key",
      name: "name",
      sport: "sport",
      category: "category",
      tier: "tier",
      featured: "featured",
      description: "description",
      theme: "theme",
      pages: "pages",
      version: "version",
      installs: "installs",
      status: "status",
      tenantId: "tenant_id",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    json: ["theme", "pages"],
    bool: ["featured"],
  },
  media: { cols: { tenantId: "tenant_id", name: "name", url: "url", mime: "mime", size: "size", width: "width", height: "height", createdAt: "created_at" } },
  teams: { cols: { tenantId: "tenant_id", name: "name", ageGroup: "age_group", gender: "gender", coach: "coach", logoUrl: "logo_url", sortOrder: "sort_order" } },
  players: {
    cols: { tenantId: "tenant_id", teamId: "team_id", name: "name", position: "position", number: "number", height: "height", hometown: "hometown", bio: "bio", photoUrl: "photo_url", stats: "stats" },
  },
  coaches: { cols: { tenantId: "tenant_id", name: "name", role: "role", license: "license", email: "email", bio: "bio", photoUrl: "photo_url" } },
  games: {
    cols: {
      tenantId: "tenant_id",
      teamId: "team_id",
      opponent: "opponent",
      competition: "competition",
      venue: "venue",
      home: "home",
      startsAt: "starts_at",
      status: "status",
      scoreFor: "score_for",
      scoreAgainst: "score_against",
      notes: "notes",
      round: "round",
    },
    bool: ["home"],
  },
  standings: { cols: { tenantId: "tenant_id", team: "team", division: "division", played: "played", won: "won", drawn: "drawn", lost: "lost", pointsFor: "points_for", pointsAgainst: "points_against", points: "points" } },
  events: { cols: { tenantId: "tenant_id", title: "title", description: "description", startsAt: "starts_at", location: "location", price: "price", imageUrl: "image_url" } },
  news: { cols: { tenantId: "tenant_id", title: "title", slug: "slug", excerpt: "excerpt", body: "body", category: "category", author: "author", publishedAt: "published_at", imageUrl: "image_url", status: "status" } },
  sponsors: { cols: { tenantId: "tenant_id", name: "name", tier: "tier", url: "url", logoUrl: "logo_url" } },
  programs: { cols: { tenantId: "tenant_id", name: "name", ages: "ages", season: "season", price: "price", description: "description", schedule: "schedule" } },
  gallery: { cols: { tenantId: "tenant_id", title: "title", url: "url", caption: "caption", sortOrder: "sort_order" } },
  forms: { cols: { tenantId: "tenant_id", name: "name", description: "description", fields: "fields", active: "active", createdAt: "created_at" }, bool: ["active"] },
  submissions: { cols: { tenantId: "tenant_id", formId: "form_id", name: "name", email: "email", phone: "phone", message: "message", createdAt: "created_at", status: "status" } },
  domains: { cols: { tenantId: "tenant_id", websiteId: "website_id", domain: "domain", status: "status", verificationToken: "verification_token", createdAt: "created_at", verifiedAt: "verified_at" } },
  subscriptions: {
    cols: {
      tenantId: "tenant_id",
      planKey: "plan_key",
      status: "status",
      seats: "seats",
      storageLimitMb: "storage_limit_mb",
      pageLimit: "page_limit",
      currentPeriodEnd: "current_period_end",
      cancelAtPeriodEnd: "cancel_at_period_end",
      stripeCustomerId: "stripe_customer_id",
      paymentBrand: "payment_brand",
      paymentLast4: "payment_last4",
      createdAt: "created_at",
    },
    bool: ["cancelAtPeriodEnd"],
  },
  invoices: { cols: { tenantId: "tenant_id", number: "number", amountCents: "amount_cents", status: "status", planKey: "plan_key", description: "description", issuedAt: "issued_at", paidAt: "paid_at" } },
  audit_logs: { cols: { tenantId: "tenant_id", actorId: "actor_id", actorEmail: "actor_email", action: "action", target: "target", detail: "detail", ip: "ip", createdAt: "created_at" } },
  tickets: { cols: { tenantId: "tenant_id", userId: "user_id", subject: "subject", message: "message", priority: "priority", status: "status", reply: "reply", createdAt: "created_at", updatedAt: "updated_at" } },
  ticket_messages: { cols: { ticketId: "ticket_id", tenantId: "tenant_id", authorRole: "author_role", authorName: "author_name", body: "body", createdAt: "created_at" } },
  notifications: { cols: { tenantId: "tenant_id", title: "title", body: "body", kind: "kind", read: "read", createdAt: "created_at" }, bool: ["read"] },
  site_views: { cols: { tenantId: "tenant_id", pageId: "page_id", path: "path", referrer: "referrer", createdAt: "created_at" } },
  platform_settings: { cols: { key: "key", value: "value", updatedAt: "updated_at" }, json: ["value"] },
} satisfies Record<string, TableMeta>;

export type TableName = keyof typeof TABLES;
const PREFIX: Record<string, string> = { tenants: "ten", users: "usr", memberships: "mem", websites: "web", pages: "pag", page_versions: "ver", sections: "sec", templates: "tpl", media: "med", teams: "tm", players: "pl", coaches: "co", games: "gm", standings: "std", events: "ev", news: "nw", sponsors: "sp", programs: "prg", gallery: "gal", forms: "frm", submissions: "sub", domains: "dom", subscriptions: "subscription", invoices: "inv", audit_logs: "audit", tickets: "tkt", ticket_messages: "tmsg", notifications: "ntf", site_views: "view" };

function encode(meta: TableMeta, key: string, value: unknown): unknown {
  if (value === undefined) return null;
  if (meta.json?.includes(key)) return JSON.stringify(value);
  if (meta.bool?.includes(key)) return value ? 1 : 0;
  return value as never;
}

export function insertRecord(table: TableName, data: Record<string, unknown>): string {
  const meta = TABLES[table] as TableMeta;
  const id = (data.id as string) || rid(PREFIX[table] ?? "id");
  const entries = Object.entries(data).filter(([key]) => key !== "id" && key in meta.cols);
  // platform_settings is keyed by its setting name rather than a generated id.
  const keyed = table === "platform_settings";
  const columns = [...(keyed ? [] : ["id"]), ...entries.map(([key]) => meta.cols[key])];
  const values = [...(keyed ? [] : [id]), ...entries.map(([key, value]) => encode(meta, key, value))];
  run(
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
    values,
  );
  return id;
}

export function updateRecord(table: TableName, id: string, data: Record<string, unknown>): void {
  const meta = TABLES[table] as TableMeta;
  const entries = Object.entries(data).filter(([key]) => key in meta.cols);
  if (!entries.length) return;
  const assignments = entries.map(([key]) => `${meta.cols[key]} = ?`);
  run(`UPDATE ${table} SET ${assignments.join(", ")} WHERE id = ?`, [
    ...entries.map(([key, value]) => encode(meta, key, value)),
    id,
  ]);
}

export function deleteRecord(table: TableName, id: string, tenantId?: string): void {
  const meta = TABLES[table] as TableMeta;
  const scoped = tenantId && "tenantId" in meta.cols;
  run(`DELETE FROM ${table} WHERE id = ?${scoped ? " AND tenant_id = ?" : ""}`, scoped ? [id, tenantId] : [id]);
}

/* ------------------------------------------------------------------ */
/* Row mappers                                                         */
/* ------------------------------------------------------------------ */

type Raw = Record<string, unknown>;
const s = (v: unknown, fallback = "") => (v === null || v === undefined ? fallback : String(v));
const n = (v: unknown, fallback = 0) => (v === null || v === undefined ? fallback : Number(v));
const b = (v: unknown) => n(v) === 1;
const j = <T>(v: unknown, fallback: T): T => {
  try {
    return typeof v === "string" ? (JSON.parse(v) as T) : ((v as T) ?? fallback);
  } catch {
    return fallback;
  }
};

export const mapTenant = (r: Raw): TenantRow => ({
  id: s(r.id),
  name: s(r.name),
  slug: s(r.slug),
  sport: s(r.sport, "Soccer"),
  status: s(r.status, "active") as TenantRow["status"],
  planKey: s(r.plan_key, "starter") as TenantRow["planKey"],
  timezone: s(r.timezone, "America/Chicago"),
  season: s(r.season, "2026"),
  createdAt: s(r.created_at),
});

export const mapUser = (r: Raw): UserRow => ({
  id: s(r.id),
  email: s(r.email),
  name: s(r.name),
  passwordHash: s(r.password_hash),
  role: s(r.role, "client") as UserRow["role"],
  status: s(r.status, "active") as UserRow["status"],
  createdAt: s(r.created_at),
  lastLoginAt: r.last_login_at ? s(r.last_login_at) : null,
});

export const mapMembership = (r: Raw): MembershipRow => ({
  id: s(r.id),
  tenantId: s(r.tenant_id),
  userId: s(r.user_id),
  role: s(r.role, "owner") as MembershipRow["role"],
  createdAt: s(r.created_at),
});

export const mapWebsite = (r: Raw): WebsiteRow => ({
  id: s(r.id),
  tenantId: s(r.tenant_id),
  name: s(r.name),
  subdomain: s(r.subdomain),
  customDomain: r.custom_domain ? s(r.custom_domain) : null,
  domainStatus: s(r.domain_status, "pending") as WebsiteRow["domainStatus"],
  settings: j(r.settings, {} as WebsiteRow["settings"]),
  status: s(r.status, "draft") as WebsiteRow["status"],
  publishedAt: r.published_at ? s(r.published_at) : null,
  createdAt: s(r.created_at),
  updatedAt: s(r.updated_at),
});

export const mapPage = (r: Raw): PageRow => ({
  id: s(r.id),
  websiteId: s(r.website_id),
  tenantId: s(r.tenant_id),
  title: s(r.title),
  slug: s(r.slug),
  status: s(r.status, "draft") as PageRow["status"],
  isHome: b(r.is_home),
  sortOrder: n(r.sort_order),
  seo: j(r.seo, { title: "", description: "", ogImage: "", noindex: false }),
  parentId: r.parent_id ? s(r.parent_id) : null,
  navLabel: s(r.nav_label),
  showInNav: b(r.show_in_nav),
  templateKey: s(r.template_key),
  createdAt: s(r.created_at),
  updatedAt: s(r.updated_at),
  publishedAt: r.published_at ? s(r.published_at) : null,
});

export const mapSection = (r: Raw): Section => ({
  id: s(r.id),
  pageId: s(r.page_id),
  tenantId: s(r.tenant_id),
  type: s(r.type) as Section["type"],
  name: s(r.name),
  content: j(r.content, {}),
  design: j(r.design, {} as Section["design"]),
  responsive: j(r.responsive, { hideDesktop: false, hideTablet: false, hideMobile: false }),
  visible: b(r.visible),
  sortOrder: n(r.sort_order),
  reusable: b(r.reusable),
});

export const mapTemplate = (r: Raw): TemplateRow => ({
  id: s(r.id),
  key: s(r.key),
  name: s(r.name),
  sport: s(r.sport),
  category: s(r.category),
  tier: s(r.tier, "free") as TemplateRow["tier"],
  featured: b(r.featured),
  description: s(r.description),
  theme: j(r.theme, {} as TemplateRow["theme"]),
  pages: j(r.pages, []),
  version: n(r.version, 1),
  installs: n(r.installs),
  status: s(r.status, "published") as TemplateRow["status"],
  tenantId: r.tenant_id ? s(r.tenant_id) : null,
  createdAt: s(r.created_at),
  updatedAt: s(r.updated_at),
});

const mapTeam = (r: Raw): TeamRow => ({ id: s(r.id), tenantId: s(r.tenant_id), name: s(r.name), ageGroup: s(r.age_group), gender: s(r.gender), coach: s(r.coach), logoUrl: s(r.logo_url), sortOrder: n(r.sort_order) });
const mapPlayer = (r: Raw): PlayerRow => ({ id: s(r.id), tenantId: s(r.tenant_id), teamId: s(r.team_id), name: s(r.name), position: s(r.position), number: n(r.number), height: s(r.height), hometown: s(r.hometown), bio: s(r.bio), photoUrl: s(r.photo_url), stats: s(r.stats) });
const mapCoach = (r: Raw): CoachRow => ({ id: s(r.id), tenantId: s(r.tenant_id), name: s(r.name), role: s(r.role), license: s(r.license), email: s(r.email), bio: s(r.bio), photoUrl: s(r.photo_url) });
const mapGame = (r: Raw): GameRow => ({ id: s(r.id), tenantId: s(r.tenant_id), teamId: s(r.team_id), opponent: s(r.opponent), competition: s(r.competition), venue: s(r.venue), home: b(r.home), startsAt: s(r.starts_at), status: s(r.status, "scheduled") as GameRow["status"], scoreFor: r.score_for === null ? null : n(r.score_for), scoreAgainst: r.score_against === null ? null : n(r.score_against), notes: s(r.notes), round: s(r.round) });
const mapStanding = (r: Raw): StandingRow => ({ id: s(r.id), tenantId: s(r.tenant_id), team: s(r.team), division: s(r.division), played: n(r.played), won: n(r.won), drawn: n(r.drawn), lost: n(r.lost), pointsFor: n(r.points_for), pointsAgainst: n(r.points_against), points: n(r.points) });
const mapEvent = (r: Raw): EventRow => ({ id: s(r.id), tenantId: s(r.tenant_id), title: s(r.title), description: s(r.description), startsAt: s(r.starts_at), location: s(r.location), price: s(r.price), imageUrl: s(r.image_url) });
const mapNews = (r: Raw): NewsRow => ({ id: s(r.id), tenantId: s(r.tenant_id), title: s(r.title), slug: s(r.slug), excerpt: s(r.excerpt), body: s(r.body), category: s(r.category), author: s(r.author), publishedAt: s(r.published_at), imageUrl: s(r.image_url), status: s(r.status, "published") as NewsRow["status"] });
const mapSponsor = (r: Raw): SponsorRow => ({ id: s(r.id), tenantId: s(r.tenant_id), name: s(r.name), tier: s(r.tier), url: s(r.url), logoUrl: s(r.logo_url) });
const mapProgram = (r: Raw): ProgramRow => ({ id: s(r.id), tenantId: s(r.tenant_id), name: s(r.name), ages: s(r.ages), season: s(r.season), price: s(r.price), description: s(r.description), schedule: s(r.schedule) });
const mapGallery = (r: Raw): GalleryRow => ({ id: s(r.id), tenantId: s(r.tenant_id), title: s(r.title), url: s(r.url), caption: s(r.caption), sortOrder: n(r.sort_order) });
export const mapForm = (r: Raw): FormRow => ({ id: s(r.id), tenantId: s(r.tenant_id), name: s(r.name), description: s(r.description), fields: s(r.fields), active: b(r.active), submissions: 0 });
const mapSubmission = (r: Raw): SubmissionRow => ({ id: s(r.id), tenantId: s(r.tenant_id), formId: s(r.form_id), name: s(r.name), email: s(r.email), phone: s(r.phone), message: s(r.message), createdAt: s(r.created_at), status: s(r.status, "new") as SubmissionRow["status"] });
const mapMedia = (r: Raw): MediaRow => ({ id: s(r.id), tenantId: s(r.tenant_id), name: s(r.name), url: s(r.url), mime: s(r.mime), size: n(r.size), width: n(r.width), height: n(r.height), createdAt: s(r.created_at) });
const mapDomain = (r: Raw): DomainRow => ({ id: s(r.id), tenantId: s(r.tenant_id), websiteId: s(r.website_id), domain: s(r.domain), status: s(r.status, "pending") as DomainRow["status"], verificationToken: s(r.verification_token), createdAt: s(r.created_at), verifiedAt: r.verified_at ? s(r.verified_at) : null });
export const mapSubscription = (r: Raw): SubscriptionRow => ({ id: s(r.id), tenantId: s(r.tenant_id), planKey: s(r.plan_key) as SubscriptionRow["planKey"], status: s(r.status, "active") as SubscriptionRow["status"], seats: n(r.seats, 1), storageLimitMb: n(r.storage_limit_mb, 1024), pageLimit: n(r.page_limit, 1), currentPeriodEnd: s(r.current_period_end), cancelAtPeriodEnd: b(r.cancel_at_period_end), stripeCustomerId: r.stripe_customer_id ? s(r.stripe_customer_id) : null, paymentBrand: s(r.payment_brand), paymentLast4: s(r.payment_last4), createdAt: s(r.created_at) });
const mapInvoice = (r: Raw): InvoiceRow => ({ id: s(r.id), tenantId: s(r.tenant_id), number: s(r.number), amountCents: n(r.amount_cents), status: s(r.status, "paid") as InvoiceRow["status"], planKey: s(r.plan_key) as InvoiceRow["planKey"], description: s(r.description), issuedAt: s(r.issued_at), paidAt: r.paid_at ? s(r.paid_at) : null });
export const mapAudit = (r: Raw): AuditRow => ({ id: s(r.id), tenantId: r.tenant_id ? s(r.tenant_id) : null, actorId: r.actor_id ? s(r.actor_id) : null, actorEmail: s(r.actor_email), action: s(r.action), target: s(r.target), detail: s(r.detail), ip: s(r.ip), createdAt: s(r.created_at) });
const mapTicket = (r: Raw): TicketRow => ({ id: s(r.id), tenantId: s(r.tenant_id), userId: r.user_id ? s(r.user_id) : null, subject: s(r.subject), message: s(r.message), priority: s(r.priority, "normal") as TicketRow["priority"], status: s(r.status, "open") as TicketRow["status"], reply: s(r.reply), createdAt: s(r.created_at), updatedAt: s(r.updated_at) });
const mapTicketMessage = (r: Raw): TicketMessageRow => ({ id: s(r.id), ticketId: s(r.ticket_id), tenantId: s(r.tenant_id), authorRole: s(r.author_role, "client") as TicketMessageRow["authorRole"], authorName: s(r.author_name), body: s(r.body), createdAt: s(r.created_at) });
const mapNotification = (r: Raw): NotificationRow => ({ id: s(r.id), tenantId: r.tenant_id ? s(r.tenant_id) : null, title: s(r.title), body: s(r.body), kind: s(r.kind, "info"), read: b(r.read), createdAt: s(r.created_at) });

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

export const tenantById = (id: string) => {
  const row = one<Raw>("SELECT * FROM tenants WHERE id = ?", [id]);
  return row ? mapTenant(row) : undefined;
};
export const tenantBySlug = (slug: string) => {
  const row = one<Raw>("SELECT * FROM tenants WHERE slug = ?", [slug]);
  return row ? mapTenant(row) : undefined;
};
export const listTenants = () => all<Raw>("SELECT * FROM tenants ORDER BY created_at DESC").map(mapTenant);

export const userById = (id: string) => {
  const row = one<Raw>("SELECT * FROM users WHERE id = ?", [id]);
  return row ? mapUser(row) : undefined;
};
export const userByEmail = (email: string) => {
  const row = one<Raw>("SELECT * FROM users WHERE lower(email) = lower(?)", [email]);
  return row ? mapUser(row) : undefined;
};
export const listUsers = (role?: string) =>
  (role ? all<Raw>("SELECT * FROM users WHERE role = ? ORDER BY created_at DESC", [role]) : all<Raw>("SELECT * FROM users ORDER BY created_at DESC")).map(mapUser);
export const listMembershipsForUser = (userId: string) =>
  all<Raw>("SELECT * FROM memberships WHERE user_id = ? ORDER BY created_at", [userId]).map(mapMembership);
export const listMembershipsForTenant = (tenantId: string) =>
  all<Raw>("SELECT * FROM memberships WHERE tenant_id = ? ORDER BY created_at", [tenantId]).map(mapMembership);
export const membershipFor = (tenantId: string, userId: string) => {
  const row = one<Raw>("SELECT * FROM memberships WHERE tenant_id = ? AND user_id = ?", [tenantId, userId]);
  return row ? mapMembership(row) : undefined;
};

export const websiteByTenant = (tenantId: string) => {
  const row = one<Raw>("SELECT * FROM websites WHERE tenant_id = ?", [tenantId]);
  return row ? mapWebsite(row) : undefined;
};
export const websiteBySubdomain = (subdomain: string) => {
  const row = one<Raw>("SELECT * FROM websites WHERE lower(subdomain) = lower(?)", [subdomain]);
  return row ? mapWebsite(row) : undefined;
};
export const websiteByDomain = (domain: string) => {
  const row = one<Raw>("SELECT * FROM websites WHERE lower(custom_domain) = lower(?)", [domain]);
  return row ? mapWebsite(row) : undefined;
};
export const websiteById = (id: string) => {
  const row = one<Raw>("SELECT * FROM websites WHERE id = ?", [id]);
  return row ? mapWebsite(row) : undefined;
};
export const listWebsites = () => all<Raw>("SELECT * FROM websites ORDER BY created_at DESC").map(mapWebsite);

export const pagesByWebsite = (websiteId: string) =>
  all<Raw>("SELECT * FROM pages WHERE website_id = ? ORDER BY sort_order, created_at", [websiteId]).map(mapPage);
export const pageById = (id: string) => {
  const row = one<Raw>("SELECT * FROM pages WHERE id = ?", [id]);
  return row ? mapPage(row) : undefined;
};
export const pageBySlug = (websiteId: string, slug: string) => {
  const row = one<Raw>("SELECT * FROM pages WHERE website_id = ? AND slug = ?", [websiteId, slug]);
  return row ? mapPage(row) : undefined;
};
export const homePage = (websiteId: string) => {
  const row = one<Raw>("SELECT * FROM pages WHERE website_id = ? AND is_home = 1", [websiteId]);
  return row ? mapPage(row) : pagesByWebsite(websiteId).find((page) => page.isHome);
};

export const sectionsByPage = (pageId: string) =>
  all<Raw>("SELECT * FROM sections WHERE page_id = ? ORDER BY sort_order", [pageId]).map(mapSection);
export const sectionById = (id: string) => {
  const row = one<Raw>("SELECT * FROM sections WHERE id = ?", [id]);
  return row ? mapSection(row) : undefined;
};
export const listReusableSections = (tenantId: string) =>
  all<Raw>("SELECT * FROM sections WHERE tenant_id = ? AND reusable = 1 ORDER BY updated_at DESC", [tenantId]).map(mapSection);

export const sportsData = (tenantId: string) => {
  const games = all<Raw>("SELECT * FROM games WHERE tenant_id = ? ORDER BY starts_at", [tenantId]).map(mapGame);
  return {
    teams: all<Raw>("SELECT * FROM teams WHERE tenant_id = ? ORDER BY sort_order, name", [tenantId]).map(mapTeam),
    players: all<Raw>("SELECT * FROM players WHERE tenant_id = ? ORDER BY number", [tenantId]).map(mapPlayer),
    coaches: all<Raw>("SELECT * FROM coaches WHERE tenant_id = ? ORDER BY name", [tenantId]).map(mapCoach),
    games,
    standings: all<Raw>("SELECT * FROM standings WHERE tenant_id = ? ORDER BY points DESC, points_for - points_against DESC", [tenantId]).map(mapStanding),
    events: all<Raw>("SELECT * FROM events WHERE tenant_id = ? ORDER BY starts_at", [tenantId]).map(mapEvent),
    news: all<Raw>("SELECT * FROM news WHERE tenant_id = ? ORDER BY published_at DESC", [tenantId]).map(mapNews),
    sponsors: all<Raw>("SELECT * FROM sponsors WHERE tenant_id = ? ORDER BY name", [tenantId]).map(mapSponsor),
    programs: all<Raw>("SELECT * FROM programs WHERE tenant_id = ? ORDER BY name", [tenantId]).map(mapProgram),
    gallery: all<Raw>("SELECT * FROM gallery WHERE tenant_id = ? ORDER BY sort_order, title", [tenantId]).map(mapGallery),
    forms: all<Raw>("SELECT * FROM forms WHERE tenant_id = ? ORDER BY created_at", [tenantId]).map(mapForm),
  };
};

export const mediaForTenant = (tenantId: string) =>
  all<Raw>("SELECT * FROM media WHERE tenant_id = ? ORDER BY created_at DESC", [tenantId]).map(mapMedia);
export const submissionsForTenant = (tenantId: string) =>
  all<Raw>("SELECT * FROM submissions WHERE tenant_id = ? ORDER BY created_at DESC", [tenantId]).map(mapSubmission);
export const domainsForTenant = (tenantId: string) =>
  all<Raw>("SELECT * FROM domains WHERE tenant_id = ? ORDER BY created_at DESC", [tenantId]).map(mapDomain);
export const subscriptionFor = (tenantId: string) => {
  const row = one<Raw>("SELECT * FROM subscriptions WHERE tenant_id = ?", [tenantId]);
  return row ? mapSubscription(row) : undefined;
};
export const invoicesFor = (tenantId: string) =>
  all<Raw>("SELECT * FROM invoices WHERE tenant_id = ? ORDER BY issued_at DESC", [tenantId]).map(mapInvoice);
export const allInvoices = () => all<Raw>("SELECT * FROM invoices ORDER BY issued_at DESC").map(mapInvoice);
export const auditLogs = (limit = 200, tenantId?: string) =>
  (tenantId
    ? all<Raw>("SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT ?", [tenantId, limit])
    : all<Raw>("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?", [limit])
  ).map(mapAudit);
export const ticketsFor = (tenantId?: string) =>
  (tenantId
    ? all<Raw>("SELECT * FROM tickets WHERE tenant_id = ? ORDER BY created_at DESC", [tenantId])
    : all<Raw>("SELECT * FROM tickets ORDER BY created_at DESC")
  ).map(mapTicket);
export const ticketMessagesFor = (ticketId: string) =>
  all<Raw>("SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at ASC", [ticketId]).map(mapTicketMessage);

/** Full conversation for a ticket, including the seeded first message and legacy single reply. */
export function ticketThread(ticket: TicketRow): TicketMessageRow[] {
  const messages = ticketMessagesFor(ticket.id);
  if (messages.length > 0) return messages;
  const thread: TicketMessageRow[] = [
    { id: `${ticket.id}_open`, ticketId: ticket.id, tenantId: ticket.tenantId, authorRole: "client", authorName: "Customer", body: ticket.message, createdAt: ticket.createdAt },
  ];
  if (ticket.reply) {
    thread.push({ id: `${ticket.id}_reply`, ticketId: ticket.id, tenantId: ticket.tenantId, authorRole: "support", authorName: "Clubline support", body: ticket.reply, createdAt: ticket.updatedAt });
  }
  return thread;
}

export const notificationsFor = (tenantId: string | null) =>
  (tenantId === null
    ? all<Raw>("SELECT * FROM notifications WHERE tenant_id IS NULL ORDER BY created_at DESC LIMIT 50")
    : all<Raw>("SELECT * FROM notifications WHERE tenant_id = ? OR tenant_id IS NULL ORDER BY created_at DESC LIMIT 50", [tenantId])
  ).map(mapNotification);
export const listTemplates = () =>
  all<Raw>("SELECT * FROM templates WHERE status = 'published' ORDER BY featured DESC, name").map(mapTemplate);
export const listAllTemplates = () => all<Raw>("SELECT * FROM templates ORDER BY name").map(mapTemplate);
export const templateByKey = (key: string) => {
  const row = one<Raw>("SELECT * FROM templates WHERE key = ?", [key]);
  return row ? mapTemplate(row) : undefined;
};
export const templatesCount = () => one<{ n: number }>("SELECT COUNT(*) AS n FROM templates")?.n ?? 0;
export const mediaCountFor = (tenantId: string) => one<{ n: number }>("SELECT COUNT(*) AS n FROM media WHERE tenant_id = ?", [tenantId])?.n ?? 0;
export const submissionsCount = () => one<{ n: number }>("SELECT COUNT(*) AS n FROM submissions")?.n ?? 0;
export function platformSettings(): Record<string, unknown> {
  const rows = all<{ key: string; value: string }>("SELECT key, value FROM platform_settings");
  const output: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      output[row.key] = JSON.parse(row.value);
    } catch {
      output[row.key] = row.value;
    }
  }
  return output;
}

export function savePlatformSetting(key: string, value: unknown): void {
  const now = new Date().toISOString();
  run(
    "INSERT INTO platform_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    [key, JSON.stringify(value ?? null), now],
  );
}

export const tenantsCount = () => one<{ n: number }>("SELECT COUNT(*) AS n FROM tenants")?.n ?? 0;
export const pagesCount = () => one<{ n: number }>("SELECT COUNT(*) AS n FROM pages")?.n ?? 0;
export const publishedPagesCount = () => one<{ n: number }>("SELECT COUNT(*) AS n FROM pages WHERE status = 'published'")?.n ?? 0;
export const usersCount = () => one<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE role = 'client'")?.n ?? 0;
export const openTicketCount = () => one<{ n: number }>("SELECT COUNT(*) AS n FROM tickets WHERE status = 'open'")?.n ?? 0;

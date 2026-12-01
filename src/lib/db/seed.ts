import { insertRecord, pagesByWebsite, updateRecord, websiteByTenant } from "@/lib/db/repo";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { defaultSettings, installTemplate, publishPage } from "@/lib/services/site";
import { getTemplateSeed, TEMPLATE_SEEDS } from "@/lib/templates/catalog";
import { PLANS } from "@/lib/plans";
import { all, nowIso } from "@/lib/db";
import type { Branding, PlanKey, SectionType, Theme } from "@/lib/types";

const DAY = 864e5;
const now = Date.now();

/**
 * The platform super admin is created from the SUPER_ADMIN_* environment
 * variables so a deployment never has to ship a known password in the repo.
 * Serverless hosts start with an empty database on every cold start, so the
 * account is reconciled on each boot by `ensureSuperAdmin()`.
 */
export function superAdminConfig(): { email: string; password: string; name: string } {
  return {
    email: (process.env.SUPER_ADMIN_EMAIL ?? "").trim().toLowerCase() || "admin@clubline.app",
    password: process.env.SUPER_ADMIN_PASSWORD || "Admin123!",
    name: (process.env.SUPER_ADMIN_NAME ?? "").trim() || "Avery Cole",
  };
}

/** Creates the configured super admin if missing, and keeps it active. */
export function ensureSuperAdmin(): void {
  const { email, password, name } = superAdminConfig();
  const existing = all<{ id: string; role: string; status: string; passwordHash: string }>(
    "SELECT id, role, status, password_hash AS passwordHash FROM users WHERE email = ?",
    [email],
  )[0];

  if (!existing) {
    insertRecord("users", {
      email,
      name,
      passwordHash: hashPassword(password),
      role: "super_admin",
      status: "active",
      createdAt: nowIso(),
    });
    return;
  }

  const patch: Record<string, unknown> = {};
  if (existing.role !== "super_admin") patch.role = "super_admin";
  if (existing.status !== "active") patch.status = "active";
  // Keep the password in sync when it is explicitly configured, so rotating
  // SUPER_ADMIN_PASSWORD takes effect on the next boot.
  if (process.env.SUPER_ADMIN_PASSWORD && !verifyPassword(password, existing.passwordHash)) {
    patch.passwordHash = hashPassword(password);
  }
  if (Object.keys(patch).length) updateRecord("users", existing.id, patch);
}


function at(offsetDays: number, hour = 18, minute = 0): string {
  const date = new Date(now + offsetDays * DAY);
  date.setUTCHours(hour + 5, minute, 0, 0); // rough US Central offset for stable demo times
  return date.toISOString();
}

const iso = (offsetDays: number) => new Date(now + offsetDays * DAY).toISOString();

interface AccountInput {
  tenant: {
    name: string;
    slug: string;
    sport: string;
    planKey: PlanKey;
    status?: "active" | "suspended";
    timezone: string;
    season: string;
    createdAt: string;
  };
  user: { name: string; email: string; password: string; role?: "super_admin" | "client" };
  templateKey: string;
  subdomain: string;
  branding: Partial<Branding>;
  subscriptionStatus?: "active" | "trialing" | "past_due";
  customDomain?: string;
}

function createAccount(input: AccountInput) {
  const template = getTemplateSeed(input.templateKey)!;
  const passwordHash = hashPassword(input.user.password);
  const userId = insertRecord("users", {
    email: input.user.email,
    name: input.user.name,
    passwordHash,
    role: input.user.role ?? "client",
    status: "active",
    createdAt: input.tenant.createdAt,
    lastLoginAt: iso(-1),
  });
  const tenantId = insertRecord("tenants", {
    name: input.tenant.name,
    slug: input.tenant.slug,
    sport: input.tenant.sport,
    status: input.tenant.status ?? "active",
    planKey: input.tenant.planKey,
    timezone: input.tenant.timezone,
    season: input.tenant.season,
    createdAt: input.tenant.createdAt,
  });
  insertRecord("memberships", { tenantId, userId, role: "owner", createdAt: input.tenant.createdAt });

  const plan = PLANS[input.tenant.planKey];
  insertRecord("subscriptions", {
    tenantId,
    planKey: input.tenant.planKey,
    status: input.subscriptionStatus ?? "active",
    seats: 1,
    storageLimitMb: plan.storageMb,
    pageLimit: plan.pageLimit,
    currentPeriodEnd: iso(18),
    cancelAtPeriodEnd: false,
    stripeCustomerId: null,
    createdAt: input.tenant.createdAt,
  });

  const theme: Theme = template.theme;
  const settings = defaultSettings(theme, input.tenant.name);
  settings.branding = { ...settings.branding, ...input.branding };
  settings.footer.about = template.description;
  settings.analytics = { provider: "internal", id: "" };
  const websiteId = insertRecord("websites", {
    tenantId,
    name: input.tenant.name,
    subdomain: input.subdomain,
    customDomain: input.customDomain ?? null,
    domainStatus: input.customDomain ? "verified" : "pending",
    settings,
    status: "draft",
    publishedAt: null,
    createdAt: input.tenant.createdAt,
    updatedAt: iso(-2),
  });

  if (input.customDomain) {
    insertRecord("domains", {
      tenantId,
      websiteId,
      domain: input.customDomain,
      status: "verified",
      verificationToken: `clubline-verify=${websiteId.slice(-8)}`,
      createdAt: input.tenant.createdAt,
      verifiedAt: iso(-6),
    });
  }

  installTemplate({ tenantId, templateKey: input.templateKey, mode: "replace" });

  return { tenantId, userId, websiteId };
}

function addTeams(tenantId: string, rows: [string, string, string, string][]): string[] {
  return rows.map(([name, ageGroup, gender, coach], index) =>
    insertRecord("teams", { tenantId, name, ageGroup, gender, coach, logoUrl: "", sortOrder: index }),
  );
}

function addPlayers(
  tenantId: string,
  rows: [string, string, string, number, string, string][],
): void {
  rows.forEach(([teamId, name, position, number, hometown, stats]) => {
    insertRecord("players", {
      tenantId,
      teamId,
      name,
      position,
      number,
      height: "",
      hometown,
      bio: `${name} joined the program in ${2018 + (number % 7)} and trains with the ${position.toLowerCase()} group.`,
      photoUrl: "",
      stats,
    });
  });
}

function addCoaches(tenantId: string, rows: [string, string, string, string][]): void {
  rows.forEach(([name, role, license, email], index) => {
    insertRecord("coaches", {
      tenantId,
      name,
      role,
      license,
      email,
      bio: `${name} has coached at the club since ${2015 + index} and leads ${role.toLowerCase()} across all age groups.`,
      photoUrl: "",
    });
  });
}

interface GameSeed {
  teamIndex: number;
  teamIds: string[];
  opponent: string;
  competition: string;
  venue: string;
  home: boolean;
  startsAt: string;
  status: "scheduled" | "final" | "live";
  scoreFor?: number;
  scoreAgainst?: number;
  round?: string;
}

function addGames(tenantId: string, games: GameSeed[]): void {
  for (const game of games) {
    insertRecord("games", {
      tenantId,
      teamId: game.teamIds[game.teamIndex] ?? game.teamIds[0],
      opponent: game.opponent,
      competition: game.competition,
      venue: game.venue,
      home: game.home,
      startsAt: game.startsAt,
      status: game.status,
      scoreFor: game.scoreFor ?? null,
      scoreAgainst: game.scoreAgainst ?? null,
      notes: "",
      round: game.round ?? "",
    });
  }
}

function addStandings(tenantId: string, division: string, rows: [string, number, number, number, number, number][]): void {
  rows.forEach(([team, won, drawn, lost, pointsFor, pointsAgainst]) => {
    insertRecord("standings", {
      tenantId,
      team,
      division,
      played: won + drawn + lost,
      won,
      drawn,
      lost,
      pointsFor,
      pointsAgainst,
      points: won * 3 + drawn,
    });
  });
}

function addNews(tenantId: string, rows: [string, string, string, string, string, number][]): void {
  rows.forEach(([title, category, excerpt, body, imageUrl, offset]) => {
    insertRecord("news", {
      tenantId,
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60),
      excerpt,
      body,
      category,
      author: "Club staff",
      publishedAt: iso(offset),
      imageUrl,
      status: "published",
    });
  });
}

function addSponsors(tenantId: string, rows: [string, string, string][]): void {
  rows.forEach(([name, tier, url]) => insertRecord("sponsors", { tenantId, name, tier, url, logoUrl: "" }));
}

function addPrograms(tenantId: string, rows: [string, string, string, string, string, string][]): void {
  rows.forEach(([name, ages, price, description, schedule, season]) =>
    insertRecord("programs", { tenantId, name, ages, season, price, description, schedule }),
  );
}

function addGallery(tenantId: string, rows: [string, string, string][]): void {
  rows.forEach(([title, url, caption], index) =>
    insertRecord("gallery", { tenantId, title, url, caption, sortOrder: index }),
  );
}

function addEvents(tenantId: string, rows: [string, string, string, string, string, string, number][]): void {
  rows.forEach(([title, description, location, price, imageUrl, , offset]) =>
    insertRecord("events", { tenantId, title, description, startsAt: at(offset, 17), location, price, imageUrl }),
  );
}

function addMedia(tenantId: string, rows: [string, string, number][]): void {
  rows.forEach(([name, url, size]) =>
    insertRecord("media", { tenantId, name, url, mime: "image/jpeg", size, width: 1392, height: 752, createdAt: iso(-30) }),
  );
}

function addForm(tenantId: string, name: string, description: string): string {
  return insertRecord("forms", {
    tenantId,
    name,
    description,
    fields: "name,email,phone,message",
    active: true,
    createdAt: iso(-90),
  });
}

function addSubmissions(tenantId: string, formId: string, rows: [string, string, string, string, number, string][]): void {
  rows.forEach(([name, email, phone, message, offset, status]) =>
    insertRecord("submissions", { tenantId, formId, name, email, phone, message, createdAt: iso(offset), status }),
  );
}

function addInvoices(tenantId: string, planKey: PlanKey, count: number, statuses: string[]): void {
  const amount = PLANS[planKey].priceCents;
  for (let index = 0; index < count; index += 1) {
    const status = statuses[index] ?? "paid";
    insertRecord("invoices", {
      tenantId,
      number: `CL-2026-${tenantId.slice(-4).toUpperCase()}-${index + 1}`,
      amountCents: amount,
      status,
      planKey,
      description: `${PLANS[planKey].name} plan — monthly subscription`,
      issuedAt: iso(-30 * (index + 1)),
      paidAt: status === "paid" ? iso(-30 * (index + 1) + 1) : null,
    });
  }
}

/**
 * Adds template designs introduced after a database was first seeded. Existing
 * rows are left alone so an admin's edits and install counts survive deploys.
 */
export function syncTemplateCatalog(): void {
  const existing = new Set(all<{ key: string }>("SELECT key FROM templates").map((row) => row.key));
  for (const template of TEMPLATE_SEEDS) {
    if (existing.has(template.key)) continue;
    insertRecord("templates", {
      key: template.key,
      name: template.name,
      sport: template.sport,
      category: template.category,
      tier: template.tier,
      featured: template.featured,
      description: template.description,
      theme: template.theme,
      pages: template.pages,
      version: 1,
      installs: 0,
      status: "published",
      tenantId: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
  }
}

export function seedDatabase(): void {
  const admin = superAdminConfig();
  insertRecord("users", {
    email: admin.email,
    name: admin.name,
    passwordHash: hashPassword(admin.password),
    role: "super_admin",
    status: "active",
    createdAt: iso(-220),
    lastLoginAt: iso(-1),
  });

  for (const template of TEMPLATE_SEEDS) {
    insertRecord("templates", {
      key: template.key,
      name: template.name,
      sport: template.sport,
      category: template.category,
      tier: template.tier,
      featured: template.featured,
      description: template.description,
      theme: template.theme,
      pages: template.pages,
      version: 1,
      installs: 0,
      status: "published",
      tenantId: null,
      createdAt: iso(-180),
      updatedAt: iso(-20),
    });
  }

  /* ---------------------------- Lakeside United ---------------------------- */
  const lakeside = createAccount({
    tenant: { name: "Lakeside United SC", slug: "lakeside-united", sport: "Soccer", planKey: "pro", timezone: "America/Chicago", season: "2026", createdAt: iso(-210) },
    user: { name: "Jordan Alvarez", email: "owner@lakesideunited.com", password: "Demo1234!" },
    templateKey: "elite-soccer",
    subdomain: "lakeside-united",
    customDomain: "lakesideunited.com",
    subscriptionStatus: "active",
    branding: {
      email: "frontdesk@lakesideunited.com",
      phone: "(512) 555-0148",
      address: "2200 Lakeshore Blvd, Austin, TX 78741",
      tagline: "Premier youth soccer in East Austin since 1994.",
      social: [{ platform: "Instagram", url: "https://instagram.com/lakesideunited" }],
      primaryCta: { label: "Register for tryouts", href: "/registration" },
    },
  });
  const lTeams = addTeams(lakeside.tenantId, [
    ["First Team", "Senior", "Open", "Marcus Hale"],
    ["U18 Academy", "U18", "Boys", "Elena Ruiz"],
    ["U14 Elite", "U14", "Girls", "Priya Nair"],
    ["U12 Development", "U12", "Mixed", "Toby Grant"],
    ["U10 Juniors", "U10", "Mixed", "Sam Whitlock"],
  ]);
  addPlayers(lakeside.tenantId, [
    [lTeams[0], "Diego Marin", "Goalkeeper", 1, "Austin, TX", "7 clean sheets"],
    [lTeams[0], "Liam Carter", "Defender", 5, "Round Rock, TX", "Club captain"],
    [lTeams[0], "Andre Silva", "Midfielder", 8, "Austin, TX", "11 assists"],
    [lTeams[0], "Reece Whitlock", "Midfielder", 10, "Cedar Park, TX", "9 goals"],
    [lTeams[0], "Tomas Alves", "Forward", 9, "Austin, TX", "14 goals"],
    [lTeams[0], "Noah Adeyemi", "Winger", 11, "Pflugerville, TX", "6 goals"],
    [lTeams[1], "Aidan Pryce", "Midfielder", 8, "Georgetown, TX", "U18 player of the year"],
    [lTeams[1], "Joel Mensah", "Forward", 9, "Austin, TX", "13 goals"],
    [lTeams[2], "Sofia Ramirez", "Forward", 7, "Kyle, TX", "22 goals"],
    [lTeams[2], "Maya Chen", "Defender", 4, "Austin, TX", "Region captain"],
    [lTeams[3], "Riley Doyle", "Midfielder", 6, "Buda, TX", "First season"],
    [lTeams[4], "Finn Hart", "Defender", 3, "Austin, TX", "First season"],
  ]);
  addCoaches(lakeside.tenantId, [
    ["Marcus Hale", "Head Coach", "USSF A", "marcus@lakesideunited.com"],
    ["Elena Ruiz", "Academy Director", "USSF A", "elena@lakesideunited.com"],
    ["Priya Nair", "U14 Elite Head Coach", "USSF B", "priya@lakesideunited.com"],
    ["Toby Grant", "Junior Development Lead", "USSF C", "toby@lakesideunited.com"],
  ]);
  addGames(lakeside.tenantId, [
    { teamIndex: 0, teamIds: lTeams, opponent: "Riverside Athletic", competition: "Premier Division", venue: "Lakeside Park", home: true, startsAt: at(-10, 19), status: "final", scoreFor: 2, scoreAgainst: 1 },
    { teamIndex: 0, teamIds: lTeams, opponent: "Eastvale Town", competition: "Premier Division", venue: "Meadow Lane", home: false, startsAt: at(-17, 18), status: "final", scoreFor: 0, scoreAgainst: 0 },
    { teamIndex: 0, teamIds: lTeams, opponent: "Halewood United", competition: "State Cup", venue: "Lakeside Park", home: true, startsAt: at(-24, 19), status: "final", scoreFor: 3, scoreAgainst: 2, round: "Quarterfinal" },
    { teamIndex: 1, teamIds: lTeams, opponent: "Bramley Colts", competition: "Youth League", venue: "Lakeside Park", home: true, startsAt: at(-7, 20), status: "final", scoreFor: 4, scoreAgainst: 0 },
    { teamIndex: 2, teamIds: lTeams, opponent: "Westlake FC", competition: "Girls Academy League", venue: "Westlake Complex", home: false, startsAt: at(-5, 19), status: "final", scoreFor: 1, scoreAgainst: 2 },
    { teamIndex: 0, teamIds: lTeams, opponent: "Docklands City", competition: "Premier Division", venue: "Lakeside Park", home: true, startsAt: at(3, 19), status: "scheduled" },
    { teamIndex: 0, teamIds: lTeams, opponent: "St. Anne's Rovers", competition: "Premier Division", venue: "Priory Ground", home: false, startsAt: at(10, 18), status: "scheduled" },
    { teamIndex: 0, teamIds: lTeams, opponent: "Belfry Wanderers", competition: "Premier Division", venue: "Lakeside Park", home: true, startsAt: at(17, 19), status: "scheduled" },
    { teamIndex: 0, teamIds: lTeams, opponent: "Kingsmead FC", competition: "Premier Division", venue: "Kingsmead Arena", home: false, startsAt: at(24, 18), status: "scheduled" },
    { teamIndex: 1, teamIds: lTeams, opponent: "Cheadle Rangers", competition: "Youth League", venue: "Cheadle Park", home: false, startsAt: at(4, 20), status: "scheduled" },
    { teamIndex: 3, teamIds: lTeams, opponent: "Westbury Juniors", competition: "Friendly", venue: "Lakeside Park", home: true, startsAt: at(11, 17), status: "scheduled" },
  ]);
  addStandings(lakeside.tenantId, "Premier Division", [
    ["Lakeside United", 12, 4, 2, 40, 18],
    ["Docklands City", 11, 4, 3, 37, 22],
    ["Eastvale Town", 10, 5, 3, 35, 24],
    ["Riverside Athletic", 8, 5, 5, 29, 26],
    ["Halewood United", 7, 4, 7, 25, 27],
    ["Belfry Wanderers", 5, 6, 7, 21, 28],
    ["Kingsmead FC", 4, 4, 10, 16, 33],
    ["St. Anne's Rovers", 3, 3, 12, 12, 41],
  ]);
  addEvents(lakeside.tenantId, [
    ["Winter ID Camp", "Two-day college-style ID camp for players in grades 8–12, with college coaches on site.", "Lakeside Park, Austin", "$175", "/images/hero-stadium.jpg", "", 18],
    ["Tryout Prep Clinic", "Three sessions to prepare for spring tryouts. Open to all current and new players.", "Lakeside Park, Austin", "$60", "/images/hero-action.jpg", "", 26],
    ["Annual Awards Night", "Player of the year, volunteer of the year and the club dinner.", "East Austin Community Hall", "$25", "/images/gallery-huddle.jpg", "", 33],
  ]);
  addNews(lakeside.tenantId, [
    ["Whitlock signs a new deal through 2028", "First team", "The captain commits his future to the club after 120 appearances in midfield.", "<p>Reece Whitlock has signed a new contract that keeps him at Lakeside through the 2028 season.</p><p>The 24-year-old has made 120 appearances since joining the academy at 14 and wore the armband for every match this fall.</p>", "/images/gallery-huddle.jpg", -3],
    ["Academy tryouts open for the 2027 intake", "Academy", "Three January dates for players from U8 to U18. No experience required.", "<p>Registration for January tryouts is now open. Sessions are grouped by age and run for 75 minutes.</p><ul><li>U8–U10: January 9, 9am</li><li>U11–U14: January 16, 9am</li><li>U15–U18: January 23, 10am</li></ul>", "/images/hero-action.jpg", -9],
    ["Floodlight appeal passes $40,000", "Club", "Supporters, sponsors and a matchday collection have taken us most of the way to new lights.", "<p>Thanks to the Lakeside community, the floodlight appeal has passed $40,000 of its $55,000 target.</p>", "/images/hero-stadium.jpg", -16],
    ["Three players named to the regional team", "Pathway", "Two U16s and one U14 have been called into the regional pool for the winter showcase.", "<p>Congratulations to the three Lakeside players selected for the regional winter showcase.</p>", "/images/hero-action.jpg", -24],
  ]);
  addSponsors(lakeside.tenantId, [
    ["Ironworks Brewing", "Principal partner", "https://example.com"],
    ["Vale Motors", "Kit partner", "https://example.com"],
    ["Greenline Physio", "Medical partner", "https://example.com"],
    ["Austin Coffee Co.", "Club partner", "https://example.com"],
  ]);
  addPrograms(lakeside.tenantId, [
    ["Junior Academy", "U8–U12", "$145/mo", "Two sessions a week with a licensed coach, plus free play on Saturdays.", "Tue & Thu, 5:30–6:45pm", "Fall 2026"],
    ["Elite Pathway", "U13–U18", "$225/mo", "Three sessions a week, video review and college recruitment support.", "Mon, Wed, Fri, 6–8pm", "Fall 2026"],
    ["Goalkeeper School", "U11–U18", "$95/mo", "Specialist keeping sessions capped at eight players.", "Sundays, 9–10:30am", "Year-round"],
    ["Summer Camps", "Ages 6–14", "$325/week", "Full-day camp with lunch, swimming and two sessions a day.", "June–August, 9am–3pm", "Summer 2027"],
  ]);
  addGallery(lakeside.tenantId, [
    ["Matchday at Lakeside Park", "/images/hero-stadium.jpg", "The first team walk out for the Docklands game."],
    ["U18s after the win", "/images/gallery-huddle.jpg", "A 4–0 win over Bramley Colts."],
    ["Preseason training", "/images/hero-action.jpg", "August sessions on the north field."],
    ["Coaches clinic", "/images/gallery-cricket.jpg", "Spring coaching education night."],
    ["Academy graduation", "/images/gallery-huddle.jpg", "Nine players moved up to the U18 squad."],
    ["Volunteer day", "/images/hero-stadium.jpg", "Supporters repaint the clubhouse."],
  ]);
  addMedia(lakeside.tenantId, [
    ["hero-stadium.jpg", "/images/hero-stadium.jpg", 163005],
    ["hero-action.jpg", "/images/hero-action.jpg", 148623],
    ["gallery-huddle.jpg", "/images/gallery-huddle.jpg", 137135],
  ]);
  const lakesideForm = addForm(lakeside.tenantId, "Player interest form", "Primary registration and tryout request form.");
  addSubmissions(lakeside.tenantId, lakesideForm, [
    ["Marisol Vega", "marisol.vega@example.com", "(512) 555-0132", "My son is 9 and has played two seasons of rec soccer. Looking for the U10 group.", -1, "new"],
    ["Devon Clarke", "devon.clarke@example.com", "(512) 555-0199", "Interested in the U14 girls elite program.", -2, "contacted"],
    ["Priya Raman", "priya.raman@example.com", "(737) 555-0110", "We just moved to Austin. My daughter is 12 and wants to try goalkeeping.", -4, "new"],
  ]);
  addInvoices(lakeside.tenantId, "pro", 4, ["paid", "paid", "paid", "open"]);

  /* ----------------------------- Summit Hoops ----------------------------- */
  const summit = createAccount({
    tenant: { name: "Summit Hoops Academy", slug: "summit-hoops", sport: "Basketball", planKey: "growth", timezone: "America/Denver", season: "2026-27", createdAt: iso(-150) },
    user: { name: "Nia Boyd", email: "director@summithoops.com", password: "Demo1234!" },
    templateKey: "basketball-academy",
    subdomain: "summit-hoops",
    subscriptionStatus: "active",
    branding: {
      email: "hello@summithoops.com",
      phone: "(303) 555-0177",
      address: "4180 Brighton Blvd, Denver, CO 80216",
      tagline: "Skill development for the next level.",
      primaryCta: { label: "Book an evaluation", href: "/contact" },
    },
  });
  const sTeams = addTeams(summit.tenantId, [
    ["17U Elite", "17U", "Boys", "Nia Boyd"],
    ["16U Select", "16U", "Boys", "Cory Lang"],
    ["14U Academy", "14U", "Mixed", "Tasha Reed"],
    ["12U Development", "12U", "Mixed", "Desmond Hall"],
  ]);
  addPlayers(summit.tenantId, [
    [sTeams[0], "Jalen Ford", "Guard", 4, "Denver, CO", "18.4 ppg"],
    [sTeams[0], "Mateo Silva", "Forward", 21, "Aurora, CO", "9.1 rpg"],
    [sTeams[0], "Chris Nwosu", "Center", 32, "Denver, CO", "2.3 bpg"],
    [sTeams[1], "Ari Bell", "Guard", 7, "Boulder, CO", "14.2 ppg"],
    [sTeams[1], "Sam Osei", "Forward", 14, "Lakewood, CO", "8.0 rpg"],
    [sTeams[2], "Nico Reyes", "Guard", 3, "Denver, CO", "12.6 ppg"],
    [sTeams[2], "Trey Whitfield", "Wing", 11, "Centennial, CO", "44% from three"],
    [sTeams[3], "Malik Turner", "Guard", 2, "Thornton, CO", "First season"],
    [sTeams[3], "Owen Park", "Forward", 15, "Arvada, CO", "First season"],
    [sTeams[0], "Devon Price", "Wing", 8, "Denver, CO", "11.0 ppg"],
  ]);
  addCoaches(summit.tenantId, [
    ["Nia Boyd", "Academy Director", "USA Basketball Gold", "nia@summithoops.com"],
    ["Cory Lang", "16U Head Coach", "USA Basketball Bronze", "cory@summithoops.com"],
    ["Tasha Reed", "Player Development", "CSCS", "tasha@summithoops.com"],
    ["Desmond Hall", "Skills Trainer", "Certified Skills Trainer", "desmond@summithoops.com"],
  ]);
  addGames(summit.tenantId, [
    { teamIndex: 0, teamIds: sTeams, opponent: "Front Range Elite", competition: "Premier Circuit", venue: "Summit Gym", home: true, startsAt: at(-9, 20), status: "final", scoreFor: 78, scoreAgainst: 71 },
    { teamIndex: 0, teamIds: sTeams, opponent: "Colorado Select", competition: "Premier Circuit", venue: "Aurora Sports Park", home: false, startsAt: at(-16, 19), status: "final", scoreFor: 64, scoreAgainst: 69 },
    { teamIndex: 1, teamIds: sTeams, opponent: "Boulder Ballers", competition: "Regional League", venue: "Summit Gym", home: true, startsAt: at(-6, 18), status: "final", scoreFor: 88, scoreAgainst: 82 },
    { teamIndex: 0, teamIds: sTeams, opponent: "Denver Dynamo", competition: "Premier Circuit", venue: "Summit Gym", home: true, startsAt: at(2, 20), status: "scheduled" },
    { teamIndex: 0, teamIds: sTeams, opponent: "Aurora Flight", competition: "Premier Circuit", venue: "Aurora Sports Park", home: false, startsAt: at(9, 19), status: "scheduled" },
    { teamIndex: 1, teamIds: sTeams, opponent: "Fort Collins Force", competition: "Regional League", venue: "Summit Gym", home: true, startsAt: at(16, 18), status: "scheduled" },
  ]);
  addStandings(summit.tenantId, "Premier Circuit", [
    ["Front Range Elite", 12, 0, 0, 0, 0],
    ["Summit Hoops 17U", 10, 0, 2, 0, 0],
    ["Denver Dynamo", 8, 0, 4, 0, 0],
    ["Aurora Flight", 6, 0, 6, 0, 0],
    ["Colorado Select", 4, 0, 8, 0, 0],
    ["Boulder Ballers", 2, 0, 10, 0, 0],
  ]);
  addEvents(summit.tenantId, [
    ["Fall Skills Lab", "Six-week shooting and ball-handling block for grades 4–8.", "Summit Gym, Denver", "$180", "/images/hero-basketball.jpg", "", 12],
    ["College Prep Combine", "Testing, film and live games in front of college coaches.", "Summit Gym, Denver", "$95", "/images/hero-basketball.jpg", "", 21],
    ["Open Gym Night", "Free open gym for any player in the metro area.", "Summit Gym, Denver", "Free", "/images/hero-basketball.jpg", "", 5],
  ]);
  addNews(summit.tenantId, [
    ["Three Summit players earn college offers", "Recruiting", "Two guards and a forward have offers from Division II programs after the fall circuit.", "<p>Three members of the 17U Elite team have received their first college offers following the fall evaluation period.</p>", "/images/hero-basketball.jpg", -4],
    ["Winter skills lab registration opens", "Programs", "Six weeks of small-group shooting and finishing work starts January 5.", "<p>Registration for the winter skills lab is open now. Groups are capped at eight players.</p>", "/images/hero-basketball.jpg", -11],
    ["17U takes second at the Premier Circuit", "Game report", "A 78–71 win on Sunday clinched second place in the fall standings.", "<p>Summit closed the fall circuit with a 78–71 win over Front Range Elite.</p>", "/images/hero-basketball.jpg", -18],
  ]);
  addSponsors(summit.tenantId, [
    ["Altitude Bank", "Court sponsor", "https://example.com"],
    ["RiNo Coffee", "Team partner", "https://example.com"],
    ["Peak PT", "Medical partner", "https://example.com"],
  ]);
  addPrograms(summit.tenantId, [
    ["Skills Lab", "Grades 4–8", "$180 / 6 weeks", "Small-group shooting, finishing and ball handling.", "Sundays, 9–10:30am", "Winter 2027"],
    ["AAU Team", "Grades 7–11", "$1,450 / season", "Full travel season with 25+ games and film review.", "Tue & Thu practice", "2026-27"],
    ["College Prep", "Grades 9–12", "$225/mo", "Recruiting support, highlight film and academic planning.", "Mon & Wed, 7–8:30pm", "Year-round"],
    ["Team Training", "Any team", "$450 / session", "Coach-led team session at your gym or ours.", "By appointment", "Year-round"],
  ]);
  addGallery(summit.tenantId, [
    ["Premier Circuit opener", "/images/hero-basketball.jpg", "The 17U team in the fall opener."],
    ["Skills lab", "/images/hero-basketball.jpg", "Sunday morning shooting work."],
    ["Senior night", "/images/hero-action.jpg", "Celebrating the 2026 seniors."],
    ["Youth clinic", "/images/gallery-huddle.jpg", "A free clinic for the 12U group."],
  ]);
  addMedia(summit.tenantId, [["hero-basketball.jpg", "/images/hero-basketball.jpg", 109062]]);
  const summitForm = addForm(summit.tenantId, "Evaluation request", "Book a free skills evaluation.");
  addSubmissions(summit.tenantId, summitForm, [
    ["Kendra Miles", "kendra.miles@example.com", "(303) 555-0164", "My son is in 7th grade and wants to try out for AAU.", -1, "new"],
    ["Andre Watkins", "andre.watkins@example.com", "(720) 555-0108", "Looking for college prep help for my daughter, class of 2028.", -3, "contacted"],
  ]);
  addInvoices(summit.tenantId, "growth", 3, ["paid", "paid", "paid"]);

  /* --------------------------- Pine Valley LL ----------------------------- */
  const pine = createAccount({
    tenant: { name: "Pine Valley Little League", slug: "pine-valley", sport: "Baseball", planKey: "starter", timezone: "America/Los_Angeles", season: "Spring 2027", createdAt: iso(-75) },
    user: { name: "Rick Santoro", email: "admin@pinevalleylittleleague.org", password: "Demo1234!" },
    templateKey: "baseball-organization",
    subdomain: "pine-valley",
    subscriptionStatus: "trialing",
    branding: {
      email: "board@pinevalleylittleleague.org",
      phone: "(503) 555-0129",
      address: "7785 SE Pine Valley Rd, Portland, OR 97236",
      tagline: "Youth baseball in outer Southeast Portland since 1958.",
      primaryCta: { label: "Register for spring", href: "/registration" },
    },
  });
  const pTeams = addTeams(pine.tenantId, [
    ["T-Ball Rockies", "T-Ball", "Mixed", "Jamie Ortega"],
    ["Minors Cubs", "Minors", "Mixed", "Dana Kim"],
    ["Majors Dodgers", "Majors", "Mixed", "Bill Hart"],
    ["12U Travel", "12U", "Mixed", "Carla Nunez"],
    ["14U Travel", "14U", "Mixed", "Nate Brooks"],
  ]);
  addPlayers(pine.tenantId, [
    [pTeams[2], "Owen Park", "Pitcher", 11, "Portland, OR", ".412 AVG · 24 K"],
    [pTeams[2], "Eli Nakamura", "Shortstop", 7, "Portland, OR", "18 stolen bases"],
    [pTeams[2], "Marcus Reyes", "Catcher", 22, "Happy Valley, OR", "1.8 pop time"],
    [pTeams[1], "Theo Wallace", "First base", 5, "Portland, OR", "Team captain"],
    [pTeams[3], "Jonah Fields", "Center field", 3, "Gresham, OR", "All-star selection"],
    [pTeams[3], "Luca Moretti", "Pitcher", 14, "Portland, OR", "1.92 ERA"],
    [pTeams[4], "Cameron Ellis", "Third base", 9, "Clackamas, OR", "Team captain"],
    [pTeams[0], "Benny Alvarado", "T-Ball", 1, "Portland, OR", "First season"],
  ]);
  addCoaches(pine.tenantId, [
    ["Bill Hart", "Majors Manager", "PCA Double-Goal", "bill@pvlittleleague.org"],
    ["Dana Kim", "Minors Manager", "PCA Double-Goal", "dana@pvlittleleague.org"],
    ["Carla Nunez", "12U Travel Coach", "USA Baseball", "carla@pvlittleleague.org"],
    ["Jamie Ortega", "T-Ball Coordinator", "Background checked", "jamie@pvlittleleague.org"],
  ]);
  addGames(pine.tenantId, [
    { teamIndex: 2, teamIds: pTeams, opponent: "Sellwood Cubs", competition: "Majors", venue: "Pine Valley Field 1", home: true, startsAt: at(-5, 17), status: "final", scoreFor: 7, scoreAgainst: 4 },
    { teamIndex: 2, teamIds: pTeams, opponent: "Woodstock Yankees", competition: "Majors", venue: "Woodstock Park", home: false, startsAt: at(-8, 17), status: "final", scoreFor: 3, scoreAgainst: 9 },
    { teamIndex: 1, teamIds: pTeams, opponent: "Laurelhurst Padres", competition: "Minors", venue: "Pine Valley Field 2", home: true, startsAt: at(-6, 16), status: "final", scoreFor: 11, scoreAgainst: 6 },
    { teamIndex: 2, teamIds: pTeams, opponent: "Montavilla Mets", competition: "Majors", venue: "Pine Valley Field 1", home: true, startsAt: at(2, 17), status: "scheduled" },
    { teamIndex: 2, teamIds: pTeams, opponent: "Sellwood Cubs", competition: "Majors", venue: "Sellwood Park", home: false, startsAt: at(6, 17), status: "scheduled" },
    { teamIndex: 3, teamIds: pTeams, opponent: "Hillsdale Hawks", competition: "District 2 Tournament", venue: "Pine Valley Field 1", home: true, startsAt: at(12, 10), status: "scheduled" },
  ]);
  addStandings(pine.tenantId, "Majors", [
    ["Woodstock Yankees", 9, 4, 1, 0, 0],
    ["Pine Valley Dodgers", 8, 5, 1, 0, 0],
    ["Sellwood Cubs", 6, 6, 2, 0, 0],
    ["Montavilla Mets", 4, 8, 2, 0, 0],
    ["Laurelhurst Padres", 2, 10, 2, 0, 0],
  ]);
  addStandings(pine.tenantId, "Minors", [
    ["Pine Valley Cubs", 8, 4, 1, 0, 0],
    ["Laurelhurst Padres", 7, 5, 1, 0, 0],
    ["Sellwood Giants", 5, 7, 1, 0, 0],
    ["Woodstock A's", 3, 9, 1, 0, 0],
  ]);
  addEvents(pine.tenantId, [
    ["Opening Day", "Team photos, first pitch and the annual pancake breakfast.", "Pine Valley Field 1", "Free", "/images/hero-baseball.jpg", "", 20],
    ["Coaches clinic", "Free clinic for all volunteer coaches ahead of the season.", "Pine Valley Clubhouse", "Free", "/images/hero-baseball.jpg", "", 8],
  ]);
  addNews(pine.tenantId, [
    ["Spring registration closes February 28", "Registration", "Divisions are filling up — T-Ball has 12 spots left.", "<p>Registration for the spring season closes February 28. Financial aid requests are confidential and available for every division.</p>", "/images/hero-baseball.jpg", -2],
    ["Field 2 gets new infield dirt", "Facilities", "Volunteers put in 40 yards of infield mix over the weekend.", "<p>Thank you to the twelve families who turned out on Saturday to rebuild the infield on Field 2.</p>", "/images/hero-baseball.jpg", -13],
  ]);
  addSponsors(pine.tenantId, [
    ["Pine Valley Hardware", "Division sponsor", "https://example.com"],
    ["Portland Pizza Works", "Concession partner", "https://example.com"],
  ]);
  addPrograms(pine.tenantId, [
    ["T-Ball", "Ages 4–6", "$95", "Introduction to baseball with parent helpers on the field.", "Saturdays, 9am", "Spring 2027"],
    ["Minors", "Ages 7–10", "$145", "Coach pitch and kid pitch divisions with weekly practices.", "Tue & Sat", "Spring 2027"],
    ["Majors", "Ages 11–12", "$165", "Competitive little league with district tournament play.", "Mon, Wed & Sat", "Spring 2027"],
    ["Travel", "Ages 12–14", "$425", "Weekend travel team with tournament schedule.", "Practices Tue & Thu", "Spring 2027"],
  ]);
  addGallery(pine.tenantId, [
    ["Opening day", "/images/hero-baseball.jpg", "The 2026 season opener."],
    ["Majors at bat", "/images/hero-baseball.jpg", "Dodgers vs. Cubs."],
    ["Field cleanup", "/images/gallery-huddle.jpg", "Volunteers before the season."],
  ]);
  addMedia(pine.tenantId, [["hero-baseball.jpg", "/images/hero-baseball.jpg", 184322]]);
  const pineForm = addForm(pine.tenantId, "Spring registration", "Registration request for all divisions.");
  addSubmissions(pine.tenantId, pineForm, [
    ["Amanda Reyes", "amanda.reyes@example.com", "(503) 555-0121", "My son is 7 and wants to play minors.", -1, "new"],
    ["Chris Doyle", "chris.doyle@example.com", "(503) 555-0143", "Interested in 12U travel — can we get a tryout?", -2, "contacted"],
    ["Fatima Haq", "fatima.haq@example.com", "(971) 555-0188", "T-ball for my daughter, age 5.", -3, "new"],
    ["Tom Ellery", "tom.ellery@example.com", "(503) 555-0166", "Do you need volunteer coaches? I played through high school.", -6, "archived"],
  ]);
  addInvoices(pine.tenantId, "starter", 1, ["paid"]);

  /* --------------------------- Metro Elite -------------------------------- */
  const metro = createAccount({
    tenant: { name: "Metro Elite Performance", slug: "metro-elite", sport: "Training", planKey: "enterprise", timezone: "America/Chicago", season: "2026-27", createdAt: iso(-300) },
    user: { name: "Dana Whitfield", email: "hello@metroeliteperformance.com", password: "Demo1234!" },
    templateKey: "training-facility",
    subdomain: "metro-elite",
    customDomain: "metroeliteperformance.com",
    subscriptionStatus: "past_due",
    branding: {
      email: "training@metroeliteperformance.com",
      phone: "(312) 555-0193",
      address: "1450 W Carroll Ave, Chicago, IL 60607",
      tagline: "Measured performance training for serious athletes.",
      primaryCta: { label: "Book a free assessment", href: "/programs" },
    },
  });
  const mTeams = addTeams(metro.tenantId, [
    ["Speed Academy", "Ages 12–18", "Mixed", "Dana Whitfield"],
    ["Strength Group", "Ages 15+", "Mixed", "Cole Barrett"],
    ["Pro Group", "Invitation", "Mixed", "Simone Lafayette"],
  ]);
  addPlayers(metro.tenantId, [
    [mTeams[0], "Tyler Boone", "Linebacker", 44, "Chicago, IL", "4.6 40-yard dash"],
    [mTeams[1], "Maya Ellison", "Midfielder", 8, "Evanston, IL", "+18% squat 1RM"],
    [mTeams[2], "Marcus Ellery", "Winger", 11, "Chicago, IL", "MLS offseason program"],
    [mTeams[0], "Jordan Pike", "Sprinter", 3, "Oak Park, IL", "10.9 100m"],
    [mTeams[1], "Sofia Duarte", "Guard", 22, "Chicago, IL", "First college offer"],
    [mTeams[2], "Andre Coles", "Pitcher", 17, "Naperville, IL", "Velocity +3 mph"],
  ]);
  addCoaches(metro.tenantId, [
    ["Dana Whitfield", "Director of Performance", "CSCS, USAW L2", "dana@metroeliteperformance.com"],
    ["Cole Barrett", "Strength Coach", "CSCS", "cole@metroeliteperformance.com"],
    ["Simone Lafayette", "Speed & Movement", "MS, CSCS", "simone@metroeliteperformance.com"],
    ["Evan Brooks", "Sports Rehab", "DPT", "evan@metroeliteperformance.com"],
  ]);
  addEvents(metro.tenantId, [
    ["Combine Testing Day", "Speed, power and change-of-direction testing with a full report.", "Metro Elite, Chicago", "$75", "/images/hero-training.jpg", "", 9],
    ["Coaches Roundtable", "Free session for high school coaches on testing and return-to-sport.", "Metro Elite, Chicago", "Free", "/images/hero-training.jpg", "", 17],
  ]);
  addNews(metro.tenantId, [
    ["Facility adds force plates to every rack", "Facility", "Every barbell now records peak power for every athlete, every session.", "<p>We have installed force plates on all eight racks. Athletes can see peak power output after every set.</p>", "/images/hero-training.jpg", -5],
    ["Six athletes earn college commitments", "Success", "The 2026 class includes commitments at three Division I programs.", "<p>Six members of the pro and strength groups have signed college commitments this fall.</p>", "/images/hero-training.jpg", -15],
  ]);
  addSponsors(metro.tenantId, [
    ["Midwest Ortho", "Medical partner", "https://example.com"],
    ["Fuel Bar", "Nutrition partner", "https://example.com"],
  ]);
  addPrograms(metro.tenantId, [
    ["Speed Academy", "Ages 12–18", "$265/mo", "Two coached sessions a week focused on acceleration and top speed.", "Tue & Thu, 5–6:30pm", "2026-27"],
    ["Strength Group", "Ages 15+", "$225/mo", "Three sessions a week with individual loading and video review.", "Mon, Wed, Fri", "2026-27"],
    ["Pro Group", "Invitation only", "$850/mo", "Fully individual programming, recovery and travel support.", "Daily, by appointment", "Year-round"],
    ["Return to Sport", "All ages", "$150/session", "Rehab-to-performance bridge run with our sports rehab staff.", "By appointment", "Year-round"],
  ]);
  addGallery(metro.tenantId, [
    ["Inside the facility", "/images/hero-training.jpg", "The main floor before a morning session."],
    ["Force plate testing", "/images/hero-training.jpg", "Jump testing during combine week."],
    ["Speed work", "/images/hero-action.jpg", "Acceleration drills on the turf."],
    ["Recovery room", "/images/hero-training.jpg", "Cold plunge and compression."],
  ]);
  addMedia(metro.tenantId, [["hero-training.jpg", "/images/hero-training.jpg", 89248]]);
  const metroForm = addForm(metro.tenantId, "Assessment request", "Book a free movement screen and baseline test.");
  addSubmissions(metro.tenantId, metroForm, [
    ["Tina Wallace", "tina.wallace@example.com", "(312) 555-0122", "My son is a sophomore linebacker looking for speed work.", -1, "new"],
    ["Rob Delgado", "rob.delgado@example.com", "(773) 555-0177", "Interested in return-to-sport after ACL surgery.", -5, "contacted"],
    ["Alexis Grant", "alexis.grant@example.com", "(872) 555-0140", "Do you offer team training for high school programs?", -8, "archived"],
  ]);
  addInvoices(metro.tenantId, "enterprise", 5, ["paid", "paid", "paid", "paid", "failed"]);

  /* ------------------------ Gulf Coast Classic ---------------------------- */
  const gulf = createAccount({
    tenant: { name: "Gulf Coast Classic", slug: "gulf-coast-classic", sport: "Tournament", planKey: "pro", timezone: "America/New_York", season: "2027", createdAt: iso(-60) },
    user: { name: "Luis Ortega", email: "ops@gulfcoastclassic.com", password: "Demo1234!" },
    templateKey: "tournament-organizer",
    subdomain: "gulf-coast-classic",
    subscriptionStatus: "active",
    branding: {
      email: "info@gulfcoastclassic.com",
      phone: "(813) 555-0165",
      address: "401 Channelside Dr, Tampa, FL 33602",
      tagline: "Memorial Day weekend tournament — 48 teams, three days.",
      primaryCta: { label: "Enter your team", href: "/register" },
    },
  });
  const gTeams = addTeams(gulf.tenantId, [
    ["Tampa Bay Rowdies U16", "U16", "Boys", "Marco Vela"],
    ["Orlando City North U16", "U16", "Boys", "Kenji Sato"],
    ["Sarasota Metros U16", "U16", "Boys", "Dana Cole"],
    ["Clearwater Chargers U16", "U16", "Boys", "Ruben Diaz"],
    ["Jacksonville Armada U16", "U16", "Boys", "Mia Ferrer"],
    ["Naples United U16", "U16", "Boys", "Paul Grant"],
    ["Lakeland FC U16", "U16", "Boys", "Andre Hill"],
    ["Palm Beach United U16", "U16", "Boys", "Sofia Lund"],
  ]);
  addPlayers(gulf.tenantId, [
    [gTeams[0], "Diego Santos", "Forward", 9, "Tampa, FL", "7 goals in group stage"],
    [gTeams[0], "Kai Nakamura", "Midfielder", 8, "Tampa, FL", "Tournament MVP candidate"],
    [gTeams[1], "Elijah Brooks", "Goalkeeper", 1, "Orlando, FL", "3 clean sheets"],
    [gTeams[2], "Mateo Vargas", "Defender", 4, "Sarasota, FL", "Team captain"],
    [gTeams[3], "Noah Kim", "Winger", 11, "Clearwater, FL", "4 assists"],
    [gTeams[4], "Lucas Meyer", "Forward", 7, "Jacksonville, FL", "5 goals"],
  ]);
  addCoaches(gulf.tenantId, [
    ["Marco Vela", "Tournament Director", "USSF A", "marco@gulfcoastclassic.com"],
    ["Renee Baxter", "Referee Assignor", "USSF Referee", "renee@gulfcoastclassic.com"],
  ]);
  addGames(gulf.tenantId, [
    { teamIndex: 0, teamIds: gTeams, opponent: "Orlando City North", competition: "Gulf Coast Cup U16", venue: "Field 1", home: true, startsAt: at(-2, 15), status: "final", scoreFor: 3, scoreAgainst: 1, round: "Group A" },
    { teamIndex: 2, teamIds: gTeams, opponent: "Clearwater Chargers", competition: "Gulf Coast Cup U16", venue: "Field 2", home: true, startsAt: at(-2, 17), status: "final", scoreFor: 2, scoreAgainst: 2, round: "Group A" },
    { teamIndex: 4, teamIds: gTeams, opponent: "Naples United", competition: "Gulf Coast Cup U16", venue: "Field 3", home: true, startsAt: at(-2, 15), status: "final", scoreFor: 1, scoreAgainst: 0, round: "Group B" },
    { teamIndex: 6, teamIds: gTeams, opponent: "Palm Beach United", competition: "Gulf Coast Cup U16", venue: "Field 4", home: true, startsAt: at(-2, 17), status: "final", scoreFor: 0, scoreAgainst: 4, round: "Group B" },
    { teamIndex: 0, teamIds: gTeams, opponent: "Clearwater Chargers", competition: "Gulf Coast Cup U16", venue: "Field 1", home: true, startsAt: at(-1, 12, 0), status: "final", scoreFor: 1, scoreAgainst: 0, round: "Group A" },
    { teamIndex: 2, teamIds: gTeams, opponent: "Orlando City North", competition: "Gulf Coast Cup U16", venue: "Field 2", home: true, startsAt: at(-1, 12), status: "final", scoreFor: 2, scoreAgainst: 2, round: "Group A" },
    { teamIndex: 4, teamIds: gTeams, opponent: "Palm Beach United", competition: "Gulf Coast Cup U16", venue: "Field 3", home: true, startsAt: at(-1, 12), status: "final", scoreFor: 0, scoreAgainst: 3, round: "Group B" },
    { teamIndex: 6, teamIds: gTeams, opponent: "Naples United", competition: "Gulf Coast Cup U16", venue: "Field 4", home: true, startsAt: at(-1, 12), status: "final", scoreFor: 3, scoreAgainst: 2, round: "Group B" },
    { teamIndex: 0, teamIds: gTeams, opponent: "Naples United", competition: "Gulf Coast Cup U16", venue: "Field 1", home: true, startsAt: at(0, 9), status: "final", scoreFor: 2, scoreAgainst: 1, round: "Semifinal" },
    { teamIndex: 2, teamIds: gTeams, opponent: "Palm Beach United", competition: "Gulf Coast Cup U16", venue: "Field 1", home: true, startsAt: at(0, 11), status: "final", scoreFor: 1, scoreAgainst: 2, round: "Semifinal" },
    { teamIndex: 0, teamIds: gTeams, opponent: "Palm Beach United", competition: "Gulf Coast Cup U16", venue: "Championship Field", home: true, startsAt: at(0, 16), status: "scheduled", round: "Final" },
  ]);
  addStandings(gulf.tenantId, "Group A", [
    ["Tampa Bay Rowdies U16", 2, 1, 0, 4, 1],
    ["Clearwater Chargers U16", 1, 1, 1, 2, 2],
    ["Orlando City North U16", 0, 2, 1, 3, 5],
    ["Sarasota Metros U16", 0, 2, 1, 4, 5],
  ]);
  addStandings(gulf.tenantId, "Group B", [
    ["Palm Beach United U16", 3, 0, 0, 7, 0],
    ["Naples United U16", 1, 0, 2, 5, 5],
    ["Lakeland FC U16", 1, 0, 2, 3, 6],
    ["Jacksonville Armada U16", 0, 0, 3, 1, 5],
  ]);
  addEvents(gulf.tenantId, [
    ["College Coaches Showcase", "Friday night session in front of 14 college coaches.", "Championship Field, Tampa", "Included", "/images/hero-stadium.jpg", "", 0],
    ["Tournament Kickoff Party", "Food trucks, music and team check-in.", "Channelside Plaza", "Free", "/images/hero-stadium.jpg", "", -1],
    ["Final & Awards Ceremony", "Championship match followed by the trophy presentation.", "Championship Field, Tampa", "$10", "/images/hero-stadium.jpg", "", 0],
  ]);
  addNews(gulf.tenantId, [
    ["Semifinal day: Rowdies and Palm Beach advance", "Tournament", "The final is set after two tight semifinals on Saturday morning.", "<p>Tampa Bay Rowdies U16 and Palm Beach United U16 will meet in the championship match after semifinal wins.</p>", "/images/hero-stadium.jpg", 0],
    ["Parking and check-in for finals day", "Logistics", "Gates open at 2pm. Team check-in is at the north tent.", "<p>All teams should check in 45 minutes before kickoff at the north tent.</p>", "/images/hero-stadium.jpg", -1],
    ["Group stage recap", "Tournament", "Eight teams, twelve games and a lot of goals on day one.", "<p>Day one of the Gulf Coast Classic is in the books.</p>", "/images/hero-stadium.jpg", -2],
  ]);
  addSponsors(gulf.tenantId, [
    ["Tampa Sports Commission", "Presenting partner", "https://example.com"],
    ["Channelside Plaza", "Venue partner", "https://example.com"],
    ["Gulf Coast FC", "Host club", "https://example.com"],
    ["Sunshine Kit Co.", "Equipment partner", "https://example.com"],
  ]);
  addPrograms(gulf.tenantId, [
    ["U16 Boys", "2008–2010 birth years", "$495/team", "Group stage plus playoffs, three games guaranteed.", "May 28–30", "2027"],
    ["U18 Boys", "2006–2008 birth years", "$545/team", "Group stage plus playoffs, three games guaranteed.", "May 28–30", "2027"],
  ]);
  addGallery(gulf.tenantId, [
    ["Opening day", "/images/hero-stadium.jpg", "Field 1 at kickoff."],
    ["Semifinal action", "/images/hero-action.jpg", "Rowdies vs. Naples."],
    ["College showcase", "/images/gallery-huddle.jpg", "Coaches watch the Friday session."],
    ["Team check-in", "/images/hero-stadium.jpg", "The north tent on day one."],
  ]);
  addMedia(gulf.tenantId, [["hero-stadium.jpg", "/images/hero-stadium.jpg", 163005]]);
  const gulfForm = addForm(gulf.tenantId, "Team entry form", "Team registration for the Gulf Coast Classic.");
  addSubmissions(gulf.tenantId, gulfForm, [
    ["Angela Ruiz", "angela.ruiz@example.com", "(813) 555-0102", "U16 team from Brandon — can we still enter?", -1, "new"],
    ["Mike Chen", "mike.chen@example.com", "(407) 555-0114", "Orlando club looking for two U18 entries.", -3, "contacted"],
    ["Sandra Whitfield", "sandra.whitfield@example.com", "(904) 555-0170", "Do you offer a multi-team discount?", -7, "archived"],
  ]);
  addInvoices(gulf.tenantId, "pro", 2, ["paid", "paid"]);

  /* ----------------------------- Publishing ------------------------------- */
  const publishPlan: Record<string, string[]> = {
    [lakeside.tenantId]: ["home", "teams", "schedule", "registration"],
    [summit.tenantId]: ["home", "teams", "training", "contact"],
    [pine.tenantId]: ["home", "schedule", "registration"],
    [metro.tenantId]: ["home", "programs", "membership", "about"],
    [gulf.tenantId]: ["home", "schedule", "bracket", "register"],
  };
  for (const tenantId of Object.keys(publishPlan)) {
    const website = websiteByTenant(tenantId);
    if (!website) continue;
    for (const page of pagesByWebsite(website.id)) {
      if (publishPlan[tenantId].includes(page.slug) || page.isHome) {
        publishPage(tenantId, page.id);
      }
    }
  }

  const lakesideSite = websiteByTenant(lakeside.tenantId);
  if (lakesideSite) {
    updateRecord("websites", lakesideSite.id, { publishedAt: iso(-6), status: "live" });
  }

  /* ------------------------------ Platform -------------------------------- */
  const settings: [string, unknown][] = [
    ["brand", { name: "Clubline", tagline: "Sports websites that update themselves.", supportEmail: "support@clubline.app" }],
    ["signups", { open: true, requireApproval: false, trialDays: 14 }],
    ["defaults", { plan: "starter", template: "elite-soccer", timezone: "America/Chicago" }],
    ["limits", { maxPagesPerSite: 200, maxUploadMb: 20, maxTenants: 500 }],
    ["maintenance", { enabled: false, message: "" }],
    ["features", { ai: true, domains: true, billing: true, support: true }],
  ];
  settings.forEach(([key, value]) =>
    insertRecord("platform_settings", { key, value, updatedAt: iso(-30) }),
  );

  const ticketSeeds: [string, string, string, string, string, number][] = [
    [lakeside.tenantId, "Custom domain verification stuck", "We added lakesideunited.com but DNS still shows pending in one tool. Can you check?", "high", "open", -1],
    [summit.tenantId, "Add a second admin user", "Our team manager needs editor access to the site. How do I add her?", "normal", "pending", -3],
    [pine.tenantId, "Registration form email notifications", "Can form submissions go to the board email instead of the site owner?", "normal", "resolved", -9],
  ];
  ticketSeeds.forEach(([tenantId, subject, message, priority, status, offset]) =>
    insertRecord("tickets", {
      tenantId,
      userId: null,
      subject,
      message,
      priority,
      status,
      reply: status === "resolved" ? "Notifications can be routed from Settings → Notifications. Updated your account." : "",
      createdAt: iso(offset),
      updatedAt: iso(offset + 1),
    }),
  );

  const audits: [string, string, string, string, number][] = [
    ["tenant.create", "Lakeside United SC", "Created tenant and starter workspace", lakeside.tenantId, -210],
    ["template.install", "Elite Soccer Club", "Installed template elite-soccer", lakeside.tenantId, -209],
    ["page.publish", "Home", "Published /home", lakeside.tenantId, -6],
    ["billing.change_plan", "Pro", "Moved from growth to pro", lakeside.tenantId, -40],
    ["tenant.impersonate", "Lakeside United SC", "Support impersonation for domain issue", lakeside.tenantId, -1],
    ["template.install", "Tournament Organizer", "Installed template tournament-organizer", gulf.tenantId, -59],
    ["billing.payment_failed", "Enterprise", "Card declined on renewal", metro.tenantId, -2],
    ["page.publish", "Home", "Published /home", metro.tenantId, -4],
    ["tenant.suspend", "Old Harbour FC", "Tenant suspended for non-payment", "ten_archived", -45],
    ["settings.update", "platform.maintenance", "Maintenance mode toggled off", "", -20],
  ];
  audits.forEach(([action, target, detail, tenantId, offset]) =>
    insertRecord("audit_logs", {
      tenantId: tenantId || null,
      actorId: null,
      actorEmail: "admin@clubline.app",
      action,
      target,
      detail,
      ip: "127.0.0.1",
      createdAt: iso(offset),
    }),
  );

  insertRecord("notifications", { tenantId: null, title: "Welcome to Clubline", body: "Five demo organizations are seeded and ready to explore.", kind: "info", read: false, createdAt: iso(-20) });
  insertRecord("notifications", { tenantId: metro.tenantId, title: "Payment failed", body: "The Enterprise renewal was declined. Retry the card from Subscription.", kind: "billing", read: false, createdAt: iso(-2) });
  insertRecord("notifications", { tenantId: lakeside.tenantId, title: "New registration request", body: "Marisol Vega requested a U10 tryout.", kind: "registration", read: false, createdAt: iso(-1) });
  insertRecord("notifications", { tenantId: gulf.tenantId, title: "Final scheduled", body: "Championship match is set for 4:00 PM at Championship Field.", kind: "site", read: true, createdAt: iso(0) });

  /* --------------------------- Traffic history ---------------------------- */
  const viewSeeds: [string, string][] = [
    [lakeside.tenantId, "/"],
    [summit.tenantId, "/"],
    [pine.tenantId, "/"],
    [metro.tenantId, "/"],
    [gulf.tenantId, "/"],
  ];
  const weights = [46, 24, 15, 9, 6];
  for (let day = 30; day >= 0; day -= 1) {
    viewSeeds.forEach(([tenantId, path], index) => {
      const base = weights[index];
      const jitter = (day * 7 + index * 13) % 9;
      const count = Math.max(1, Math.round((base / 3) * (0.5 + ((day % 5) / 5)) + jitter));
      for (let n = 0; n < count; n += 1) {
        insertRecord("site_views", {
          tenantId,
          pageId: "",
          path: path === "/" && n % 4 === 0 ? "/schedule" : path,
          referrer: n % 5 === 0 ? "google.com" : n % 7 === 0 ? "facebook.com" : "",
          createdAt: iso(-day),
        });
      }
    });
  }

  void pagesByWebsite;
  void nowIso;
  void (["hero", "schedule", "registration"] as SectionType[]);
}

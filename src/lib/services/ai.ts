import type { PlanKey, SectionType } from "@/lib/types";
import { SECTION_MAP } from "@/lib/sections/catalog";
import { aiKey } from "@/lib/services/integrations";

export type AiKind =
  | "hero"
  | "copy"
  | "seo"
  | "faq"
  | "rewrite"
  | "section-ideas"
  | "template-advice"
  | "page-plan";

export interface AiSectionDraft {
  type: SectionType;
  content: Record<string, string>;
}

export interface AiPagePlan {
  title: string;
  seoTitle: string;
  seoDescription: string;
  sections: AiSectionDraft[];
}

export interface AiRequest {
  kind: AiKind;
  brief: string;
  organization: string;
  sport: string;
  planKey?: PlanKey;
  /** Content field being edited, used to rewrite the real text. */
  field?: string;
  fieldLabel?: string;
  current?: string;
  /** Section types already on the page, so suggestions fit the page. */
  existing?: string[];
  /** Section types this tenant may add; plans are trimmed to these. */
  allowed?: string[];
}

export interface AiResult {
  provider: "openai" | "local";
  suggestions: string[];
  note: string;
  plan?: AiPagePlan;
}

const SYSTEM = `You are a senior sports marketing copywriter and web editor for youth clubs, academies, leagues and training facilities in the United States.
Write concise, confident, benefit-led copy. Never invent scores, statistics, named people, prices or claims about real results.
Return plain text unless JSON is requested, in which case return JSON only with no commentary or code fences.`;

function localSuggestions(request: AiRequest): string[] {
  const org = request.organization;
  const sport = request.sport.toLowerCase();
  const brief = request.brief.trim() || "our club";
  const current = (request.current || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const options: Record<AiKind, string[]> = {
    hero: [
      `${sport === "soccer" ? "Built for the badge." : "Where the work shows up."}\n\n${org} — ${brief}. Every update, result and registration in one place, managed by the people who run the program.`,
      `Every season starts here.\n\n${brief}. Join the families who call ${org} home.`,
      `Train. Compete. Belong.\n\n${org} is built for players who want more from their ${sport} season — and for the parents who make it possible.`,
    ],
    copy: [
      `${brief}\n\nAt ${org} we believe progress is built in small, repeatable moments: a better first touch, a calmer decision, a teammate who trusts you. Our coaches plan every session around what each player actually needs next, then measure it.`,
      `Why families choose ${org}\n\n${brief} We keep groups small, coaches accessible and costs honest. Every player gets a clear next step — and every family knows what is happening next week.`,
    ],
    seo: [
      `${org} | ${sport} programs, schedules and registration\n\nOfficial home of ${org}. Find ${sport} programs, schedules, results, coaches and registration information in one place.`,
      `${org} — ${brief}\n\nJoin ${org} for ${sport} programs built for every age and level. View schedules, meet the coaches and register online.`,
    ],
    faq: [
      `What ages do you serve?|We run programs from age 4 through high school, with separate groups for beginners and experienced players.\nDo you offer financial aid?|Yes. Roughly one in five families receives support. Email us and we will send a short, private form.\nWhat should we bring?|Cleats or sneakers, water and shin guards where required. We lend the rest.`,
      `Can my child try before registering?|Every program starts with a free trial session.\nWho coaches the sessions?|Licensed, background-checked coaches, with at least two staff on site for every group.\nWhere do we park?|Free lot on the north side of the facility, plus overflow parking on weekends.`,
    ],
    rewrite: [
      `${brief}\n\nRewritten in a clearer, warmer voice: ${current ? current.slice(0, 260) : brief} — with a direct next step for the reader.`,
      `${brief}\n\nA shorter version: what we offer, who it is for, and the one action to take next.`,
    ],
    "section-ideas": [
      "Add a Schedule section directly under the hero: families look for the next game before anything else.",
      "Add Registration next, with a short promise about response time.",
      "Add Coach profiles before the testimonial to build trust with new parents.",
      "Finish with Sponsors and Contact so partners and families both find what they need.",
    ],
    "template-advice": [
      `For a ${sport} organization, start with a dark, results-first layout, then swap the accent color to your club color. Keep the hero to one headline and one action.`,
    ],
    "page-plan": [],
  };
  return options[request.kind] ?? options.copy;
}

/* ------------------------------- page plans ------------------------------- */

const PLAN_ORDER: SectionType[] = [
  "hero",
  "announcement",
  "scoreboard",
  "about",
  "programs",
  "schedule",
  "results",
  "coaches",
  "testimonial",
  "gallery",
  "faq",
  "registration",
  "cta",
];

/** A believable page when no API key is configured, built from real section keys. */
function localPlan(request: AiRequest): AiPagePlan {
  const org = request.organization;
  const sport = request.sport || "sports";
  const brief = request.brief.trim();
  const allowed = new Set(request.allowed ?? PLAN_ORDER);
  const entry = brief ? brief.charAt(0).toLowerCase() + brief.slice(1) : `a home for every ${sport} family in the city`;

  const drafts: Record<string, Record<string, string>> = {
    hero: {
      eyebrow: `${org} · ${sport}`,
      headline: `${sport.charAt(0).toUpperCase()}${sport.slice(1)} that keeps its promises.`,
      sub: `Programs, schedules, coaches and registration for ${org} — ${entry}.`,
      ctaLabel: "Join the club",
      badge: "New season",
    },
    announcement: { text: "Registration for the new season is open — limited spots in the younger age groups." },
    scoreboard: { title: "Matchday" },
    about: {
      eyebrow: "Our story",
      heading: `More than a ${sport} club.`,
      body: `<p>${org} started with one team and a borrowed field. Today families come here for coaching they can trust, costs they can plan around and a clubhouse that stays open too late.</p><p>Every session is led by a licensed, background-checked coach, and every player gets a clear next step.</p>`,
      bullets: "Licensed coaching\nScholarships available\nFree equipment library",
    },
    programs: {
      title: "Programs & pathways",
      sub: "Pick the group that fits your player. Every program includes a free trial session.",
    },
    schedule: { title: "Schedule", sub: "Upcoming games, updated by the club." },
    results: { title: "Recent results" },
    coaches: { title: "The coaching staff", sub: "Every session is led by a licensed, background-checked coach." },
    testimonial: {
      quote: "The coaches know every kid by name. My daughter joined at six and has never asked to skip a practice.",
      name: "Club parent",
      role: "Parent",
    },
    gallery: { title: "Matchday gallery" },
    faq: {
      title: "Questions, answered",
      items:
        "Can my child try before registering?|Every program starts with a free trial session.\nWhat should we bring?|Cleats or sneakers, water and shin guards where required. We lend the rest.\nDo you offer financial aid?|Yes. Ask before you pay anything — the form is short and private.",
    },
    registration: {
      title: "Join the club",
      sub: "Tell us about your player and a coach will reach out within two business days.",
      cta: "Request a spot",
      note: "No payment required to register interest.",
    },
    cta: {
      headline: "Ready for the next season?",
      sub: `Join the families who make ${org} work.`,
      ctaLabel: "Become a member",
    },
  };

  const sections: AiSectionDraft[] = PLAN_ORDER.filter((type) => allowed.has(type) && drafts[type]).map((type) => ({
    type,
    content: drafts[type],
  }));

  return {
    title: `${org} — ${sport}`,
    seoTitle: `${org} | ${sport} programs, schedules and registration`,
    seoDescription: `Official home of ${org}. ${sport.charAt(0).toUpperCase()}${sport.slice(1)} programs, schedules, coaches and online registration in one place.`,
    sections,
  };
}

function parseJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.search(/[[{]/);
  if (start === -1) return null;
  const end = Math.max(raw.lastIndexOf("}"), raw.lastIndexOf("]"));
  if (end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** Models return either {"options": [...]} or blank-line separated text; accept both. */
function parseOptions(text: string): string[] {
  const parsed = parseJson(text) as { options?: unknown } | null;
  if (parsed && Array.isArray(parsed.options)) {
    return parsed.options
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .map((value) => value.trim().slice(0, 1200))
      .slice(0, 4);
  }
  return text
    .split(/\n\s*---+\s*\n|\n\s*\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 4);
}

const RICH_TAGS = new Set(["p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "h3"]);

/** Keeps AI rich text to simple formatting so the canvas never renders injected markup. */
function cleanRich(value: string): string {
  const stripped = value
    .replace(/<\s*(script|style|iframe|object|embed|svg)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (match, tag: string) => (RICH_TAGS.has(tag.toLowerCase()) ? match.replace(/\son\w+="[^"]*"/gi, "") : ""));
  return stripped.slice(0, 2000);
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Drops invented section types and unknown fields, so a plan always merges cleanly. */
function normalizePlan(value: unknown, allowed: string[]): AiPagePlan | null {
  const record = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  const rawSections = record && Array.isArray(record.sections) ? record.sections : [];
  const seen = new Set<string>();
  const sections: AiSectionDraft[] = [];

  for (const entry of rawSections) {
    if (sections.length >= 10) break;
    if (!entry || typeof entry !== "object") continue;
    const draft = entry as Record<string, unknown>;
    const type = text(draft.type, 40) as SectionType;
    if (!allowed.includes(type) || seen.has(type)) continue;
    const def = SECTION_MAP[type];
    if (!def) continue;
    const known = new Set(def.fields.map((field) => field.key));
    const content: Record<string, string> = {};
    const rawContent = draft.content && typeof draft.content === "object" ? (draft.content as Record<string, unknown>) : {};
    for (const [key, raw] of Object.entries(rawContent)) {
      if (!known.has(key) || typeof raw !== "string") continue;
      const fieldDef = def.fields.find((field) => field.key === key);
      const cleaned = fieldDef?.type === "richtext" ? cleanRich(raw) : raw.trim();
      if (cleaned) content[key] = cleaned.slice(0, 1200);
    }
    seen.add(type);
    sections.push({ type, content });
  }

  if (!sections.length) return null;
  return {
    title: text(record?.title, 80),
    seoTitle: text(record?.seoTitle, 70),
    seoDescription: text(record?.seoDescription, 180),
    sections,
  };
}

/* --------------------------------- request -------------------------------- */

function userPrompt(request: AiRequest): string {
  if (request.kind === "page-plan") {
    return [
      `Organization: ${request.organization}`,
      `Sport: ${request.sport}`,
      request.existing?.length ? `Sections already on the page: ${request.existing.join(", ")}` : "The page is being drafted from scratch.",
      `Brief: ${request.brief || "A complete, credible club home page."}`,
      `Allowed section types: ${(request.allowed ?? []).join(", ")}`,
      `Return JSON only in this shape:
{"title":"page title","seoTitle":"under 60 characters","seoDescription":"under 155 characters","sections":[{"type":"hero","content":{"headline":"...","sub":"..."}}]}`,
      "Rules: 6 to 9 sections, start with hero and end with registration or cta, never repeat a type, only use allowed types, only use content keys the section supports (headline, sub, title, eyebrow, quote, name, role, items, body, bullets, text, ctaLabel, note), keep every string under 240 characters, and never invent scores, named people, prices or statistics.",
    ].join("\n");
  }
  return [
    `Task: ${request.kind}`,
    `Organization: ${request.organization}`,
    `Sport: ${request.sport}`,
    request.fieldLabel ? `Field: ${request.fieldLabel}` : "",
    request.current ? `Current text to improve: ${request.current.replace(/<[^>]*>/g, " ").slice(0, 1200)}` : "",
    request.existing?.length ? `Sections already on this page: ${request.existing.join(", ")}` : "",
    `Brief: ${request.brief || "Write something credible for this page."}`,
    `Return JSON only: {"options":["first option","second option","third option"]}. Each option is a complete replacement for the field, plain text, no numbering, no labels.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * The AI assistant drafts content for review; it never writes directly to a page.
 * With an API key configured it calls the Freebuff OpenAI-compatible endpoint,
 * otherwise it falls back to a clearly-labelled local generator.
 */
export async function generateCopy(request: AiRequest): Promise<AiResult> {
  // Reads the key saved in Admin → Settings, then falls back to OPENAI_API_KEY.
  const key = aiKey();
  const wantsPlan = request.kind === "page-plan";

  if (!key) {
    return wantsPlan
      ? {
          provider: "local",
          suggestions: [],
          plan: localPlan(request),
          note: "Local draft — add an OpenAI key in Admin → Settings for a model-written page.",
        }
      : {
          provider: "local",
          suggestions: localSuggestions(request),
          note: "Local assistant — add an OpenAI key in Admin → Settings to use a hosted model.",
        };
  }

  try {
    const response = await fetch(`${process.env.AI_BASE_URL ?? "https://freebuff.com/api/v1/paid"}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.AI_MODEL ?? "gpt-4o-mini",
        temperature: wantsPlan ? 0.5 : 0.7,
        max_tokens: wantsPlan ? 1400 : 500,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userPrompt(request) },
        ],
      }),
    });
    if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error("Empty response");

    if (wantsPlan) {
      const plan = normalizePlan(parseJson(content), request.allowed ?? []);
      if (!plan) throw new Error("Unusable plan");
      return {
        provider: "openai",
        suggestions: [],
        plan,
        note: "Drafted by AI. Sections are appended to the page and can be undone.",
      };
    }

    const suggestions = parseOptions(content);
    if (!suggestions.length) throw new Error("Empty response");
    return { provider: "openai", suggestions, note: "Generated by AI. Review before applying." };
  } catch (error) {
    const message = error instanceof Error ? error.message : "error";
    return wantsPlan
      ? {
          provider: "local",
          suggestions: [],
          plan: localPlan(request),
          note: `AI provider unavailable (${message}). Local draft shown.`,
        }
      : {
          provider: "local",
          suggestions: localSuggestions(request),
          note: `AI provider unavailable (${message}). Local suggestions shown.`,
        };
  }
}

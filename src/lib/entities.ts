import type { TableName } from "@/lib/db/repo";
import { formatShortDate, formatTime } from "@/lib/format";

export type EntityKey = "teams" | "players" | "coaches" | "games" | "standings" | "events" | "news" | "sponsors" | "programs" | "gallery" | "forms";

export interface EntityField {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "checkbox" | "datetime" | "image";
  required?: boolean;
  options?: { value: string; label: string }[];
  from?: "teams" | "divisions";
  placeholder?: string;
  hint?: string;
  defaultValue?: string | number | boolean;
  min?: number;
  max?: number;
}

export interface EntityColumn {
  name: string;
  label: string;
  render?: (row: Record<string, unknown>, helpers: { teamName: (id: string) => string; timezone: string }) => string;
}

export interface EntityConfig {
  key: EntityKey;
  table: TableName;
  label: string;
  singular: string;
  route: string;
  description: string;
  emptyText: string;
  columns: EntityColumn[];
  fields: EntityField[];
  defaults?: Record<string, unknown>;
}

const gender = [
  { value: "Mixed", label: "Mixed" },
  { value: "Boys", label: "Boys" },
  { value: "Girls", label: "Girls" },
  { value: "Open", label: "Open" },
];

export const ENTITIES: Record<EntityKey, EntityConfig> = {
  teams: {
    key: "teams",
    table: "teams",
    label: "Teams",
    singular: "team",
    route: "/dashboard/teams",
    description: "Squads power the team directory, roster filters and player assignments.",
    emptyText: "Add your first squad to start building the team directory.",
    columns: [
      { name: "name", label: "Team" },
      { name: "ageGroup", label: "Age group" },
      { name: "coach", label: "Coach" },
    ],
    fields: [
      { name: "name", label: "Team name", type: "text", required: true, placeholder: "U14 Elite" },
      { name: "ageGroup", label: "Age group", type: "text", placeholder: "U14" },
      { name: "gender", label: "Gender", type: "select", options: gender, defaultValue: "Mixed" },
      { name: "coach", label: "Head coach", type: "text", placeholder: "Coach name" },
      { name: "sortOrder", label: "Display order", type: "number", defaultValue: 0 },
    ],
  },
  players: {
    key: "players",
    table: "players",
    label: "Players",
    singular: "player",
    route: "/dashboard/players",
    description: "Player cards show up on the roster section, ordered by jersey number.",
    emptyText: "Add players and assign them to a squad.",
    columns: [
      { name: "number", label: "#" },
      { name: "name", label: "Player" },
      { name: "teamId", label: "Squad", render: (row, helpers) => helpers.teamName(String(row.teamId)) },
      { name: "position", label: "Position" },
      { name: "stats", label: "Stats" },
    ],
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "teamId", label: "Squad", type: "select", required: true, from: "teams" },
      { name: "number", label: "Jersey number", type: "number", min: 0, max: 99, defaultValue: 0 },
      { name: "position", label: "Position", type: "text", placeholder: "Midfielder" },
      { name: "height", label: "Height", type: "text", placeholder: "5'10\"" },
      { name: "hometown", label: "Hometown", type: "text" },
      { name: "stats", label: "Season stat line", type: "text", placeholder: "9 goals · 6 assists" },
      { name: "bio", label: "Short bio", type: "textarea" },
      { name: "photoUrl", label: "Photo", type: "image", placeholder: "/images/… or https://" },
    ],
  },
  coaches: {
    key: "coaches",
    table: "coaches",
    label: "Coaches",
    singular: "coach",
    route: "/dashboard/coaches",
    description: "Coaching staff profiles appear in the coach sections and team pages.",
    emptyText: "Add the coaching staff so families know who runs each session.",
    columns: [
      { name: "name", label: "Coach" },
      { name: "role", label: "Role" },
      { name: "license", label: "License" },
      { name: "email", label: "Email" },
    ],
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", placeholder: "Head Coach" },
      { name: "license", label: "License / certification", type: "text", placeholder: "USSF A" },
      { name: "email", label: "Email", type: "text" },
      { name: "bio", label: "Bio", type: "textarea" },
      { name: "photoUrl", label: "Photo", type: "image" },
    ],
  },
  games: {
    key: "games",
    table: "games",
    label: "Games",
    singular: "game",
    route: "/dashboard/schedule",
    description: "One schedule powers fixtures, the scoreboard, results and the ticker on your site.",
    emptyText: "Add your first game to build the schedule.",
    columns: [
      { name: "startsAt", label: "When", render: (row, helpers) => `${formatShortDate(String(row.startsAt), helpers.timezone)} · ${formatTime(String(row.startsAt), helpers.timezone)}` },
      { name: "opponent", label: "Opponent" },
      { name: "teamId", label: "Squad", render: (row, helpers) => helpers.teamName(String(row.teamId)) },
      { name: "competition", label: "Competition" },
      { name: "status", label: "Status" },
      {
        name: "scoreFor",
        label: "Score",
        render: (row) => (row.status === "final" ? `${row.scoreFor ?? 0}–${row.scoreAgainst ?? 0}` : "—"),
      },
    ],
    fields: [
      { name: "teamId", label: "Squad", type: "select", required: true, from: "teams" },
      { name: "opponent", label: "Opponent", type: "text", required: true },
      { name: "startsAt", label: "Date & time", type: "datetime", required: true },
      { name: "competition", label: "Competition", type: "text", placeholder: "Premier Division" },
      { name: "venue", label: "Venue", type: "text" },
      { name: "home", label: "Home game", type: "checkbox", defaultValue: true },
      { name: "status", label: "Status", type: "select", options: [{ value: "scheduled", label: "Scheduled" }, { value: "final", label: "Final" }, { value: "live", label: "In progress" }], defaultValue: "scheduled" },
      { name: "scoreFor", label: "Score for", type: "number", min: 0 },
      { name: "scoreAgainst", label: "Score against", type: "number", min: 0 },
      { name: "round", label: "Round (for brackets)", type: "text", placeholder: "Semifinal" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  standings: {
    key: "standings",
    table: "standings",
    label: "Standings",
    singular: "standing",
    route: "/dashboard/standings",
    description: "League tables are grouped by division; points are calculated from wins and draws when left at zero.",
    emptyText: "Add the teams in your division to publish a table.",
    columns: [
      { name: "team", label: "Team" },
      { name: "division", label: "Division" },
      { name: "won", label: "W" },
      { name: "drawn", label: "D" },
      { name: "lost", label: "L" },
      { name: "points", label: "Pts" },
    ],
    fields: [
      { name: "team", label: "Team", type: "text", required: true },
      { name: "division", label: "Division", type: "text", placeholder: "Premier Division" },
      { name: "played", label: "Played", type: "number", min: 0 },
      { name: "won", label: "Won", type: "number", min: 0 },
      { name: "drawn", label: "Drawn", type: "number", min: 0 },
      { name: "lost", label: "Lost", type: "number", min: 0 },
      { name: "pointsFor", label: "Points / goals for", type: "number", min: 0 },
      { name: "pointsAgainst", label: "Points / goals against", type: "number", min: 0 },
      { name: "points", label: "League points", type: "number", min: 0, hint: "Leave 0 to calculate from wins and draws." },
    ],
  },
  events: {
    key: "events",
    table: "events",
    label: "Events",
    singular: "event",
    route: "/dashboard/events",
    description: "Camps, tryouts, fundraisers and club nights. Featured in the events section.",
    emptyText: "Add an event so families know what is coming up.",
    columns: [
      { name: "title", label: "Event" },
      { name: "startsAt", label: "Date", render: (row, helpers) => formatShortDate(String(row.startsAt), helpers.timezone) },
      { name: "location", label: "Location" },
      { name: "price", label: "Price" },
    ],
    fields: [
      { name: "title", label: "Event name", type: "text", required: true },
      { name: "startsAt", label: "Date & time", type: "datetime", required: true },
      { name: "location", label: "Location", type: "text" },
      { name: "price", label: "Price", type: "text", placeholder: "$95 or Free" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "imageUrl", label: "Image", type: "image" },
    ],
  },
  news: {
    key: "news",
    table: "news",
    label: "News",
    singular: "story",
    route: "/dashboard/news",
    description: "Stories publish to the news section and get their own article URL with SEO metadata.",
    emptyText: "Write your first story. Drafts stay private until published.",
    columns: [
      { name: "title", label: "Headline" },
      { name: "category", label: "Category" },
      { name: "publishedAt", label: "Date", render: (row, helpers) => formatShortDate(String(row.publishedAt), helpers.timezone) },
      { name: "status", label: "Status" },
    ],
    fields: [
      { name: "title", label: "Headline", type: "text", required: true },
      { name: "category", label: "Category", type: "text", placeholder: "Club" },
      { name: "author", label: "Author", type: "text" },
      { name: "publishedAt", label: "Publish date", type: "datetime", required: true },
      { name: "status", label: "Status", type: "select", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }], defaultValue: "published" },
      { name: "excerpt", label: "Excerpt", type: "textarea" },
      { name: "body", label: "Article body", type: "textarea", hint: "Basic HTML allowed: <p>, <strong>, <em>, <ul>, <li>, <h2>." },
      { name: "imageUrl", label: "Image", type: "image" },
    ],
  },
  sponsors: {
    key: "sponsors",
    table: "sponsors",
    label: "Sponsors",
    singular: "sponsor",
    route: "/dashboard/sponsors",
    description: "Sponsor logos and tiers power the partner wall and sponsorship call-outs.",
    emptyText: "Add partners to build the sponsor wall.",
    columns: [
      { name: "name", label: "Sponsor" },
      { name: "tier", label: "Tier" },
      { name: "url", label: "Website" },
    ],
    fields: [
      { name: "name", label: "Sponsor name", type: "text", required: true },
      { name: "tier", label: "Tier", type: "text", placeholder: "Principal partner" },
      { name: "url", label: "Website", type: "text" },
      { name: "logoUrl", label: "Logo", type: "image" },
    ],
  },
  programs: {
    key: "programs",
    table: "programs",
    label: "Programs",
    singular: "program",
    route: "/dashboard/schedule",
    description: "Programs and memberships feed the program cards and pricing tables.",
    emptyText: "Add a program so families can see what you offer.",
    columns: [
      { name: "name", label: "Program" },
      { name: "ages", label: "Ages" },
      { name: "price", label: "Price" },
      { name: "schedule", label: "Schedule" },
    ],
    fields: [
      { name: "name", label: "Program name", type: "text", required: true },
      { name: "ages", label: "Ages", type: "text", placeholder: "U8–U12" },
      { name: "season", label: "Season", type: "text", placeholder: "Fall 2026" },
      { name: "price", label: "Price", type: "text", placeholder: "$145/mo" },
      { name: "schedule", label: "Schedule", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  gallery: {
    key: "gallery",
    table: "gallery",
    label: "Gallery",
    singular: "photo",
    route: "/dashboard/gallery",
    description: "Photos from the media library build the gallery section.",
    emptyText: "Upload photos to the media library, then add them here.",
    columns: [
      { name: "title", label: "Photo" },
      { name: "caption", label: "Caption" },
    ],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "url", label: "Image", type: "image", required: true, placeholder: "/images/…" },
      { name: "caption", label: "Caption", type: "text" },
      { name: "sortOrder", label: "Display order", type: "number", defaultValue: 0 },
    ],
  },
  forms: {
    key: "forms",
    table: "forms",
    label: "Forms",
    singular: "form",
    route: "/dashboard/forms",
    description: "Registration forms on your website save submissions directly to this dashboard.",
    emptyText: "Create a form to start collecting registrations.",
    columns: [
      { name: "name", label: "Form" },
      { name: "description", label: "Description" },
    ],
    fields: [
      { name: "name", label: "Form name", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "active", label: "Accepting submissions", type: "checkbox", defaultValue: true },
    ],
  },
};

export const ENTITY_LIST = Object.values(ENTITIES);

export function entityByKey(key: string): EntityConfig | undefined {
  return ENTITIES[key as EntityKey];
}

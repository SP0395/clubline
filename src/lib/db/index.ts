import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { storageDir } from "@/lib/storage";
import { SCHEMA_SQL } from "./schema";
import { runMigrations } from "./migrations";
import { seedDatabase, syncTemplateCatalog, ensureSuperAdmin } from "./seed";
import { syncDemoShowcase } from "./demo-showcase";

declare global {
  // eslint-disable-next-line no-var
  var __clublineSqlite: DatabaseSync | undefined;
}

const DB_DIR = storageDir("clubline-data", path.join(process.cwd(), "data"));
const DB_FILE = path.join(DB_DIR, "clubline.db");

export function getDb(): DatabaseSync {
  if (globalThis.__clublineSqlite) return globalThis.__clublineSqlite;

  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA_SQL);
  runMigrations(db);

  // Publish the connection before seeding so seed helpers can reuse the same handle.
  globalThis.__clublineSqlite = db;

  const row = db.prepare("SELECT COUNT(*) AS n FROM tenants").get() as { n: number } | undefined;
  if (!row || row.n === 0) seedDatabase();
  ensureSuperAdmin();
  syncTemplateCatalog();
  syncDemoShowcase();

  return db;
}

export function all<T>(sql: string, params: unknown[] = []): T[] {
  return getDb().prepare(sql).all(...(params as never[])) as unknown as T[];
}

export function one<T>(sql: string, params: unknown[] = []): T | undefined {
  return getDb().prepare(sql).get(...(params as never[])) as unknown as T | undefined;
}

export function run(sql: string, params: unknown[] = []) {
  return getDb().prepare(sql).run(...(params as never[]));
}

export function exec(sql: string) {
  getDb().exec(sql);
}

export function transaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}

import type { DatabaseSync } from "node:sqlite";

/**
 * Append-only migrations for databases created by an earlier build.
 * SCHEMA_SQL creates the current shape for new installs; this runner brings
 * older files up to date because `CREATE TABLE IF NOT EXISTS` never alters them.
 */

interface ColumnMigration {
  table: string;
  column: string;
  ddl: string;
}

const V1_COLUMNS: ColumnMigration[] = [
  { table: "users", column: "last_login_at", ddl: "TEXT" },
  { table: "sessions", column: "impersonated_tenant_id", ddl: "TEXT" },
  { table: "websites", column: "custom_domain", ddl: "TEXT" },
  { table: "websites", column: "domain_status", ddl: "TEXT NOT NULL DEFAULT 'pending'" },
  { table: "pages", column: "parent_id", ddl: "TEXT" },
  { table: "pages", column: "nav_label", ddl: "TEXT NOT NULL DEFAULT ''" },
  { table: "pages", column: "show_in_nav", ddl: "INTEGER NOT NULL DEFAULT 1" },
  { table: "pages", column: "template_key", ddl: "TEXT NOT NULL DEFAULT ''" },
  { table: "pages", column: "published_at", ddl: "TEXT" },
  { table: "sections", column: "reusable", ddl: "INTEGER NOT NULL DEFAULT 0" },
  { table: "tickets", column: "user_id", ddl: "TEXT" },
  { table: "tickets", column: "reply", ddl: "TEXT NOT NULL DEFAULT ''" },
  { table: "tickets", column: "updated_at", ddl: "TEXT NOT NULL DEFAULT ''" },
  { table: "subscriptions", column: "cancel_at_period_end", ddl: "INTEGER NOT NULL DEFAULT 0" },
  { table: "subscriptions", column: "stripe_customer_id", ddl: "TEXT" },
  { table: "invoices", column: "description", ddl: "TEXT NOT NULL DEFAULT ''" },
  { table: "invoices", column: "paid_at", ddl: "TEXT" },
  { table: "audit_logs", column: "ip", ddl: "TEXT NOT NULL DEFAULT ''" },
  { table: "notifications", column: "kind", ddl: "TEXT NOT NULL DEFAULT 'info'" },
  { table: "domains", column: "verified_at", ddl: "TEXT" },
];

const V2_COLUMNS: ColumnMigration[] = [
  { table: "subscriptions", column: "payment_brand", ddl: "TEXT NOT NULL DEFAULT ''" },
  { table: "subscriptions", column: "payment_last4", ddl: "TEXT NOT NULL DEFAULT ''" },
];

function hasColumn(db: DatabaseSync, table: string, column: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as unknown as { name: string }[];
  return rows.some((row) => row.name === column);
}

function ensureColumn(db: DatabaseSync, migration: ColumnMigration) {
  if (hasColumn(db, migration.table, migration.column)) return;
  db.exec(`ALTER TABLE ${migration.table} ADD COLUMN ${migration.column} ${migration.ddl}`);
}

export function runMigrations(db: DatabaseSync): void {
  const row = db.prepare("PRAGMA user_version").get() as unknown as { user_version?: number } | undefined;
  const version = Number(row?.user_version ?? 0);
  if (version >= 2) return;

  if (version < 1) {
    for (const migration of V1_COLUMNS) ensureColumn(db, migration);
    db.exec("PRAGMA user_version = 1;");
  }
  for (const migration of V2_COLUMNS) ensureColumn(db, migration);
  db.exec("PRAGMA user_version = 2;");
}

import fs from "node:fs";
import path from "node:path";
import { storageDir } from "../src/lib/storage";

const baseDir = storageDir("clubline-data", path.join(process.cwd(), "data"));
const file = path.join(baseDir, "clubline.db");
for (const suffix of ["", "-wal", "-shm"]) {
  const target = `${file}${suffix}`;
  if (fs.existsSync(target)) fs.rmSync(target);
}

const { getDb } = await import("../src/lib/db/index");
const { all } = await import("../src/lib/db/index");
getDb();

const counts = all<{ name: string; n: number }>(
  "SELECT 'tenants' AS name, COUNT(*) AS n FROM tenants UNION ALL SELECT 'users', COUNT(*) FROM users UNION ALL SELECT 'pages', COUNT(*) FROM pages UNION ALL SELECT 'sections', COUNT(*) FROM sections UNION ALL SELECT 'templates', COUNT(*) FROM templates UNION ALL SELECT 'games', COUNT(*) FROM games UNION ALL SELECT 'versions', COUNT(*) FROM page_versions UNION ALL SELECT 'views', COUNT(*) FROM site_views",
);
console.log("Seeded database", counts);

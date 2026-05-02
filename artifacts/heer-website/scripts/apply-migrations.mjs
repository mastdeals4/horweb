/**
 * Apply HEER website migrations to Supabase.
 * Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/apply-migrations.mjs
 *
 * Or run from the project root with the env vars already set.
 * Requires a service_role key (NOT the anon key) to run DDL.
 */
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.\n" +
    "Get your service_role key from: Supabase Dashboard → Project Settings → API → service_role (secret)\n"
  );
  process.exit(1);
}

const projectRef = supabaseUrl.replace("https://", "").split(".")[0];
const sqlPath = join(__dirname, "../supabase-migrations.sql");
const sql = readFileSync(sqlPath, "utf-8");

console.log(`Applying migrations to project: ${projectRef}`);
console.log("SQL file:", sqlPath);

const response = await fetch(
  `https://api.supabase.com/v1/projects/${projectRef}/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  }
);

if (!response.ok) {
  const body = await response.text();
  console.error("Migration failed:", response.status, body);
  process.exit(1);
}

const result = await response.json();
console.log("✓ Migrations applied successfully.");
console.log("Result:", JSON.stringify(result, null, 2));

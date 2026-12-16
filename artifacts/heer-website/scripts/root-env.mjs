import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const MONOREPO_ROOT = resolve(__dirname, "../../..");

function parseEnvFile(raw) {
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) out[key] = val;
  }
  return out;
}

/**
 * Load public Supabase config from process.env (Bolt/CI) first, then from the
 * monorepo root .env files (.env, .env.local, .env.<mode>, .env.<mode>.local).
 *
 * Security: NEVER reads or returns SUPABASE_SERVICE_ROLE_KEY.
 * Never logs actual env values.
 */
export async function loadRootSupabaseEnv(mode = process.env.NODE_ENV || "production") {
  const candidates = [
    ".env",
    ".env.local",
    `.env.${mode}`,
    `.env.${mode}.local`,
  ];

  const fileEnv = {};
  for (const file of candidates) {
    try {
      const raw = await readFile(resolve(MONOREPO_ROOT, file), "utf8");
      Object.assign(fileEnv, parseEnvFile(raw));
    } catch {
      // File not present; continue.
    }
  }

  const pick = (...keys) => {
    for (const k of keys) {
      const fromProcess = process.env[k]?.trim();
      if (fromProcess) return fromProcess;
    }
    for (const k of keys) {
      const fromFile = fileEnv[k]?.trim();
      if (fromFile) return fromFile;
    }
    return "";
  };

  return {
    url: pick("VITE_SUPABASE_URL", "SUPABASE_URL"),
    anonKey: pick("VITE_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY"),
    siteOrigin: (pick("SITE_ORIGIN") || "https://houseofremedies.in").replace(/\/$/, ""),
  };
}

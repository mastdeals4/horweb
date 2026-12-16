#!/usr/bin/env node
/**
 * Generate public/sitemap.xml from the canonical taxonomy, every published
 * product, and every published House of Remedies blog post (`public_blog_hor`).
 * Run before deploy:  node scripts/generate-sitemap.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SITE = (process.env.SITE_ORIGIN ?? "https://houseofremedies.in").replace(/\/$/, "");

async function loadLocalEnv() {
  try {
    const raw = await readFile(resolve(__dirname, "../.env"), "utf8");
    const out = {};
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
    }
    return out;
  } catch {
    return {};
  }
}

const TAXONOMY = [
  { label: "Crystals",        subs: ["Crystal Bracelets for Men & Women","Tumbled Stone / Pebbles","Crystal Rings","Raw, Rough & Rocks","Healing Necklace | Jaap Mala","Healing Bags","Pendants","Zibu Symbols / Grabovoi Numbers","Zodiac Crystal Bags","Crystal Angels","Crystal Sphere (Balls)","Crystal Grid","Crystal Pyramids","Wands","Personal Pocket Stone"] },
  { label: "Pyramids",        subs: ["Copper Pyramid","Brass Pyramid","Lead Pyramid","Zinc Pyramid","Wooden Pyramid","Jiten Pyramids","Personal Pyramids"] },
  { label: "Feng Shui",       subs: ["Feng Shui Products","Feng Shui Crystals","Feng Shui Painting","Wind Chimes"] },
  { label: "Vastu & Yantras", subs: ["Vastu Remedies","Vastu Yantras","Vastu Enhancer","Vastu Paintings","Vastu Pyramid"] },
  { label: "Handicraft",      subs: ["Marble & Stone Handicraft","Metal Handicraft"] },
  { label: "Dowsing",         subs: ["Dowsing Pendulum","L Dowsing Rod"] },
];

const STATIC_ROUTES = [
  { loc: "/",            priority: "1.0", changefreq: "weekly" },
  { loc: "/products",    priority: "0.9", changefreq: "daily"  },
  { loc: "/bundles",     priority: "0.8", changefreq: "weekly" },
  { loc: "/vastu-guide", priority: "0.7", changefreq: "monthly"},
  { loc: "/blog",        priority: "0.9", changefreq: "daily"  },
  { loc: "/about",       priority: "0.6", changefreq: "monthly"},
  { loc: "/contact",     priority: "0.5", changefreq: "yearly" },
];

function escapeXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[c]);
}

async function fetchProductSlugs(base, key) {
  if (!base || !key) {
    console.warn("[sitemap] SUPABASE_URL/key not set — emitting sitemap without product URLs");
    return [];
  }
  try {
    const url = `${base.replace(/\/$/, "")}/rest/v1/product_web_meta?select=slug,updated_at&is_published=eq.true`;
    const res = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    const rows = await res.json();
    return rows.filter((r) => r.slug).map((r) => ({ slug: r.slug, lastmod: r.updated_at }));
  } catch (err) {
    console.warn("[sitemap] Failed to fetch product slugs:", err.message);
    return [];
  }
}

async function fetchBlogSlugs(base, key) {
  if (!base || !key) return [];
  try {
    const url = `${base.replace(/\/$/, "")}/rest/v1/public_blog_hor?select=slug,updated_at,published_at&order=published_at.desc`;
    const res = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    const rows = await res.json();
    return rows
      .filter((r) => r.slug)
      .map((r) => ({ slug: r.slug, lastmod: r.updated_at || r.published_at }));
  } catch (err) {
    console.warn("[sitemap] Failed to fetch blog slugs:", err.message);
    return [];
  }
}

const localEnv = await loadLocalEnv();
const supabaseUrl =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  localEnv.SUPABASE_URL ||
  localEnv.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  localEnv.VITE_SUPABASE_ANON_KEY;

const [products, blogPosts] = await Promise.all([
  fetchProductSlugs(supabaseUrl, supabaseKey),
  fetchBlogSlugs(supabaseUrl, supabaseKey),
]);
const today = new Date().toISOString().slice(0, 10);

const urls = [];

for (const r of STATIC_ROUTES) {
  urls.push({ loc: SITE + r.loc, lastmod: today, changefreq: r.changefreq, priority: r.priority });
}

for (const cat of TAXONOMY) {
  urls.push({
    loc: `${SITE}/products?category=${encodeURIComponent(cat.label)}`,
    lastmod: today, changefreq: "weekly", priority: "0.8",
  });
  for (const sub of cat.subs) {
    urls.push({
      loc: `${SITE}/products?category=${encodeURIComponent(cat.label)}&sub_category=${encodeURIComponent(sub)}`,
      lastmod: today, changefreq: "weekly", priority: "0.7",
    });
  }
}

for (const p of products) {
  urls.push({
    loc: `${SITE}/products/${p.slug}`,
    lastmod: p.lastmod ? p.lastmod.slice(0, 10) : today,
    changefreq: "weekly",
    priority: "0.9",
  });
}

for (const b of blogPosts) {
  urls.push({
    loc: `${SITE}/blog/${b.slug}`,
    lastmod: b.lastmod ? b.lastmod.slice(0, 10) : today,
    changefreq: "weekly",
    priority: "0.85",
  });
}

const xml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) =>
    `  <url>\n` +
    `    <loc>${escapeXml(u.loc)}</loc>\n` +
    `    <lastmod>${u.lastmod}</lastmod>\n` +
    `    <changefreq>${u.changefreq}</changefreq>\n` +
    `    <priority>${u.priority}</priority>\n` +
    `  </url>`,
  ).join("\n") +
  `\n</urlset>\n`;

const outPath = resolve(__dirname, "../public/sitemap.xml");
await writeFile(outPath, xml, "utf8");
console.log(`[sitemap] wrote ${urls.length} URLs (${blogPosts.length} blog posts) → ${outPath}`);

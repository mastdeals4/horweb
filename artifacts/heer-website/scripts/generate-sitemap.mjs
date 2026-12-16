#!/usr/bin/env node
/**
 * Generate public/sitemap.xml from the canonical taxonomy, every published
 * product, and every published House of Remedies blog post (`public_blog_hor`).
 *
 * Uses ONLY public Supabase credentials (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
 * loaded from process.env or the monorepo root .env.
 *
 * Set ALLOW_INCOMPLETE_SEO=1 to permit offline/local builds without Supabase.
 */
import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRootSupabaseEnv } from "./root-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const allowIncomplete = process.env.ALLOW_INCOMPLETE_SEO === "1";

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

async function fetchPublicRows(base, anonKey, path, label) {
  const url = `${base.replace(/\/$/, "")}/rest/v1/${path}`;
  const res = await fetch(url, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${label} from Supabase (HTTP ${res.status})`);
  }
  return res.json();
}

const { url: supabaseUrl, anonKey, siteOrigin: SITE } = await loadRootSupabaseEnv();

let products = [];
let blogPosts = [];

if (!supabaseUrl || !anonKey) {
  const msg =
    "[sitemap] Missing public Supabase config (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).";
  if (!allowIncomplete) {
    console.error(`${msg} Set ALLOW_INCOMPLETE_SEO=1 only for intentional offline local builds.`);
    process.exit(1);
  }
  console.warn(`${msg} Continuing because ALLOW_INCOMPLETE_SEO=1.`);
} else {
  try {
    const [prodRows, blogRows] = await Promise.all([
      fetchPublicRows(
        supabaseUrl,
        anonKey,
        "product_web_meta?select=slug,updated_at&is_published=eq.true",
        "product_web_meta",
      ),
      fetchPublicRows(
        supabaseUrl,
        anonKey,
        "public_blog_hor?select=slug,updated_at,published_at&order=published_at.desc",
        "public_blog_hor",
      ),
    ]);
    products = prodRows.filter((r) => r.slug).map((r) => ({ slug: r.slug, lastmod: r.updated_at }));
    blogPosts = blogRows
      .filter((r) => r.slug)
      .map((r) => ({ slug: r.slug, lastmod: r.updated_at || r.published_at }));
  } catch (err) {
    const msg = `[sitemap] Supabase fetch error: ${err.message}`;
    if (!allowIncomplete) {
      console.error(`${msg} Aborting incomplete SEO build (set ALLOW_INCOMPLETE_SEO=1 to override).`);
      process.exit(1);
    }
    console.warn(`${msg} Continuing because ALLOW_INCOMPLETE_SEO=1.`);
  }
}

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
console.log(`[sitemap] wrote ${urls.length} URLs (${products.length} products, ${blogPosts.length} blog posts) → ${outPath}`);

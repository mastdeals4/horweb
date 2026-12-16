#!/usr/bin/env node
/**
 * Build-time static SEO prerenderer for /blog and /blog/:slug, plus 301
 * redirect generation from `public_blog_redirects_hor` into dist/public/_redirects.
 *
 * Runs after `vite build`:
 *   - Reads dist/public/index.html
 *   - Fetches published articles from `public_blog_hor`
 *   - Emits dist/public/blog/index.html and dist/public/blog/<slug>/index.html
 *     with full SEO meta tags, Open Graph, Twitter cards, JSON-LD, and
 *     sanitized article HTML inside <div id="root"> for crawlers.
 *   - Prepends 301 redirect rules to dist/public/_redirects.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = resolve(__dirname, "../dist/public");
const SITE = (process.env.SITE_ORIGIN ?? "https://houseofremedies.in").replace(/\/$/, "");
const SITE_NAME = "House of Remedies by Prachi Fulfagar";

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

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

function sanitizeStaticHtml(html) {
  return String(html ?? "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\2/gi, '$1="#"');
}

function injectHeadAndRoot(templateHtml, { headTags, rootHtml, title }) {
  let html = templateHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<\/head>/i, `${headTags}\n  </head>`);
  html = html.replace(/<div id="root"><\/div>/i, `<div id="root">${rootHtml}</div>`);
  return html;
}

const localEnv = await loadLocalEnv();
const supabaseUrl =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  localEnv.VITE_SUPABASE_URL ||
  localEnv.SUPABASE_URL;
const supabaseKey =
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  localEnv.VITE_SUPABASE_ANON_KEY;

let templateHtml;
try {
  templateHtml = await readFile(resolve(DIST_DIR, "index.html"), "utf8");
} catch (err) {
  console.warn("[prerender-blog] dist/public/index.html not found, skipping:", err.message);
  process.exit(0);
}

let posts = [];
let redirects = [];

if (supabaseUrl && supabaseKey) {
  try {
    const base = supabaseUrl.replace(/\/$/, "");
    const headers = { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` };
    const [postsRes, redirRes] = await Promise.all([
      fetch(`${base}/rest/v1/public_blog_hor?select=*&order=published_at.desc`, { headers }),
      fetch(`${base}/rest/v1/public_blog_redirects_hor?select=old_slug,new_slug`, { headers }),
    ]);
    if (postsRes.ok) posts = await postsRes.json();
    if (redirRes.ok) redirects = await redirRes.json();
  } catch (err) {
    console.warn("[prerender-blog] Supabase fetch failed, emitting index shell only:", err.message);
  }
}

// 1. Prerender /blog/index.html
const blogListCanonical = `${SITE}/blog`;
const blogListTitle = `Vastu, Crystal & Remedy Journal · ${SITE_NAME}`;
const blogListDesc =
  "Explore authentic Vastu Shastra guides, crystal healing articles, and practical energy-balancing tips curated by Prachi Fulfagar at House of Remedies.";

const blogListJsonLd = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: `${SITE_NAME} Blog`,
  url: blogListCanonical,
  description: blogListDesc,
};

const blogListHead = [
  `<link rel="canonical" href="${escapeHtml(blogListCanonical)}" />`,
  `<meta property="og:url" content="${escapeHtml(blogListCanonical)}" />`,
  `<meta property="og:title" content="${escapeHtml(blogListTitle)}" />`,
  `<meta property="og:description" content="${escapeHtml(blogListDesc)}" />`,
  `<script type="application/ld+json">${JSON.stringify(blogListJsonLd)}</script>`,
].join("\n    ");

const blogListRoot = `<main style="max-width:960px;margin:0 auto;padding:32px 16px;"><h1>Vastu Wisdom, Crystal Guides &amp; Sacred Living</h1><ul>${posts
  .map(
    (p) =>
      `<li><a href="/blog/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a>${
        p.excerpt ? `<p>${escapeHtml(p.excerpt)}</p>` : ""
      }</li>`,
  )
  .join("")}</ul></main>`;

await mkdir(resolve(DIST_DIR, "blog"), { recursive: true });
await writeFile(
  resolve(DIST_DIR, "blog/index.html"),
  injectHeadAndRoot(templateHtml, {
    title: blogListTitle,
    headTags: blogListHead,
    rootHtml: blogListRoot,
  }),
  "utf8",
);

// 2. Prerender /blog/<slug>/index.html for every published article
for (const post of posts) {
  if (!post.slug) continue;
  const canonical =
    post.canonical_url && /^https?:\/\//i.test(post.canonical_url)
      ? post.canonical_url
      : `${SITE}/blog/${encodeURIComponent(post.slug)}`;
  const seoTitle = post.seo_title?.trim() || post.title;
  const fullTitle = `${seoTitle} · ${SITE_NAME}`;
  const desc = post.meta_description?.trim() || post.excerpt?.trim() || blogListDesc;
  const ogImage = post.og_image_url?.trim() || post.cover_image_url?.trim() || `${SITE}/opengraph.jpg`;
  const author = post.author_name?.trim() || "Prachi Fulfagar";

  const articleJsonLd =
    post.schema_json && Object.keys(post.schema_json).length > 0
      ? post.schema_json
      : {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: seoTitle,
          description: desc,
          image: [ogImage],
          datePublished: post.published_at ?? undefined,
          dateModified: post.updated_at ?? post.published_at ?? undefined,
          mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
          author: { "@type": "Person", name: author },
          publisher: { "@type": "Organization", name: SITE_NAME, url: SITE },
        };

  const faqItems = Array.isArray(post.faq_json)
    ? post.faq_json.filter((f) => f && f.question && f.answer)
    : [];
  const faqJsonLd =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }
      : null;

  const headTags = [
    `<meta name="description" content="${escapeHtml(desc)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta property="og:title" content="${escapeHtml(post.og_title?.trim() || seoTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(post.og_description?.trim() || desc)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    post.published_at ? `<meta property="article:published_time" content="${escapeHtml(post.published_at)}" />` : "",
    post.updated_at ? `<meta property="article:modified_time" content="${escapeHtml(post.updated_at)}" />` : "",
    `<meta property="article:author" content="${escapeHtml(author)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(seoTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(desc)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    `<script type="application/ld+json">${JSON.stringify(articleJsonLd)}</script>`,
    faqJsonLd ? `<script type="application/ld+json">${JSON.stringify(faqJsonLd)}</script>` : "",
  ]
    .filter(Boolean)
    .join("\n    ");

  const safeBody = sanitizeStaticHtml(post.content_html);
  const rootHtml = `<article style="max-width:768px;margin:0 auto;padding:32px 16px;"><h1>${escapeHtml(
    post.title,
  )}</h1>${post.excerpt ? `<p>${escapeHtml(post.excerpt)}</p>` : ""}${
    post.cover_image_url
      ? `<img src="${escapeHtml(post.cover_image_url)}" alt="${escapeHtml(post.cover_image_alt || post.title)}" />`
      : ""
  }<div>${safeBody}</div></article>`;

  const postDir = resolve(DIST_DIR, "blog", post.slug);
  await mkdir(postDir, { recursive: true });
  await writeFile(
    resolve(postDir, "index.html"),
    injectHeadAndRoot(templateHtml, { title: fullTitle, headTags, rootHtml }),
    "utf8",
  );
}

// 3. Emit 301 redirect rules into dist/public/_redirects (before SPA fallback)
const redirectLines = [];
const seenOld = new Set();
for (const r of redirects) {
  if (!r?.old_slug || !r?.new_slug || r.old_slug === r.new_slug) continue;
  if (seenOld.has(r.old_slug)) continue;
  seenOld.add(r.old_slug);
  redirectLines.push(`/blog/${r.old_slug} /blog/${r.new_slug} 301`);
}

let existingRedirects = "/* /index.html 200\n";
try {
  existingRedirects = await readFile(resolve(DIST_DIR, "_redirects"), "utf8");
} catch {}

if (redirectLines.length > 0) {
  const combined = `${redirectLines.join("\n")}\n${existingRedirects}`;
  await writeFile(resolve(DIST_DIR, "_redirects"), combined, "utf8");
}

console.log(
  `[prerender-blog] prerendered ${posts.length} article(s) and wrote ${redirectLines.length} 301 redirect(s)`,
);

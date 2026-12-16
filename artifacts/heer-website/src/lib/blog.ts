import { supabase } from "./supabase";

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface PublicBlogPost {
  id: string;
  site_slug: string;
  site_domain: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  content_html: string | null;
  category: string | null;
  tags: string[] | null;
  author_name: string | null;
  seo_title: string | null;
  meta_description: string | null;
  focus_keywords: string[] | null;
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image_url: string | null;
  reading_time_minutes: number | null;
  faq_json: BlogFaqItem[] | unknown[] | null;
  schema_json: Record<string, unknown> | null;
  published_at: string | null;
  updated_at: string | null;
}

export interface BlogRedirect {
  old_slug: string;
  new_slug: string;
  post_id: string;
}

export const HOR_CANONICAL_ORIGIN = "https://houseofremedies.in";

export function blogCanonicalUrl(slug: string, explicitCanonical?: string | null): string {
  const trimmed = explicitCanonical?.trim();
  if (trimmed && /^https?:\/\//i.test(trimmed)) return trimmed;
  return `${HOR_CANONICAL_ORIGIN}/blog/${encodeURIComponent(slug)}`;
}

export function formatBlogDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function estimateReadingTime(post: Pick<PublicBlogPost, "reading_time_minutes" | "content_html">): number {
  if (typeof post.reading_time_minutes === "number" && post.reading_time_minutes > 0) {
    return post.reading_time_minutes;
  }
  const text = (post.content_html ?? "").replace(/<[^>]+>/g, " ").trim();
  if (!text) return 2;
  const words = text.split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function parseFaqItems(raw: PublicBlogPost["faq_json"] | undefined): BlogFaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const rec = item as Record<string, unknown>;
      const q = typeof rec.question === "string" ? rec.question.trim() : typeof rec.q === "string" ? rec.q.trim() : "";
      const a = typeof rec.answer === "string" ? rec.answer.trim() : typeof rec.a === "string" ? rec.a.trim() : "";
      if (!q || !a) return null;
      return { question: q, answer: a };
    })
    .filter((x): x is BlogFaqItem => x !== null);
}

/**
 * Sanitize CMS HTML before rendering via dangerouslySetInnerHTML.
 * Preserves BlockNote formatting (headings, paragraphs, lists, quotes, tables,
 * figures/captions, images, links, dividers, alignment) while stripping
 * executable tags, inline event handlers, and javascript: URIs.
 */
export function sanitizeBlogHtml(html: string | null | undefined): string {
  if (!html) return "";

  if (typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const blockedTags = new Set([
      "script",
      "style",
      "object",
      "embed",
      "form",
      "input",
      "textarea",
      "select",
      "button",
      "meta",
      "link",
      "base",
    ]);

    const walk = (root: Element | DocumentFragment) => {
      const children = Array.from(root.children);
      for (const el of children) {
        const tag = el.tagName.toLowerCase();
        if (blockedTags.has(tag)) {
          el.remove();
          continue;
        }
        if (tag === "iframe") {
          const src = el.getAttribute("src") ?? "";
          const allowedEmbed =
            /^https:\/\/(www\.)?(youtube\.com|youtu\.be|player\.vimeo\.com)\//i.test(src);
          if (!allowedEmbed) {
            el.remove();
            continue;
          }
          el.setAttribute("loading", "lazy");
          el.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        }
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          const val = attr.value.trim();
          if (name.startsWith("on")) {
            el.removeAttribute(attr.name);
          } else if (
            (name === "href" || name === "src" || name === "xlink:href") &&
            /^(javascript|vbscript|data:text\/html):/i.test(val)
          ) {
            el.removeAttribute(attr.name);
          }
        }
        if (tag === "a") {
          const href = el.getAttribute("href") ?? "";
          if (/^https?:\/\//i.test(href)) {
            el.setAttribute("target", "_blank");
            el.setAttribute("rel", "noopener noreferrer");
          }
        }
        if (tag === "img") {
          el.setAttribute("loading", "lazy");
        }
        walk(el);
      }
    };

    walk(doc.body);
    return doc.body.innerHTML;
  }

  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\2/gi, '$1="#"');
}

export async function fetchPublishedPosts(opts: {
  category?: string | null;
  search?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<{ posts: PublicBlogPost[]; total: number }> {
  const limit = opts.limit ?? 9;
  const offset = opts.offset ?? 0;

  let query = supabase
    .from("public_blog_hor")
    .select("*", { count: "exact" })
    .order("published_at", { ascending: false, nullsFirst: false });

  if (opts.category && opts.category !== "All") {
    query = query.eq("category", opts.category);
  }
  if (opts.search && opts.search.trim()) {
    const q = opts.search.trim().replace(/[,%()]/g, " ");
    query = query.or(`title.ilike.%${q}%,excerpt.ilike.%${q}%`);
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) throw error;
  return {
    posts: (data ?? []) as PublicBlogPost[],
    total: count ?? (data?.length ?? 0),
  };
}

export async function fetchBlogCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from("public_blog_hor")
    .select("category")
    .not("category", "is", null);

  if (error) return [];
  const set = new Set<string>();
  for (const row of (data ?? []) as { category: string | null }[]) {
    const cat = row.category?.trim();
    if (cat) set.add(cat);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export async function fetchPostBySlug(slug: string): Promise<PublicBlogPost | null> {
  const { data, error } = await supabase
    .from("public_blog_hor")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return (data as PublicBlogPost | null) ?? null;
}

export async function fetchRedirectForSlug(oldSlug: string): Promise<BlogRedirect | null> {
  const { data, error } = await supabase
    .from("public_blog_redirects_hor")
    .select("old_slug, new_slug, post_id")
    .eq("old_slug", oldSlug)
    .maybeSingle();

  if (error || !data) return null;
  const row = data as BlogRedirect;
  if (!row.new_slug || row.new_slug === oldSlug) return null;
  return row;
}

export async function fetchRelatedPosts(
  post: Pick<PublicBlogPost, "id" | "category">,
  limit = 3,
): Promise<PublicBlogPost[]> {
  const { data, error } = await supabase
    .from("public_blog_hor")
    .select("*")
    .neq("id", post.id)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit * 2);

  if (error || !data) return [];
  const rows = data as PublicBlogPost[];
  if (post.category) {
    const sameCat = rows.filter((r) => r.category === post.category);
    const others = rows.filter((r) => r.category !== post.category);
    return [...sameCat, ...others].slice(0, limit);
  }
  return rows.slice(0, limit);
}

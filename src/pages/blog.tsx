import { useEffect, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, Calendar, Clock, ArrowRight, Search, AlertCircle, RefreshCw, User } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  type PublicBlogPost,
  HOR_CANONICAL_ORIGIN,
  fetchPublishedPosts,
  fetchBlogCategories,
  formatBlogDate,
  estimateReadingTime,
} from "@/lib/blog";
import { SITE_NAME } from "@/lib/site-meta";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 9;

function ArticleCard({ post, featured = false }: { post: PublicBlogPost; featured?: boolean }) {
  const dateLabel = formatBlogDate(post.published_at);
  const readMins = estimateReadingTime(post);

  if (featured) {
    return (
      <Link
        to={`/blog/${post.slug}`}
        className="group grid grid-cols-1 lg:grid-cols-12 bg-white border border-heer-sand rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-heer-terra/40 transition-all"
        data-testid={`card-blog-featured-${post.slug}`}
      >
        <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto bg-heer-stone/50 overflow-hidden">
          {post.cover_image_url ? (
            <img
              src={post.cover_image_url}
              alt={post.cover_image_alt || post.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full min-h-[240px] flex items-center justify-center bg-heer-stone/40 text-heer-muted">
              <BookOpen className="w-10 h-10 opacity-40" />
            </div>
          )}
        </div>
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge className="bg-heer-terra/10 text-heer-terra border-heer-terra/20 font-accent text-[10px] uppercase tracking-widest">
                Featured
              </Badge>
              {post.category && (
                <span className="font-accent text-[11px] uppercase tracking-widest text-heer-gold font-medium">
                  {post.category}
                </span>
              )}
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-heer-text leading-snug group-hover:text-heer-terra transition-colors mb-3">
              {post.title}
            </h2>
            {post.excerpt && (
              <p className="font-body text-sm sm:text-base text-heer-muted leading-relaxed line-clamp-3 mb-5">
                {post.excerpt}
              </p>
            )}
          </div>
          <div className="pt-4 border-t border-heer-sand/70 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-body text-heer-muted">
              {post.author_name && (
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-heer-gold" />
                  {post.author_name}
                </span>
              )}
              {dateLabel && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-heer-gold" />
                  {dateLabel}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-heer-gold" />
                {readMins} min read
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-accent text-xs font-semibold text-heer-terra group-hover:translate-x-0.5 transition-transform shrink-0">
              Read More <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/blog/${post.slug}`}
      className="group flex flex-col bg-white border border-heer-sand rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-heer-terra/40 transition-all"
      data-testid={`card-blog-${post.slug}`}
    >
      <div className="aspect-[16/10] bg-heer-stone/50 overflow-hidden">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.cover_image_alt || post.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-heer-stone/40 text-heer-muted">
            <BookOpen className="w-8 h-8 opacity-40" />
          </div>
        )}
      </div>
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            {post.category ? (
              <span className="font-accent text-[10px] uppercase tracking-widest text-heer-terra font-semibold">
                {post.category}
              </span>
            ) : (
              <span />
            )}
            <span className="inline-flex items-center gap-1 font-body text-[11px] text-heer-muted">
              <Clock className="w-3 h-3 text-heer-gold" />
              {readMins} min read
            </span>
          </div>
          <h2 className="font-heading text-lg font-semibold text-heer-text leading-snug group-hover:text-heer-terra transition-colors mb-2 line-clamp-2">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="font-body text-sm text-heer-muted leading-relaxed line-clamp-3 mb-4">
              {post.excerpt}
            </p>
          )}
        </div>
        <div className="pt-3 border-t border-heer-sand/60 flex items-center justify-between gap-2 text-xs font-body text-heer-muted">
          <div className="flex items-center gap-2 truncate">
            {post.author_name && <span className="truncate">{post.author_name}</span>}
            {post.author_name && dateLabel && <span aria-hidden="true">•</span>}
            {dateLabel && <span className="shrink-0">{dateLabel}</span>}
          </div>
          <span className="inline-flex items-center gap-1 font-accent text-xs font-medium text-heer-terra shrink-0">
            Read More <ArrowRight className="w-3 h-3" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function BlogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") ?? "All";
  const initialQuery = searchParams.get("q") ?? "";

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [categories, setCategories] = useState<string[]>([]);
  const [posts, setPosts] = useState<PublicBlogPost[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBlogCategories().then(setCategories).catch(() => {});
  }, []);

  const loadPosts = useCallback(
    async (offset: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchPublishedPosts({
          category: activeCategory,
          search: searchParams.get("q"),
          limit: PAGE_SIZE,
          offset,
        });
        setPosts((prev) => (append ? [...prev, ...res.posts] : res.posts));
        setTotal(res.total);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load articles right now. Please try again.",
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeCategory, searchParams],
  );

  useEffect(() => {
    loadPosts(0, false);
  }, [loadPosts]);

  function selectCategory(cat: string) {
    const next = new URLSearchParams(searchParams);
    if (cat === "All") next.delete("category");
    else next.set("category", cat);
    setSearchParams(next);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set("q", searchInput.trim());
    else next.delete("q");
    setSearchParams(next);
  }

  const showFeatured =
    activeCategory === "All" && !(searchParams.get("q") ?? "").trim() && posts.length > 0;
  const featuredPost = showFeatured ? posts[0] : null;
  const gridPosts = showFeatured ? posts.slice(1) : posts;
  const hasMore = posts.length < total;

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${SITE_NAME} Blog`,
    url: `${HOR_CANONICAL_ORIGIN}/blog`,
    description:
      "Vastu Shastra insights, crystal healing guides, yantra placement tips, and sacred living articles curated by Prachi Fulfagar.",
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: HOR_CANONICAL_ORIGIN,
    },
  };

  return (
    <Layout>
      <Seo
        title="Vastu, Crystal & Remedy Journal"
        description="Explore authentic Vastu Shastra guides, crystal healing articles, and practical energy-balancing tips curated by Prachi Fulfagar at House of Remedies."
        canonical={`${HOR_CANONICAL_ORIGIN}/blog`}
        jsonLd={blogJsonLd}
      />

      <section className="bg-heer-cream-alt/80 border-b border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="font-accent text-[11px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-2">
              HEER Editorial Journal
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-semibold text-heer-terra leading-tight mb-4">
              Vastu Wisdom, Crystal Guides &amp; Sacred Living
            </h1>
            <p className="font-body text-heer-muted text-base sm:text-lg leading-relaxed">
              Practical articles on Vastu remedies, healing crystals, yantras, and mindful spaces —
              written and curated by Prachi Fulfagar.
            </p>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2" data-testid="blog-category-filters">
              {["All", ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => selectCategory(cat)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full font-accent text-xs transition-colors border",
                    activeCategory === cat
                      ? "bg-heer-terra text-white border-heer-terra font-medium"
                      : "bg-white text-heer-text/80 border-heer-sand hover:border-heer-terra/50 hover:text-heer-terra",
                  )}
                  data-testid={`button-blog-cat-${cat.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-heer-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search articles..."
                className="pl-9 bg-white border-heer-sand rounded-xl font-body text-sm"
                data-testid="input-blog-search"
              />
            </form>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-heer-sand overflow-hidden animate-pulse"
                data-testid={`skeleton-blog-${i}`}
              >
                <div className="aspect-[16/10] bg-heer-stone/60" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-heer-stone rounded w-1/3" />
                  <div className="h-5 bg-heer-stone rounded w-5/6" />
                  <div className="h-3 bg-heer-stone rounded w-full" />
                  <div className="h-3 bg-heer-stone rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            className="max-w-lg mx-auto bg-white border border-heer-sand rounded-2xl p-8 text-center space-y-4"
            data-testid="blog-error-state"
          >
            <AlertCircle className="w-10 h-10 text-heer-terra mx-auto" />
            <h2 className="font-heading text-xl font-semibold text-heer-text">
              Unable to load articles
            </h2>
            <p className="font-body text-sm text-heer-muted">{error}</p>
            <Button
              type="button"
              onClick={() => loadPosts(0, false)}
              className="bg-heer-terra hover:bg-heer-terra-dark text-white"
            >
              <RefreshCw className="w-4 h-4 mr-2" /> Try Again
            </Button>
          </div>
        ) : posts.length === 0 ? (
          <div
            className="max-w-xl mx-auto bg-white border border-heer-sand rounded-2xl p-8 sm:p-10 text-center space-y-4"
            data-testid="blog-empty-state"
          >
            <div className="w-14 h-14 bg-heer-stone/60 rounded-full flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6 text-heer-terra" />
            </div>
            <h2 className="font-heading text-2xl font-semibold text-heer-text">
              {searchParams.get("q") || activeCategory !== "All"
                ? "No matching articles found"
                : "New articles coming soon"}
            </h2>
            <p className="font-body text-sm text-heer-muted leading-relaxed">
              {searchParams.get("q") || activeCategory !== "All"
                ? "Try clearing your search or selecting a different category."
                : "Our Vastu and crystal guides are being prepared. In the meantime, explore our remedies or Vastu direction guide."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {(searchParams.get("q") || activeCategory !== "All") && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setSearchParams({});
                  }}
                >
                  Clear Filters
                </Button>
              )}
              <Button asChild className="bg-heer-terra hover:bg-heer-terra-dark text-white">
                <Link to="/products">Explore Remedies</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/vastu-guide">Vastu Guide</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {featuredPost && <ArticleCard post={featuredPost} featured />}

            {gridPosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {gridPosts.map((post) => (
                  <ArticleCard key={post.id} post={post} />
                ))}
              </div>
            )}

            {hasMore && (
              <div className="flex justify-center pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => loadPosts(posts.length, true)}
                  disabled={loadingMore}
                  className="border-heer-terra text-heer-terra hover:bg-heer-terra hover:text-white px-6"
                  data-testid="button-blog-load-more"
                >
                  {loadingMore ? "Loading..." : "Load More Articles"}
                </Button>
              </div>
            )}
          </div>
        )}
      </section>
    </Layout>
  );
}

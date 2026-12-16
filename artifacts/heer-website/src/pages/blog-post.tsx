import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  MessageCircle,
  User,
  AlertCircle,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  type PublicBlogPost,
  HOR_CANONICAL_ORIGIN,
  blogCanonicalUrl,
  estimateReadingTime,
  fetchPostBySlug,
  fetchRedirectForSlug,
  fetchRelatedPosts,
  formatBlogDate,
  parseFaqItems,
  sanitizeBlogHtml,
} from "@/lib/blog";
import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";
import { OG_IMAGE_PATH, SITE_NAME } from "@/lib/site-meta";

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useWebsiteSettings();
  const [post, setPost] = useState<PublicBlogPost | null>(null);
  const [redirectToSlug, setRedirectToSlug] = useState<string | null>(null);
  const [related, setRelated] = useState<PublicBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!slug) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      setRedirectToSlug(null);
      setPost(null);
      setRelated([]);
      try {
        const found = await fetchPostBySlug(slug);
        if (cancelled) return;
        if (found) {
          setPost(found);
          fetchRelatedPosts(found, 3)
            .then((rel) => {
              if (!cancelled) setRelated(rel);
            })
            .catch(() => {});
          return;
        }
        const redirect = await fetchRedirectForSlug(slug);
        if (!cancelled && redirect?.new_slug && redirect.new_slug !== slug) {
          setRedirectToSlug(redirect.new_slug);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load this article. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const sanitizedHtml = useMemo(() => sanitizeBlogHtml(post?.content_html), [post?.content_html]);
  const faqItems = useMemo(() => parseFaqItems(post?.faq_json), [post?.faq_json]);

  if (redirectToSlug) {
    return <Navigate to={`/blog/${redirectToSlug}`} replace />;
  }

  if (loading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse space-y-6">
          <div className="h-4 bg-heer-stone rounded w-48" />
          <div className="h-10 bg-heer-stone rounded w-3/4" />
          <div className="h-4 bg-heer-stone rounded w-1/2" />
          <div className="aspect-[16/9] bg-heer-stone/70 rounded-2xl" />
          <div className="space-y-3 pt-4">
            <div className="h-4 bg-heer-stone rounded w-full" />
            <div className="h-4 bg-heer-stone rounded w-11/12" />
            <div className="h-4 bg-heer-stone rounded w-4/5" />
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-heer-terra mx-auto" />
          <h1 className="font-heading text-2xl font-semibold text-heer-text">
            Unable to load article
          </h1>
          <p className="font-body text-sm text-heer-muted">{error}</p>
          <Button asChild variant="outline">
            <Link to="/blog">Back to Blog</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  if (!post) {
    return (
      <Layout>
        <Seo title="Article Not Found" robots="noindex,follow" />
        <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4" data-testid="blog-not-found">
          <BookOpen className="w-10 h-10 text-heer-terra mx-auto opacity-70" />
          <h1 className="font-heading text-2xl font-semibold text-heer-text">
            Article Not Found
          </h1>
          <p className="font-body text-sm text-heer-muted">
            This article may have been moved or unpublished. Explore our latest Vastu &amp; crystal guides below.
          </p>
          <Button asChild className="bg-heer-terra hover:bg-heer-terra-dark text-white">
            <Link to="/blog">Browse All Articles</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const canonical = blogCanonicalUrl(post.slug, post.canonical_url);
  const seoTitle = post.seo_title?.trim() || post.title;
  const seoDesc = post.meta_description?.trim() || post.excerpt?.trim() || undefined;
  const ogImage = post.og_image_url?.trim() || post.cover_image_url?.trim() || `${HOR_CANONICAL_ORIGIN}${OG_IMAGE_PATH}`;
  const authorName = post.author_name?.trim() || "Prachi Fulfagar";
  const dateLabel = formatBlogDate(post.published_at);
  const readMins = estimateReadingTime(post);

  const articleJsonLd: Record<string, unknown> = post.schema_json && Object.keys(post.schema_json).length > 0
    ? post.schema_json
    : {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: seoTitle,
        description: seoDesc,
        image: ogImage ? [ogImage] : undefined,
        datePublished: post.published_at ?? undefined,
        dateModified: post.updated_at ?? post.published_at ?? undefined,
        mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
        author: { "@type": "Person", name: authorName },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: HOR_CANONICAL_ORIGIN,
        },
      };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: HOR_CANONICAL_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${HOR_CANONICAL_ORIGIN}/blog` },
      { "@type": "ListItem", position: 3, name: post.title, item: canonical },
    ],
  };

  const faqJsonLd =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }
      : null;

  const jsonLdBlocks = [articleJsonLd, breadcrumbJsonLd, ...(faqJsonLd ? [faqJsonLd] : [])];

  return (
    <Layout>
      <Seo
        title={seoTitle}
        description={seoDesc}
        canonical={canonical}
        image={ogImage}
        type="article"
        keywords={post.focus_keywords}
        jsonLd={jsonLdBlocks}
      />
      <Helmet>
        {post.published_at && (
          <meta property="article:published_time" content={post.published_at} />
        )}
        {post.updated_at && (
          <meta property="article:modified_time" content={post.updated_at} />
        )}
        <meta property="article:author" content={authorName} />
      </Helmet>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs font-accent text-heer-muted mb-6">
          <Link to="/" className="hover:text-heer-terra transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link to="/blog" className="hover:text-heer-terra transition-colors">
            Blog
          </Link>
          {post.category && (
            <>
              <span>/</span>
              <Link
                to={`/blog?category=${encodeURIComponent(post.category)}`}
                className="hover:text-heer-terra transition-colors"
              >
                {post.category}
              </Link>
            </>
          )}
        </nav>

        {/* Header */}
        <header className="space-y-4 mb-8">
          {post.category && (
            <Badge className="bg-heer-terra/10 text-heer-terra border-heer-terra/20 font-accent text-[11px] uppercase tracking-widest">
              {post.category}
            </Badge>
          )}
          <h1
            className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-semibold text-heer-text leading-[1.18]"
            data-testid="blog-post-title"
          >
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="font-body text-base sm:text-lg text-heer-muted leading-relaxed">
              {post.excerpt}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm font-body text-heer-muted border-t border-heer-sand/70">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4 text-heer-gold" />
              {authorName}
            </span>
            {dateLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-heer-gold" />
                {dateLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-heer-gold" />
              {readMins} min read
            </span>
          </div>
        </header>

        {/* Cover Image */}
        {post.cover_image_url && (
          <figure className="mb-10">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-heer-sand bg-heer-stone/40 shadow-sm">
              <img
                src={post.cover_image_url}
                alt={post.cover_image_alt || post.title}
                className="w-full h-full object-cover"
              />
            </div>
            {post.cover_image_alt && (
              <figcaption className="mt-2.5 text-center font-body text-xs text-heer-muted">
                {post.cover_image_alt}
              </figcaption>
            )}
          </figure>
        )}

        {/* Sanitized BlockNote HTML Content */}
        <div
          className="heer-blog-prose prose prose-lg max-w-none font-body text-heer-text"
          data-testid="blog-post-content"
          dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        />

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="mt-10 pt-6 border-t border-heer-sand/70 flex flex-wrap items-center gap-2">
            <span className="font-accent text-xs uppercase tracking-wider text-heer-muted mr-1">
              Topics:
            </span>
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-heer-stone/70 text-heer-text text-xs font-body border border-heer-sand"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* FAQ Section */}
        {faqItems.length > 0 && (
          <section
            className="mt-12 bg-white border border-heer-sand rounded-2xl p-6 sm:p-8"
            data-testid="blog-post-faq"
          >
            <h2 className="font-heading text-2xl font-semibold text-heer-text mb-4">
              Frequently Asked Questions
            </h2>
            <Accordion type="single" collapsible className="w-full">
              {faqItems.map((item, idx) => (
                <AccordionItem key={idx} value={`faq-${idx}`}>
                  <AccordionTrigger className="font-heading text-base font-medium text-heer-text text-left">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="font-body text-sm text-heer-muted leading-relaxed">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}

        {/* Consultation / WhatsApp CTA */}
        <section className="mt-12 bg-heer-terra text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1.5 max-w-xl">
            <p className="font-accent text-[10px] uppercase tracking-[0.2em] text-heer-gold-light">
              Personalised Vastu Consultation
            </p>
            <h2 className="font-heading text-2xl font-semibold">
              Need guidance for your home or workspace?
            </h2>
            <p className="font-body text-sm text-white/85">
              Speak directly with our team for authentic Vastu remedies and crystal recommendations tailored to your space.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button asChild className="bg-white text-heer-terra hover:bg-heer-cream">
              <a
                href={formatWaHref(settings.consultation_whatsapp, `Hi! I read "${post.title}" and would like Vastu guidance.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="w-4 h-4 mr-2" /> WhatsApp Us
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/40 text-white hover:bg-white/10 hover:text-white bg-transparent"
            >
              <Link to="/products">Browse Remedies</Link>
            </Button>
          </div>
        </section>

        {/* Back Link */}
        <div className="mt-8">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 font-accent text-xs font-medium text-heer-terra hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to all articles
          </Link>
        </div>
      </article>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="bg-heer-cream-alt/70 border-t border-heer-sand py-12 mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-2xl font-semibold text-heer-text">
                Related Articles
              </h2>
              <Link
                to="/blog"
                className="font-accent text-xs font-medium text-heer-terra hover:underline inline-flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/blog/${rel.slug}`}
                  className="group bg-white border border-heer-sand rounded-2xl overflow-hidden hover:border-heer-terra/40 transition-all"
                >
                  <div className="aspect-[16/10] bg-heer-stone/50 overflow-hidden">
                    {rel.cover_image_url ? (
                      <img
                        src={rel.cover_image_url}
                        alt={rel.cover_image_alt || rel.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-heer-muted">
                        <BookOpen className="w-7 h-7 opacity-40" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    {rel.category && (
                      <p className="font-accent text-[10px] uppercase tracking-widest text-heer-terra font-semibold">
                        {rel.category}
                      </p>
                    )}
                    <h3 className="font-heading text-base font-semibold text-heer-text group-hover:text-heer-terra transition-colors line-clamp-2">
                      {rel.title}
                    </h3>
                    <p className="font-body text-xs text-heer-muted">
                      {formatBlogDate(rel.published_at)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}

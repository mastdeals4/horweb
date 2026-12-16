import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Shield,
  Sparkles,
  Truck,
  Headphones,
  CheckCircle,
  Tag,
  Package,
  Compass,
  BookOpen,
  Calendar,
  Heart,
  Sun,
  Briefcase,
  Coins,
  Brain,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";
import { useTaxonomy } from "@/lib/use-taxonomy";
import { fetchPublishedPosts, formatBlogDate, type PublicBlogPost } from "@/lib/blog";
import { Layout } from "@/components/layout/Layout";
import { ProductCard } from "@/components/shared/ProductCard";
import { Reveal } from "@/components/shared/Reveal";
import { Seo } from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";

interface FeaturedProduct {
  id: string;
  name: string;
  selling_price: number | null;
  category: string | null;
  sub_category: string | null;
  image_url: string | null;
  short_description: string | null;
  stock_quantity: number | null;
  product_web_meta: {
    slug: string;
    tagline: string | null;
    vastu_direction: string[] | null;
    vastu_benefit: string[] | null;
  } | null;
  product_images: { url: string; is_primary: boolean; sort_order: number }[] | null;
}

interface FeaturedBundle {
  id: string;
  name: string;
  slug: string;
  short_description: string | null;
  image_url: string | null;
  bundle_price: number;
  mrp: number | null;
  product_bundle_items: { id: string }[] | null;
}

function pickPrimaryImage(
  images: { url: string; is_primary: boolean; sort_order: number }[] | null | undefined,
  fallback: string | null,
): string | null {
  if (!images || images.length === 0) return fallback;
  const sorted = [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });
  return sorted[0]?.url ?? fallback;
}

function AnimatedVastuCompass({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <g className="origin-center animate-compass-slow">
        <circle cx="200" cy="200" r="186" stroke="#B8532A" strokeWidth="0.9" strokeDasharray="5 7" opacity="0.28" />
        <circle cx="200" cy="200" r="158" stroke="#B07C4F" strokeWidth="0.7" opacity="0.24" />
        <circle cx="200" cy="200" r="122" stroke="#5E6B4F" strokeWidth="0.6" strokeDasharray="3 5" opacity="0.22" />
        {Array.from({ length: 32 }).map((_, i) => {
          const a = (i * 360) / 32;
          const r = (a * Math.PI) / 180;
          const r1 = 158;
          const r2 = i % 4 === 0 ? 144 : 152;
          return (
            <line
              key={i}
              x1={200 + r1 * Math.sin(r)}
              y1={200 - r1 * Math.cos(r)}
              x2={200 + r2 * Math.sin(r)}
              y2={200 - r2 * Math.cos(r)}
              stroke="#B8532A"
              strokeWidth={i % 4 === 0 ? "1.1" : "0.6"}
              opacity="0.3"
            />
          );
        })}
      </g>
      <line x1="200" y1="20" x2="200" y2="380" stroke="#B8532A" strokeWidth="0.7" opacity="0.22" />
      <line x1="20" y1="200" x2="380" y2="200" stroke="#B8532A" strokeWidth="0.7" opacity="0.22" />
      <line x1="72" y1="72" x2="328" y2="328" stroke="#B07C4F" strokeWidth="0.5" opacity="0.16" />
      <line x1="328" y1="72" x2="72" y2="328" stroke="#B07C4F" strokeWidth="0.5" opacity="0.16" />
      <polygon points="200,32 208,136 200,150 192,136" fill="#B8532A" opacity="0.7" />
      <polygon points="200,368 192,264 200,250 208,264" fill="#6E574B" opacity="0.38" />
      <polygon points="368,200 264,192 250,200 264,208" fill="#B8532A" opacity="0.5" />
      <polygon points="32,200 136,208 150,200 136,192" fill="#6E574B" opacity="0.35" />
      <circle cx="200" cy="200" r="10" fill="#B8532A" opacity="0.65" />
      <circle cx="200" cy="200" r="4" fill="#FAF5EC" />
      <text x="200" y="14" textAnchor="middle" fill="#B8532A" fontSize="12" fontFamily="serif" fontWeight="600">N</text>
      <text x="200" y="396" textAnchor="middle" fill="#6E574B" fontSize="12" fontFamily="serif">S</text>
      <text x="392" y="204" textAnchor="middle" fill="#B8532A" fontSize="12" fontFamily="serif">E</text>
      <text x="8" y="204" textAnchor="middle" fill="#6E574B" fontSize="12" fontFamily="serif">W</text>
    </svg>
  );
}

// Preserved directional definitions
const DIRECTIONS = [
  { dir: "North", desc: "Wealth & Career", ruler: "Kuber", element: "Water" },
  { dir: "North-East", desc: "Wisdom & Spirituality", ruler: "Ishanya", element: "Water+" },
  { dir: "East", desc: "Health & Family", ruler: "Indra", element: "Air" },
  { dir: "South-East", desc: "Fire & Prosperity", ruler: "Agni", element: "Fire" },
  { dir: "South", desc: "Fame & Reputation", ruler: "Yama", element: "Earth" },
  { dir: "South-West", desc: "Stability & Relationships", ruler: "Niruti", element: "Earth+" },
  { dir: "West", desc: "Creativity & Children", ruler: "Varuna", element: "Water" },
  { dir: "North-West", desc: "Travel & Helpful People", ruler: "Vayu", element: "Air" },
];

const CONCERNS = [
  { label: "Wealth & Career", filter: "Wealth", icon: Coins, desc: "Activate abundance and steady financial flow" },
  { label: "Peace & Clarity", filter: "Peace", icon: Brain, desc: "Calm restless spaces and sharpen focus" },
  { label: "Health & Vitality", filter: "Health", icon: Sun, desc: "Support physical balance and restorative rest" },
  { label: "Protection & Shielding", filter: "Protection", icon: Shield, desc: "Guard entrances and clear heavy energy" },
  { label: "Relationships", filter: "Relationships", icon: Heart, desc: "Foster warmth, trust, and family harmony" },
  { label: "Business & Growth", filter: "Success", icon: Briefcase, desc: "Energise desks, shops, and workspaces" },
];

function dirAbbr(d: string): string {
  if (!d.includes("-")) return d.charAt(0);
  const [a, b] = d.split("-");
  return a.charAt(0) + b.charAt(0);
}

const TRUST_ITEMS = [
  { icon: <Shield className="w-4 h-4" />, label: "100% Authentic Remedies" },
  { icon: <Sparkles className="w-4 h-4" />, label: "Curated by Prachi Fulfagar" },
  { icon: <Truck className="w-4 h-4" />, label: "Pan-India Delivery" },
  { icon: <Headphones className="w-4 h-4" />, label: "Direct WhatsApp Guidance" },
];

const STEPS = [
  {
    n: "01",
    title: "Identify Your Zone",
    desc: "Locate the direction or concern in your home or workplace that needs gentle balancing.",
  },
  {
    n: "02",
    title: "Select Your Remedy",
    desc: "Explore crystals, copper pyramids, yantras, and Vastu enhancers curated for that zone.",
  },
  {
    n: "03",
    title: "Energise & Place",
    desc: "Follow our placement guidance—or message our team for tailored product support.",
  },
];

export default function HomePage() {
  const { profile } = useAuth();
  const { settings } = useWebsiteSettings();
  const { taxonomy } = useTaxonomy();
  const [products, setProducts] = useState<FeaturedProduct[]>([]);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [b2bRates, setB2bRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [bundles, setBundles] = useState<FeaturedBundle[]>([]);
  const [articles, setArticles] = useState<PublicBlogPost[]>([]);

  const isB2B = profile?.category === "B2B";

  useEffect(() => {
    supabase
      .from("products")
      .select(
        `id, name, selling_price, category, sub_category, image_url, short_description, stock_quantity,
         product_web_meta(slug, tagline, vastu_direction, vastu_benefit),
         product_images(url, is_primary, sort_order)`,
      )
      .eq("is_active", true)
      .eq("show_on_website", true)
      .limit(12)
      .then(({ data }) => {
        const rows = (data as unknown as FeaturedProduct[]) ?? [];
        const inStock = (p: FeaturedProduct) =>
          p.stock_quantity === null || p.stock_quantity > 0;
        const visible = rows
          .filter((p) => (p.product_images && p.product_images.length > 0) || p.image_url)
          .sort((a, b) => Number(inStock(b)) - Number(inStock(a)))
          .slice(0, 8);
        setProducts(visible);
        setLoading(false);
      });

    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)
      .eq("show_on_website", true)
      .then(({ count }) => {
        if (typeof count === "number") setProductCount(count);
      });

    fetchPublishedPosts({ limit: 3 })
      .then((res) => setArticles(res.posts))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const today = new Date().toISOString();
    supabase
      .from("product_bundles")
      .select(
        "id, name, slug, short_description, image_url, bundle_price, mrp, sort_order, valid_from, valid_to, product_bundle_items(id)",
      )
      .eq("is_active", true)
      .eq("show_on_website", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })
      .limit(6)
      .then(({ data }) => {
        const rows =
          (data as unknown as (FeaturedBundle & { valid_from: string | null; valid_to: string | null })[]) ?? [];
        const visible = rows.filter(
          (b) => (!b.valid_from || b.valid_from <= today) && (!b.valid_to || b.valid_to >= today),
        );
        setBundles(visible.slice(0, 4));
      });
  }, []);

  useEffect(() => {
    if (!isB2B || !profile?.id || products.length === 0) {
      setB2bRates({});
      return;
    }
    let cancelled = false;
    (async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data } = await supabase
        .from("customer_rate_cards")
        .select("product_id, rate, effective_from, effective_to")
        .eq("customer_id", profile.id)
        .eq("is_active", true)
        .in(
          "product_id",
          products.map((p) => p.id),
        );
      if (cancelled) return;
      const map: Record<string, number> = {};
      (
        (data ?? []) as {
          product_id: string;
          rate: number;
          effective_from: string | null;
          effective_to: string | null;
        }[]
      )
        .filter((r) => (!r.effective_from || r.effective_from <= today) && (!r.effective_to || r.effective_to >= today))
        .forEach((r) => {
          map[r.product_id] = r.rate;
        });
      setB2bRates(map);
    })();
    return () => {
      cancelled = true;
    };
  }, [isB2B, profile?.id, products]);

  const heroGallery = products
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.product_web_meta?.slug ?? p.id,
      img: pickPrimaryImage(p.product_images, p.image_url),
      cat: p.sub_category ?? p.category,
    }))
    .filter((x) => Boolean(x.img))
    .slice(0, 3);

  return (
    <Layout>
      <Seo
        title="Authentic Vastu, Crystal & Feng Shui Remedies"
        description="Shop authentic Vastu remedies, healing crystals, pyramids, feng shui products, yantras and dowsing tools curated by Prachi Fulfagar."
      />

      {/* ══ 1. EDITORIAL HERO ═══════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FAF5EC] via-[#F4EBDD] to-[#EDE1CE] border-b border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2.5">
                <span className="w-6 h-px bg-heer-terra/60" />
                <span className="font-accent text-[11px] uppercase tracking-[0.24em] text-heer-terra font-semibold">
                  {settings.website_display_name}
                </span>
              </div>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[54px] font-semibold text-heer-text leading-[1.08] tracking-tight">
                Ancient wisdom,{" "}
                <span className="text-heer-terra italic font-normal">thoughtfully brought</span>{" "}
                into modern homes.
              </h1>

              <p className="font-body text-heer-muted text-base sm:text-lg leading-relaxed max-w-xl">
                Authentic Vastu remedies, natural healing crystals, copper pyramids, and yantras —
                each selected with care by Prachi Fulfagar for everyday home and workspace harmony.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  asChild
                  size="lg"
                  className="bg-heer-terra hover:bg-heer-terra-dark text-white gap-2 font-accent text-sm tracking-wide shadow-sm"
                  data-testid="button-hero-shop"
                >
                  <Link to="/products">
                    Explore Remedies <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="gap-2 font-accent text-sm border-heer-terra/35 text-heer-terra hover:bg-heer-terra/5 bg-white/70"
                  data-testid="button-hero-guide"
                >
                  <Link to="/vastu-guide">
                    <Compass className="w-4 h-4" /> Vastu Guide
                  </Link>
                </Button>
              </div>

              {productCount != null && productCount > 0 && (
                <div className="pt-3 flex items-center gap-6 text-xs font-accent text-heer-muted">
                  <span
                    className="inline-flex items-center gap-2 bg-white/80 border border-heer-sand rounded-full px-3.5 py-1.5 text-heer-text"
                    data-testid="hero-product-count-badge"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-heer-terra" />
                    <strong className="font-semibold text-heer-terra">{productCount}</strong> Authentic Items
                  </span>
                  <span className="hidden sm:inline">Enquiry &amp; Placement Guidance</span>
                </div>
              )}
            </div>

            {/* Right: Genuine Product Photography Showcase */}
            <div className="lg:col-span-6 relative">
              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-stretch">
                {heroGallery[0] ? (
                  <Link
                    to={`/products/${heroGallery[0].slug}`}
                    className="col-span-7 group relative rounded-2xl overflow-hidden bg-white border border-heer-sand shadow-[0_18px_48px_rgba(36,22,16,0.10)] aspect-[4/5]"
                  >
                    <img
                      src={heroGallery[0].img!}
                      alt={heroGallery[0].name}
                      className="w-full h-full object-contain p-4 animate-hero-drift group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-heer-text/80 via-heer-text/30 to-transparent p-4 text-white">
                      {heroGallery[0].cat && (
                        <p className="font-accent text-[9px] uppercase tracking-widest text-heer-gold-light">
                          {heroGallery[0].cat}
                        </p>
                      )}
                      <p className="font-heading text-sm sm:text-base font-medium line-clamp-1">
                        {heroGallery[0].name}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <div className="col-span-7 rounded-2xl bg-heer-stone border border-heer-sand aspect-[4/5] flex items-center justify-center">
                    <AnimatedVastuCompass className="w-48 h-48" />
                  </div>
                )}

                <div className="col-span-5 flex flex-col gap-3 sm:gap-4">
                  {[heroGallery[1], heroGallery[2]].map((item, idx) =>
                    item ? (
                      <Link
                        key={item.id}
                        to={`/products/${item.slug}`}
                        className="group relative flex-1 rounded-2xl overflow-hidden bg-white border border-heer-sand shadow-sm hover:border-heer-terra/40 transition-all"
                      >
                        <img
                          src={item.img!}
                          alt={item.name}
                          className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-heer-text/75 to-transparent p-2.5 text-white">
                          <p className="font-heading text-xs font-medium line-clamp-1">{item.name}</p>
                        </div>
                      </Link>
                    ) : (
                      <div
                        key={idx}
                        className="flex-1 rounded-2xl bg-heer-stone/60 border border-heer-sand flex items-center justify-center"
                      >
                        <Sparkles className="w-6 h-6 text-heer-gold/60" />
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 2. TRUST STRIP ══════════════════════════════════════════════════ */}
      <div className="bg-heer-text text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {TRUST_ITEMS.map((item) => (
              <div key={item.label} className="flex items-center justify-center gap-2.5 text-white/90">
                <span className="text-heer-gold-light shrink-0">{item.icon}</span>
                <span className="font-accent text-[11px] sm:text-xs font-medium tracking-wide">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ 3. SHOP BY CONCERN ══════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-olive font-semibold mb-1.5">
                  Purpose-Led Curation
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-text font-semibold">
                  Shop by Concern
                </h2>
              </div>
              <Link
                to="/products"
                className="font-accent text-xs font-medium text-heer-terra hover:underline inline-flex items-center gap-1"
              >
                Explore all filters <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="grid-concerns">
              {CONCERNS.map((c) => {
                const Icon = c.icon;
                return (
                  <Link
                    key={c.label}
                    to={`/products?benefit=${encodeURIComponent(c.filter)}`}
                    className="group bg-white border border-heer-sand rounded-2xl p-5 flex items-start gap-4 hover:border-heer-terra/40 hover:shadow-md transition-all"
                  >
                    <div className="w-11 h-11 rounded-xl bg-heer-olive-soft text-heer-olive flex items-center justify-center shrink-0 group-hover:bg-heer-terra group-hover:text-white transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-heading text-lg font-semibold text-heer-text group-hover:text-heer-terra transition-colors">
                        {c.label}
                      </h3>
                      <p className="font-body text-xs sm:text-sm text-heer-muted mt-0.5 leading-relaxed">
                        {c.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 4. VASTU COMPASS & SHOP BY DIRECTION ════════════════════════════ */}
      <section className="py-16 bg-heer-cream-alt/70 border-y border-heer-sand relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid lg:grid-cols-12 gap-10 items-center mb-10">
              <div className="lg:col-span-7">
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1.5">
                  Eight Sacred Zones
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-text font-semibold mb-3">
                  Shop by Vastu Direction
                </h2>
                <p className="font-body text-heer-muted text-sm sm:text-base max-w-xl leading-relaxed">
                  Every direction in your home or workplace governs a distinct aspect of life. Select a
                  direction to discover remedies suited to that zone.
                </p>
              </div>
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="w-44 h-44 sm:w-52 sm:h-52">
                  <AnimatedVastuCompass className="w-full h-full" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5" data-testid="grid-directions">
              {DIRECTIONS.map((d) => (
                <Link
                  key={d.dir}
                  to={`/products?direction=${encodeURIComponent(d.dir)}`}
                  data-testid={`card-direction-${d.dir}`}
                  className="group relative bg-white border border-heer-sand rounded-2xl px-4 py-5 text-center hover:border-heer-terra/40 hover:shadow-[0_10px_28px_rgba(184,83,42,0.09)] transition-all duration-200 overflow-hidden"
                >
                  <div className="w-11 h-11 rounded-full border border-heer-terra/25 bg-heer-cream flex items-center justify-center mx-auto mb-2.5 group-hover:bg-heer-terra group-hover:border-heer-terra transition-colors">
                    <span className="font-heading text-heer-terra text-[13px] font-semibold group-hover:text-white transition-colors">
                      {dirAbbr(d.dir)}
                    </span>
                  </div>
                  <p className="font-heading text-heer-text text-sm sm:text-base font-semibold group-hover:text-heer-terra transition-colors leading-tight">
                    {d.dir}
                  </p>
                  <p className="font-body text-heer-muted text-xs mt-1 leading-snug">{d.desc}</p>
                  <p className="font-accent text-[9px] uppercase tracking-wider text-heer-gold mt-2">
                    {d.ruler} · {d.element}
                  </p>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 5. CURATED COLLECTIONS (LIVE CATEGORIES) ════════════════════════ */}
      {taxonomy.length > 0 && (
        <section className="py-14 bg-heer-cream">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-8">
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-terra font-semibold mb-1.5">
                  Browse by Craft &amp; Material
                </p>
                <h2 className="font-heading text-3xl text-heer-text font-semibold">
                  Curated Collections
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {taxonomy.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/products?category=${encodeURIComponent(cat.label)}`}
                    className="group bg-white border border-heer-sand rounded-xl p-4 text-center hover:border-heer-terra/40 hover:bg-heer-stone/40 transition-all"
                  >
                    <p className="font-heading text-base font-semibold text-heer-text group-hover:text-heer-terra transition-colors">
                      {cat.label}
                    </p>
                    <p className="font-body text-[11px] text-heer-muted mt-1">
                      {cat.subs.length > 0 ? `${cat.subs.length} collections` : "View remedies"}
                    </p>
                  </Link>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ══ 6. FEATURED REMEDIES ════════════════════════════════════════════ */}
      <section className="py-16 bg-gradient-to-b from-heer-cream-alt/50 to-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1">
                  Handpicked for You
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-text font-semibold">
                  Featured Remedies
                </h2>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden sm:flex gap-1.5 border-heer-terra/30 text-heer-terra hover:bg-heer-terra/5 font-accent text-xs"
                data-testid="button-view-all-products"
              >
                <Link to="/products">
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="bg-white rounded-2xl border border-heer-sand animate-pulse">
                    <div className="aspect-[4/5] bg-heer-stone rounded-t-2xl" />
                    <div className="p-3.5 space-y-2">
                      <div className="h-3 bg-heer-stone rounded w-3/4" />
                      <div className="h-3 bg-heer-stone rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-12 bg-white/70 rounded-2xl border border-heer-sand">
                <p className="font-heading text-heer-text">Remedies arriving soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5" data-testid="grid-featured-products">
                {products.map((p) => (
                  <ProductCard
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    slug={p.product_web_meta?.slug ?? p.id}
                    tagline={p.product_web_meta?.tagline ?? p.short_description}
                    imageUrl={pickPrimaryImage(p.product_images, p.image_url)}
                    category={p.category}
                    subCategory={p.sub_category}
                    sellingPrice={p.selling_price}
                    vastuDirection={p.product_web_meta?.vastu_direction}
                    vastuBenefit={p.product_web_meta?.vastu_benefit}
                    b2bRate={b2bRates[p.id] ?? null}
                    stockQuantity={p.stock_quantity}
                  />
                ))}
              </div>
            )}

            <div className="text-center mt-8">
              <Button
                asChild
                variant="outline"
                className="border-heer-terra/30 text-heer-terra font-accent text-sm gap-2"
                data-testid="button-view-all-products-mobile"
              >
                <Link to="/products">
                  {productCount != null && productCount > 0
                    ? `View All ${productCount} Remedies`
                    : "View All Remedies"}{" "}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ FEATURED BUNDLES RAIL (IF ACTIVE) ═══════════════════════════════ */}
      {bundles.length > 0 && (
        <section className="py-14 bg-heer-stone/40 border-y border-heer-sand">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-7 flex-wrap gap-3">
              <div>
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-terra font-semibold mb-1">
                  Curated Sets
                </p>
                <h2 className="font-heading text-3xl text-heer-text font-semibold">
                  Vastu Remedy Combos
                </h2>
              </div>
              <Button asChild variant="outline" size="sm" className="border-heer-terra/30 text-heer-terra font-accent text-xs gap-1.5">
                <Link to="/bundles">
                  View All Combos <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" data-testid="grid-featured-bundles">
              {bundles.map((b) => {
                const count = b.product_bundle_items?.length ?? 0;
                return (
                  <Link
                    key={b.id}
                    to={`/bundles/${b.slug}`}
                    className="group bg-white border border-heer-sand rounded-2xl overflow-hidden hover:border-heer-terra/40 hover:shadow-md transition-all"
                  >
                    <div className="aspect-square bg-heer-stone/50 relative overflow-hidden">
                      {b.image_url ? (
                        <img
                          src={b.image_url}
                          alt={b.name}
                          className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-10 h-10 text-heer-sand" />
                        </div>
                      )}
                      {count > 0 && (
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-white/95 border border-heer-sand rounded-full px-2.5 py-0.5 font-accent text-[10px] text-heer-text">
                          <Tag className="w-2.5 h-2.5 text-heer-terra" /> {count} items
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-heading text-heer-text text-sm font-semibold group-hover:text-heer-terra transition-colors line-clamp-2">
                        {b.name}
                      </h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ══ 7. PRACHI FULFAGAR & OUR STORY ══════════════════════════════════ */}
      <section className="py-16 sm:py-20 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid md:grid-cols-12 gap-10 items-center">
              <div className="md:col-span-5 flex justify-center">
                <div className="relative w-full max-w-[320px] rounded-[24px] bg-gradient-to-br from-heer-stone via-heer-cream-alt to-heer-sand border border-heer-sand p-8 shadow-[0_16px_44px_rgba(36,22,16,0.08)] flex flex-col items-center text-center">
                  <AnimatedVastuCompass className="w-44 h-44 mb-4" />
                  <p className="font-heading text-xl font-semibold text-heer-text">Prachi Fulfagar</p>
                  <p className="font-accent text-[10px] uppercase tracking-[0.2em] text-heer-terra mt-1">
                    Vastu · Palmistry · Astrology
                  </p>
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold">
                  Our Story &amp; Expertise
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-text font-semibold leading-tight">
                  Curated with intention, guided by authentic Vastu wisdom.
                </h2>
                <p className="font-body text-heer-muted leading-relaxed text-[15px]">
                  Prachi Fulfagar founded {settings.website_display_name} to bring genuine,
                  practical Vastu Shastra remedies and natural crystals into modern homes—without
                  structural demolition or guesswork.
                </p>
                <p className="font-body text-heer-muted leading-relaxed text-[15px]">
                  Every remedy in our collection is selected for material authenticity and clear
                  directional placement, helping you build spaces that feel calm, purposeful, and balanced.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {[
                    { icon: <Sparkles className="w-4 h-4" />, label: "Expert-curated remedies" },
                    { icon: <CheckCircle className="w-4 h-4" />, label: "Natural & authentic materials" },
                    { icon: <Truck className="w-4 h-4" />, label: "Pan-India shipping" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-heer-terra/10 flex items-center justify-center text-heer-terra shrink-0">
                        {item.icon}
                      </div>
                      <p className="font-body text-heer-muted text-sm">{item.label}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 pt-3">
                  <Button asChild variant="outline" className="gap-2 border-heer-terra/30 text-heer-terra hover:bg-heer-terra/5 font-accent text-sm">
                    <Link to="/about">
                      Read Our Story <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="gap-2 border-heer-sand text-heer-text hover:bg-heer-stone/50 font-accent text-sm">
                    <Link to="/vastu-guide">Explore Vastu Guide</Link>
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 8. HOW TO CHOOSE & PLACE A REMEDY ═══════════════════════════════ */}
      <section className="py-16 bg-heer-cream-alt/80 border-y border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="text-center mb-10">
              <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1.5">
                Simple Process
              </p>
              <h2 className="font-heading text-3xl text-heer-text font-semibold">
                How to Choose &amp; Place a Remedy
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {STEPS.map((s, i) => (
                <div
                  key={i}
                  className="relative bg-white border border-heer-sand rounded-2xl p-6 overflow-hidden"
                  data-testid={`card-how-${i + 1}`}
                >
                  <span className="absolute -top-2 -right-1 font-heading text-[5.5rem] font-bold leading-none text-heer-terra/5 select-none">
                    {s.n}
                  </span>
                  <div className="w-9 h-9 rounded-full bg-heer-terra/10 border border-heer-terra/20 flex items-center justify-center mb-4">
                    <span className="font-heading text-heer-terra font-bold text-xs">{s.n}</span>
                  </div>
                  <h3 className="font-heading text-heer-text text-lg font-semibold mb-2">{s.title}</h3>
                  <p className="font-body text-heer-muted text-sm leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 9. EDUCATIONAL VASTU GUIDES & BLOG ══════════════════════════════ */}
      <section className="py-16 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-terra font-semibold mb-1.5">
                  Vastu Journal &amp; Guides
                </p>
                <h2 className="font-heading text-3xl text-heer-text font-semibold">
                  Learn &amp; Apply Vastu Wisdom
                </h2>
              </div>
              <Link
                to="/blog"
                className="font-accent text-xs font-medium text-heer-terra hover:underline inline-flex items-center gap-1"
              >
                Visit the Journal <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {articles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {articles.map((art) => (
                  <Link
                    key={art.id}
                    to={`/blog/${art.slug}`}
                    className="group bg-white border border-heer-sand rounded-2xl overflow-hidden hover:border-heer-terra/40 hover:shadow-md transition-all"
                  >
                    <div className="aspect-[16/10] bg-heer-stone/50 overflow-hidden">
                      {art.cover_image_url ? (
                        <img
                          src={art.cover_image_url}
                          alt={art.cover_image_alt || art.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-heer-muted">
                          <BookOpen className="w-8 h-8 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="p-5 space-y-2">
                      {art.category && (
                        <p className="font-accent text-[10px] uppercase tracking-widest text-heer-terra font-semibold">
                          {art.category}
                        </p>
                      )}
                      <h3 className="font-heading text-lg font-semibold text-heer-text group-hover:text-heer-terra transition-colors line-clamp-2">
                        {art.title}
                      </h3>
                      {art.published_at && (
                        <p className="font-body text-xs text-heer-muted inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-heer-gold" />
                          {formatBlogDate(art.published_at)}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                <Link
                  to="/vastu-guide"
                  className="group bg-white border border-heer-sand rounded-2xl p-6 flex items-center justify-between gap-4 hover:border-heer-terra/40 transition-all"
                >
                  <div>
                    <p className="font-accent text-[10px] uppercase tracking-widest text-heer-gold font-semibold mb-1">
                      Interactive Reference
                    </p>
                    <h3 className="font-heading text-xl font-semibold text-heer-text group-hover:text-heer-terra transition-colors">
                      8-Direction Vastu Placement Guide
                    </h3>
                    <p className="font-body text-sm text-heer-muted mt-1">
                      Explore ruling elements, recommended remedies, and practical placement tips.
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-heer-terra shrink-0" />
                </Link>
                <Link
                  to="/blog"
                  className="group bg-white border border-heer-sand rounded-2xl p-6 flex items-center justify-between gap-4 hover:border-heer-terra/40 transition-all"
                >
                  <div>
                    <p className="font-accent text-[10px] uppercase tracking-widest text-heer-terra font-semibold mb-1">
                      Editorial Journal
                    </p>
                    <h3 className="font-heading text-xl font-semibold text-heer-text group-hover:text-heer-terra transition-colors">
                      HEER Vastu &amp; Crystal Articles
                    </h3>
                    <p className="font-body text-sm text-heer-muted mt-1">
                      Deep-dive guides on crystal care, yantras, and sacred home living.
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-heer-terra shrink-0" />
                </Link>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* ══ 10. CONSULTATION & ENQUIRY CTA BANNER ═══════════════════════════ */}
      <section className="bg-heer-text relative overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
          <p className="font-accent text-heer-gold-light text-xs uppercase tracking-[0.22em] mb-3">
            Ready to Transform Your Space?
          </p>
          <h2 className="font-heading text-3xl md:text-4xl text-white mb-4">
            Begin your Vastu journey today.
          </h2>
          <p className="font-body text-white/70 text-base mb-8 max-w-md mx-auto">
            {productCount != null && productCount > 0
              ? `Browse ${productCount} authentic remedies or request personalised Vastu guidance on WhatsApp.`
              : "Browse our authentic remedies or request personalised Vastu guidance on WhatsApp."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="bg-heer-terra hover:bg-heer-terra-dark text-white gap-2 font-accent text-sm shadow-lg"
            >
              <Link to="/products">
                Shop All Remedies <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <a
              href={formatWaHref(
                settings.consultation_whatsapp,
                "Hi! I want guidance on Vastu remedies for my home.",
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                size="lg"
                variant="outline"
                className="border-white/25 text-white hover:bg-white/10 font-accent text-sm gap-2 bg-transparent"
              >
                Chat on WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </section>
    </Layout>
  );
}

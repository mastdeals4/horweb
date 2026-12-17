import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle,
  Tag,
  Package,
  BookOpen,
  Calendar,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";
import { useTaxonomy } from "@/lib/use-taxonomy";
import { fetchPublishedPosts, formatBlogDate, type PublicBlogPost } from "@/lib/blog";
import { Layout } from "@/components/layout/Layout";
import { ProductCard } from "@/components/shared/ProductCard";
import {
  HeerLotusLogo,
  HeerInteractiveVastuCompass,
  HeerDirectionGlyph,
  HeerAuthenticIcon,
  HeerGuidanceIcon,
  HeerShippingIcon,
  HeerSupportIcon,
  HeerBotanicalCorner,
} from "@/components/shared/HeerIcons";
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
  weight_grams: number | null;
  weight_unit: string | null;
  unit: string | null;
  product_type: string | null;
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

const INTENTIONS = [
  { label: "Wealth & Prosperity", filter: "Wealth", image: "/images/intention-wealth.jpg" },
  { label: "Health & Wellbeing", filter: "Health", image: "/images/intention-health.jpg" },
  { label: "Relationships & Harmony", filter: "Relationships", image: "/images/intention-relationships.jpg" },
  { label: "Career & Growth", filter: "Success", image: "/images/intention-career.jpg" },
  { label: "Protection & Stability", filter: "Protection", image: "/images/intention-protection.jpg" },
  { label: "Peace & Clarity", filter: "Peace", image: "/images/intention-peace.jpg" },
];

const TRUST_ITEMS = [
  { icon: <HeerAuthenticIcon className="w-5 h-5 text-heer-terra" />, title: "Authentic Remedies", sub: "Curated & energised" },
  { icon: <HeerGuidanceIcon className="w-5 h-5 text-heer-terra" />, title: "Expert Guidance", sub: "By Prachi Fulfagar" },
  { icon: <HeerShippingIcon className="w-5 h-5 text-heer-terra" />, title: "Pan-India Shipping", sub: "Safe & insured" },
  { icon: <HeerSupportIcon className="w-5 h-5 text-heer-terra" />, title: "WhatsApp Support", sub: "Quick & personal" },
];

const STEPS = [
  {
    n: "01",
    title: "Identify Your Zone",
    desc: "Locate the direction or intention in your home or workplace that needs gentle balancing.",
  },
  {
    n: "02",
    title: "Select Your Remedy",
    desc: "Explore crystals, brass & copper pyramids, yantras, and Vastu objects curated for that zone.",
  },
  {
    n: "03",
    title: "Place with Guidance",
    desc: "Follow our placement notes—or enquire directly on WhatsApp for tailored product guidance.",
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
  const [activeDirection, setActiveDirection] = useState<string>("North");

  const isB2B = profile?.category === "B2B";

  useEffect(() => {
    supabase
      .from("products")
      .select(
        `id, name, selling_price, category, sub_category, image_url, short_description, stock_quantity,
         weight_grams, weight_unit, unit, product_type,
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

  return (
    <Layout>
      <Seo
        title="Bring Balance into Your Spaces — Authentic Vastu & Crystal Remedies"
        description="Authentic Vastu remedies, healing crystals, pyramids, yantras and purposeful objects curated by Prachi Fulfagar."
      />

      {/* ══ 1. EDITORIAL LIFESTYLE HERO ═════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-heer-cream border-b border-heer-sand">
        <div className="relative min-h-[390px] sm:min-h-[440px] lg:min-h-[480px] flex items-center">
          <img
            src="/images/hero-vastu.jpg"
            alt="Sunlit interior with brass Vastu pyramid, natural crystals, and blooming lotus"
            className="absolute inset-0 w-full h-full object-cover object-center animate-hero-drift"
          />
          {/* Left porcelain readability wash */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(247,242,234,0.96) 0%, rgba(247,242,234,0.88) 44%, rgba(247,242,234,0.20) 76%, rgba(247,242,234,0.04) 100%)",
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 w-full">
            <div className="max-w-xl space-y-4">
              <p className="font-accent text-[11px] uppercase tracking-[0.24em] text-heer-gold font-semibold">
                {settings.website_display_name}
              </p>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold text-heer-terra leading-[1.06] tracking-tight">
                Bring Balance<br />into Your Spaces
              </h1>

              <p className="font-body text-heer-text/85 text-base sm:text-lg leading-relaxed max-w-md">
                Authentic Vastu remedies, healing crystals, and purposeful objects for a harmonious
                home, work, and life.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  asChild
                  size="lg"
                  className="bg-heer-terra hover:bg-heer-terra-dark text-white gap-2 font-accent text-sm tracking-wide rounded-lg shadow-sm"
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
                  className="gap-2 font-accent text-sm border-heer-terra/35 text-heer-terra hover:bg-white bg-white/90 rounded-lg"
                  data-testid="button-hero-guide"
                >
                  <Link to="/vastu-guide">Get Vastu Guidance</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 2. TRUST HIGHLIGHTS BAR ═════════════════════════════════════════ */}
      <div className="bg-white border-b border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:divide-x lg:divide-heer-sand">
            {TRUST_ITEMS.map((item) => (
              <div key={item.title} className="flex items-center justify-center gap-3 px-2">
                <div className="w-9 h-9 rounded-full bg-heer-cream border border-heer-gold/40 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <p className="font-heading text-sm font-semibold text-heer-text leading-tight">
                    {item.title}
                  </p>
                  <p className="font-body text-[11px] text-heer-muted mt-0.5">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ 3. SHOP BY INTENTION (6 LIFESTYLE TILES) ════════════════════════ */}
      <section className="py-8 sm:py-11 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1">
                  Purpose-Led Curation
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-terra font-semibold">
                  Shop by Intention
                </h2>
              </div>
              <Link
                to="/products"
                className="font-accent text-xs font-medium text-heer-terra hover:underline inline-flex items-center gap-1"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4" data-testid="grid-concerns">
              {INTENTIONS.map((item) => (
                <Link
                  key={item.label}
                  to={`/products?benefit=${encodeURIComponent(item.filter)}`}
                  className="group flex flex-col items-center text-center"
                >
                  <div className="w-full aspect-square rounded-xl overflow-hidden border border-heer-sand bg-white shadow-sm group-hover:border-heer-gold group-hover:shadow-md transition-all">
                    <img
                      src={item.image}
                      alt={item.label}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <h3 className="font-heading text-sm sm:text-base font-medium text-heer-text group-hover:text-heer-terra transition-colors mt-2.5 leading-snug">
                    {item.label}
                  </h3>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 4. FEATURED REMEDIES (4-COL DATABASE PRODUCTS) ══════════════════ */}
      <section className="py-8 sm:py-11 bg-white border-y border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex items-end justify-between mb-5">
              <div>
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1">
                  Handpicked from Our Collection
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-terra font-semibold">
                  Featured Remedies
                </h2>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden sm:flex gap-1.5 border-heer-terra/30 text-heer-terra hover:bg-heer-cream font-accent text-xs"
                data-testid="button-view-all-products"
              >
                <Link to="/products">
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-heer-cream rounded-xl border border-heer-sand animate-pulse">
                    <div className="aspect-square bg-heer-stone rounded-t-xl" />
                    <div className="p-4 space-y-2">
                      <div className="h-3 bg-heer-sand rounded w-3/4" />
                      <div className="h-3 bg-heer-sand rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-10 bg-heer-cream rounded-xl border border-heer-sand">
                <p className="font-heading text-heer-text">Remedies arriving soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5" data-testid="grid-featured-products">
                {products.slice(0, 4).map((p) => (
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
                    weightGrams={p.weight_grams}
                    weightUnit={p.weight_unit}
                    unit={p.unit}
                    productType={p.product_type}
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
                className="border-heer-terra/35 text-heer-terra hover:bg-heer-cream font-accent text-sm gap-2"
                data-testid="button-view-all-products-mobile"
              >
                <Link to="/products">
                  {productCount != null && productCount > 0
                    ? `Explore All ${productCount} Remedies`
                    : "Explore All Remedies"}{" "}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 5. VASTU DIRECTION COMPASS & 8 ZONES ════════════════════════════ */}
      <section className="py-9 sm:py-11 bg-heer-cream relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid lg:grid-cols-12 gap-6 items-center mb-7">
              <div className="lg:col-span-7 space-y-2.5">
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold">
                  Eight Sacred Zones
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-terra font-semibold">
                  Shop by Vastu Direction
                </h2>
                <p className="font-body text-heer-muted text-sm sm:text-base max-w-xl leading-relaxed">
                  Every direction in your home or workplace governs a distinct aspect of life. Select any
                  point on the compass or below to explore matching remedies.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 bg-white border border-heer-gold/40 rounded-full px-3.5 py-1 text-xs font-accent text-heer-terra">
                    <HeerDirectionGlyph direction={activeDirection} className="w-3.5 h-3.5 text-heer-gold" />
                    Selected: <strong>{activeDirection}</strong>
                  </span>
                  <Link
                    to={`/products?direction=${encodeURIComponent(activeDirection)}`}
                    className="font-accent text-xs font-medium text-heer-terra hover:underline inline-flex items-center gap-1"
                  >
                    Browse {activeDirection} Remedies <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="w-48 h-48 sm:w-56 sm:h-56">
                  <HeerInteractiveVastuCompass
                    selectedDirection={activeDirection}
                    onSelectDirection={setActiveDirection}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="grid-directions">
              {DIRECTIONS.map((d) => {
                const isSelected = activeDirection === d.dir;
                return (
                  <Link
                    key={d.dir}
                    to={`/products?direction=${encodeURIComponent(d.dir)}`}
                    onMouseEnter={() => setActiveDirection(d.dir)}
                    data-testid={`card-direction-${d.dir}`}
                    className={`group bg-white border rounded-xl px-3.5 py-4 text-center transition-all ${
                      isSelected
                        ? "border-heer-terra shadow-sm ring-1 ring-heer-terra/15"
                        : "border-heer-sand hover:border-heer-gold hover:shadow-md"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-2 transition-colors ${
                        isSelected
                          ? "bg-heer-terra border-heer-terra text-white"
                          : "border-heer-gold/50 bg-heer-cream text-heer-terra group-hover:bg-heer-terra group-hover:border-heer-terra group-hover:text-white"
                      }`}
                    >
                      <HeerDirectionGlyph direction={d.dir} className="w-4 h-4" />
                    </div>
                    <p className="font-heading text-heer-text text-sm sm:text-base font-semibold group-hover:text-heer-terra transition-colors">
                      {d.dir}
                    </p>
                    <p className="font-body text-heer-muted text-xs mt-0.5 leading-snug">{d.desc}</p>
                    <p className="font-accent text-[9px] uppercase tracking-wider text-heer-gold mt-1.5">
                      {d.ruler} · {d.element}
                    </p>
                  </Link>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 6. CURATED COLLECTIONS + EDITORIAL CAMPAIGN BANNER ══════════════ */}
      {taxonomy.length > 0 && (
        <section className="py-9 sm:py-11 bg-heer-cream-alt/55 border-y border-heer-sand">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-6">
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1">
                  Browse by Category
                </p>
                <h2 className="font-heading text-3xl text-heer-terra font-semibold">
                  Curated Product Collections
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-10">
                {taxonomy.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/products?category=${encodeURIComponent(cat.label)}`}
                    className="group bg-white border border-heer-sand rounded-xl p-4 text-center hover:border-heer-gold hover:shadow-sm transition-all"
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

              {/* Editorial Vastu Campaign Banner */}
              <div className="relative rounded-2xl overflow-hidden border border-heer-sand bg-white grid md:grid-cols-12 items-center shadow-sm">
                <div className="md:col-span-6 aspect-[16/10] md:aspect-auto md:h-full overflow-hidden">
                  <img
                    src="/images/vastu-banner.jpg"
                    alt="Sacred Vastu home corner with brass bowl and rose quartz"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-6 p-7 sm:p-10 space-y-4">
                  <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold">
                    Practical Vastu Education
                  </p>
                  <h3 className="font-heading text-2xl sm:text-3xl font-semibold text-heer-terra leading-snug">
                    Understanding the 8 Directions in Vastu
                  </h3>
                  <p className="font-body text-sm text-heer-muted leading-relaxed">
                    Learn the significance of each direction, its ruling element, and thoughtful
                    non-demolition remedies for your home or workspace.
                  </p>
                  <Button
                    asChild
                    className="bg-heer-terra hover:bg-heer-terra-dark text-white font-accent text-xs gap-2"
                  >
                    <Link to="/vastu-guide">
                      Explore the Guide <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ══ FEATURED BUNDLES RAIL (IF ACTIVE) ═══════════════════════════════ */}
      {bundles.length > 0 && (
        <section className="py-12 bg-white border-b border-heer-sand">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-6 flex-wrap gap-3">
              <div>
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1">
                  Curated Sets
                </p>
                <h2 className="font-heading text-3xl text-heer-terra font-semibold">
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
                    className="group bg-heer-cream border border-heer-sand rounded-xl overflow-hidden hover:border-heer-gold hover:shadow-md transition-all"
                  >
                    <div className="aspect-square bg-white relative overflow-hidden border-b border-heer-sand">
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
                    <div className="p-3.5">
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

      {/* ══ 7. PRACHI FULFAGAR BRAND STORY ══════════════════════════════════ */}
      <section className="py-9 sm:py-11 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden bg-white border border-heer-sand rounded-2xl p-6 sm:p-8 grid md:grid-cols-12 gap-6 items-center shadow-sm">
              <HeerBotanicalCorner className="hidden sm:block absolute bottom-0 right-0 w-28 h-28 pointer-events-none opacity-80" />
              <div className="md:col-span-5 flex justify-center">
                <div className="w-full max-w-[280px] rounded-xl bg-heer-cream border border-heer-gold/30 p-6 flex flex-col items-center text-center">
                  <HeerLotusLogo className="w-14 h-10 mb-2.5" />
                  <p className="font-heading text-2xl font-semibold text-heer-terra">Prachi Fulfagar</p>
                  <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold mt-1">
                    Vastu · Palmistry · Astrology
                  </p>
                </div>
              </div>

              <div className="md:col-span-7 space-y-3 relative z-10">
                <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold">
                  Meet the Founder
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl text-heer-terra font-semibold leading-tight">
                  Prachi Fulfagar
                </h2>
                <p className="font-body text-heer-muted leading-relaxed text-[15px]">
                  Vastu consultant, researcher, and founder of {settings.website_display_name}, Prachi
                  brings practical Vastu wisdom and authentic natural remedies into modern living—simple,
                  thoughtful, and grounded.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {[
                    { icon: <HeerGuidanceIcon className="w-4 h-4" />, label: "Expert-curated remedies" },
                    { icon: <CheckCircle className="w-4 h-4" />, label: "Authentic materials" },
                    { icon: <HeerShippingIcon className="w-4 h-4" />, label: "Pan-India shipping" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <span className="text-heer-gold shrink-0">{item.icon}</span>
                      <p className="font-body text-heer-text text-xs font-medium">{item.label}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-1">
                  <Button asChild className="bg-heer-terra hover:bg-heer-terra-dark text-white font-accent text-xs gap-2">
                    <Link to="/about">
                      Our Story <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ 8. HOW TO CHOOSE A REMEDY & JOURNAL ═════════════════════════════ */}
      <section className="py-9 sm:py-11 bg-white border-t border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <Reveal>
            <div className="text-center mb-6">
              <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1">
                Simple Process
              </p>
              <h2 className="font-heading text-3xl text-heer-terra font-semibold">
                How to Choose a Remedy
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {STEPS.map((s, i) => (
                <div
                  key={i}
                  className="bg-heer-cream border border-heer-sand rounded-xl p-6"
                  data-testid={`card-how-${i + 1}`}
                >
                  <span className="font-heading text-2xl font-bold text-heer-gold">{s.n}</span>
                  <h3 className="font-heading text-heer-text text-lg font-semibold mt-2 mb-2">{s.title}</h3>
                  <p className="font-body text-heer-muted text-sm leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </Reveal>

          {articles.length > 0 && (
            <Reveal>
              <div className="flex items-end justify-between mb-6">
                <div>
                  <p className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold mb-1">
                    Vastu Journal
                  </p>
                  <h2 className="font-heading text-3xl text-heer-terra font-semibold">
                    Latest Articles
                  </h2>
                </div>
                <Link to="/blog" className="font-accent text-xs text-heer-terra hover:underline inline-flex items-center gap-1">
                  Visit Journal <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {articles.map((art) => (
                  <Link
                    key={art.id}
                    to={`/blog/${art.slug}`}
                    className="group bg-heer-cream border border-heer-sand rounded-xl overflow-hidden hover:border-heer-gold transition-all"
                  >
                    <div className="aspect-[16/10] bg-white overflow-hidden">
                      {art.cover_image_url ? (
                        <img src={art.cover_image_url} alt={art.cover_image_alt || art.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-heer-muted">
                          <BookOpen className="w-8 h-8 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      {art.category && (
                        <p className="font-accent text-[10px] uppercase tracking-widest text-heer-gold font-semibold">
                          {art.category}
                        </p>
                      )}
                      <h3 className="font-heading text-base font-semibold text-heer-text group-hover:text-heer-terra transition-colors line-clamp-2">
                        {art.title}
                      </h3>
                      {art.published_at && (
                        <p className="font-body text-xs text-heer-muted inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-heer-gold" />
                          {formatBlogDate(art.published_at)}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ══ 9. CONSULTATION CTA BANNER ══════════════════════════════════════ */}
      <section className="bg-heer-terra text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 text-center">
          <p className="font-accent text-heer-champagne text-xs uppercase tracking-[0.22em] mb-2">
            Personalised Vastu Guidance
          </p>
          <h2 className="font-heading text-3xl md:text-4xl text-white mb-3">
            Begin your Vastu journey today.
          </h2>
          <p className="font-body text-white/80 text-sm sm:text-base mb-6 max-w-md mx-auto">
            {productCount != null && productCount > 0
              ? `Explore ${productCount} authentic remedies or request personalised Vastu guidance on WhatsApp.`
              : "Explore our authentic remedies or request personalised Vastu guidance on WhatsApp."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="bg-white text-heer-terra hover:bg-heer-cream gap-2 font-accent text-sm shadow-sm"
            >
              <Link to="/products">
                Explore Remedies <ArrowRight className="w-4 h-4" />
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
                className="border-white/35 text-white hover:bg-white/10 font-accent text-sm gap-2 bg-transparent"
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

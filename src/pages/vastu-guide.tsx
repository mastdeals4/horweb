import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Compass, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { useWebsiteSettings, formatWaHref } from "@/context/WebsiteSettingsContext";
import { Layout } from "@/components/layout/Layout";
import { ProductCard } from "@/components/shared/ProductCard";
import {
  HeerBotanicalCorner,
  HeerDirectionGlyph,
  HeerInteractiveVastuCompass,
  HeerWhatsAppIcon,
} from "@/components/shared/HeerIcons";
import { Seo } from "@/components/shared/Seo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HOR_CANONICAL_ORIGIN } from "@/lib/blog";

interface DirectionConfig {
  name: string;
  element: string;
  governs: string;
  summary: string;
  image: string;
  remedies: string[];
  tips: string[];
  productSlug: string;
}

const DIRECTIONS: DirectionConfig[] = [
  {
    name: "North",
    element: "Water",
    governs: "Wealth, Career & Opportunities",
    summary: "Enhance financial flow, career growth, and new opportunities by balancing the North direction.",
    image: "/images/vastu-north.jpg",
    remedies: ["Blue or green crystals", "Water features or fountains", "Kuber Yantra", "Money plant"],
    tips: [
      "Keep this zone clean and clutter-free for clear career opportunities.",
      "Avoid fire elements (red, orange colors or candles) in the North zone.",
      "Place a water bowl or small fountain to activate wealth energy.",
    ],
    productSlug: "north",
  },
  {
    name: "North-East",
    element: "Water + Earth",
    governs: "Wisdom, Spirituality & Knowledge",
    summary: "Cultivate clarity, meditation, and sacred stillness in the most auspicious North-East corner.",
    image: "/images/vastu-north-east.jpg",
    remedies: ["Crystal ball", "Shiva Lingam", "Yellow crystals", "Meditation corner"],
    tips: [
      "This is the most sacred zone — ideal for a pooja room or study.",
      "Avoid storage of heavy furniture or toilets in North-East.",
      "Yellow or cream colors here enhance wisdom and spiritual growth.",
    ],
    productSlug: "north-east",
  },
  {
    name: "East",
    element: "Wood",
    governs: "Health, Family & New Beginnings",
    summary: "Welcome morning vitality, harmonious family bonds, and fresh beginnings from the East.",
    image: "/images/vastu-east.jpg",
    remedies: ["Green plants", "Bamboo shoots", "Rising sun imagery", "Wind chimes"],
    tips: [
      "The East is the direction of new beginnings — keep it bright and airy.",
      "Place healing plants like aloe vera or tulsi here.",
      "Avoid heavy walls or blocked windows in the East.",
    ],
    productSlug: "east",
  },
  {
    name: "South-East",
    element: "Fire",
    governs: "Finance, Cooking & Energy",
    summary: "Harmonise the Agni fire zone to support vitality, kitchen warmth, and steady cash flow.",
    image: "/images/vastu-south-east.jpg",
    remedies: ["Red crystals", "Fire-related decor", "Kitchen items", "Agni Yantra"],
    tips: [
      "Ideal placement for the kitchen — fire element governs cooking and digestion.",
      "Red, orange or pink colors activate prosperity in this zone.",
      "Avoid placing water features in the South-East.",
    ],
    productSlug: "south-east",
  },
  {
    name: "South",
    element: "Fire",
    governs: "Fame, Reputation & Recognition",
    summary: "Strengthen confidence, social standing, and lasting recognition by anchoring the South zone.",
    image: "/images/vastu-south.jpg",
    remedies: ["Red or pink items", "Fame-related imagery", "Certificates/awards", "Triangular decor"],
    tips: [
      "Display your achievements and awards in the South zone.",
      "Red, pink, and maroon colors boost recognition energy here.",
      "Avoid mirrors in the South as they deflect positive energy.",
    ],
    productSlug: "south",
  },
  {
    name: "South-West",
    element: "Earth",
    governs: "Relationships, Stability & Marriage",
    summary: "Ground your home with Earth stability to nurture relationships, trust, and family security.",
    image: "/images/vastu-south-west.jpg",
    remedies: ["Heavy furniture", "Earthen items", "Paired figurines", "Rose quartz"],
    tips: [
      "Place the master bedroom in the South-West for stability.",
      "Heavy items like wardrobes and bookshelves work well here.",
      "Rose quartz or paired figurines enhance relationship harmony.",
    ],
    productSlug: "south-west",
  },
  {
    name: "West",
    element: "Metal",
    governs: "Creativity, Children & Education",
    summary: "Support creative expression, joyful learning, and fulfilment of goals through the West zone.",
    image: "/images/vastu-west.jpg",
    remedies: ["Metal wind chimes", "White or grey decor", "Round shapes", "Laughing Buddha"],
    tips: [
      "Ideal for children's study areas to boost creativity and focus.",
      "Metal wind chimes activate the West for creative success.",
      "White, silver and grey tones work best in this zone.",
    ],
    productSlug: "west",
  },
  {
    name: "North-West",
    element: "Metal + Air",
    governs: "Travel, Helpful People & Support",
    summary: "Invite supportive connections, smooth travel, and timely opportunities via the North-West.",
    image: "/images/vastu-north-west.jpg",
    remedies: ["White metals", "Vayu Yantra", "Travel imagery", "Bell metal items"],
    tips: [
      "Good zone for guest rooms — attracts helpful people and supporters.",
      "Metal items and white or silver colors activate this zone.",
      "Place travel-related items here if you want to expand internationally.",
    ],
    productSlug: "north-west",
  },
];

const FAQS = [
  {
    q: "What is Vastu Shastra?",
    a: "Vastu Shastra is an ancient Indian science of architecture and spatial arrangement. It aligns your living or working space with natural energy flows, the five elements (earth, water, fire, air, space), and directional energies to promote health, prosperity, and harmony.",
  },
  {
    q: "Do Vastu remedies really work?",
    a: "Vastu remedies work on the principle that our environment deeply influences our mental, physical, and energetic well-being. By correcting directional imbalances with specific materials, colors, and objects, many people report significant positive shifts in health, relationships, finances, and overall life quality.",
  },
  {
    q: "How quickly do Vastu remedies show results?",
    a: "Most people notice subtle shifts within 21-40 days of placing remedies correctly. However, deeper issues may take 3-6 months to fully resolve. Consistency in placement and maintaining cleanliness around the remedy area is key.",
  },
  {
    q: "Can I use multiple Vastu remedies at once?",
    a: "Yes — remedies for different zones can be used simultaneously. However, we recommend starting with the most pressing Vastu challenge first, then adding remedies for other zones gradually to allow your space to adjust.",
  },
  {
    q: "Do I need a Vastu expert to place these items?",
    a: "Our products come with detailed placement notes written by our certified Vastu consultant Prachi. For most homes, following these notes is sufficient. For complex cases or major structural issues, a personal consultation is recommended.",
  },
  {
    q: "What's the difference between B2C and B2B pricing?",
    a: "B2C (retail) pricing is for individual home buyers. B2B pricing is available for interior designers, Vastu consultants, and bulk buyers. You can register with your GST number and our team will review and approve your B2B account.",
  },
];

interface VastuProductRow {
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

const PAGE_SIZE = 8;

function DirectionCard({
  dir,
  active,
  onSelect,
}: {
  dir: DirectionConfig;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid={`button-direction-${dir.productSlug}`}
      className={`group w-full text-left rounded-2xl border p-2.5 sm:p-3 transition-all flex items-center gap-3 ${
        active
          ? "bg-white border-heer-terra shadow-md ring-1 ring-heer-terra/20"
          : "bg-white/90 border-heer-sand hover:border-heer-gold hover:shadow-sm"
      }`}
    >
      <div className="w-16 h-12 sm:w-20 sm:h-14 rounded-xl overflow-hidden bg-heer-cream-alt shrink-0 border border-heer-sand/60">
        <img
          src={dir.image}
          alt={`${dir.name} Vastu direction`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <HeerDirectionGlyph direction={dir.name} className="w-3.5 h-3.5 text-heer-gold shrink-0" />
          <p className="font-heading text-sm sm:text-base font-semibold text-heer-terra truncate">
            {dir.name}
          </p>
        </div>
        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-heer-cream border border-heer-sand font-accent text-[9px] uppercase tracking-wider text-heer-gold font-medium">
          {dir.element}
        </span>
        <p className="font-body text-[11px] sm:text-xs text-heer-muted mt-1 line-clamp-1">
          {dir.governs}
        </p>
      </div>
    </button>
  );
}

export default function VastuGuidePage() {
  const { profile } = useAuth();
  const { settings } = useWebsiteSettings();
  const [selectedDir, setSelectedDir] = useState<DirectionConfig>(DIRECTIONS[0]); // Default North
  const [allProducts, setAllProducts] = useState<VastuProductRow[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [b2bRates, setB2bRates] = useState<Record<string, number>>({});
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [refExpanded, setRefExpanded] = useState(false);

  const isB2B = profile?.category === "B2B";

  // Fetch ALL active website products with vastu_direction metadata (no arbitrary limit)
  useEffect(() => {
    let cancelled = false;
    setLoadingProducts(true);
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
      .order("name", { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        setAllProducts((data as unknown as VastuProductRow[]) ?? []);
        setLoadingProducts(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isB2B || !profile?.id || allProducts.length === 0) return;
    let cancelled = false;
    const today = new Date().toISOString().split("T")[0];
    supabase
      .from("customer_rate_card")
      .select("product_id, rate, effective_from, effective_to")
      .eq("customer_id", profile.id)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const map: Record<string, number> = {};
        (data as { product_id: string; rate: number; effective_from: string | null; effective_to: string | null }[])
          .filter((r) => (!r.effective_from || r.effective_from <= today) && (!r.effective_to || r.effective_to >= today))
          .forEach((r) => {
            map[r.product_id] = r.rate;
          });
        setB2bRates(map);
      });
    return () => {
      cancelled = true;
    };
  }, [isB2B, profile?.id, allProducts.length]);

  const handleSelectDirection = (dir: DirectionConfig) => {
    setSelectedDir(dir);
    setVisibleCount(PAGE_SIZE);
  };

  // Live filter of ALL database products mapped to selectedDir.name
  const matchingProducts = useMemo(() => {
    const target = selectedDir.name.toLowerCase();
    return allProducts.filter((p) => {
      const dirs = p.product_web_meta?.vastu_direction;
      if (!dirs || dirs.length === 0) return false;
      return dirs.some((d) => d.trim().toLowerCase() === target);
    });
  }, [allProducts, selectedDir.name]);

  const displayedProducts = matchingProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, matchingProducts.length - displayedProducts.length);

  const leftDirs = ["North-West", "West", "South-West"].map((n) => DIRECTIONS.find((d) => d.name === n)!);
  const rightDirs = ["North-East", "East", "South-East"].map((n) => DIRECTIONS.find((d) => d.name === n)!);
  const northDir = DIRECTIONS.find((d) => d.name === "North")!;
  const southDir = DIRECTIONS.find((d) => d.name === "South")!;

  return (
    <Layout>
      <Seo
        title="The Vastu Guide — 8 Sacred Directions & Remedies"
        description="Explore the 8 directions, their elements and authentic Vastu remedies for a balanced and harmonious home."
        canonical={`${HOR_CANONICAL_ORIGIN}/vastu-guide`}
      />

      {/* ── Editorial Header ───────────────────────────────────────────────── */}
      <section className="relative bg-heer-cream border-b border-heer-sand py-7 sm:py-9 overflow-hidden">
        <HeerBotanicalCorner className="hidden md:block absolute top-0 left-0 w-28 h-28 rotate-180 opacity-65 pointer-events-none" />
        <HeerBotanicalCorner className="hidden md:block absolute bottom-0 right-0 w-28 h-28 opacity-65 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-accent text-heer-gold text-[10px] uppercase tracking-[0.24em] font-semibold mb-1.5">
            Ancient Wisdom · Modern Homes
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-semibold text-heer-terra mb-2">
            The Vastu Guide
          </h1>
          <p className="font-body text-heer-muted text-sm sm:text-base max-w-2xl mx-auto">
            Explore the 8 directions, their elements and remedies for a balanced and harmonious home.
          </p>
        </div>
      </section>

      {/* ── Interactive 8-Direction Compass & Illustrated Cards ────────────── */}
      <section className="py-7 sm:py-9 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Desktop 3-Column Composition (hidden below lg) */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-5 items-center">
            {/* Left column: NW, W, SW */}
            <div className="lg:col-span-4 space-y-3">
              {leftDirs.map((d) => (
                <DirectionCard
                  key={d.name}
                  dir={d}
                  active={selectedDir.name === d.name}
                  onSelect={() => handleSelectDirection(d)}
                />
              ))}
            </div>

            {/* Center: North + Interactive 320px Compass + South */}
            <div className="lg:col-span-4 flex flex-col items-center gap-3">
              <DirectionCard
                dir={northDir}
                active={selectedDir.name === northDir.name}
                onSelect={() => handleSelectDirection(northDir)}
              />

              <div className="w-[300px] h-[300px] xl:w-[320px] xl:h-[320px]">
                <HeerInteractiveVastuCompass
                  selectedDirection={selectedDir.name}
                  onSelectDirection={(dirName) => {
                    const found = DIRECTIONS.find((item) => item.name === dirName);
                    if (found) handleSelectDirection(found);
                  }}
                />
              </div>

              <DirectionCard
                dir={southDir}
                active={selectedDir.name === southDir.name}
                onSelect={() => handleSelectDirection(southDir)}
              />
            </div>

            {/* Right column: NE, E, SE */}
            <div className="lg:col-span-4 space-y-3">
              {rightDirs.map((d) => (
                <DirectionCard
                  key={d.name}
                  dir={d}
                  active={selectedDir.name === d.name}
                  onSelect={() => handleSelectDirection(d)}
                />
              ))}
            </div>
          </div>

          {/* Tablet & Mobile Composition: Responsive Compass + 2-Col Compact Grid */}
          <div className="lg:hidden space-y-5">
            <div className="flex justify-center">
              <div className="w-64 h-64 sm:w-72 sm:h-72">
                <HeerInteractiveVastuCompass
                  selectedDirection={selectedDir.name}
                  onSelectDirection={(dirName) => {
                    const found = DIRECTIONS.find((item) => item.name === dirName);
                    if (found) handleSelectDirection(found);
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DIRECTIONS.map((d) => (
                <DirectionCard
                  key={d.name}
                  dir={d}
                  active={selectedDir.name === d.name}
                  onSelect={() => handleSelectDirection(d)}
                />
              ))}
            </div>
          </div>

          {/* ── Selected Direction Panel & ALL Live Matching Products ─────── */}
          <div
            className="mt-7 bg-white border border-heer-sand rounded-2xl p-5 sm:p-7 shadow-sm"
            data-testid="panel-selected-direction"
          >
            <div className="grid lg:grid-cols-12 gap-5 items-center pb-5 border-b border-heer-sand">
              <div className="lg:col-span-3">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-heer-sand bg-heer-cream-alt">
                  <img
                    src={selectedDir.image}
                    alt={`${selectedDir.name} Vastu direction`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-heer-cream border border-heer-gold/40 font-accent text-[10px] uppercase tracking-wider text-heer-gold font-semibold">
                    <Compass className="w-3 h-3" /> Element: {selectedDir.element}
                  </span>
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-heer-terra">
                  {selectedDir.name} — {selectedDir.governs}
                </h2>
                <p className="font-body text-sm text-heer-muted leading-relaxed">
                  {selectedDir.summary}
                </p>
              </div>

              <div className="lg:col-span-3 flex lg:justify-end">
                <Button
                  asChild
                  className="w-full sm:w-auto bg-heer-terra hover:bg-heer-terra-dark text-white font-accent text-xs gap-2 rounded-full px-5"
                  data-testid={`button-shop-direction-${selectedDir.name}`}
                >
                  <Link to={`/products?direction=${encodeURIComponent(selectedDir.name)}`}>
                    View All {selectedDir.name} Remedies <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </Button>
              </div>
            </div>

            {/* Guidance & Placement Tips */}
            <div className="grid md:grid-cols-2 gap-6 py-5 border-b border-heer-sand">
              <div>
                <h3 className="font-accent text-[11px] uppercase tracking-wider text-heer-terra font-semibold mb-2.5">
                  Recommended Remedies
                </h3>
                <ul className="space-y-1.5">
                  {selectedDir.remedies.map((r) => (
                    <li key={r} className="flex items-center gap-2 font-body text-sm text-heer-muted">
                      <span className="w-1.5 h-1.5 rounded-full bg-heer-gold shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-accent text-[11px] uppercase tracking-wider text-heer-terra font-semibold mb-2.5">
                  Placement Tips
                </h3>
                <ul className="space-y-1.5">
                  {selectedDir.tips.map((t, i) => (
                    <li key={i} className="flex items-start gap-2 font-body text-sm text-heer-muted">
                      <Sparkles className="w-3.5 h-3.5 text-heer-gold mt-0.5 shrink-0" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* ALL Live Database Products Mapped to Selected Direction */}
            <div className="pt-5">
              <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                <div>
                  <p className="font-accent text-[10px] uppercase tracking-[0.2em] text-heer-gold font-semibold">
                    Live Collection
                  </p>
                  <h3 className="font-heading text-xl font-semibold text-heer-terra">
                    {selectedDir.name} Remedies
                    {!loadingProducts && (
                      <span className="ml-2 font-accent text-xs font-normal text-heer-muted">
                        ({matchingProducts.length} {matchingProducts.length === 1 ? "remedy" : "remedies"})
                      </span>
                    )}
                  </h3>
                </div>
              </div>

              {loadingProducts ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-heer-cream rounded-xl border border-heer-sand animate-pulse">
                      <div className="aspect-square bg-heer-stone rounded-t-xl" />
                      <div className="p-3 space-y-2">
                        <div className="h-3 bg-heer-sand rounded w-3/4" />
                        <div className="h-3 bg-heer-sand rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : matchingProducts.length === 0 ? (
                <div className="bg-heer-cream/60 border border-heer-sand rounded-xl p-6 text-center">
                  <p className="font-body text-sm text-heer-muted mb-3">
                    No products are currently tagged specifically for {selectedDir.name}.
                  </p>
                  <Button asChild variant="outline" size="sm" className="border-heer-terra/35 text-heer-terra font-accent text-xs">
                    <Link to="/products">Browse Full Catalogue</Link>
                  </Button>
                </div>
              ) : (
                <>
                  <div
                    className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4"
                    data-testid="grid-direction-products"
                  >
                    {displayedProducts.map((p) => (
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

                  {remainingCount > 0 && (
                    <div className="text-center mt-6">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                        className="border-heer-terra/35 text-heer-terra hover:bg-heer-cream font-accent text-xs gap-2 rounded-full px-6"
                        data-testid="button-load-more-direction-products"
                      >
                        Load More {selectedDir.name} Remedies ({remainingCount} remaining)
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* ── Compact Expandable Complete 8-Direction Reference ──────────── */}
          <div className="mt-5 bg-white border border-heer-sand rounded-2xl overflow-hidden shadow-sm">
            <button
              type="button"
              onClick={() => setRefExpanded((prev) => !prev)}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-heer-cream/50 transition-colors"
              aria-expanded={refExpanded}
              data-testid="button-toggle-full-reference"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-heer-cream border border-heer-gold/40 flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4 text-heer-gold" />
                </div>
                <div>
                  <h2 className="font-heading text-lg sm:text-xl text-heer-terra font-semibold">
                    Complete 8-Direction Reference
                  </h2>
                  <p className="font-body text-xs text-heer-muted">
                    Expand for a side-by-side summary of all eight Vastu zones, elements, and placement tips.
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-heer-terra shrink-0 transition-transform duration-200 ${
                  refExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            {refExpanded && (
              <div className="border-t border-heer-sand p-4 sm:p-5 bg-heer-cream/40">
                <Accordion type="single" collapsible className="space-y-2" data-testid="accordion-directions">
                  {DIRECTIONS.map((dir) => (
                    <div
                      key={dir.name}
                      className="border border-heer-sand rounded-xl overflow-hidden bg-white"
                      data-testid={`accordion-direction-${dir.name.toLowerCase().replace("-", "")}`}
                    >
                      <AccordionItem value={dir.name} className="border-0">
                        <AccordionTrigger className="px-4 py-3 hover:no-underline">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-heer-cream border border-heer-sand flex items-center justify-center shrink-0">
                              <HeerDirectionGlyph direction={dir.name} className="w-4 h-4 text-heer-terra" />
                            </div>
                            <div className="text-left">
                              <p className="font-heading text-heer-text font-semibold text-base">{dir.name}</p>
                              <p className="font-body text-heer-muted text-xs">{dir.governs}</p>
                            </div>
                            <Badge variant="outline" className="ml-2 hidden sm:inline-flex border-heer-gold/50 text-heer-gold">
                              {dir.element}
                            </Badge>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-5">
                          <div className="grid md:grid-cols-2 gap-5 pb-2">
                            <div>
                              <h4 className="font-accent font-medium text-heer-text text-xs uppercase tracking-wider mb-2">
                                Recommended Remedies
                              </h4>
                              <ul className="space-y-1.5">
                                {dir.remedies.map((r) => (
                                  <li key={r} className="flex items-center gap-2 font-body text-sm text-heer-muted">
                                    <span className="w-1.5 h-1.5 bg-heer-terra rounded-full shrink-0" />
                                    {r}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <h4 className="font-accent font-medium text-heer-text text-xs uppercase tracking-wider mb-2">
                                Placement Tips
                              </h4>
                              <ul className="space-y-1.5">
                                {dir.tips.map((t, i) => (
                                  <li key={i} className="flex items-start gap-2 font-body text-sm text-heer-muted">
                                    <Sparkles className="w-3.5 h-3.5 text-heer-gold mt-0.5 shrink-0" />
                                    {t}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                          <div className="pt-3 pb-1">
                            <Button asChild variant="outline" size="sm" className="gap-2 border-heer-terra/30 text-heer-terra text-xs">
                              <Link to={`/products?direction=${encodeURIComponent(dir.name)}`}>
                                Shop {dir.name} Remedies <ArrowRight className="w-3 h-3" />
                              </Link>
                            </Button>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </div>
                  ))}
                </Accordion>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Compact FAQ & Aubergine Consultation CTA ───────────────────────── */}
      <section className="py-8 sm:py-10 bg-white border-t border-heer-sand">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6">
            <p className="font-accent text-heer-gold text-[10px] uppercase tracking-[0.22em] font-semibold mb-1">
              Got Questions?
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl text-heer-terra font-semibold">
              Frequently Asked Questions
            </h2>
          </div>
          <Accordion type="single" collapsible className="space-y-2" data-testid="accordion-faq">
            {FAQS.map((faq, i) => (
              <div
                key={i}
                className="border border-heer-sand rounded-xl overflow-hidden bg-heer-cream/50"
                data-testid={`accordion-faq-${i + 1}`}
              >
                <AccordionItem value={`faq-${i}`} className="border-0">
                  <AccordionTrigger className="px-5 py-3 text-left font-heading text-heer-text text-sm sm:text-base font-semibold hover:no-underline">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="px-5">
                    <p className="font-body text-sm text-heer-muted leading-relaxed">{faq.a}</p>
                  </AccordionContent>
                </AccordionItem>
              </div>
            ))}
          </Accordion>

          <div className="mt-7 text-center p-6 sm:p-8 bg-heer-terra text-white rounded-2xl border border-heer-gold/40 shadow-sm">
            <p className="font-accent text-heer-gold-light text-[10px] uppercase tracking-[0.22em] mb-1.5">
              Personalised Vastu Guidance
            </p>
            <h3 className="font-heading text-2xl text-white mb-2">Need a Personal Consultation?</h3>
            <p className="font-body text-white/80 text-sm mb-5 max-w-md mx-auto">
              Prachi offers personalised Vastu consultations for your home or office.
            </p>
            <Button
              asChild
              className="bg-white text-heer-terra hover:bg-heer-cream font-accent text-xs font-semibold gap-2 rounded-full px-6"
              data-testid="button-consult-whatsapp"
            >
              <a
                href={formatWaHref(settings.consultation_whatsapp, "Hi! I'd like to book a Vastu consultation.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <HeerWhatsAppIcon className="w-4 h-4 text-heer-terra" /> Book via WhatsApp{" "}
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}

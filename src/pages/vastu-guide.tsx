import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useWebsiteSettings, formatWaHref } from "@/context/WebsiteSettingsContext";
import { Layout } from "@/components/layout/Layout";
import { HeerInteractiveVastuCompass, HeerDirectionGlyph } from "@/components/shared/HeerIcons";
import { Seo } from "@/components/shared/Seo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HOR_CANONICAL_ORIGIN } from "@/lib/blog";

const DIRECTIONS = [
  {
    name: "North",
    icon: "🧭",
    element: "Water",
    color: "bg-blue-50 border-blue-200",
    badge: "blue",
    governs: "Wealth, Career & Opportunities",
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
    icon: "⬆️",
    element: "Water + Earth",
    color: "bg-teal-50 border-teal-200",
    badge: "green",
    governs: "Wisdom, Spirituality & Knowledge",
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
    icon: "🌅",
    element: "Wood",
    color: "bg-amber-50 border-amber-200",
    badge: "gold",
    governs: "Health, Family & New Beginnings",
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
    icon: "🔥",
    element: "Fire",
    color: "bg-orange-50 border-orange-200",
    badge: "muted",
    governs: "Finance, Cooking & Energy",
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
    icon: "⭐",
    element: "Fire",
    color: "bg-red-50 border-red-200",
    badge: "muted",
    governs: "Fame, Reputation & Recognition",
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
    icon: "🏔️",
    element: "Earth",
    color: "bg-yellow-50 border-yellow-200",
    badge: "gold",
    governs: "Relationships, Stability & Marriage",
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
    icon: "🌊",
    element: "Metal",
    color: "bg-cyan-50 border-cyan-200",
    badge: "muted",
    governs: "Creativity, Children & Education",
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
    icon: "💨",
    element: "Metal + Air",
    color: "bg-slate-50 border-slate-200",
    badge: "muted",
    governs: "Travel, Helpful People & Support",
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

export default function VastuGuidePage() {
  const { settings } = useWebsiteSettings();
  const [selectedDir, setSelectedDir] = useState(DIRECTIONS[1]); // Default North-East
  const [dirProducts, setDirProducts] = useState<
    { id: string; name: string; image_url: string | null; slug: string }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("products")
      .select("id, name, image_url, product_images(url, is_primary), product_web_meta(slug, vastu_direction)")
      .eq("is_active", true)
      .eq("show_on_website", true)
      .limit(24)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const rows = (data as unknown as Array<{
          id: string;
          name: string;
          image_url: string | null;
          product_images: { url: string; is_primary: boolean }[] | null;
          product_web_meta: { slug: string; vastu_direction: string[] | null } | null;
        }>)
          .filter((p) => p.product_web_meta?.vastu_direction?.includes(selectedDir.name))
          .slice(0, 4)
          .map((p) => ({
            id: p.id,
            name: p.name,
            image_url: p.product_images?.find((i) => i.is_primary)?.url ?? p.product_images?.[0]?.url ?? p.image_url,
            slug: p.product_web_meta?.slug ?? p.id,
          }));
        setDirProducts(rows);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDir.name]);

  const leftDirs = ["North-West", "West", "South-West"].map((n) => DIRECTIONS.find((d) => d.name === n)!);
  const rightDirs = ["North-East", "East", "South-East"].map((n) => DIRECTIONS.find((d) => d.name === n)!);
  const northDir = DIRECTIONS.find((d) => d.name === "North")!;
  const southDir = DIRECTIONS.find((d) => d.name === "South")!;

  return (
    <Layout>
      <Seo
        title="The Vastu Guide — 8 Sacred Directions & Remedies"
        description="A practical guide to the 8 directions, elements, and Vastu remedies for a balanced and harmonious home."
        canonical={`${HOR_CANONICAL_ORIGIN}/vastu-guide`}
      />

      {/* Editorial Header */}
      <section className="bg-heer-cream border-b border-heer-sand py-7 sm:py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-accent text-heer-gold text-[10px] uppercase tracking-[0.22em] font-semibold mb-1.5">
            Ancient Wisdom · Modern Homes
          </p>
          <h1 className="font-heading text-3xl md:text-5xl font-semibold text-heer-terra mb-2.5">
            The Vastu Guide
          </h1>
          <p className="font-body text-heer-muted text-sm sm:text-base max-w-2xl mx-auto">
            A practical guide to the 8 directions, elements, and remedies for a balanced and harmonious home.
          </p>
        </div>
      </section>

      {/* Interactive 8-Direction Compass Layout (matching reference) */}
      <section className="py-8 sm:py-10 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-5 items-center">
            {/* Left column: NW, W, SW */}
            <div className="lg:col-span-3 space-y-2.5 order-2 lg:order-1">
              {leftDirs.map((d) => (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => setSelectedDir(d)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    selectedDir.name === d.name
                      ? "bg-white border-heer-terra shadow-sm ring-1 ring-heer-terra/20"
                      : "bg-white/85 border-heer-sand hover:border-heer-gold"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HeerDirectionGlyph direction={d.name} className="w-4 h-4 text-heer-terra shrink-0" />
                      <p className="font-heading text-base font-semibold text-heer-terra">{d.name}</p>
                    </div>
                    <span className="font-accent text-[10px] uppercase tracking-wider text-heer-gold">{d.element}</span>
                  </div>
                  <p className="font-body text-xs text-heer-muted mt-1">{d.governs}</p>
                </button>
              ))}
            </div>

            {/* Center: North + Interactive Compass + South */}
            <div className="lg:col-span-6 flex flex-col items-center gap-3.5 order-1 lg:order-2">
              <button
                type="button"
                onClick={() => setSelectedDir(northDir)}
                className={`w-full max-w-xs text-center p-3 rounded-xl border transition-all ${
                  selectedDir.name === northDir.name
                    ? "bg-white border-heer-terra shadow-sm ring-1 ring-heer-terra/20"
                    : "bg-white/85 border-heer-sand hover:border-heer-gold"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <HeerDirectionGlyph direction={northDir.name} className="w-4 h-4 text-heer-terra shrink-0" />
                  <p className="font-heading text-base font-semibold text-heer-terra">{northDir.name} · {northDir.element}</p>
                </div>
                <p className="font-body text-xs text-heer-muted mt-0.5">{northDir.governs}</p>
              </button>

              <div className="w-60 h-60 sm:w-72 sm:h-72">
                <HeerInteractiveVastuCompass
                  selectedDirection={selectedDir.name}
                  onSelectDirection={(dirName) => {
                    const found = DIRECTIONS.find((item) => item.name === dirName);
                    if (found) setSelectedDir(found);
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => setSelectedDir(southDir)}
                className={`w-full max-w-xs text-center p-3 rounded-xl border transition-all ${
                  selectedDir.name === southDir.name
                    ? "bg-white border-heer-terra shadow-sm ring-1 ring-heer-terra/20"
                    : "bg-white/85 border-heer-sand hover:border-heer-gold"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <HeerDirectionGlyph direction={southDir.name} className="w-4 h-4 text-heer-terra shrink-0" />
                  <p className="font-heading text-base font-semibold text-heer-terra">{southDir.name} · {southDir.element}</p>
                </div>
                <p className="font-body text-xs text-heer-muted mt-0.5">{southDir.governs}</p>
              </button>
            </div>

            {/* Right column: NE, E, SE */}
            <div className="lg:col-span-3 space-y-2.5 order-3">
              {rightDirs.map((d) => (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => setSelectedDir(d)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    selectedDir.name === d.name
                      ? "bg-white border-heer-terra shadow-sm ring-1 ring-heer-terra/20"
                      : "bg-white/85 border-heer-sand hover:border-heer-gold"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HeerDirectionGlyph direction={d.name} className="w-4 h-4 text-heer-terra shrink-0" />
                      <p className="font-heading text-base font-semibold text-heer-terra">{d.name}</p>
                    </div>
                    <span className="font-accent text-[10px] uppercase tracking-wider text-heer-gold">{d.element}</span>
                  </div>
                  <p className="font-body text-xs text-heer-muted mt-1">{d.governs}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Selected Direction Interactive Panel */}
          <div className="mt-10 bg-white border border-heer-sand rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-heer-sand">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Compass className="w-4 h-4 text-heer-gold" />
                  <span className="font-accent text-[10px] uppercase tracking-widest text-heer-gold font-semibold">
                    Element: {selectedDir.element}
                  </span>
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-heer-terra">
                  {selectedDir.name} — {selectedDir.governs}
                </h2>
              </div>
              <Button asChild className="bg-heer-terra hover:bg-heer-terra-dark text-white font-accent text-xs gap-2" data-testid={`button-shop-direction-${selectedDir.name}`}>
                <Link to={`/products?direction=${encodeURIComponent(selectedDir.name)}`}>
                  Shop {selectedDir.name} Remedies <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>

            <div className="grid md:grid-cols-2 gap-8 pt-6">
              <div>
                <h3 className="font-accent text-xs uppercase tracking-wider text-heer-text font-semibold mb-3">
                  Recommended Remedies
                </h3>
                <ul className="space-y-2">
                  {selectedDir.remedies.map((r) => (
                    <li key={r} className="flex items-center gap-2.5 font-body text-sm text-heer-muted">
                      <span className="w-1.5 h-1.5 rounded-full bg-heer-gold shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-accent text-xs uppercase tracking-wider text-heer-text font-semibold mb-3">
                  Placement Tips
                </h3>
                <ul className="space-y-2">
                  {selectedDir.tips.map((t, i) => (
                    <li key={i} className="flex items-start gap-2.5 font-body text-sm text-heer-muted">
                      <Sparkles className="w-3.5 h-3.5 text-heer-gold mt-0.5 shrink-0" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {dirProducts.length > 0 && (
              <div className="mt-8 pt-6 border-t border-heer-sand">
                <p className="font-accent text-[10px] uppercase tracking-widest text-heer-gold font-semibold mb-3">
                  Matching {selectedDir.name} Remedies in Our Collection
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {dirProducts.map((p) => (
                    <Link
                      key={p.id}
                      to={`/products/${p.slug}`}
                      className="group bg-heer-cream border border-heer-sand rounded-xl p-2.5 hover:border-heer-gold transition-all"
                    >
                      <div className="aspect-square bg-white rounded-lg overflow-hidden mb-2">
                        {p.image_url && (
                          <img src={p.image_url} alt={p.name} loading="lazy" className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform" />
                        )}
                      </div>
                      <p className="font-heading text-xs font-semibold text-heer-text group-hover:text-heer-terra line-clamp-1">
                        {p.name}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full Reference Accordion */}
      <section className="py-8 sm:py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl md:text-3xl text-heer-terra font-semibold mb-5">
          Complete 8-Direction Reference
        </h2>
        <Accordion type="single" collapsible className="space-y-2" data-testid="accordion-directions">
          {DIRECTIONS.map((dir) => (
            <div key={dir.name} className="border border-heer-sand rounded-xl overflow-hidden bg-white" data-testid={`accordion-direction-${dir.name.toLowerCase().replace("-", "")}`}>
              <AccordionItem value={dir.name} className="border-0">
                <AccordionTrigger className="px-5 py-3.5 hover:no-underline">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-heer-cream border border-heer-sand flex items-center justify-center shrink-0">
                      <HeerDirectionGlyph direction={dir.name} className="w-4 h-4 text-heer-terra" />
                    </div>
                    <div className="text-left">
                      <p className="font-heading text-heer-text font-semibold text-base">{dir.name}</p>
                      <p className="font-body text-heer-muted text-xs sm:text-sm">{dir.governs}</p>
                    </div>
                    <Badge variant="outline" className="ml-3 hidden sm:inline-flex border-heer-gold/50 text-heer-gold">{dir.element}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6">
                  <div className="grid md:grid-cols-2 gap-6 pb-2">
                    <div>
                      <h4 className="font-accent font-medium text-heer-text text-sm mb-2">Recommended Remedies</h4>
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
                      <h4 className="font-accent font-medium text-heer-text text-sm mb-2">Placement Tips</h4>
                      <ul className="space-y-2">
                        {dir.tips.map((t, i) => (
                          <li key={i} className="flex items-start gap-2 font-body text-sm text-heer-muted">
                            <span className="text-heer-gold mt-0.5 shrink-0">✦</span>
                            {t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="pt-4 pb-2">
                    <Button asChild variant="outline" size="sm" className="gap-2 border-heer-terra/30 text-heer-terra">
                      <Link to={`/products?direction=${dir.name}`}>
                        Shop {dir.name} Remedies <ArrowRight className="w-3 h-3" />
                      </Link>
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </div>
          ))}
        </Accordion>
      </section>

      {/* FAQ */}
      <section className="py-14 bg-white border-t border-heer-sand">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <p className="font-accent text-heer-gold text-xs uppercase tracking-widest mb-2">Got Questions?</p>
            <h2 className="font-heading text-3xl text-heer-terra font-semibold">Frequently Asked Questions</h2>
          </div>
          <Accordion type="single" collapsible className="space-y-2" data-testid="accordion-faq">
            {FAQS.map((faq, i) => (
              <div key={i} className="border border-heer-sand rounded-xl overflow-hidden bg-heer-cream/50" data-testid={`accordion-faq-${i + 1}`}>
                <AccordionItem value={`faq-${i}`} className="border-0">
                  <AccordionTrigger className="px-5 py-3 text-left font-heading text-heer-text text-base font-semibold hover:no-underline">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="px-5">
                    <p className="font-body text-heer-muted leading-relaxed">{faq.a}</p>
                  </AccordionContent>
                </AccordionItem>
              </div>
            ))}
          </Accordion>

          <div className="mt-10 text-center p-8 bg-heer-lavender/30 rounded-2xl">
            <h3 className="font-heading text-xl text-heer-text mb-2">Need a Personal Consultation?</h3>
            <p className="font-body text-heer-muted text-sm mb-4">Prachi offers personalized Vastu consultations for your home or office.</p>
            <Button
              asChild
              variant="whatsapp"
              className="gap-2"
              data-testid="button-consult-whatsapp"
            >
              <a href={formatWaHref(settings.consultation_whatsapp, "Hi! I'd like to book a Vastu consultation.")} target="_blank" rel="noopener noreferrer">
                Book via WhatsApp <ArrowRight className="w-4 h-4" />
              </a>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search, SlidersHorizontal, X, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { useShoppingMode } from "@/context/ShoppingModeContext";
import { Layout } from "@/components/layout/Layout";
import { ProductCard } from "@/components/shared/ProductCard";
import { Seo } from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useTaxonomy, liveSubsForMains } from "@/lib/use-taxonomy";
import { cn } from "@/lib/utils";

interface Product {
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
  created_at: string | null;
  product_web_meta: {
    slug: string;
    tagline: string | null;
    vastu_direction: string[] | null;
    vastu_benefit: string[] | null;
  } | null;
  product_images: { url: string; is_primary: boolean; sort_order: number }[] | null;
  product_variants: { selling_price: number | null; stock_quantity: number | null; is_active: boolean }[] | null;
}

function variantPriceFrom(p: Product): number | null {
  const vs = p.product_variants ?? [];
  if (vs.length === 0) return null;
  const usable = vs
    .filter((v) => v.is_active)
    .filter((v) => typeof v.selling_price === "number" && v.selling_price > 0)
    .filter((v) => typeof v.stock_quantity !== "number" || v.stock_quantity > 0)
    .map((v) => v.selling_price as number);
  return usable.length > 0 ? Math.min(...usable) : null;
}

function effectiveStock(p: Product): number | null {
  const vs = (p.product_variants ?? []).filter((v) => v.is_active);
  if (vs.length === 0) return p.stock_quantity;
  const anyInStock = vs.some((v) => typeof v.stock_quantity !== "number" || v.stock_quantity > 0);
  return anyInStock ? null : 0;
}

type SortKey = "featured" | "name-asc" | "name-desc" | "price-asc" | "price-desc" | "newest";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "name-asc", label: "Name: A → Z" },
  { value: "name-desc", label: "Name: Z → A" },
  { value: "price-asc", label: "Price: Low → High" },
  { value: "price-desc", label: "Price: High → Low" },
  { value: "newest", label: "Newest First" },
];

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

const DIRECTIONS = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
const BENEFITS = ["Wealth", "Health", "Peace", "Success", "Protection", "Relationships"];

function FilterSection({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-heer-sand py-3.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-left font-heading text-sm font-semibold text-heer-text mb-1"
      >
        {title}
        {open ? <ChevronUp className="w-4 h-4 text-heer-muted" /> : <ChevronDown className="w-4 h-4 text-heer-muted" />}
      </button>
      {open && <div className="mt-2.5 space-y-2">{children}</div>}
    </div>
  );
}

function FilterDropdown({
  label,
  count,
  children,
  testid,
}: {
  label: string;
  count: number;
  children: React.ReactNode;
  testid: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        data-testid={testid}
        className={cn(
          "h-9 px-3 rounded-lg border text-xs font-accent font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap",
          count > 0
            ? "bg-heer-terra text-white border-heer-terra"
            : "bg-white text-heer-text border-heer-sand hover:border-heer-terra/40",
        )}
      >
        <span>{label}</span>
        {count > 0 && (
          <span className="bg-white/20 text-white text-[10px] px-1.5 rounded-full">{count}</span>
        )}
        <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-64 max-h-72 overflow-y-auto bg-white border border-heer-sand rounded-xl shadow-lg p-3 z-40 space-y-2">
          {children}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile } = useAuth();
  const { isShoppingMode } = useShoppingMode();
  const [products, setProducts] = useState<Product[]>([]);
  const [b2bRates, setB2bRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const { taxonomy, loading: taxonomyLoading } = useTaxonomy();

  const isB2B = profile?.category === "B2B";

  const selectedCategories = searchParams.getAll("category");
  const selectedSubCategories = searchParams.getAll("sub_category");
  const selectedDirections = searchParams.getAll("direction");
  const selectedBenefits = searchParams.getAll("benefit");
  const selectedMaterials = searchParams.getAll("material");
  const rawSort = (searchParams.get("sort") as SortKey | null) ?? "featured";
  const sort: SortKey =
    !isShoppingMode && (rawSort === "price-asc" || rawSort === "price-desc")
      ? "featured"
      : rawSort;
  const minPriceRaw = isShoppingMode ? (searchParams.get("min") ?? "") : "";
  const maxPriceRaw = isShoppingMode ? (searchParams.get("max") ?? "") : "";
  const minPrice = isShoppingMode && minPriceRaw ? Number(minPriceRaw) : null;
  const maxPrice = isShoppingMode && maxPriceRaw ? Number(maxPriceRaw) : null;

  const updateFilter = useCallback(
    (key: string, value: string, checked: boolean) => {
      const current = searchParams.getAll(key);
      const updated = checked ? [...current, value] : current.filter((v) => v !== value);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete(key);
      updated.forEach((v) => newParams.append(key, v));
      setSearchParams(newParams);
    },
    [searchParams, setSearchParams],
  );

  const clearFilters = () => {
    setSearch("");
    setSearchParams({});
  };

  const setSingleParam = useCallback(
    (key: string, value: string | null) => {
      const newParams = new URLSearchParams(searchParams);
      if (value && value.length > 0) newParams.set(key, value);
      else newParams.delete(key);
      setSearchParams(newParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      let query = supabase
        .from("products")
        .select(
          `id, name, selling_price, category, sub_category, image_url, short_description, stock_quantity,
           weight_grams, weight_unit, unit, product_type, created_at,
           product_web_meta(slug, tagline, vastu_direction, vastu_benefit),
           product_images(url, is_primary, sort_order),
           product_variants(selling_price, stock_quantity, is_active)`,
        )
        .eq("is_active", true)
        .eq("show_on_website", true);

      if (selectedCategories.length > 0) {
        query = query.in("category", selectedCategories);
      }

      if (selectedSubCategories.length > 0) {
        query = query.in("sub_category", selectedSubCategories);
      }

      if (search.trim()) {
        const q = search.trim();
        const normalized = q.toLowerCase().replace(/\s+/g, " ");
        if (normalized === "aura powder" || normalized.includes("aura powder")) {
          const safeQ = q.replace(/[,%()]/g, " ");
          query = query.or(`name.ilike.%${safeQ}%,name.ilike.%Aura Shuddhi Powder%`);
        } else {
          query = query.ilike("name", `%${q}%`);
        }
      }

      const { data } = await query.order("name");
      let filtered = (data as unknown as Product[]) ?? [];

      if (selectedDirections.length > 0) {
        filtered = filtered.filter((p) =>
          p.product_web_meta?.vastu_direction?.some((d) => selectedDirections.includes(d)),
        );
      }

      if (selectedBenefits.length > 0) {
        filtered = filtered.filter((p) =>
          p.product_web_meta?.vastu_benefit?.some((b) => selectedBenefits.includes(b)),
        );
      }

      if (selectedMaterials.length > 0) {
        filtered = filtered.filter((p) => p.product_type && selectedMaterials.includes(p.product_type));
      }

      setProducts(filtered);
      setLoading(false);
    }
    fetchProducts();
  }, [searchParams.toString(), search]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const activeFilterCount =
    selectedCategories.length +
    selectedSubCategories.length +
    selectedDirections.length +
    selectedBenefits.length +
    selectedMaterials.length +
    (minPrice != null ? 1 : 0) +
    (maxPrice != null ? 1 : 0);

  const subCategoryOptions = useMemo(
    () => liveSubsForMains(taxonomy, selectedCategories).map((s) => s.label),
    [taxonomy, selectedCategories],
  );

  // Compute live counts from current loaded products for dropdown badges
  const directionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      for (const d of p.product_web_meta?.vastu_direction ?? []) {
        counts[d] = (counts[d] ?? 0) + 1;
      }
    }
    return counts;
  }, [products]);

  const benefitCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      for (const b of p.product_web_meta?.vastu_benefit ?? []) {
        counts[b] = (counts[b] ?? 0) + 1;
      }
    }
    return counts;
  }, [products]);

  const materialOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      const m = p.product_type?.trim();
      if (m) set.add(m);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const visibleProducts = useMemo(() => {
    const effectivePrice = (p: Product) => {
      const r = b2bRates[p.id];
      if (typeof r === "number" && r > 0) return r;
      if (typeof p.selling_price === "number" && p.selling_price > 0) return p.selling_price;
      return variantPriceFrom(p);
    };
    let list = products.slice();
    if (minPrice != null || maxPrice != null) {
      list = list.filter((p) => {
        const ep = effectivePrice(p);
        if (ep == null) return false;
        if (minPrice != null && ep < minPrice) return false;
        if (maxPrice != null && ep > maxPrice) return false;
        return true;
      });
    }
    const stockRank = (p: Product) => {
      const es = effectiveStock(p);
      return typeof es === "number" && es <= 0 ? 1 : 0;
    };
    list.sort((a, b) => {
      const sa = stockRank(a),
        sb = stockRank(b);
      if (sa !== sb) return sa - sb;
      switch (sort) {
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "price-asc": {
          const pa = effectivePrice(a) ?? Number.POSITIVE_INFINITY;
          const pb = effectivePrice(b) ?? Number.POSITIVE_INFINITY;
          return pa - pb;
        }
        case "price-desc": {
          const pa = effectivePrice(a) ?? Number.NEGATIVE_INFINITY;
          const pb = effectivePrice(b) ?? Number.NEGATIVE_INFINITY;
          return pb - pa;
        }
        case "newest": {
          const ta = a.created_at ? Date.parse(a.created_at) : 0;
          const tb = b.created_at ? Date.parse(b.created_at) : 0;
          return tb - ta;
        }
        case "featured":
        default:
          return a.name.localeCompare(b.name);
      }
    });
    return list;
  }, [products, b2bRates, sort, minPrice, maxPrice]);

  function FilterPanelContent() {
    return (
      <div className="space-y-0">
        <FilterSection title="Category">
          {taxonomyLoading ? (
            <p className="font-body text-xs text-heer-muted">Loading…</p>
          ) : taxonomy.length === 0 ? (
            <p className="font-body text-xs text-heer-muted">No categories available.</p>
          ) : (
            taxonomy.map((cat, i) => {
              const key = `${cat.slug}-${i}`;
              return (
                <div key={key} className="flex items-center gap-2">
                  <Checkbox
                    id={`cat-${key}`}
                    checked={selectedCategories.includes(cat.label)}
                    onCheckedChange={(c) => updateFilter("category", cat.label, !!c)}
                    data-testid={`checkbox-category-${cat.slug}`}
                  />
                  <Label htmlFor={`cat-${key}`} className="font-body text-sm font-normal cursor-pointer">
                    {cat.label}
                  </Label>
                </div>
              );
            })
          )}
        </FilterSection>

        {subCategoryOptions.length > 0 && (
          <FilterSection
            title={selectedCategories.length > 0 ? "Sub-Category" : "All Sub-Categories"}
            defaultOpen={selectedCategories.length > 0}
          >
            <div className="max-h-56 overflow-y-auto pr-1 space-y-2">
              {subCategoryOptions.map((sub) => (
                <div key={sub} className="flex items-start gap-2">
                  <Checkbox
                    id={`sub-${sub}`}
                    checked={selectedSubCategories.includes(sub)}
                    onCheckedChange={(c) => updateFilter("sub_category", sub, !!c)}
                    data-testid={`checkbox-sub-${sub.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className="mt-0.5"
                  />
                  <Label htmlFor={`sub-${sub}`} className="font-body text-[13px] font-normal cursor-pointer leading-snug">
                    {sub}
                  </Label>
                </div>
              ))}
            </div>
          </FilterSection>
        )}

        <FilterSection title="Vastu Direction">
          {DIRECTIONS.map((dir) => (
            <div key={dir} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`dir-${dir}`}
                  checked={selectedDirections.includes(dir)}
                  onCheckedChange={(c) => updateFilter("direction", dir, !!c)}
                  data-testid={`checkbox-direction-${dir.toLowerCase().replace("-", "")}`}
                />
                <Label htmlFor={`dir-${dir}`} className="font-body text-sm font-normal cursor-pointer">
                  {dir}
                </Label>
              </div>
              {directionCounts[dir] > 0 && (
                <span className="font-accent text-[10px] text-heer-muted">{directionCounts[dir]}</span>
              )}
            </div>
          ))}
        </FilterSection>

        <FilterSection title="Concern">
          {BENEFITS.map((ben) => (
            <div key={ben} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`ben-${ben}`}
                  checked={selectedBenefits.includes(ben)}
                  onCheckedChange={(c) => updateFilter("benefit", ben, !!c)}
                  data-testid={`checkbox-benefit-${ben.toLowerCase()}`}
                />
                <Label htmlFor={`ben-${ben}`} className="font-body text-sm font-normal cursor-pointer">
                  {ben}
                </Label>
              </div>
              {benefitCounts[ben] > 0 && (
                <span className="font-accent text-[10px] text-heer-muted">{benefitCounts[ben]}</span>
              )}
            </div>
          ))}
        </FilterSection>

        {materialOptions.length > 0 && (
          <FilterSection title="Product Type" defaultOpen={false}>
            {materialOptions.map((mat) => (
              <div key={mat} className="flex items-center gap-2">
                <Checkbox
                  id={`mat-${mat}`}
                  checked={selectedMaterials.includes(mat)}
                  onCheckedChange={(c) => updateFilter("material", mat, !!c)}
                />
                <Label htmlFor={`mat-${mat}`} className="font-body text-sm font-normal cursor-pointer capitalize">
                  {mat}
                </Label>
              </div>
            ))}
          </FilterSection>
        )}

        {isShoppingMode && (
          <FilterSection title="Price (₹)" defaultOpen={true}>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Min"
                value={minPriceRaw}
                onChange={(e) => setSingleParam("min", e.target.value ? String(Math.max(0, Number(e.target.value))) : null)}
                className="h-9 text-sm"
                data-testid="input-price-min"
              />
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Max"
                value={maxPriceRaw}
                onChange={(e) => setSingleParam("max", e.target.value ? String(Math.max(0, Number(e.target.value))) : null)}
                className="h-9 text-sm"
                data-testid="input-price-max"
              />
            </div>
          </FilterSection>
        )}

        {(activeFilterCount > 0 || search.length > 0) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-red-600 hover:text-red-700 hover:bg-red-50 w-full gap-2 mt-2"
            data-testid="button-clear-filters"
          >
            <X className="w-4 h-4" /> Clear All Filters
          </Button>
        )}
      </div>
    );
  }

  const headingTitle =
    selectedSubCategories.length === 1
      ? selectedSubCategories[0]
      : selectedCategories.length === 1
        ? selectedCategories[0]
        : selectedDirections.length === 1
          ? `${selectedDirections[0]} Direction Remedies`
          : "All Vastu Remedies";

  const seoTitle =
    selectedSubCategories.length === 1
      ? `Buy ${selectedSubCategories[0]} Online`
      : selectedCategories.length === 1
        ? `${selectedCategories[0]} — Authentic Vastu & Healing`
        : "Shop All Vastu Remedies, Crystals, Pyramids & Yantras";

  const seoDesc =
    selectedSubCategories.length === 1
      ? `Browse our ${selectedSubCategories[0]} collection. Authentic, energised, hand-picked by Prachi Fulfagar with pan-India shipping.`
      : selectedCategories.length === 1
        ? `Explore authentic ${selectedCategories[0].toLowerCase()} for home, office and personal energy correction. Curated & energised by Prachi.`
        : null;

  const canonicalPath = (() => {
    if (selectedCategories.length === 1 && selectedSubCategories.length === 1) {
      return `/products?category=${encodeURIComponent(selectedCategories[0])}&sub_category=${encodeURIComponent(selectedSubCategories[0])}`;
    }
    if (selectedCategories.length === 1 && selectedSubCategories.length === 0) {
      return `/products?category=${encodeURIComponent(selectedCategories[0])}`;
    }
    return "/products";
  })();

  const itemListJsonLd =
    visibleProducts.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: visibleProducts.slice(0, 24).map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `${typeof window !== "undefined" ? window.location.origin : ""}/products/${p.product_web_meta?.slug ?? p.id}`,
            name: p.name,
          })),
        }
      : undefined;

  return (
    <Layout>
      <Seo
        title={seoTitle}
        description={seoDesc}
        type="website"
        canonical={canonicalPath}
        jsonLd={itemListJsonLd}
      />

      {/* Page Header + Category Pill Strip (matching reference) */}
      <div className="bg-heer-cream border-b border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <nav className="flex items-center gap-1.5 mb-2 font-body text-xs text-heer-muted">
            <Link to="/" className="hover:text-heer-terra transition-colors">Home</Link>
            <span>/</span>
            <Link to="/products" className="hover:text-heer-terra transition-colors">Remedies</Link>
            {selectedCategories.length === 1 && (
              <>
                <span>/</span>
                <span className="text-heer-text font-medium">{selectedCategories[0]}</span>
              </>
            )}
            {selectedSubCategories.length === 1 && (
              <>
                <span>/</span>
                <span className="text-heer-text font-medium truncate max-w-[180px]">{selectedSubCategories[0]}</span>
              </>
            )}
          </nav>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-heer-terra">
                {headingTitle}
              </h1>
              <p className="font-body text-sm text-heer-muted mt-1">
                Explore our curated collection of Vastu remedies, crystals, yantras and healing objects.
              </p>
            </div>
            {!loading && (
              <p className="font-accent text-xs text-heer-muted shrink-0" data-testid="text-product-count">
                Showing <strong className="text-heer-text">{visibleProducts.length}</strong>{" "}
                {visibleProducts.length === 1 ? "remedy" : "remedies"}
              </p>
            )}
          </div>
          {taxonomy.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              <button
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete("category");
                  next.delete("sub_category");
                  setSearchParams(next);
                }}
                className={cn(
                  "px-3.5 py-1.5 rounded-full font-accent text-xs whitespace-nowrap border transition-colors",
                  selectedCategories.length === 0
                    ? "bg-heer-terra text-white border-heer-terra font-medium"
                    : "bg-white text-heer-text border-heer-sand hover:border-heer-gold",
                )}
              >
                All Remedies
              </button>
              {taxonomy.map((cat) => {
                const active = selectedCategories.includes(cat.label);
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => updateFilter("category", cat.label, !active)}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full font-accent text-xs whitespace-nowrap border transition-colors",
                      active
                        ? "bg-heer-terra text-white border-heer-terra font-medium"
                        : "bg-white text-heer-text border-heer-sand hover:border-heer-gold",
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar + 4-Column Standard Desktop Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-wrap items-center gap-2.5 mb-4" data-testid="compact-filter-bar">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-heer-muted" />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                const np = new URLSearchParams(searchParams);
                if (e.target.value) np.set("q", e.target.value);
                else np.delete("q");
                setSearchParams(np, { replace: true });
              }}
              placeholder="Search remedies..."
              className="pl-9 h-9 bg-white border-heer-sand rounded-lg text-sm"
              data-testid="input-search"
            />
          </div>

          {/* Desktop compact filter dropdowns */}
          <div className="hidden md:flex items-center gap-2 flex-wrap">
            <FilterDropdown label="Category" count={selectedCategories.length} testid="dropdown-filter-category">
              {taxonomy.map((cat, i) => (
                <div key={`${cat.slug}-${i}`} className="flex items-center gap-2">
                  <Checkbox
                    id={`top-cat-${cat.slug}-${i}`}
                    checked={selectedCategories.includes(cat.label)}
                    onCheckedChange={(c) => updateFilter("category", cat.label, !!c)}
                  />
                  <Label htmlFor={`top-cat-${cat.slug}-${i}`} className="font-body text-xs cursor-pointer">
                    {cat.label}
                  </Label>
                </div>
              ))}
            </FilterDropdown>

            <FilterDropdown label="Direction" count={selectedDirections.length} testid="dropdown-filter-direction">
              {DIRECTIONS.map((dir) => (
                <div key={dir} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`top-dir-${dir}`}
                      checked={selectedDirections.includes(dir)}
                      onCheckedChange={(c) => updateFilter("direction", dir, !!c)}
                    />
                    <Label htmlFor={`top-dir-${dir}`} className="font-body text-xs cursor-pointer">
                      {dir}
                    </Label>
                  </div>
                  {directionCounts[dir] > 0 && (
                    <span className="font-accent text-[10px] text-heer-muted">{directionCounts[dir]}</span>
                  )}
                </div>
              ))}
            </FilterDropdown>

            <FilterDropdown label="Concern" count={selectedBenefits.length} testid="dropdown-filter-concern">
              {BENEFITS.map((ben) => (
                <div key={ben} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`top-ben-${ben}`}
                      checked={selectedBenefits.includes(ben)}
                      onCheckedChange={(c) => updateFilter("benefit", ben, !!c)}
                    />
                    <Label htmlFor={`top-ben-${ben}`} className="font-body text-xs cursor-pointer">
                      {ben}
                    </Label>
                  </div>
                  {benefitCounts[ben] > 0 && (
                    <span className="font-accent text-[10px] text-heer-muted">{benefitCounts[ben]}</span>
                  )}
                </div>
              ))}
            </FilterDropdown>
          </div>

          {/* All Filters / Slide-over Button */}
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 border-heer-sand bg-white text-heer-text hover:bg-heer-cream-alt font-accent text-xs"
            onClick={() => setSidebarOpen(true)}
            data-testid="button-toggle-sidebar"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
            {activeFilterCount > 0 && (
              <span className="bg-heer-terra text-white text-[10px] rounded-full px-1.5 py-0.5 leading-none">
                {activeFilterCount}
              </span>
            )}
          </Button>

          {/* Sort */}
          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="sort-select" className="hidden sm:inline font-accent text-[10px] uppercase tracking-wider text-heer-muted">
              Sort
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => setSingleParam("sort", e.target.value === "featured" ? null : e.target.value)}
              className="h-9 px-2.5 pr-7 rounded-lg border border-heer-sand bg-white text-xs font-body text-heer-text focus:outline-none focus:ring-2 focus:ring-heer-terra/25 cursor-pointer"
              data-testid="select-sort"
            >
              {SORT_OPTIONS.filter(
                (o) => isShoppingMode || (o.value !== "price-asc" && o.value !== "price-desc"),
              ).map((o) => (
                <option key={o.value} value={o.value} data-testid={`option-sort-${o.value}`}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filter badges */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mb-4">
            {selectedCategories.map((c) => (
              <Badge key={c} variant="secondary" className="gap-1 pr-1 text-xs">
                {c}
                <button onClick={() => updateFilter("category", c, false)} data-testid={`badge-remove-category-${c}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            {selectedSubCategories.map((s) => (
              <Badge key={s} variant="outline" className="gap-1 pr-1 text-xs border-heer-terra/35 text-heer-terra">
                {s}
                <button onClick={() => updateFilter("sub_category", s, false)} data-testid={`badge-remove-sub-${s}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            {selectedDirections.map((d) => (
              <Badge key={d} variant="gold" className="gap-1 pr-1 text-xs">
                {d}
                <button onClick={() => updateFilter("direction", d, false)} data-testid={`badge-remove-direction-${d}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            {selectedBenefits.map((b) => (
              <Badge key={b} variant="outline" className="gap-1 pr-1 text-xs">
                {b}
                <button onClick={() => updateFilter("benefit", b, false)} data-testid={`badge-remove-benefit-${b}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            {selectedMaterials.map((m) => (
              <Badge key={m} variant="outline" className="gap-1 pr-1 text-xs capitalize">
                {m}
                <button onClick={() => updateFilter("material", m, false)}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-accent text-heer-terra hover:underline ml-1"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Slide-over Filter Drawer (Mobile & Advanced Desktop Filters) */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setSidebarOpen(false)}>
            <div
              className="absolute left-0 top-0 bottom-0 w-80 max-w-[88vw] bg-white p-5 overflow-y-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-heer-sand">
                <h3 className="font-heading text-lg font-semibold text-heer-text">Filter Remedies</h3>
                <button onClick={() => setSidebarOpen(false)} aria-label="Close filters">
                  <X className="w-5 h-5 text-heer-muted" />
                </button>
              </div>
              <FilterPanelContent />
            </div>
          </div>
        )}

        {/* 4-Column Desktop Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-heer-sand animate-pulse"
                data-testid={`skeleton-product-${i + 1}`}
              >
                <div className="aspect-square bg-heer-stone/50 rounded-t-xl" />
                <div className="p-3 space-y-2">
                  <div className="h-3 bg-heer-stone rounded w-3/4" />
                  <div className="h-3 bg-heer-stone rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="text-center py-16 bg-white border border-heer-sand rounded-xl" data-testid="text-no-products-after-filter">
            <p className="font-heading text-2xl text-heer-text mb-2">No remedies match those filters</p>
            <p className="font-body text-sm text-heer-muted mb-5">Try clearing some filters or adjusting your search.</p>
            <Button variant="outline" onClick={clearFilters}>Clear Filters</Button>
          </div>
        ) : (
          <div
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5"
            data-testid="grid-products"
          >
            {visibleProducts.map((p) => {
              const pf = variantPriceFrom(p);
              return (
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
                  stockQuantity={effectiveStock(p)}
                  priceFrom={pf}
                  hasVariants={(p.product_variants?.length ?? 0) > 0}
                />
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}

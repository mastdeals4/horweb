import { useState, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search, SlidersHorizontal, X, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { Layout } from "@/components/layout/Layout";
import { ProductCard } from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Product {
  id: string;
  name: string;
  selling_price: number | null;
  category: string | null;
  image_url: string | null;
  short_description: string | null;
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

const CATEGORIES = ["Vastu Items", "Astro Products", "Healing Items"];
const DIRECTIONS = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
const BENEFITS = ["Wealth", "Health", "Relationships", "Career", "Peace", "Protection", "Creativity", "Spiritual Growth"];

function FilterSection({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-heer-lavender-dark pb-4 mb-4">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full font-accent text-sm font-semibold text-heer-text mb-3"
        data-testid={`button-filter-toggle-${title.toLowerCase()}`}
      >
        {title}
        {open ? <ChevronUp className="w-4 h-4 text-heer-muted" /> : <ChevronDown className="w-4 h-4 text-heer-muted" />}
      </button>
      {open && <div className="space-y-2">{children}</div>}
    </div>
  );
}

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [b2bRates, setB2bRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState(searchParams.get("q") ?? "");

  const isB2B = profile?.category === "B2B";

  const selectedCategories = searchParams.getAll("category");
  const selectedDirections = searchParams.getAll("direction");
  const selectedBenefits = searchParams.getAll("benefit");

  const updateFilter = useCallback(
    (key: string, value: string, checked: boolean) => {
      const current = searchParams.getAll(key);
      const updated = checked ? [...current, value] : current.filter((v) => v !== value);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete(key);
      updated.forEach((v) => newParams.append(key, v));
      setSearchParams(newParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const clearFilters = useCallback(() => {
    setSearchParams({}, { replace: true });
    setSearch("");
  }, [setSearchParams]);

  const hasFilters =
    selectedCategories.length > 0 ||
    selectedDirections.length > 0 ||
    selectedBenefits.length > 0 ||
    search.trim().length > 0;

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      let query = supabase
        .from("products")
        .select(`id, name, selling_price, category, image_url, short_description,
                 product_web_meta(slug, tagline, vastu_direction, vastu_benefit),
                 product_images(url, is_primary, sort_order)`)
        .eq("is_active", true)
        .eq("show_on_website", true);

      if (selectedCategories.length > 0) {
        query = query.in("category", selectedCategories);
      }

      if (search.trim()) {
        query = query.ilike("name", `%${search.trim()}%`);
      }

      const { data } = await query.order("name");
      let filtered = (data as unknown as Product[]) ?? [];

      if (selectedDirections.length > 0) {
        filtered = filtered.filter((p) =>
          p.product_web_meta?.vastu_direction?.some((d) => selectedDirections.includes(d))
        );
      }

      if (selectedBenefits.length > 0) {
        filtered = filtered.filter((p) =>
          p.product_web_meta?.vastu_benefit?.some((b) => selectedBenefits.includes(b))
        );
      }

      setProducts(filtered);
      setLoading(false);
    }
    fetchProducts();
  }, [searchParams, search]);

  // Fetch B2B rate cards for the visible products (only for B2B customers).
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
        .in("product_id", products.map((p) => p.id));
      if (cancelled) return;
      const map: Record<string, number> = {};
      ((data ?? []) as { product_id: string; rate: number; effective_from: string | null; effective_to: string | null }[])
        .filter((r) => (!r.effective_from || r.effective_from <= today) && (!r.effective_to || r.effective_to >= today))
        .forEach((r) => { map[r.product_id] = r.rate; });
      setB2bRates(map);
    })();
    return () => {
      cancelled = true;
    };
  }, [isB2B, profile?.id, products]);

  const activeFilterCount = selectedCategories.length + selectedDirections.length + selectedBenefits.length;

  function Sidebar() {
    return (
      <div className="space-y-0">
        <FilterSection title="Category">
          {CATEGORIES.map((cat) => (
            <div key={cat} className="flex items-center gap-2">
              <Checkbox
                id={`cat-${cat}`}
                checked={selectedCategories.includes(cat)}
                onCheckedChange={(c) => updateFilter("category", cat, !!c)}
                data-testid={`checkbox-category-${cat.toLowerCase().replace(" ", "-")}`}
              />
              <Label htmlFor={`cat-${cat}`} className="font-body text-sm font-normal cursor-pointer">
                {cat}
              </Label>
            </div>
          ))}
        </FilterSection>

        <FilterSection title="Vastu Direction">
          {DIRECTIONS.map((dir) => (
            <div key={dir} className="flex items-center gap-2">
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
          ))}
        </FilterSection>

        <FilterSection title="Benefit" defaultOpen={false}>
          {BENEFITS.map((ben) => (
            <div key={ben} className="flex items-center gap-2">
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
          ))}
        </FilterSection>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-red-600 hover:text-red-700 hover:bg-red-50 w-full gap-2"
            data-testid="button-clear-filters"
          >
            <X className="w-4 h-4" /> Clear All Filters
          </Button>
        )}
      </div>
    );
  }

  return (
    <Layout>
      {/* ── Compact page header banner ─────────────────────────────────── */}
      <div className="bg-gradient-to-br from-heer-stone via-heer-cream-alt to-heer-cream border-b border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <nav className="flex items-center gap-1.5 mb-2 font-body text-xs text-heer-muted">
            <Link to="/" className="hover:text-heer-terra transition-colors">Home</Link>
            <span>/</span>
            <span className="text-heer-text font-medium">Products</span>
          </nav>
          <p className="font-accent text-heer-gold text-[10px] uppercase tracking-[0.22em] mb-1 font-medium">Our Collection</p>
          <h1 className="font-heading text-2xl md:text-3xl text-heer-text">
            {selectedCategories.length === 1 ? selectedCategories[0] :
             selectedDirections.length === 1 ? `${selectedDirections[0]} Direction Remedies` :
             "All Vastu Remedies"}
          </h1>
          <p className="font-body text-heer-muted text-sm mt-1">Authentic remedies, expert-curated by Prachi.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* Search + Mobile filter toggle */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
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
              placeholder="Search products..."
              className="pl-9"
              data-testid="input-search"
            />
          </div>
          <Button
            variant="outline"
            className="md:hidden gap-2 shrink-0"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            data-testid="button-toggle-sidebar"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="bg-heer-violet text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {/* Active filter badges */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-2 mb-5">
            {selectedCategories.map((c) => (
              <Badge key={c} variant="secondary" className="gap-1 cursor-pointer pr-1">
                {c}
                <button onClick={() => updateFilter("category", c, false)} data-testid={`badge-remove-category-${c}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            {selectedDirections.map((d) => (
              <Badge key={d} variant="gold" className="gap-1 cursor-pointer pr-1">
                {d}
                <button onClick={() => updateFilter("direction", d, false)} data-testid={`badge-remove-direction-${d}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            {selectedBenefits.map((b) => (
              <Badge key={b} variant="outline" className="gap-1 cursor-pointer pr-1">
                {b}
                <button onClick={() => updateFilter("benefit", b, false)} data-testid={`badge-remove-benefit-${b}`}>
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <div className="flex gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden md:block w-56 shrink-0" data-testid="sidebar-filters">
            <Sidebar />
          </aside>

          {/* Mobile Sidebar */}
          {sidebarOpen && (
            <div className="md:hidden fixed inset-0 z-50 bg-black/40" onClick={() => setSidebarOpen(false)}>
              <div
                className="absolute left-0 top-0 bottom-0 w-72 bg-white p-5 overflow-y-auto shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-heading text-lg">Filters</h3>
                  <button onClick={() => setSidebarOpen(false)}>
                    <X className="w-5 h-5 text-heer-muted" />
                  </button>
                </div>
                <Sidebar />
              </div>
            </div>
          )}

          {/* Product Grid */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl border border-heer-lavender-dark animate-pulse"
                    data-testid={`skeleton-product-${i}`}
                  >
                    <div className="aspect-square bg-heer-lavender/40 rounded-t-2xl" />
                    <div className="p-4 space-y-2">
                      <div className="h-4 bg-heer-lavender/40 rounded w-3/4" />
                      <div className="h-3 bg-heer-lavender/40 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20" data-testid="text-no-products">
                <p className="font-heading text-2xl text-heer-text mb-2">No products found</p>
                <p className="font-body text-heer-muted mb-5">Try adjusting your filters or search terms.</p>
                {hasFilters && (
                  <Button variant="outline" onClick={clearFilters} data-testid="button-clear-filters-empty">
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              <>
                <p className="font-body text-heer-muted text-sm mb-4" data-testid="text-product-count">
                  {products.length} product{products.length !== 1 ? "s" : ""} found
                </p>
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" data-testid="grid-products">
                  {products.map((p) => (
                    <ProductCard
                      key={p.id}
                      id={p.id}
                      name={p.name}
                      slug={p.product_web_meta?.slug ?? p.id}
                      tagline={p.product_web_meta?.tagline ?? p.short_description}
                      imageUrl={pickPrimaryImage(p.product_images, p.image_url)}
                      category={p.category}
                      sellingPrice={p.selling_price}
                      vastuDirection={p.product_web_meta?.vastu_direction}
                      b2bRate={b2bRates[p.id] ?? null}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

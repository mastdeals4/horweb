import { Link } from "react-router-dom";
import { ArrowRight, MapPin, MessageCircle, Package, Scale, Tag } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";
import { useShoppingMode } from "@/context/ShoppingModeContext";
import { HOR_CANONICAL_ORIGIN } from "@/lib/blog";

export interface QuickViewProduct {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  category?: string | null;
  subCategory?: string | null;
  tagline?: string | null;
  vastuDirection?: string[] | null;
  vastuBenefit?: string[] | null;
  weightGrams?: number | null;
  weightUnit?: string | null;
  unit?: string | null;
  productType?: string | null;
  sellingPrice?: number | null;
}

interface ProductQuickViewProps {
  product: QuickViewProduct | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenInquiry?: () => void;
}

export function ProductQuickView({
  product,
  open,
  onOpenChange,
  onOpenInquiry,
}: ProductQuickViewProps) {
  const { settings } = useWebsiteSettings();
  const { isShoppingMode } = useShoppingMode();

  if (!product) return null;

  const productUrl = `${HOR_CANONICAL_ORIGIN}/products/${encodeURIComponent(product.slug)}`;
  const waMessage = `Hi! I'd like to enquire about "${product.name}".\nProduct link: ${productUrl}`;
  const weightLabel =
    product.weightGrams && product.weightGrams > 0
      ? `${product.weightGrams} ${product.weightUnit || "g"}`
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-white border-heer-sand rounded-xl p-0 overflow-hidden" data-testid={`dialog-quick-view-${product.id}`}>
        <div className="grid sm:grid-cols-12">
          {/* Image */}
          <div className="sm:col-span-5 bg-heer-cream p-5 flex items-center justify-center border-b sm:border-b-0 sm:border-r border-heer-sand">
            <div className="w-full aspect-square bg-white rounded-lg border border-heer-sand flex items-center justify-center overflow-hidden">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-contain p-3"
                />
              ) : (
                <Package className="w-10 h-10 text-heer-sage" />
              )}
            </div>
          </div>

          {/* Details */}
          <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <DialogHeader className="text-left space-y-1.5">
                {(product.subCategory || product.category) && (
                  <p className="font-accent text-[10px] uppercase tracking-[0.18em] text-heer-gold font-semibold">
                    {product.subCategory ?? product.category}
                  </p>
                )}
                <DialogTitle className="font-heading text-xl sm:text-2xl text-heer-text leading-snug">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Quick preview of {product.name}
                </DialogDescription>
              </DialogHeader>

              {product.vastuDirection && product.vastuDirection.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-heer-terra shrink-0" />
                  <span className="font-accent text-xs text-heer-text">
                    {product.vastuDirection.join(" · ")}
                  </span>
                </div>
              )}

              {product.tagline && product.tagline.trim() && (
                <p className="font-body text-sm text-heer-muted leading-relaxed line-clamp-3">
                  {product.tagline}
                </p>
              )}

              {(weightLabel || product.unit || product.productType) && (
                <div className="flex flex-wrap gap-2 pt-1 text-xs font-body text-heer-muted">
                  {weightLabel && (
                    <span className="inline-flex items-center gap-1 bg-heer-cream px-2.5 py-1 rounded-md border border-heer-sand">
                      <Scale className="w-3 h-3 text-heer-terra" /> {weightLabel}
                    </span>
                  )}
                  {product.unit && (
                    <span className="inline-flex items-center gap-1 bg-heer-cream px-2.5 py-1 rounded-md border border-heer-sand">
                      <Tag className="w-3 h-3 text-heer-terra" /> {product.unit}
                    </span>
                  )}
                </div>
              )}

              <div className="pt-1">
                {isShoppingMode && product.sellingPrice && product.sellingPrice > 0 ? (
                  <p className="font-heading text-xl font-semibold text-heer-terra">
                    ₹{product.sellingPrice.toLocaleString("en-IN")}
                  </p>
                ) : (
                  <p className="font-accent text-xs font-semibold uppercase tracking-wider text-heer-terra bg-heer-cream-alt inline-block px-2.5 py-1 rounded-md">
                    Price on Request
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-heer-sand">
              <Button
                asChild
                className="flex-1 bg-heer-terra hover:bg-heer-terra-dark text-white gap-1.5 font-accent text-xs"
                data-testid={`quickview-whatsapp-${product.id}`}
              >
                <a
                  href={formatWaHref(settings.product_whatsapp, waMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Enquire on WhatsApp
                </a>
              </Button>
              {onOpenInquiry && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenInquiry();
                  }}
                  className="border-heer-sand text-heer-text hover:bg-heer-cream font-accent text-xs"
                >
                  Send Form
                </Button>
              )}
              <Button
                asChild
                variant="outline"
                className="border-heer-terra/30 text-heer-terra hover:bg-heer-cream-alt font-accent text-xs gap-1"
                data-testid={`quickview-view-${product.id}`}
              >
                <Link to={`/products/${product.slug}`} onClick={() => onOpenChange(false)}>
                  View Product <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

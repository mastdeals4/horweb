import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, ShoppingCart, ArrowRight, Package, MapPin } from "lucide-react";
import { useShoppingMode } from "@/context/ShoppingModeContext";
import { useAuth } from "@/context/AuthContext";
import { InquiryModal } from "./InquiryModal";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  tagline?: string | null;
  imageUrl?: string | null;
  category?: string | null;
  sellingPrice?: number | null;
  vastuDirection?: string[] | null;
  b2bRate?: number | null;
  className?: string;
}

export function ProductCard({
  id,
  name,
  slug,
  tagline,
  imageUrl,
  category,
  sellingPrice,
  vastuDirection,
  b2bRate,
  className,
}: ProductCardProps) {
  const { isShoppingMode } = useShoppingMode();
  const { profile } = useAuth();
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const isB2B = profile?.category === "B2B";
  // Show MRP strikethrough only when the B2B rate is genuinely lower than
  // the public selling price — never invent a discount.
  const showB2BDiscount =
    isB2B &&
    b2bRate != null && b2bRate > 0 &&
    sellingPrice != null && sellingPrice > 0 &&
    b2bRate < sellingPrice;
  const price = isB2B && b2bRate != null && b2bRate > 0 ? b2bRate : sellingPrice;
  const hasPrice = price != null && price > 0;

  return (
    <>
      <div
        className={cn(
          "group bg-white rounded-xl border border-heer-sand/80 overflow-hidden hover:border-heer-terra/30 hover:shadow-[0_6px_28px_rgba(192,92,50,0.11)] transition-all duration-300 flex flex-col",
          className
        )}
        data-testid={`card-product-${id}`}
      >
        {/* Image — compact square */}
        <Link to={`/products/${slug}`} className="block relative overflow-hidden bg-heer-stone/50" style={{ aspectRatio: "1 / 1" }}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5">
              <Package className="w-8 h-8 text-heer-sand" />
              <span className="font-accent text-[9px] text-heer-muted/60 uppercase tracking-widest">No Image</span>
            </div>
          )}

          {/* Category pill — top left */}
          {category && (
            <div className="absolute top-2 left-2">
              <span className="bg-black/40 backdrop-blur-sm text-white font-accent text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full">
                {category}
              </span>
            </div>
          )}

          {/* Quick inquire overlay on hover */}
          <div className="absolute inset-0 bg-heer-terra/0 group-hover:bg-heer-terra/5 transition-colors duration-300 flex items-end justify-end p-2 opacity-0 group-hover:opacity-100">
            <button
              onClick={(e) => { e.preventDefault(); setInquiryOpen(true); }}
              className="bg-white rounded-lg px-2.5 py-1 font-accent text-[11px] text-heer-terra font-medium shadow-sm border border-heer-terra/15 hover:bg-heer-stone transition-colors"
              data-testid={`button-quick-inquire-${id}`}
            >
              Quick Inquire
            </button>
          </div>
        </Link>

        {/* Info — compact */}
        <div className="p-3 flex flex-col flex-1 gap-1.5">
          {/* Vastu direction */}
          {vastuDirection && vastuDirection.length > 0 && (
            <div className="flex items-center gap-1">
              <MapPin className="w-2.5 h-2.5 text-heer-gold shrink-0" />
              <span className="font-accent text-[10px] text-heer-gold tracking-wide truncate">
                {vastuDirection.slice(0, 2).join(" · ")}
              </span>
            </div>
          )}

          <Link to={`/products/${slug}`}>
            <h3
              className="font-heading text-heer-text font-medium text-sm leading-snug line-clamp-2 group-hover:text-heer-terra transition-colors"
              data-testid={`text-product-name-${id}`}
            >
              {name}
            </h3>
          </Link>

          {/* Subtitle — `tagline` from product_web_meta, or short_description
              fallback (parents pass `tagline ?? short_description`). Kept to
              one line so the card height stays uniform across the grid. */}
          {tagline && tagline.trim().length > 0 && (
            <p
              className="font-body text-[11px] text-heer-muted leading-snug line-clamp-1 italic"
              data-testid={`text-product-tagline-${id}`}
            >
              {tagline}
            </p>
          )}

          {/* Price — only when Shopping Mode is ON */}
          {isShoppingMode && hasPrice && (
            <div className="flex items-baseline gap-1.5 flex-wrap" data-testid={`text-price-${id}`}>
              <p className="font-heading text-heer-terra text-base font-semibold">
                ₹{price!.toLocaleString("en-IN")}
              </p>
              {showB2BDiscount && (
                <>
                  <span
                    className="font-body text-[11px] text-heer-muted line-through"
                    data-testid={`text-mrp-${id}`}
                  >
                    ₹{sellingPrice!.toLocaleString("en-IN")}
                  </span>
                  <span className="text-[9px] font-accent uppercase tracking-wider text-heer-gold font-semibold">B2B</span>
                </>
              )}
            </div>
          )}
          {!isShoppingMode && (
            <p className="font-body text-[11px] text-heer-muted" data-testid={`text-price-on-request-${id}`}>
              Price on Request
            </p>
          )}

          {/* CTA row */}
          <div className="mt-auto pt-2 flex gap-1.5">
            <button
              onClick={() => setInquiryOpen(true)}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-heer-terra/25 text-heer-terra font-accent text-[11px] font-medium hover:bg-heer-terra/5 transition-colors"
              data-testid={`button-inquiry-${id}`}
            >
              <MessageCircle className="w-3 h-3" /> Inquire
            </button>
            <Link
              to={`/products/${slug}`}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-heer-terra/8 text-heer-terra font-accent text-[11px] font-medium hover:bg-heer-terra/15 transition-colors"
              data-testid={`button-view-${id}`}
            >
              {isShoppingMode ? <><ShoppingCart className="w-3 h-3" /> View</> : <>View <ArrowRight className="w-3 h-3" /></>}
            </Link>
          </div>
        </div>
      </div>

      <InquiryModal
        open={inquiryOpen}
        onOpenChange={setInquiryOpen}
        productId={id}
        productName={name}
      />
    </>
  );
}

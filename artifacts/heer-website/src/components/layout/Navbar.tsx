import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, User, ShoppingBag, ChevronDown, ShoppingCart, Heart, Tag } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useShoppingMode } from "@/context/ShoppingModeContext";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { label: "All Products", to: "/products" },
  { label: "Vastu Items", to: "/products?category=Vastu+Items" },
  { label: "Astro Products", to: "/products?category=Astro+Products" },
  { label: "Healing Items", to: "/products?category=Healing+Items" },
];

function ProductsDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const isActive = location.pathname.startsWith("/products");

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-1 px-4 py-2 rounded-lg font-accent text-sm tracking-wide transition-colors",
          isActive
            ? "text-heer-terra bg-heer-terra/8 font-semibold"
            : "text-heer-text/80 hover:text-heer-terra hover:bg-heer-terra/5 font-medium"
        )}
        data-testid="button-products-dropdown"
      >
        Products <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-52 bg-white border border-heer-sand rounded-xl shadow-lg shadow-black/8 z-50 py-1.5 overflow-hidden">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.to}
              to={cat.to}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 font-body text-sm text-heer-text hover:bg-heer-stone/70 hover:text-heer-terra transition-colors"
              data-testid={`link-cat-${cat.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {cat.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const { isShoppingMode } = useShoppingMode();
  const { itemCount, openCart } = useCart();
  const { count: wishlistCount } = useWishlist();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-heer-terra text-white text-center py-2 px-4 font-accent text-xs tracking-wide">
        ✦ Authentic Vastu Remedies · Pan-India Shipping · Expert-Curated by Prachi ✦
      </div>

      <header className="sticky top-0 z-40 bg-heer-cream/97 backdrop-blur-md border-b border-heer-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[60px]">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0" data-testid="link-logo">
              <div className="w-8 h-8 bg-heer-terra rounded-full flex items-center justify-center shadow-sm">
                <span className="text-white font-heading font-semibold text-sm">H</span>
              </div>
              <div className="hidden sm:block">
                <p className="font-heading font-semibold text-heer-text text-[14px] leading-tight tracking-tight">House of Remedies</p>
                <p className="font-accent text-heer-gold text-[9px] uppercase tracking-[0.2em] leading-tight">by HEER</p>
              </div>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-0.5">
              <Link
                to="/"
                className={cn(
                  "px-4 py-2 rounded-lg font-accent text-sm tracking-wide transition-colors",
                  isActive("/") ? "text-heer-terra bg-heer-terra/8 font-semibold" : "text-heer-text/80 hover:text-heer-terra hover:bg-heer-terra/5 font-medium"
                )}
                data-testid="link-nav-home"
              >
                Home
              </Link>
              <ProductsDropdown />
              <Link
                to="/bundles"
                className={cn(
                  "px-4 py-2 rounded-lg font-accent text-sm tracking-wide transition-colors flex items-center gap-1",
                  isActive("/bundles") ? "text-heer-terra bg-heer-terra/8 font-semibold" : "text-heer-text/80 hover:text-heer-terra hover:bg-heer-terra/5 font-medium"
                )}
                data-testid="link-nav-bundles"
              >
                <Tag className="w-3.5 h-3.5" /> Combos
              </Link>
              <Link
                to="/vastu-guide"
                className={cn(
                  "px-4 py-2 rounded-lg font-accent text-sm tracking-wide transition-colors",
                  isActive("/vastu-guide") ? "text-heer-terra bg-heer-terra/8 font-semibold" : "text-heer-text/80 hover:text-heer-terra hover:bg-heer-terra/5 font-medium"
                )}
                data-testid="link-nav-vastu-guide"
              >
                Vastu Guide
              </Link>
              <Link
                to="/contact"
                className={cn(
                  "px-4 py-2 rounded-lg font-accent text-sm tracking-wide transition-colors",
                  isActive("/contact") ? "text-heer-terra bg-heer-terra/8 font-semibold" : "text-heer-text/80 hover:text-heer-terra hover:bg-heer-terra/5 font-medium"
                )}
                data-testid="link-nav-contact"
              >
                Contact
              </Link>
            </nav>

            {/* Right */}
            <div className="flex items-center gap-1.5">
              {isShoppingMode && (
                <span className="hidden lg:inline-flex items-center gap-1 bg-heer-gold/12 text-heer-gold border border-heer-gold/25 rounded-full px-2.5 py-1 text-[10px] font-accent font-medium tracking-wide">
                  <ShoppingBag className="w-3 h-3" /> Shop
                </span>
              )}

              <Link
                to="/wishlist"
                className="relative flex items-center justify-center w-9 h-9 rounded-lg text-heer-text/80 hover:text-heer-terra hover:bg-heer-terra/5 transition-colors"
                aria-label="Wishlist"
                data-testid="link-wishlist"
              >
                <Heart className="w-4 h-4" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-heer-terra text-white text-[10px] font-accent font-semibold rounded-full flex items-center justify-center shadow" data-testid="badge-wishlist-count">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {isShoppingMode && (
                <button
                  onClick={openCart}
                  className="relative flex items-center justify-center w-9 h-9 rounded-lg text-heer-text/80 hover:text-heer-terra hover:bg-heer-terra/5 transition-colors"
                  aria-label="Open cart"
                  data-testid="button-open-cart"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {itemCount > 0 && (
                    <span
                      className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-heer-terra text-white text-[10px] font-accent font-semibold rounded-full flex items-center justify-center shadow"
                      data-testid="badge-cart-count"
                    >
                      {itemCount}
                    </span>
                  )}
                </button>
              )}

              {user ? (
                <div className="relative group">
                  <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-accent text-sm font-medium text-heer-text hover:bg-heer-terra/5 transition-colors" data-testid="button-account-menu">
                    <div className="w-6 h-6 bg-heer-terra/15 rounded-full flex items-center justify-center">
                      <User className="w-3 h-3 text-heer-terra" />
                    </div>
                    <span className="hidden sm:block text-xs">{profile?.name?.split(" ")[0] ?? "Account"}</span>
                    <ChevronDown className="w-3 h-3 text-heer-muted hidden sm:block" />
                  </button>
                  <div className="absolute right-0 mt-1 w-40 bg-white border border-heer-sand rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 z-50">
                    <Link to="/account" className="block px-4 py-2.5 text-sm font-body text-heer-text hover:bg-heer-stone/60 rounded-t-xl transition-colors" data-testid="link-my-account">My Account</Link>
                    <button onClick={() => signOut()} className="block w-full text-left px-4 py-2.5 text-sm font-body text-red-500 hover:bg-red-50 rounded-b-xl transition-colors" data-testid="button-sign-out">Sign Out</button>
                  </div>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 bg-heer-terra text-white px-3.5 py-1.5 rounded-lg font-accent text-xs font-medium hover:bg-heer-terra-dark transition-colors shadow-sm"
                  data-testid="link-login"
                >
                  <User className="w-3 h-3" /> Login
                </Link>
              )}

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden p-1.5 rounded-lg hover:bg-heer-terra/5 transition-colors text-heer-text"
                data-testid="button-mobile-menu"
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="md:hidden border-t border-heer-sand/70 bg-heer-cream py-2 px-4">
            {[
              { label: "Home", to: "/" },
              { label: "All Products", to: "/products" },
              { label: "Combo Offers", to: "/bundles" },
              { label: "Vastu Items", to: "/products?category=Vastu+Items" },
              { label: "Astro Products", to: "/products?category=Astro+Products" },
              { label: "Healing Items", to: "/products?category=Healing+Items" },
              { label: "My Wishlist", to: "/wishlist" },
              { label: "Vastu Guide", to: "/vastu-guide" },
              { label: "Contact", to: "/contact" },
            ].map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 font-accent text-sm font-medium text-heer-text/80 hover:text-heer-terra rounded-lg hover:bg-heer-terra/5 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </header>
    </>
  );
}

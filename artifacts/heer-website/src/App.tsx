import { Component, Suspense, lazy, type ErrorInfo, type ReactNode } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isSupabaseConfigured, missingSupabaseEnvVars } from "@/lib/supabase";
import { ShoppingModeProvider, useSiteStatus } from "@/context/ShoppingModeContext";
import { WebsiteSettingsProvider } from "@/context/WebsiteSettingsContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { CartDrawer } from "@/components/shared/CartDrawer";

const queryClient = new QueryClient();

const MaintenancePage = lazy(() => import("@/pages/maintenance"));

const HomePage = lazy(() => import("@/pages/home"));
const ProductsPage = lazy(() => import("@/pages/products"));
const ProductDetailPage = lazy(() => import("@/pages/product-detail"));
const BundlesPage = lazy(() => import("@/pages/bundles"));
const BundleDetailPage = lazy(() => import("@/pages/bundle-detail"));
const WishlistPage = lazy(() => import("@/pages/wishlist"));
const VastuGuidePage = lazy(() => import("@/pages/vastu-guide"));
const BlogPage = lazy(() => import("@/pages/blog"));
const BlogPostPage = lazy(() => import("@/pages/blog-post"));
const AboutPage = lazy(() => import("@/pages/about"));
const LoginPage = lazy(() => import("@/pages/login"));
const ResetPasswordPage = lazy(() => import("@/pages/reset-password"));
const AccountPage = lazy(() => import("@/pages/account"));
const OrderDetailPage = lazy(() => import("@/pages/order-detail"));
const InvoiceViewPage = lazy(() => import("@/pages/invoice-view"));
const AdminSettingsPage = lazy(() => import("@/pages/admin-settings"));
const ContactPage = lazy(() => import("@/pages/contact"));
const PrivacyPolicyPage = lazy(() => import("@/pages/privacy-policy"));
const TermsPage = lazy(() => import("@/pages/terms"));
const RefundPolicyPage = lazy(() => import("@/pages/refund-policy"));
const ShippingPolicyPage = lazy(() => import("@/pages/shipping-policy"));
const NotFoundPage = lazy(() => import("@/pages/not-found"));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-heer-cream">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-heer-violet border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-heer-muted font-body">Loading...</p>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/bundles" element={<BundlesPage />} />
        <Route path="/bundles/:slug" element={<BundleDetailPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/vastu-guide" element={<VastuGuidePage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/account/orders/:id" element={<OrderDetailPage />} />
        <Route path="/invoice/:id" element={<InvoiceViewPage />} />
        <Route path="/admin/settings" element={<AdminSettingsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

function SiteShell() {
  const { websiteOpen, loading } = useSiteStatus();

  if (loading) return <PageLoader />;

  if (!websiteOpen) {
    return (
      <Suspense fallback={<PageLoader />}>
        <MaintenancePage />
      </Suspense>
    );
  }

  return (
    <CartProvider>
      <WishlistProvider>
        <AppRoutes />
        <CartDrawer />
      </WishlistProvider>
    </CartProvider>
  );
}

function ConfigErrorScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-heer-cream px-4 py-12">
      <div className="max-w-lg w-full bg-white border border-heer-sand rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
        <h1 className="font-heading text-xl font-semibold text-heer-text">
          Configuration Required
        </h1>
        <p className="font-body text-sm text-heer-muted leading-relaxed">
          The website could not connect to Supabase because the required frontend environment
          variables are missing:
        </p>
        <ul className="list-disc list-inside font-mono text-xs bg-heer-stone/40 rounded-lg p-3 space-y-1 text-heer-text">
          {missingSupabaseEnvVars.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <p className="font-body text-xs text-heer-muted leading-relaxed">
          Add these variables to your Bolt environment (or{" "}
          <code>artifacts/heer-website/.env</code>) and reload the preview.
        </p>
      </div>
    </div>
  );
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled application error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-heer-cream px-4 py-12">
          <div className="max-w-lg w-full bg-white border border-heer-sand rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
            <h1 className="font-heading text-xl font-semibold text-heer-text">
              Something went wrong
            </h1>
            <p className="font-body text-sm text-heer-muted">
              {this.state.error.message || "An unexpected error occurred while rendering this page."}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-heer-terra text-white text-sm font-medium hover:opacity-90"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  if (!isSupabaseConfigured) {
    return <ConfigErrorScreen />;
  }

  return (
    <AppErrorBoundary>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <BrowserRouter basename={import.meta.env.BASE_URL}>
              <AuthProvider>
                <ShoppingModeProvider>
                  <WebsiteSettingsProvider>
                    <SiteShell />
                    <Toaster />
                  </WebsiteSettingsProvider>
                </ShoppingModeProvider>
              </AuthProvider>
            </BrowserRouter>
          </TooltipProvider>
        </QueryClientProvider>
      </HelmetProvider>
    </AppErrorBoundary>
  );
}

export default App;

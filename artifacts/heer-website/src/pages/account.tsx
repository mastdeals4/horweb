import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { User, Phone, MapPin, Package, MessageCircle, Shield, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useShoppingMode } from "@/context/ShoppingModeContext";
import { supabase } from "@/lib/supabase";
import { Layout } from "@/components/layout/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface InquiryLead {
  id: string;
  product_name: string | null;
  message: string | null;
  status: "new" | "contacted" | "closed";
  created_at: string;
}

interface SalesOrder {
  id: string;
  total_amount: number;
  status: string;
  created_at: string;
}

export default function AccountPage() {
  const { user, profile, loading, signOut } = useAuth();
  const { isShoppingMode } = useShoppingMode();
  const navigate = useNavigate();

  const [inquiries, setInquiries] = useState<InquiryLead[]>([]);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login", { state: { from: "/account" } });
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    async function fetchData() {
      setDataLoading(true);

      const userEmail = user!.email ?? null;

      const [inquiryRes, orderRes] = await Promise.all([
        supabase
          .from("inquiry_leads")
          .select("id, product_name, message, status, created_at")
          .eq("email", userEmail)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("sales_orders")
          .select("id, total_amount, status, created_at")
          .eq("customer_id", profile?.id ?? "")
          .order("created_at", { ascending: false })
          .limit(20),
      ]);
      setInquiries((inquiryRes.data as InquiryLead[]) ?? []);
      setOrders((orderRes.data as SalesOrder[]) ?? []);
      setDataLoading(false);
    }
    fetchData();
  }, [user, profile?.id]);

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-heer-terra border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  if (!user) return null;

  const statusColors: Record<string, string> = {
    new: "bg-blue-100 text-blue-700",
    contacted: "bg-amber-100 text-amber-700",
    closed: "bg-emerald-100 text-emerald-700",
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="font-heading text-3xl md:text-4xl text-heer-text">My Account</h1>
          <p className="font-body text-heer-muted mt-1">Manage your profile and view your activity</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="md:col-span-1">
            <div className="bg-white border border-heer-sand rounded-2xl p-6 space-y-5" data-testid="card-profile">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="w-20 h-20 bg-gradient-to-br from-heer-stone to-heer-terra/20 rounded-full flex items-center justify-center">
                  <User className="w-9 h-9 text-heer-terra" />
                </div>
                <div>
                  <h2 className="font-heading text-xl text-heer-text" data-testid="text-profile-name">
                    {profile?.name ?? user.email?.split("@")[0] ?? "User"}
                  </h2>
                  <p className="font-body text-heer-muted text-sm">{user.email}</p>
                </div>
                <div className="flex gap-2">
                  <Badge variant={profile?.customer_type === "B2B" ? "default" : "secondary"} data-testid="badge-customer-type">
                    {profile?.customer_type ?? "B2C"}
                  </Badge>
                  {profile?.pending_b2b && (
                    <Badge variant="gold" data-testid="badge-pending-b2b">B2B Pending</Badge>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-heer-sand">
                {profile?.phone && (
                  <div className="flex items-center gap-2.5 font-body text-sm text-heer-muted" data-testid="text-profile-phone">
                    <Phone className="w-4 h-4 text-heer-terra shrink-0" />
                    {profile.phone}
                  </div>
                )}
                {profile?.city && (
                  <div className="flex items-center gap-2.5 font-body text-sm text-heer-muted" data-testid="text-profile-city">
                    <MapPin className="w-4 h-4 text-heer-terra shrink-0" />
                    {profile.city}
                  </div>
                )}
                {profile?.customer_type === "B2B" && (
                  <div className="flex items-center gap-2.5 font-body text-sm text-heer-muted">
                    <Shield className="w-4 h-4 text-heer-terra shrink-0" />
                    B2B Account
                  </div>
                )}
              </div>

              {profile?.pending_b2b && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-body text-amber-700">
                  Your B2B account is under review. We'll contact you within 24-48 hours.
                </div>
              )}

              <Button
                variant="outline"
                className="w-full gap-2 text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => signOut().then(() => navigate("/"))}
                data-testid="button-sign-out"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </div>
          </div>

          {/* Activity */}
          <div className="md:col-span-2">
            <Tabs defaultValue="inquiries" data-testid="tabs-account">
              <TabsList className="mb-5">
                <TabsTrigger value="inquiries" className="gap-2" data-testid="tab-inquiries">
                  <MessageCircle className="w-4 h-4" /> Inquiries
                </TabsTrigger>
                {isShoppingMode && (
                  <TabsTrigger value="orders" className="gap-2" data-testid="tab-orders">
                    <Package className="w-4 h-4" /> Orders
                  </TabsTrigger>
                )}
              </TabsList>

              {/* Inquiries */}
              <TabsContent value="inquiries">
                {dataLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-20 bg-white border border-heer-sand rounded-xl animate-pulse" />
                    ))}
                  </div>
                ) : inquiries.length === 0 ? (
                  <div className="text-center py-12 bg-white border border-heer-sand rounded-2xl" data-testid="text-no-inquiries">
                    <MessageCircle className="w-10 h-10 text-heer-sand mx-auto mb-3" />
                    <h3 className="font-heading text-heer-text text-lg mb-1">No Inquiries Yet</h3>
                    <p className="font-body text-heer-muted text-sm mb-4">
                      Browse our products and send an inquiry for anything you're interested in.
                    </p>
                    <Button asChild variant="outline" data-testid="button-browse-products">
                      <Link to="/products">Browse Products</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3" data-testid="list-inquiries">
                    {inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="bg-white border border-heer-sand rounded-xl p-4 flex items-start justify-between gap-3"
                        data-testid={`card-inquiry-${inq.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-accent font-medium text-heer-text text-sm truncate">
                            {inq.product_name ?? "General Inquiry"}
                          </p>
                          {inq.message && (
                            <p className="font-body text-heer-muted text-xs mt-0.5 line-clamp-1">{inq.message}</p>
                          )}
                          <p className="font-body text-heer-muted text-xs mt-1">
                            {new Date(inq.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        </div>
                        <span className={`text-xs font-accent font-medium px-2.5 py-1 rounded-full shrink-0 ${statusColors[inq.status] ?? "bg-gray-100 text-gray-600"}`}>
                          {inq.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Orders (shopping mode only) */}
              {isShoppingMode && (
                <TabsContent value="orders">
                  {dataLoading ? (
                    <div className="space-y-3">
                      {[1, 2].map((i) => (
                        <div key={i} className="h-20 bg-white border border-heer-sand rounded-xl animate-pulse" />
                      ))}
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="text-center py-12 bg-white border border-heer-sand rounded-2xl" data-testid="text-no-orders">
                      <Package className="w-10 h-10 text-heer-sand mx-auto mb-3" />
                      <h3 className="font-heading text-heer-text text-lg mb-1">No Orders Yet</h3>
                      <p className="font-body text-heer-muted text-sm mb-4">
                        Your order history will appear here once you've made a purchase.
                      </p>
                      <Button asChild variant="outline" data-testid="button-browse-products-orders">
                        <Link to="/products">Shop Now</Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3" data-testid="list-orders">
                      {orders.map((order) => (
                        <div
                          key={order.id}
                          className="bg-white border border-heer-sand rounded-xl p-4 flex items-center justify-between gap-3"
                          data-testid={`card-order-${order.id}`}
                        >
                          <div>
                            <p className="font-accent font-medium text-heer-text text-sm">
                              Order #{order.id.slice(0, 8).toUpperCase()}
                            </p>
                            <p className="font-body text-heer-muted text-xs mt-0.5">
                              {new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-accent font-semibold text-heer-terra text-base" data-testid={`text-order-amount-${order.id}`}>
                              ₹{order.total_amount.toLocaleString("en-IN")}
                            </p>
                            <span className="text-xs font-accent bg-heer-stone text-heer-terra px-2 py-0.5 rounded-full">
                              {order.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              )}
            </Tabs>
          </div>
        </div>
      </div>
    </Layout>
  );
}

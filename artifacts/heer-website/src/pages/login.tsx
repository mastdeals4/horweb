import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from ?? "/";

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regCity, setRegCity] = useState("");
  const [regGst, setRegGst] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: loginPassword,
    });
    if (error) {
      setLoginError(error.message);
    } else {
      navigate(from, { replace: true });
    }
    setLoginLoading(false);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegError("");
    if (!regName.trim() || !regPhone.trim() || !regEmail.trim() || !regPassword) {
      setRegError("Name, phone, email and password are required.");
      return;
    }
    setRegLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: regEmail,
      password: regPassword,
      options: {
        data: { name: regName, phone: regPhone, city: regCity },
      },
    });

    if (error) {
      setRegError(error.message);
      setRegLoading(false);
      return;
    }

    if (data.user) {
      const pendingB2b = regGst.trim().length > 0;
      await supabase.from("user_profiles").upsert({
        user_id: data.user.id,
        email: regEmail,
        name: regName,
        phone: regPhone,
        city: regCity || null,
        gst_number: regGst.trim() || null,
        pending_b2b: pendingB2b,
        customer_type: "B2C",
        role: "customer",
      });
    }

    setRegSuccess(true);
    setRegLoading(false);
  }

  return (
    <Layout hideFooter>
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-gradient-to-br from-heer-cream via-heer-stone/30 to-heer-cream px-4 py-12 relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute top-10 right-10 w-48 h-48 opacity-10 pointer-events-none">
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="90" stroke="#C05C32" strokeWidth="1" strokeDasharray="4 6"/>
            <circle cx="100" cy="100" r="65" stroke="#C05C32" strokeWidth="0.8"/>
            <circle cx="100" cy="100" r="40" stroke="#B8835A" strokeWidth="0.6" strokeDasharray="2 4"/>
            <line x1="10" y1="100" x2="190" y2="100" stroke="#C05C32" strokeWidth="0.6"/>
            <line x1="100" y1="10" x2="100" y2="190" stroke="#C05C32" strokeWidth="0.6"/>
          </svg>
        </div>
        <div className="absolute bottom-10 left-10 w-32 h-32 opacity-10 pointer-events-none">
          <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <polygon points="50,5 55,45 50,55 45,45" fill="#C05C32"/>
            <polygon points="50,95 45,55 50,45 55,55" fill="#7A6153"/>
            <polygon points="5,50 45,45 55,50 45,55" fill="#7A6153"/>
            <polygon points="95,50 55,55 45,50 55,45" fill="#C05C32"/>
            <circle cx="50" cy="50" r="6" fill="#C05C32"/>
          </svg>
        </div>

        <div className="w-full max-w-md relative">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <div className="w-10 h-10 bg-heer-terra rounded-full flex items-center justify-center">
                <span className="text-white font-heading font-bold text-base">H</span>
              </div>
            </Link>
            <h1 className="font-heading text-3xl text-heer-text">Welcome Back</h1>
            <p className="font-body text-heer-muted mt-1 text-sm">Login or create your HEER account</p>
          </div>

          <div className="bg-white border border-heer-sand rounded-2xl shadow-sm p-6">
            <Tabs defaultValue="login" data-testid="tabs-auth">
              <TabsList className="w-full mb-6">
                <TabsTrigger value="login" className="flex-1 gap-2" data-testid="tab-login">
                  <LogIn className="w-4 h-4" /> Login
                </TabsTrigger>
                <TabsTrigger value="register" className="flex-1 gap-2" data-testid="tab-register">
                  <UserPlus className="w-4 h-4" /> Register
                </TabsTrigger>
              </TabsList>

              {/* Login Tab */}
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4" data-testid="form-login">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email">Email Address</Label>
                    <Input
                      id="login-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      data-testid="input-login-email"
                      autoComplete="email"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showLoginPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        data-testid="input-login-password"
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-heer-muted hover:text-heer-text transition-colors"
                        data-testid="button-toggle-login-password"
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <p className="text-red-600 text-sm font-body bg-red-50 px-3 py-2 rounded-lg" data-testid="text-login-error">
                      {loginError}
                    </p>
                  )}

                  <Button type="submit" className="w-full gap-2" disabled={loginLoading} data-testid="button-login-submit">
                    <LogIn className="w-4 h-4" />
                    {loginLoading ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              </TabsContent>

              {/* Register Tab */}
              <TabsContent value="register">
                {regSuccess ? (
                  <div className="text-center py-6 space-y-3">
                    <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                      <span className="text-2xl">✓</span>
                    </div>
                    <h3 className="font-heading text-heer-text text-xl">Account Created!</h3>
                    <p className="font-body text-heer-muted text-sm">
                      Please check your email to verify your account, then you can log in.
                    </p>
                    <Button variant="outline" onClick={() => setRegSuccess(false)} data-testid="button-back-to-login">
                      Back to Login
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-4" data-testid="form-register">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2 space-y-1.5">
                        <Label htmlFor="reg-name">Full Name *</Label>
                        <Input
                          id="reg-name"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Your full name"
                          data-testid="input-reg-name"
                          autoComplete="name"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="reg-phone">Phone *</Label>
                        <Input
                          id="reg-phone"
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+91 XXXXX"
                          data-testid="input-reg-phone"
                          autoComplete="tel"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="reg-city">City</Label>
                        <Input
                          id="reg-city"
                          value={regCity}
                          onChange={(e) => setRegCity(e.target.value)}
                          placeholder="Your city"
                          data-testid="input-reg-city"
                          autoComplete="address-level2"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-email">Email Address *</Label>
                      <Input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@example.com"
                        data-testid="input-reg-email"
                        autoComplete="email"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-password">Password *</Label>
                      <div className="relative">
                        <Input
                          id="reg-password"
                          type={showRegPassword ? "text" : "password"}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          data-testid="input-reg-password"
                          autoComplete="new-password"
                          required
                          minLength={6}
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-heer-muted hover:text-heer-text transition-colors"
                          data-testid="button-toggle-reg-password"
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-gst">
                        GST Number <span className="text-heer-muted font-normal">(optional — for B2B pricing)</span>
                      </Label>
                      <Input
                        id="reg-gst"
                        value={regGst}
                        onChange={(e) => setRegGst(e.target.value)}
                        placeholder="22AAAAA0000A1Z5"
                        data-testid="input-reg-gst"
                        autoComplete="off"
                      />
                      {regGst.trim() && (
                        <p className="text-xs font-body text-heer-gold">
                          ✦ Your account will be flagged for B2B pricing review.
                        </p>
                      )}
                    </div>

                    {regError && (
                      <p className="text-red-600 text-sm font-body bg-red-50 px-3 py-2 rounded-lg" data-testid="text-reg-error">
                        {regError}
                      </p>
                    )}

                    <Button type="submit" className="w-full gap-2" disabled={regLoading} data-testid="button-register-submit">
                      <UserPlus className="w-4 h-4" />
                      {regLoading ? "Creating Account..." : "Create Account"}
                    </Button>
                  </form>
                )}
              </TabsContent>
            </Tabs>
          </div>

          <p className="text-center font-body text-xs text-heer-muted mt-4">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </Layout>
  );
}

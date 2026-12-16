import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle, MessageCircle, Shield, Sparkles, Truck } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";
import { HOR_CANONICAL_ORIGIN } from "@/lib/blog";

export default function AboutPage() {
  const { settings } = useWebsiteSettings();

  return (
    <Layout>
      <Seo
        title="About Us — Our Story"
        description={`Learn about ${settings.website_display_name} — authentic Vastu Shastra remedies, healing crystals, and energy-balancing solutions curated by Prachi Fulfagar.`}
        canonical={`${HOR_CANONICAL_ORIGIN}/about`}
      />

      <section className="py-14 sm:py-20 bg-heer-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Left: decorative frame matching Homepage Our Story */}
            <div className="relative flex justify-center">
              <div className="relative">
                <div className="w-[280px] h-[360px] rounded-[24px] bg-gradient-to-br from-heer-stone via-heer-cream-alt to-heer-sand border border-heer-sand shadow-[0_16px_48px_rgba(192,92,50,0.12)] flex items-center justify-center overflow-hidden">
                  <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-56 h-56 opacity-40">
                    <circle cx="200" cy="200" r="185" stroke="#C05C32" strokeWidth="1" strokeDasharray="3 5" opacity="0.28" />
                    <circle cx="200" cy="200" r="155" stroke="#B8835A" strokeWidth="0.7" opacity="0.25" />
                    <circle cx="200" cy="200" r="115" stroke="#C05C32" strokeWidth="0.7" strokeDasharray="6 4" opacity="0.22" />
                    <line x1="200" y1="15" x2="200" y2="385" stroke="#C05C32" strokeWidth="0.6" opacity="0.18" />
                    <line x1="15" y1="200" x2="385" y2="200" stroke="#C05C32" strokeWidth="0.6" opacity="0.18" />
                    <polygon points="200,24 207,128 200,143 193,128" fill="#C05C32" opacity="0.55" />
                    <polygon points="200,376 193,272 200,257 207,272" fill="#7A6153" opacity="0.3" />
                    <polygon points="376,200 272,193 257,200 272,207" fill="#C05C32" opacity="0.42" />
                    <polygon points="24,200 128,207 143,200 128,193" fill="#7A6153" opacity="0.28" />
                    <circle cx="200" cy="200" r="9" fill="#C05C32" opacity="0.45" />
                  </svg>
                  <div className="absolute bottom-0 inset-x-0 h-1/3 bg-gradient-to-t from-heer-text/10 to-transparent" />
                </div>
                <div className="absolute -right-8 top-10 bg-white border border-heer-sand rounded-xl shadow-lg px-4 py-3 text-center w-28">
                  <p className="font-heading text-heer-terra text-2xl font-semibold">10+</p>
                  <p className="font-accent text-[9px] text-heer-muted uppercase tracking-wider">Years of Expertise</p>
                </div>
                <div className="absolute -left-6 bottom-10 bg-heer-terra text-white rounded-xl shadow-lg px-4 py-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    <p className="font-accent text-xs font-medium">Vastu-Certified</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Our Story content */}
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-px bg-heer-gold/60" />
                <span className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold">Our Story</span>
              </div>
              <h1 className="font-heading text-3xl md:text-4xl text-heer-text mb-4 leading-tight" data-testid="about-heading">
                Curated with intention,<br />guided by ancient wisdom.
              </h1>
              <p className="font-body text-heer-muted leading-relaxed mb-4 text-[15px]">
                With over a decade of experience in Vastu Shastra and energy healing, Prachi Fulfagar founded{" "}
                <strong className="font-medium text-heer-text">{settings.website_display_name}</strong> to make authentic,
                accessible Vastu solutions available to every home.
              </p>
              <p className="font-body text-heer-muted leading-relaxed text-[15px] mb-6">
                Each product is personally vetted for quality, authenticity, and energetic potency. Our mission — help you create a home that works <em>with</em> you, not against you.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                {[
                  { icon: <Sparkles className="w-4 h-4" />, label: "Expert-curated products" },
                  { icon: <Shield className="w-4 h-4" />, label: "Authentic & fault-free" },
                  { icon: <Truck className="w-4 h-4" />, label: "Pan-India shipping" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-heer-terra/10 flex items-center justify-center text-heer-terra shrink-0">
                      {item.icon}
                    </div>
                    <p className="font-body text-heer-muted text-sm">{item.label}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="bg-heer-terra hover:bg-heer-terra-dark text-white gap-2 font-accent text-sm">
                  <Link to="/products">
                    Browse Remedies <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="gap-2 border-heer-terra/30 text-heer-terra hover:bg-heer-terra/5 font-accent text-sm">
                  <Link to="/vastu-guide">
                    Explore Vastu Guide <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="gap-2 border-heer-sand text-heer-text hover:bg-heer-stone/50 font-accent text-sm">
                  <a
                    href={formatWaHref(settings.consultation_whatsapp, "Hi! I'd like to book a Vastu consultation.")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#25D366]" /> Book Consultation
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}

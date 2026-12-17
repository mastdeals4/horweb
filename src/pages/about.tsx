import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle, Shield, Sparkles, Truck } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import { formatWaHref, useWebsiteSettings } from "@/context/WebsiteSettingsContext";
import { HeerLotusLogo, HeerVastuCompass, HeerWhatsAppIcon } from "@/components/shared/HeerIcons";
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
            {/* Left: luxury editorial frame */}
            <div className="relative flex justify-center">
              <div className="relative w-full max-w-[360px]">
                <div className="aspect-[4/5] rounded-2xl bg-heer-cream-alt border border-heer-gold/30 shadow-[0_18px_48px_rgba(81,40,63,0.12)] overflow-hidden relative flex items-center justify-center">
                  <img
                    src="/images/vastu-banner.jpg"
                    alt="House of Remedies sacred Vastu sanctuary"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-heer-terra/80 via-heer-terra/20 to-transparent" />
                  <div className="absolute top-4 right-4 w-16 h-16 rounded-full bg-heer-cream/90 backdrop-blur-sm border border-heer-gold/40 flex items-center justify-center shadow-sm">
                    <HeerVastuCompass className="w-12 h-12" />
                  </div>
                  <div className="absolute bottom-5 left-5 right-5 flex items-center gap-3 bg-heer-cream/95 backdrop-blur-sm rounded-xl px-4 py-3 border border-heer-gold/30 shadow-md">
                    <HeerLotusLogo className="w-8 h-8 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-heading text-heer-terra text-sm font-semibold leading-tight truncate">
                        {settings.website_display_name}
                      </p>
                      <p className="font-accent text-[10px] text-heer-muted uppercase tracking-wider mt-0.5">
                        Authentic Vastu &amp; Remedies
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Our Story content */}
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-6 h-px bg-heer-gold/60" />
                <span className="font-accent text-[10px] uppercase tracking-[0.22em] text-heer-gold font-semibold">Our Story</span>
              </div>
              <h1 className="font-heading text-3xl md:text-4xl text-heer-terra mb-4 leading-tight" data-testid="about-heading">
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
                    <HeerWhatsAppIcon className="w-4 h-4 text-heer-terra" /> Book Consultation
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

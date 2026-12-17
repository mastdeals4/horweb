import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, Instagram, Facebook, Youtube } from "lucide-react";
import {
  formatTelHref,
  formatWaHref,
  isValidExternalUrl,
  useWebsiteSettings,
} from "@/context/WebsiteSettingsContext";
import { HeerLotusLogo, HeerWhatsAppIcon } from "@/components/shared/HeerIcons";

export function Footer() {
  const { settings } = useWebsiteSettings();
  const showYoutube = settings.youtube_enabled && isValidExternalUrl(settings.youtube_url);
  const showFacebook = settings.facebook_enabled && isValidExternalUrl(settings.facebook_url);
  const showInstagram = settings.instagram_enabled && isValidExternalUrl(settings.instagram_url);
  const whatsappHref =
    settings.whatsapp_enabled && isValidExternalUrl(settings.whatsapp_url)
      ? settings.whatsapp_url
      : formatWaHref(settings.product_whatsapp);

  return (
    <footer className="bg-heer-terra text-white mt-12 border-t border-heer-gold/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-9 h-9 bg-heer-cream rounded-full flex items-center justify-center shrink-0 border border-heer-gold/50">
                <HeerLotusLogo className="w-6 h-4.5" />
              </div>
              <div>
                <p className="font-heading font-semibold text-base leading-tight text-white">House of Remedies</p>
                <p className="font-accent text-heer-gold-light text-[9px] uppercase tracking-[0.2em]">by Prachi Fulfagar</p>
              </div>
            </div>
            <p className="font-body text-white/75 text-xs sm:text-[13px] leading-relaxed mb-3.5 max-w-xs line-clamp-2">
              {settings.website_tagline}
            </p>
            <div className="flex items-center gap-2.5" data-testid="footer-social-links">
              {showYoutube && (
                <a
                  href={settings.youtube_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-full bg-white/10 border border-white/15 flex items-center justify-center hover:bg-heer-gold hover:border-heer-gold transition-colors"
                  aria-label="YouTube"
                  data-testid="footer-social-youtube"
                >
                  <Youtube className="w-3.5 h-3.5" />
                </a>
              )}
              {showInstagram && (
                <a
                  href={settings.instagram_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-full bg-white/10 border border-white/15 flex items-center justify-center hover:bg-heer-gold hover:border-heer-gold transition-colors"
                  aria-label="Instagram"
                  data-testid="footer-social-instagram"
                >
                  <Instagram className="w-3.5 h-3.5" />
                </a>
              )}
              {showFacebook && (
                <a
                  href={settings.facebook_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-full bg-white/10 border border-white/15 flex items-center justify-center hover:bg-heer-gold hover:border-heer-gold transition-colors"
                  aria-label="Facebook"
                  data-testid="footer-social-facebook"
                >
                  <Facebook className="w-3.5 h-3.5" />
                </a>
              )}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-full bg-white/10 border border-white/15 flex items-center justify-center hover:bg-heer-gold hover:border-heer-gold transition-colors"
                aria-label="WhatsApp"
                data-testid="footer-social-whatsapp"
              >
                <HeerWhatsAppIcon className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Explore & Policies grouped side-by-side on mobile, separate columns on desktop */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-6">
            <div>
              <h4 className="font-heading text-sm font-semibold text-heer-gold-light mb-2.5 tracking-wide">Explore</h4>
              <ul className="space-y-1.5">
                {[
                  { label: "Home", to: "/" },
                  { label: "All Remedies", to: "/products" },
                  { label: "Vastu Guide", to: "/vastu-guide" },
                  { label: "Blog", to: "/blog" },
                  { label: "About Us", to: "/about" },
                  { label: "Contact", to: "/contact" },
                  { label: "My Account", to: "/account" },
                ].map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="font-body text-xs sm:text-[13px] text-white/75 hover:text-heer-gold-light transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-heading text-sm font-semibold text-heer-gold-light mb-2.5 tracking-wide">Policies</h4>
              <ul className="space-y-1.5">
                {[
                  { label: "Privacy Policy", to: "/privacy-policy" },
                  { label: "Terms & Conditions", to: "/terms" },
                  { label: "Refund & Return Policy", to: "/refund-policy" },
                  { label: "Shipping Policy", to: "/shipping-policy" },
                ].map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="font-body text-xs sm:text-[13px] text-white/75 hover:text-heer-gold-light transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h4 className="font-heading text-sm font-semibold text-heer-gold-light mb-2.5 tracking-wide">Contact Us</h4>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 font-body text-xs sm:text-[13px] text-white/80">
                <Phone className="w-3.5 h-3.5 text-heer-gold-light shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-white/55 mr-1.5">Products:</span>
                    <a href={formatTelHref(settings.product_enquiry_phone)} className="hover:text-heer-gold-light transition-colors">
                      {settings.product_enquiry_phone}
                    </a>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-white/55 mr-1.5">Consult:</span>
                    <a href={formatTelHref(settings.consultation_phone)} className="hover:text-heer-gold-light transition-colors">
                      {settings.consultation_phone}
                    </a>
                  </div>
                </div>
              </li>
              <li className="flex items-center gap-2 font-body text-xs sm:text-[13px] text-white/80">
                <Mail className="w-3.5 h-3.5 text-heer-gold-light shrink-0" />
                <a href={`mailto:${settings.public_contact_email}`} className="hover:text-heer-gold-light transition-colors truncate">
                  {settings.public_contact_email}
                </a>
              </li>
              <li className="flex items-center gap-2 font-body text-xs sm:text-[13px] text-white/80">
                <MapPin className="w-3.5 h-3.5 text-heer-gold-light shrink-0" />
                <span>Pune, Maharashtra, India</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 mt-6 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-body text-[11px] text-white/60">
            © {new Date().getFullYear()} {settings.website_display_name}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="font-body text-[11px] text-white/60 hover:text-white transition-colors">Privacy</Link>
            <Link to="/terms" className="font-body text-[11px] text-white/60 hover:text-white transition-colors">Terms</Link>
            <Link to="/refund-policy" className="font-body text-[11px] text-white/60 hover:text-white transition-colors">Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
